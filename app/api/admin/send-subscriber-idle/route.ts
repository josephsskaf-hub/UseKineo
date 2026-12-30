import { readAll } from '@/lib/supabase/readAll'
// KINEO-SUBSCRIBER-IDLE-2026-09-02 — sprint-assinaturas #10.
// Contexto e copy em lib/lifecycle/subscriberIdle.ts.
//
// QUEM ENTRA (montado ao vivo do banco): has_paid · plano pago (starter/
// basic/pro) com id de assinatura em algum provedor · opt-in · e-mail
// externo · credito para o filme mais curto da propria conta · SEM video completo ha >= 3
// dias (ou nunca) · sem atividade nas ultimas 24h (pode estar num render)
// · nao recebeu este e-mail nos ultimos 30 dias · nao recebeu a mensagem de
// boas-vindas do Joseph nas ultimas 72h, nem o proximo episodio nos ultimos 7 dias, com a chave dele em qualquer posicao
// (ASSINANTE-VOLTA-3012).
//
// COM A CHAVE SUBSCRIBER_EPISODE_3012 EM 'all' (nasceu 'off'), quem ja tem filme recebe no lugar desta carta o proximo
// episodio da propria historia, no maximo um por semana (lib/lifecycle/subscriberEpisode3012.ts); esta fica so para quem
// nunca filmou. ?episodes=preview diz, com a chave em qualquer posicao, qual e-mail cada pessoa receberia hoje: le o tema
// e escreve o episodio que falta (centavos), nao envia nada, e a resposta nao traz endereco nem texto da pessoa.
//
// GUARD RAILS: so admin logado · dry-run por padrao (?confirm=SEND envia) ·
// lote de ate 20 (pacing 700ms) · stamp subscriber_idle_sent com plan/
// credits/days_idle · NAO mexe em credito, plano nem assinatura.
//
// Link de 1 clique do fundador:
//   /api/admin/send-subscriber-idle                  (dry-run: ve a lista)
//   /api/admin/send-subscriber-idle?confirm=SEND     (envia o lote)
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { unsubscribeHeaders } from '@/lib/emailSuppression'
import { loadLifecycleSuppression } from '@/lib/lifecycle/suppression' // KINEO-ASSINANTE-DIA3-2026-10-13
import { isInternalEmail } from '@/lib/internalAccounts'
import { regrasParaTexto } from '@/lib/credits/regraDaConta2701' // KINEO-CREDITO-VITRINE-2612
import {
  STAMP, IDLE_DAYS, RESEND_DAYS, HOT_HOURS, MAX_BATCH, PAID_PLANS, FROM_EMAIL, REPLY_TO,
  buildEmail, cleanTitle, ideasFor, menorFilme, type IdleTarget,
} from '@/lib/lifecycle/subscriberIdle'
import { WELCOME_QUIET_HOURS, WELCOME_STAMP } from '@/lib/lifecycle/subscriberWelcome3012' // ASSINANTE-VOLTA-3012
import { EPISODE_EVERY_DAYS, EPISODE_STAMP, SUBSCRIBER_EPISODE_3012 } from '@/lib/lifecycle/subscriberEpisode3012' // ASSINANTE-VOLTA-3012 (parte 2)
import type { EpisodeMode } from '@/lib/lifecycle/subscriberEpisodeServer3012'

export const maxDuration = 300
export const dynamic = 'force-dynamic'
// ═══ KINEO-DATA-CACHE-2026-09-02 (sprint-assinaturas #17) ═══════════════════
// Rota SO-GET no Next 14.2: sem POST no modulo, o store nasce com
// revalidate=false, e `dynamic='force-dynamic'` NAO muda isso (so pula o proxy
// que marcaria a rota como dinamica). Resultado: todo GET do supabase-js (e da
// fal/Creatomate) com URL estavel ia para o Data Cache da Vercel PARA SEMPRE —
// a rota lia o banco como ele estava na PRIMEIRA vez que aquela URL foi pedida.
// Provado em producao 02/09: cron de resgate contando 1 tentativa com 3 no
// banco, marcador stranded_composed invisivel 13 min depois de gravado,
// "claim row missing" logo apos 23505 no MESMO id, e-mail de video pronto
// repetido 15 min depois (be9c6314). Esta linha e o unico interruptor que
// zera o revalidate ANTES do primeiro fetch. Nao remover.
export const fetchCache = 'force-no-store'

const ADMIN_EMAILS = new Set(['josephsskaf@gmail.com', 'josephskaf@hotmail.com'])

// KINEO-ASSINANTE-DIA3-2026-10-13 — o fundador aprovou ("tudo sim", 13/10) ligar este e-mail sozinho: 0 de 11 assinantes
// receberam QUALQUER e-mail de relacionamento entre o dia 1 e o dia 7 depois de pagar, e 8 de 11 não fizeram o 2º filme —
// o churn medido na Stripe é 10 de 15. O Vercel chama com `Authorization: Bearer ${CRON_SECRET}` (vercel.json, 1×/dia).
// FAIL-CLOSED: sem a env, ninguém entra por aqui (mesma função do send-next-episode-wall).
function autorizadoPorCron(req: NextRequest): boolean {
  const cronSecret = process.env.CRON_SECRET
  if (!cronSecret) return false
  return req.headers.get('authorization') === `Bearer ${cronSecret}`
}

// Carimbo literal = STAMP (o compilador confere): a cobertura da supressão lê o nome literal na rota. KINEO-ASSINANTE-DIA3-2026-10-13
const STAMP_LITERAL: typeof STAMP = 'subscriber_idle_sent'
const EPISODE_LITERAL: typeof EPISODE_STAMP = 'subscriber_episode_sent' // ASSINANTE-VOLTA-3012 — gravado pela rodada do episodio, chamada daqui
void STAMP_LITERAL; void EPISODE_LITERAL

export async function GET(req: NextRequest) {
  const readAt = Date.now() // Same time boundary on every page of this request.
  try {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    const adminEmail = (user?.email ?? '').toLowerCase()
    const porCron = autorizadoPorCron(req) // KINEO-ASSINANTE-DIA3-2026-10-13
    if ((!user || !ADMIN_EMAILS.has(adminEmail)) && !porCron) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    const resendKey = process.env.RESEND_API_KEY
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    const svc = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!resendKey || !url || !svc) return NextResponse.json({ error: 'env missing' }, { status: 500 })
    const admin = createAdminClient(url, svc, { auth: { persistSession: false, autoRefreshToken: false } })

    const confirm = req.nextUrl.searchParams.get('confirm') === 'SEND'
    const limitParam = Number(req.nextUrl.searchParams.get('limit'))
    const batch = Number.isFinite(limitParam) && limitParam > 0 ? Math.min(limitParam, MAX_BATCH) : MAX_BATCH
    const sentBy = porCron && !ADMIN_EMAILS.has(adminEmail) ? 'cron' : adminEmail

    // ASSINANTE-VOLTA-3012 (parte 2) — primeiro o episodio de quem ja tem filme; o que sobra do lote fica para a carta de quem nunca filmou. Com a chave em 'off', nada disto e carregado.
    const rodada = async (mode: EpisodeMode) => (await import('@/lib/lifecycle/subscriberEpisodeServer3012')).runSubscriberEpisodes({ admin, secret: svc, resendKey, mode, limit: Math.floor(batch), nowMs: readAt, sentBy: sentBy === 'cron' ? 'cron' : 'admin' })
    if (req.nextUrl.searchParams.get('episodes') === 'preview') return NextResponse.json({ switch: SUBSCRIBER_EPISODE_3012, ...(await rodada('preview')).report })
    const episodios = SUBSCRIBER_EPISODE_3012 === 'all' ? await rodada(confirm ? 'send' : 'dry') : null
    const lote = episodios ? Math.max(0, batch - episodios.inBatch) : batch

    // 1) assinantes pagantes ativos, opt-in, externos — em paginas (regra anti-1000)
    const comPlano: Array<{ id: string; email: string; plan: string; credits: number }> = []
    {
      const { data, error } = await readAll(() => admin
        .from('profiles')
        .select('id, email, plan, has_paid, email_opted_out, video_credits, stripe_subscription_id, paypal_subscription_id, paddle_subscription_id')
        .eq('has_paid', true)
        .order('created_at', { ascending: true }), { route: '/api/admin/send-subscriber-idle', table: 'profiles' })
      if (error) throw error
      for (const p of data ?? []) {
        const email = String(p.email ?? '').toLowerCase()
        const plan = String(p.plan ?? '')
        const hasSub = Boolean(p.stripe_subscription_id || p.paypal_subscription_id || p.paddle_subscription_id)
        if (!email || p.email_opted_out || !PAID_PLANS.has(plan) || !hasSub) continue
        if (isInternalEmail(email)) continue
        const credits = Number(p.video_credits ?? 0)
        if (!Number.isFinite(credits) || credits <= 0) continue
        comPlano.push({ id: p.id as string, email, plan, credits })
      }

    }
    const lerRegra = await regrasParaTexto(admin, comPlano.map((s) => s.id), readAt) // KINEO-CREDITO-VITRINE-2612
    // ASSINANTE-VOLTA-3012 — o corte era o filme de 60 s: quem tinha credito para um de 15 s nunca recebia. Agora e o filme mais curto, na regra de cada conta.
    const subs = comPlano.filter((s) => s.credits >= menorFilme(lerRegra(s.id)))
    const ids = subs.map((s) => s.id)

    // 2) ultimo video completo · stamp nos ultimos 30d · atividade nas ultimas 24h
    const lastVideo = new Map<string, { at: number; title: string | null }>()
    const jaAvisado = new Set<string>()
    const quente = new Set<string>()
    const boasVindas = new Set<string>() // ASSINANTE-VOLTA-3012
    for (let i = 0; i < ids.length; i += 500) {
      const slice = ids.slice(i, i + 500)
      const [{ data: v }, { data: s }, { data: q }, { data: b }, { data: e }] = await Promise.all([
        readAll(() => admin.from('videos').select('user_id, created_at, title, topic').eq('status', 'completed').in('user_id', slice).order('created_at', { ascending: false }), { route: '/api/admin/send-subscriber-idle', table: 'videos' }),
        readAll(() => admin.from('events').select('user_id').eq('name', STAMP).gte('created_at', new Date(readAt - RESEND_DAYS * 86400_000).toISOString()).in('user_id', slice), { route: '/api/admin/send-subscriber-idle', table: 'events' }),
        readAll(() => admin.from('events').select('user_id').gte('created_at', new Date(readAt - HOT_HOURS * 3600_000).toISOString()).in('user_id', slice), { route: '/api/admin/send-subscriber-idle', table: 'events' }),
        readAll(() => admin.from('events').select('user_id').eq('name', WELCOME_STAMP).gte('created_at', new Date(readAt - WELCOME_QUIET_HOURS * 3600_000).toISOString()).in('user_id', slice), { route: '/api/admin/send-subscriber-idle', table: 'events' }),
        readAll(() => admin.from('events').select('user_id').eq('name', EPISODE_STAMP).gte('created_at', new Date(readAt - EPISODE_EVERY_DAYS * 86400_000).toISOString()).in('user_id', slice), { route: '/api/admin/send-subscriber-idle', table: 'events' }),
      ])
      for (const r of v ?? []) {
        const uid = r.user_id as string
        const at = Date.parse(String(r.created_at))
        const prev = lastVideo.get(uid)
        if (!prev || at > prev.at) lastVideo.set(uid, { at, title: cleanTitle((r.title as string | null) ?? (r.topic as string | null)) })
      }
      for (const r of [...(s ?? []), ...(e ?? [])]) jaAvisado.add(r.user_id as string) // o episodio conta como aviso, mesmo que a pessoa apague o filme ou a chave volte para 'off'
      for (const r of q ?? []) quente.add(r.user_id as string)
      for (const r of b ?? []) boasVindas.add(r.user_id as string)
    }
    const alvosTodos: IdleTarget[] = subs
      .filter((s) => !jaAvisado.has(s.id) && !quente.has(s.id) && !boasVindas.has(s.id) && !episodios?.filmed.has(s.id))
      .map((s) => {
        const lv = lastVideo.get(s.id)
        const daysIdle = lv ? Math.floor((Date.now() - lv.at) / 86400_000) : null
        return { id: s.id, email: s.email, plan: s.plan, credits: s.credits, daysIdle, lastTitle: lv?.title ?? null, regra: lerRegra(s.id) }
      })
      .filter((t) => t.daysIdle == null || t.daysIdle >= IDLE_DAYS)
      .sort((a, b) => b.credits - a.credits)
    // KINEO-ASSINANTE-DIA3-2026-10-13 — agora que roda sozinho todo dia, respeita a janela de 24h da casa: quem levou
    // QUALQUER outro e-mail nosso nas últimas 24h fica para o dia seguinte (e o carimbo deste entra na lista canônica,
    // lib/lifecycle/emailEvents.ts, para os outros jobs também o verem). Falha da leitura = suprime mais, nunca menos.
    const sup = await loadLifecycleSuppression(admin, alvosTodos.map((a) => a.id))
    const alvos = alvosTodos.filter((a) => !sup.isSuppressed(a.id))

    if (!confirm) {
      return NextResponse.json({
        mode: 'DRY_RUN',
        cohort: `has_paid · plano pago com assinatura · opt-in · externo · credito para o filme mais curto da conta · sem video completo ha >=${IDLE_DAYS}d (ou nunca) · sem atividade ${HOT_HOURS}h · sem ${STAMP} em ${RESEND_DAYS}d · sem ${WELCOME_STAMP} em ${WELCOME_QUIET_HOURS}h · sem ${EPISODE_STAMP} em ${EPISODE_EVERY_DAYS}d`,
        subscribers_scanned: subs.length,
        targets: alvos.length,
        next_batch_size: Math.min(lote, alvos.length),
        sample: alvos.slice(0, 20).map((a) => ({ user: a.id.slice(0, 8), plan: a.plan, credits: a.credits, days_idle: a.daysIdle, own_story: Boolean(a.lastTitle), ideas: ideasFor(a).length })), // sem endereço nem texto da pessoa
        hint: `Append &confirm=SEND (optionally &limit=N, max ${MAX_BATCH}) to send the next batch. No credits, plans or subscriptions are touched.`,
        ...(episodios ? { episodes: episodios.report } : {}),
      })
    }

    let sent = 0
    const results: Array<{ user: string; outcome: string }> = []
    for (const a of alvos.slice(0, lote)) {
      const { subject, text, html } = buildEmail(a)
      try {
        const res = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ from: FROM_EMAIL, to: [a.email], reply_to: REPLY_TO, subject, text, html, headers: unsubscribeHeaders(a.id) }),
        })
        if (!res.ok) { results.push({ user: a.id.slice(0, 8), outcome: `resend ${res.status}` }); continue }
        await admin.from('events').insert({
          user_id: a.id, name: STAMP,
          metadata: { campaign: 'subscriber_idle', plan: a.plan, credits: a.credits, days_idle: a.daysIdle, sequel: Boolean(a.lastTitle), sent_by: sentBy }, // KINEO-ASSINANTE-DIA3-2026-10-13
        })
        sent += 1
        results.push({ user: a.id.slice(0, 8), outcome: 'sent' })
        await new Promise((r) => setTimeout(r, 700))
      } catch (e) {
        results.push({ user: a.id.slice(0, 8), outcome: `error ${e instanceof Error ? e.name : 'unknown'}` })
      }
    }
    return NextResponse.json({ mode: 'SENT', sent, remaining_after: Math.max(0, alvos.length - lote), results, ...(episodios ? { episodes: episodios.report } : {}) })
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 })
  }
}
