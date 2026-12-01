// KINEO-REGUA-1O-FILME-0112 — cron da régua de e-mail depois do 1º filme (D+0, D+1, D+3). NASCE DESLIGADA.
//
// Cartas, janelas e regras: lib/lifecycle/reguaPrimeiroFilme0112.ts. Decisão e números: docs/semana-2/REGUA-1O-FILME-0112.md.
//
// TRÊS TRAVAS para sair um e-mail (todas obrigatórias):
//   1. env KINEO_REGUA_1O_FILME_0112 com a LISTA de etapas ligadas (ex.: 'd3'; dono 01/12: "Só o D+3"). Ausente,
//      vazia ou 'on' = nada sai. Etapa fora da lista nunca sai (decidirPasso devolve 'desligada');
//   2. ?confirm=SEND na URL (sem ele é ensaio: só conta, não grava nada, não envia);
//   3. Bearer CRON_SECRET (ou sessão de admin, que só pode ensaiar).
//
// SEM REENVIO: antes do envio grava `regua_1o_filme_claimed` {step}. Reserva existente = passo morto para sempre, mesmo
// que o Resend tenha falhado. Duas corridas simultâneas que passem juntas pela leitura caem na Idempotency-Key do Resend
// (mesma chave por pessoa e passo).
import { NextRequest, NextResponse } from 'next/server'
import { createClient as createAdminClient, type SupabaseClient } from '@supabase/supabase-js'
import { readAll } from '@/lib/supabase/readAll'
import { createClient as createSessionClient } from '@/lib/supabase/server'
import { isAdminEmail } from '@/app/api/admin/_shared/db'
import { isPaidPlan } from '@/app/api/admin/_shared/mrr'
import { isInternalEmail } from '@/lib/internalAccounts'
import { emailFooterHtml, emailFooterText, unsubscribeHeaders } from '@/lib/emailSuppression'
import { loadLifecycleSuppression } from '@/lib/lifecycle/suppression'
import { registrarCorrida, corridaAbortada } from '@/lib/lifecycle/campaignRun'
import { claimEmailSlot, recordResendResponse } from '@/lib/email/quota'
import {
  REGUA_1O_FILME_CLAIM_EVENT, REGUA_1O_FILME_SENT_EVENT, REGUA_1O_FILME_KIND, REGUA_1O_FILME_MAX_PER_RUN,
  REGUA_1O_FILME_SWITCH_ENV, REGUA_CHECKOUT_OWNER_EVENTS, REGUA_SISTERS, REGUA_STEPS, REGUA_WINDOWS_H,
  decidirPasso, etapasLigadas, montarCarta, type ReguaSkip, type ReguaStep,
} from '@/lib/lifecycle/reguaPrimeiroFilme0112'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const maxDuration = 120

const FROM_EMAIL = 'Kineo Team <hello@usekineo.com>'
// hello@usekineo.com NÃO existe (MX = Google Workspace; send-dfy-offer 08/07: "hello@ does NOT exist"; caixa-suporte 23/11: hello@
// volta como inexistente). Resposta vai para support@usekineo.com, a caixa do Workspace que recebe atendimento.
const REPLY_TO = 'support@usekineo.com'
const SITE = 'https://www.usekineo.com'
const ROUTE = '/api/cron/send-regua-primeiro-filme'
const CAMPAIGN = 'regua_1o_filme'
const IN_CHUNK = 150
const TIME_BUDGET_MS = 60_000

function isCronAuthorized(req: NextRequest): boolean {
  const cronSecret = process.env.CRON_SECRET
  if (!cronSecret) return false
  return req.headers.get('authorization') === `Bearer ${cronSecret}`
}

async function isAdminSession(): Promise<boolean> {
  try {
    const supabase = createSessionClient()
    const { data: { user } } = await supabase.auth.getUser()
    return isAdminEmail(user?.email ?? '')
  } catch {
    return false
  }
}

function chunks<T>(xs: T[], n: number): T[][] {
  const out: T[][] = []
  for (let i = 0; i < xs.length; i += n) out.push(xs.slice(i, i + n))
  return out
}

/** `.in()` em lotes; qualquer erro LANÇA (lista parcial nunca vira decisão de envio). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function readIn<T>(ids: string[], build: (part: string[]) => any, table: string): Promise<T[]> {
  const rows: T[] = []
  for (const part of chunks(ids, IN_CHUNK)) {
    const { data, error } = await readAll<T>(() => build(part), { route: ROUTE, table })
    if (error) throw new Error(`${table}: ${error.message}`)
    rows.push(...(data ?? []))
  }
  return rows
}

function mailboxOk(email: string | null): email is string {
  if (typeof email !== 'string') return false
  const e = email.trim().toLowerCase()
  return e.length <= 254 && /^[^\s@]+@[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/.test(e)
}

type Video = { id: string; user_id: string | null; created_at: string; title: string | null; topic: string | null; quality_mode: string | null }
type Profile = {
  id: string; email: string | null; plan: string | null; has_paid: boolean | null; email_opted_out: boolean | null
  last_country: string | null; signup_country: string | null
}
type Ev = { id: string; user_id: string | null; name: string; created_at: string; metadata: Record<string, unknown> | null }

export async function GET(req: NextRequest) {
  try {
    return await handle(req)
  } catch (e) {
    console.error('[regua-1o-filme] failed:', e instanceof Error ? e.message : String(e))
    return NextResponse.json({ error: 'Internal error' }, { status: 500 })
  }
}

async function handle(req: NextRequest) {
  const viaCron = isCronAuthorized(req)
  if (!viaCron && !(await isAdminSession())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const envSteps = etapasLigadas(process.env[REGUA_1O_FILME_SWITCH_ENV])
  const ligada = envSteps.size > 0
  // Envio exige as três travas; sessão de admin só ensaia.
  const send = ligada && viaCron && req.nextUrl.searchParams.get('confirm') === 'SEND'
  const ensaio = req.nextUrl.searchParams.get('dry') === '1'
  if (!send && !ensaio) return NextResponse.json({ off: true, switch: REGUA_1O_FILME_SWITCH_ENV, etapas: [...envSteps] })
  // No envio valem SÓ as etapas da variável. No ensaio, ?etapas=d3 simula outra lista sem mexer na variável.
  const enabledSteps = send ? envSteps : (req.nextUrl.searchParams.has('etapas') ? etapasLigadas(req.nextUrl.searchParams.get('etapas')) : envSteps)

  const resendKey = process.env.RESEND_API_KEY ?? ''
  if (send && !resendKey) return NextResponse.json({ error: 'RESEND_API_KEY missing' }, { status: 503 })
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !secret) return NextResponse.json({ error: 'Supabase env missing' }, { status: 503 })
  const admin: SupabaseClient = createAdminClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } })
  const modo = send ? 'SENT' as const : 'DRY_RUN' as const
  const now = Date.now()

  // ── 1. filmes prontos dentro da maior janela (2 h a 96 h atrás) ─────────────────────────────────────────────────
  const minH = Math.min(...REGUA_STEPS.map(s => REGUA_WINDOWS_H[s].min))
  const maxH = Math.max(...REGUA_STEPS.map(s => REGUA_WINDOWS_H[s].max))
  const { data: janela, error: janelaErr } = await readAll<Video>(() => admin.from('videos')
    .select('id, user_id, created_at, title, topic, quality_mode')
    .eq('status', 'completed')
    .gte('created_at', new Date(now - maxH * 3_600_000).toISOString())
    .lte('created_at', new Date(now - minH * 3_600_000).toISOString()), { route: ROUTE, table: 'videos' })
  if (janelaErr) {
    if (send) await registrarCorrida(admin, corridaAbortada(CAMPAIGN, modo, 'query'))
    return NextResponse.json({ error: 'videos query failed' }, { status: 500 })
  }
  const ids = [...new Set((janela ?? []).filter(v => v.user_id && v.quality_mode !== 'ads_v2').map(v => v.user_id as string))]
  if (ids.length === 0) {
    if (send) await registrarCorrida(admin, corridaAbortada(CAMPAIGN, modo, 'coorte_vazia'))
    return NextResponse.json({ mode: modo, etapas: [...enabledSteps], coorte: 0 })
  }

  // ── 2. o PRIMEIRO filme de cada conta (vida inteira) ─────────────────────────────────────────────────────────────
  const todos = await readIn<Video>(ids, part => admin.from('videos')
    .select('id, user_id, created_at, title, topic, quality_mode')
    .eq('status', 'completed').in('user_id', part), 'videos')
  const primeiro = new Map<string, Video>()
  for (const v of todos) {
    if (!v.user_id || v.quality_mode === 'ads_v2') continue
    const cur = primeiro.get(v.user_id)
    if (!cur || Date.parse(v.created_at) < Date.parse(cur.created_at)) primeiro.set(v.user_id, v)
  }

  // ── 3. contas, carimbos (reservas, irmãs, checkout) e trava de 24 h ──────────────────────────────────────────────
  const profiles = await readIn<Profile>(ids, part => admin.from('profiles')
    .select('id, email, plan, has_paid, email_opted_out, last_country, signup_country').in('id', part), 'profiles')
  const byId = new Map(profiles.map(p => [p.id, p]))
  const sisterNames = [...new Set(REGUA_STEPS.flatMap(s => REGUA_SISTERS[s]))]
  const eventNames = [REGUA_1O_FILME_CLAIM_EVENT, ...REGUA_CHECKOUT_OWNER_EVENTS, ...sisterNames]
  // Reservas: vida inteira (reserva é para sempre). Irmãs e checkout: desde o 1º filme mais antigo do lote.
  const evs = await readIn<Ev>(ids, part => admin.from('events')
    .select('id, user_id, name, created_at, metadata').in('user_id', part).in('name', eventNames), 'events')
  const suppression = await loadLifecycleSuppression(admin, ids)

  const counts: Record<string, number> = {}
  const bump = (k: string) => { counts[k] = (counts[k] ?? 0) + 1 }
  const lote: Array<{ userId: string; email: string; step: ReguaStep; video: Video; country: string | null }> = []
  for (const userId of ids) {
    const film = primeiro.get(userId)
    const p = byId.get(userId)
    if (!film || !p) { bump('skip:sem_dados'); continue }
    const filmAt = Date.parse(film.created_at)
    const mine = evs.filter(e => e.user_id === userId)
    const claimed = new Set<ReguaStep>()
    const sisters = new Set<string>()
    let checkout = false
    for (const e of mine) {
      if (e.name === REGUA_1O_FILME_CLAIM_EVENT) {
        const s = e.metadata?.step
        if (s === 'd0' || s === 'd1' || s === 'd3') claimed.add(s)
        continue
      }
      if (Date.parse(e.created_at) < filmAt) continue
      if ((REGUA_CHECKOUT_OWNER_EVENTS as readonly string[]).includes(e.name)) checkout = true
      else sisters.add(e.name)
    }
    const decision = decidirPasso({
      nowMs: now, firstFilmAtMs: filmAt,
      paid: isPaidPlan(p.plan) || p.has_paid === true,
      optedOut: p.email_opted_out === true,
      mailboxOk: mailboxOk(p.email),
      internal: isInternalEmail(p.email),
      checkoutSinceFilm: checkout,
      claimedSteps: claimed,
      sisterEventsSinceFilm: sisters,
      suppressed24h: suppression.isSuppressed(userId),
      enabledSteps,
    })
    if ('skip' in decision) { bump(`skip:${decision.skip satisfies ReguaSkip}${decision.step ? `:${decision.step}` : ''}`); continue }
    bump(`elegivel:${decision.step}`)
    lote.push({ userId, email: (p.email as string).trim(), step: decision.step, video: film, country: p.last_country ?? p.signup_country })
  }

  if (!send) {
    return NextResponse.json({ mode: modo, etapas: [...enabledSteps], coorte: ids.length, supressao_degradada: suppression.degraded, counts })
  }

  // ── 4. envio: reserva → Resend (descadastro de 1 clique) → carimbo ──────────────────────────────────────────────
  let enviados = 0, falhas = 0, pulados = 0, noLote = 0
  for (const t of lote) {
    // Segunda trava: só etapa escrita na variável chega à reserva (o ensaio nunca chega aqui).
    if (!envSteps.has(t.step)) { pulados++; continue }
    if (noLote >= REGUA_1O_FILME_MAX_PER_RUN || Date.now() - now > TIME_BUDGET_MS) break
    const slot = await claimEmailSlot({ kind: REGUA_1O_FILME_KIND, priority: 'growth', admin })
    if (!slot.allowed || slot.degraded) break
    noLote++
    const { error: claimErr } = await admin.from('events').insert({
      user_id: t.userId, name: REGUA_1O_FILME_CLAIM_EVENT, path: ROUTE,
      metadata: { step: t.step, video_id: t.video.id, kind: REGUA_1O_FILME_KIND },
    })
    if (claimErr) { pulados++; continue }
    const letter = montarCarta({ step: t.step, filmTitle: t.video.title ?? t.video.topic, country: t.country, siteUrl: SITE })
    let ok = false
    let resendId: string | null = null
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
          'Idempotency-Key': `${REGUA_1O_FILME_KIND}/${t.userId}/${t.step}`,
        },
        body: JSON.stringify({
          from: FROM_EMAIL, to: [t.email], reply_to: REPLY_TO, subject: letter.subject,
          html: `${letter.html}\n${emailFooterHtml(t.userId)}`,
          text: `${letter.text}${emailFooterText(t.userId)}`,
          headers: unsubscribeHeaders(t.userId),
        }),
        signal: AbortSignal.timeout(6500),
      })
      await recordResendResponse({ kind: REGUA_1O_FILME_KIND, priority: 'growth', userId: t.userId, res, admin })
      ok = res.ok
      if (ok) resendId = ((await res.json().catch(() => null)) as { id?: string } | null)?.id ?? null
    } catch {
      ok = false
    }
    if (!ok) { falhas++; continue }
    enviados++
    await admin.from('events').insert({
      user_id: t.userId, name: REGUA_1O_FILME_SENT_EVENT, path: ROUTE,
      metadata: { step: t.step, video_id: t.video.id, resend_id: resendId, kind: REGUA_1O_FILME_KIND },
    })
  }

  const elegiveis = lote.length
  await registrarCorrida(admin, {
    campanha: CAMPAIGN, modo, coorte_bruta: ids.length,
    candidatos: elegiveis + Object.entries(counts).filter(([k]) => k.startsWith('skip:trava_24h')).reduce((a, [, n]) => a + n, 0),
    suprimidos_24h: Object.entries(counts).filter(([k]) => k.startsWith('skip:trava_24h')).reduce((a, [, n]) => a + n, 0),
    supressao_degradada: suppression.degraded, elegiveis, no_lote: noLote, enviados, falhas, pulados,
  })
  return NextResponse.json({ mode: modo, etapas: [...enabledSteps], coorte: ids.length, counts, enviados, falhas, pulados })
}
