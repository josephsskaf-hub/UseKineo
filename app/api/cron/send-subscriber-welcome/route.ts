// ASSINANTE-VOLTA-3012 — a mensagem do Joseph a cada novo assinante. O texto e a regra de quando estão em lib/lifecycle/subscriberWelcome3012.ts; quem é assinante em dia, em
// lib/lifecycle/assinaturaEmDia3012.ts. De hora em hora (vercel.json).
//
//   · Sem ?confirm=SEND é só leitura: responde quem receberia agora e por que os outros esperam. Nada é gravado nem enviado.
//   · Entra o cron (Authorization: Bearer CRON_SECRET) ou a casa logada. Sem CRON_SECRET, o cron não entra.
//   · Uma vez por pessoa, para sempre. O carimbo `subscriber_welcome_sent` tem id fixo por conta e é reservado ANTES do envio: duas rodadas ao mesmo tempo disputam a mesma linha, e uma
//     ganha. Só uma recusa certa da Resend solta a reserva. Tempo esgotado ou erro do lado dela pode ter saído: a reserva fica, e segura também o e-mail de parado. Rodada que morre no meio deixa a reserva, e a hora seguinte a retoma com a mesma chave de idempotência,
//     que na Resend vale 24 h: se a mensagem já tinha saído, ela não sai outra vez.
//   · Leitura que falha derruba a rodada inteira antes de qualquer envio.
//   · O evento guarda só o plano, os dias desde a compra e qual das duas situações (enquanto é reserva, também a hora dela). Nunca o endereço nem o que a pessoa escreveu. A resposta
//     desta rota também não traz endereço.
import { NextRequest, NextResponse } from 'next/server'
import { createClient as createAdminClient, type SupabaseClient } from '@supabase/supabase-js'
import { isAdminEmail } from '@/app/api/admin/_shared/db'
import { readBlockedUserIds } from '@/lib/admin/filmNotesRead'
import { recordEmailSend, recordResendResponse } from '@/lib/email/quota'
import { unsubscribeHeaders } from '@/lib/emailSuppression'
import { completedFilmRows } from '@/lib/growth/completedFilmRows'
import {
  firstSubscriptionMs, isSubscriptionStart, liveAppleAccounts, onceId, PURCHASE_EVENTS, readByUser, SUBSCRIBER_COLUMNS, subscriptionMoneyHere, whyNotReachable,
  type PurchaseRow, type SubscriberRow,
} from '@/lib/lifecycle/assinaturaEmDia3012'
import { corridaAbortada, registrarCorrida } from '@/lib/lifecycle/campaignRun'
import { freshFetch } from '@/lib/lifecycle/freshFetch'
import { EPISODE_STAMP } from '@/lib/lifecycle/subscriberEpisode3012'
import { FROM_EMAIL, REPLY_TO, STAMP as IDLE_STAMP } from '@/lib/lifecycle/subscriberIdle'
import {
  decideWelcome, WELCOME_MAX_PER_RUN, WELCOME_SINCE_MS, WELCOME_STAMP, WELCOME_SUBJECT, WELCOME_TEXT, welcomeStampState,
  type WelcomeSituation,
} from '@/lib/lifecycle/subscriberWelcome3012'
import { createClient } from '@/lib/supabase/server'
import { readAll } from '@/lib/supabase/readAll'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const maxDuration = 300

const ROUTE = '/api/cron/send-subscriber-welcome'
const CAMPAIGN = 'subscriber_welcome'
/** O nome literal do carimbo nesta rota (o compilador confere): é por ele que a cobertura da supressão sabe que esta mensagem é vista pelas outras. */
const STAMP: typeof WELCOME_STAMP = 'subscriber_welcome_sent'
const PAUSE_MS = 700
/** Para de começar envios antes do teto da função: a rodada termina e responde. */
const TIME_BUDGET_MS = 230_000

function autorizadoPorCron(req: NextRequest): boolean {
  const cronSecret = process.env.CRON_SECRET
  if (!cronSecret) return false
  return req.headers.get('authorization') === `Bearer ${cronSecret}`
}

type Marca = { id: string; user_id: string; name: string; created_at: string; metadata: Record<string, unknown> | null }
type Alvo = { p: SubscriberRow; situation: WelcomeSituation; days: number; dueAtMs: number; purchases: PurchaseRow[]; apple: { alive: boolean; refunded: boolean }; stamp: Marca | null }
type Reserva = { id: string; claimedAt: string }

export async function GET(req: NextRequest) {
  try {
    return await rodada(req)
  } catch (e) {
    console.error('[send-subscriber-welcome] rodada falhou:', e instanceof Error ? e.message : String(e))
    return NextResponse.json({ error: 'run_failed', detail: (e instanceof Error ? e.message : String(e)).slice(0, 200) }, { status: 500 })
  }
}

async function rodada(req: NextRequest): Promise<NextResponse> {
  const agora = Date.now()
  if (!autorizadoPorCron(req)) {
    const { data: { user } } = await createClient().auth.getUser()
    if (!user || !isAdminEmail(user.email)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  const envia = req.nextUrl.searchParams.get('confirm') === 'SEND'
  const resendKey = process.env.RESEND_API_KEY
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !secret || (envia && !resendKey)) return NextResponse.json({ error: 'env missing' }, { status: 503 })
  const admin: SupabaseClient = createAdminClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: freshFetch } })

  // 1. Quem comprou assinatura desde o corte, e quem destes ainda não tem a mensagem.
  const recentes = (await readAll<PurchaseRow>(() => admin.from('events').select('id, user_id, name, created_at, metadata').in('name', [...PURCHASE_EVENTS])
    .gte('created_at', new Date(WELCOME_SINCE_MS).toISOString()), { route: ROUTE, table: 'events' })).data ?? []
  const compraram = [...new Set(recentes.filter(isSubscriptionStart).flatMap((e) => e.user_id ?? []))]
  const marcas = await readByUser<Marca>(compraram, { route: ROUTE, table: 'events' }, (part) => admin.from('events').select('id, user_id, name, created_at, metadata')
    .in('name', [STAMP, IDLE_STAMP, EPISODE_STAMP, 'apple_refund']).in('user_id', part))
  const carimbo = new Map<string, Marca>(), parado = new Map<string, number>(), devolveuNaApple = new Set<string>()
  for (const m of marcas) {
    if (m.name === IDLE_STAMP || m.name === EPISODE_STAMP) parado.set(m.user_id, Math.max(parado.get(m.user_id) ?? 0, Date.parse(m.created_at)))
    else if (m.name !== STAMP) { if (m.metadata?.environment !== 'Sandbox') devolveuNaApple.add(m.user_id) }
    // Com mais de uma linha (a casa pode anotar à mão quem já recebeu), vale a que está fechada.
    else if (welcomeStampState(m, agora) === 'fechado' || !carimbo.has(m.user_id)) carimbo.set(m.user_id, m)
  }
  const pulados: Record<string, number> = {}
  const pula = (motivo: string) => { pulados[motivo] = (pulados[motivo] ?? 0) + 1 }
  const ids: string[] = []
  for (const id of compraram) {
    if (welcomeStampState(carimbo.get(id), agora) === 'fechado') pula('ja_recebeu')
    else ids.push(id)
  }

  // 2. A conta, as compras da vida inteira, os filmes prontos e os devolvidos.
  const [perfis, compras, filmes, recibos, estornos, apple] = await Promise.all([
    readByUser<SubscriberRow>(ids, { route: ROUTE, table: 'profiles' }, (part) => admin.from('profiles').select(SUBSCRIBER_COLUMNS).in('id', part)),
    readByUser<PurchaseRow>(ids, { route: ROUTE, table: 'events' }, (part) => admin.from('events').select('id, user_id, name, created_at, metadata').in('name', [...PURCHASE_EVENTS]).in('user_id', part)),
    readByUser<{ id: string; user_id: string; created_at: string; render_id: string | null }>(ids, { route: ROUTE, table: 'videos' }, (part) => completedFilmRows(admin, 'id, user_id, created_at, render_id').in('user_id', part)),
    readByUser<{ video_id: string }>(ids, { route: ROUTE, table: 'quality_receipts_2712', key: 'video_id' }, (part) => admin.from('quality_receipts_2712').select('video_id').in('user_id', part)),
    readByUser<{ render_id: string }>(ids, { route: ROUTE, table: 'credit_debits' }, (part) => admin.from('credit_debits').select('render_id').not('refunded_at', 'is', null).in('user_id', part)),
    liveAppleAccounts(admin, ids, agora, ROUTE),
  ])
  const devolvidos = new Set(recibos.map((r) => r.video_id)), estornados = new Set(estornos.map((r) => r.render_id))
  const porConta = <T extends { user_id: string | null }>(rows: readonly T[]) => {
    const m = new Map<string, T[]>()
    for (const r of rows) if (r.user_id) m.set(r.user_id, [...(m.get(r.user_id) ?? []), r])
    return m
  }
  const comprasDe = porConta(compras), filmesDe = porConta(filmes), perfilDe = new Map(perfis.map((p) => [p.id, p]))

  // 3. A decisão, pessoa por pessoa.
  const alvos: Alvo[] = []
  for (const id of ids) {
    const p = perfilDe.get(id)
    if (!p) { pula('conta_apagada'); continue }
    const fora = whyNotReachable(p, apple.has(id))
    if (fora) { pula(fora); continue }
    const seus = filmesDe.get(id) ?? [], voltou = (f: (typeof seus)[number]) => devolvidos.has(f.id) || (f.render_id !== null && estornados.has(f.render_id))
    const purchases = comprasDe.get(id) ?? []
    const d = decideWelcome({
      nowMs: agora, firstPaidMs: firstSubscriptionMs(purchases), filmsMs: seus.filter((f) => !voltou(f)).map((f) => Date.parse(f.created_at)), returnedMs: seus.filter(voltou).map((f) => Date.parse(f.created_at)),
      country: p.last_country ?? p.signup_country, lastIdleMs: parado.get(id) ?? null,
    })
    if (!d.send) { pula(d.reason); continue }
    alvos.push({ p, situation: d.situation, days: d.days, dueAtMs: d.dueAtMs, purchases, apple: { alive: apple.has(id), refunded: devolveuNaApple.has(id) }, stamp: carimbo.get(id) ?? null })
  }
  alvos.sort((a, b) => a.dueAtMs - b.dueAtMs)
  const trancadas = await readBlockedUserIds(admin as unknown as Parameters<typeof readBlockedUserIds>[0], alvos.map((a) => a.p.id), agora, true) // sem resposta do cadastro, ninguém recebe nesta hora
  const livres = alvos.filter((a) => !trancadas.has(a.p.id))
  if (livres.length < alvos.length) pulados.conta_trancada = alvos.length - livres.length
  const limite = Number(req.nextUrl.searchParams.get('limit'))
  const teto = Number.isFinite(limite) && limite >= 1 ? Math.min(Math.floor(limite), WELCOME_MAX_PER_RUN) : WELCOME_MAX_PER_RUN

  // 4. O caixa confirma, a linha é reservada, a mensagem sai, a linha vira enviada.
  let enviadas = 0, falhas = 0, noLote = 0, vistos = 0
  const lote: Array<{ user: string; plan: string | null; situation: WelcomeSituation; days: number; outcome: string }> = []
  const anota = (a: Alvo, outcome: string) => { lote.push({ user: a.p.id.slice(0, 8), plan: a.p.plan, situation: a.situation, days: a.days, outcome }) }
  for (const a of livres) {
    if (noLote >= teto || Date.now() - agora > TIME_BUDGET_MS) break
    vistos++
    const dinheiro = await subscriptionMoneyHere(admin, a.p, a.purchases, a.apple, ROUTE)
    if (dinheiro !== 'sim') { pula(dinheiro === 'nao' ? 'encerrada_ou_devolvida' : 'caixa_nao_respondeu'); continue }
    noLote++
    if (!envia) { anota(a, 'would_send'); continue }
    const dados = { plan: a.p.plan, days_since_payment: a.days, situation: a.situation }
    const reserva = await reservar(admin, a, dados)
    if (reserva === 'de_outra') { pula('outra_rodada_enviou'); anota(a, 'already_claimed'); continue }
    if (reserva === 'falhou') { falhas++; anota(a, 'claim_failed'); continue }
    const desfecho = await mandar(admin, a.p, resendKey!)
    if (desfecho === 'sent') {
      enviadas++
      // Se esta gravação falhar, a reserva fica, e a hora seguinte repete com a mesma chave: a Resend responde que já enviou, e a linha fecha.
      await admin.from('events').update({ metadata: dados }).eq('id', reserva.id)
    } else if (!naoSaiu(desfecho)) {
      falhas++ // pode ter saído: a hora seguinte repete com a mesma chave, e a Resend não manda outra vez
    } else {
      falhas++
      await admin.from('events').delete().eq('id', reserva.id).eq('metadata->>claimed_at', reserva.claimedAt)
    }
    anota(a, desfecho)
    await new Promise((r) => setTimeout(r, PAUSE_MS))
  }
  if (!envia) return NextResponse.json({ mode: 'DRY_RUN', bought_since_cut: compraram.length, due_now: livres.length, next_batch: lote, skipped: pulados, hint: 'Append ?confirm=SEND to send. Nothing was written or sent.' })
  await registrarCorrida(admin, compraram.length === 0 ? corridaAbortada(CAMPAIGN, 'SENT', 'coorte_vazia') : {
    campanha: CAMPAIGN, modo: 'SENT', coorte_bruta: compraram.length, candidatos: livres.length, suprimidos_24h: 0, supressao_degradada: false,
    elegiveis: livres.length, no_lote: noLote, enviados: enviadas, falhas, pulados: noLote - enviadas - falhas,
  })
  console.log(`[send-subscriber-welcome] sent=${enviadas} failed=${falhas} due=${livres.length}`)
  return NextResponse.json({ mode: 'SENT', sent: enviadas, failed: falhas, batch: lote, remaining: livres.length - vistos, skipped: pulados })
}

/** Uma linha, um dono. A chave primária decide entre duas rodadas; a reserva de uma rodada morta só muda de mão para quem ainda vê a hora antiga nela. */
async function reservar(admin: SupabaseClient, a: Alvo, dados: Record<string, unknown>): Promise<Reserva | 'de_outra' | 'falhou'> {
  const claimedAt = new Date().toISOString(), metadata = { ...dados, status: 'claimed', claimed_at: claimedAt }
  if (a.stamp && welcomeStampState(a.stamp, Date.now()) === 'retomar') {
    const { data, error } = await admin.from('events').update({ metadata }).eq('id', a.stamp.id).eq('metadata->>status', 'claimed').eq('metadata->>claimed_at', String(a.stamp.metadata?.claimed_at)).select('id')
    return error ? 'falhou' : data?.length === 1 ? { id: a.stamp.id, claimedAt } : 'de_outra'
  }
  const id = onceId(STAMP, a.p.id)
  const { error } = await admin.from('events').insert({ id, user_id: a.p.id, name: STAMP, path: ROUTE, metadata })
  return !error ? { id, claimedAt } : error.code === '23505' ? 'de_outra' : 'falhou'
}

/** Só isto prova que nada saiu: a Resend respondeu que recusou. Tempo esgotado, conflito e erro do servidor dela não provam. */
const naoSaiu = (desfecho: string): boolean => /^resend_4\d\d$/.test(desfecho) && !/^resend_4(?:08|09)$/.test(desfecho)

async function mandar(admin: SupabaseClient, p: SubscriberRow, resendKey: string): Promise<string> {
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json', 'Idempotency-Key': `${CAMPAIGN}/${p.id}` },
      body: JSON.stringify({ from: FROM_EMAIL, to: [(p.email ?? '').trim()], reply_to: REPLY_TO, subject: WELCOME_SUBJECT, text: WELCOME_TEXT, headers: unsubscribeHeaders(p.id) }),
      signal: AbortSignal.timeout(10_000),
    })
    await recordResendResponse({ kind: CAMPAIGN, priority: 'revenue', userId: p.id, res, admin })
    return res.ok ? 'sent' : `resend_${res.status}`
  } catch (e) {
    await recordEmailSend({ kind: CAMPAIGN, priority: 'revenue', userId: p.id, ok: false, detail: (e instanceof Error ? e.name : 'error').slice(0, 60), admin })
    return 'send_threw'
  }
}
