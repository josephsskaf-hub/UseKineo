import { readAll } from '@/lib/supabase/readAll'
import { NextRequest, NextResponse } from 'next/server'
import { createClient as createAdminClient, type SupabaseClient } from '@supabase/supabase-js'
import { freshFetch } from '@/lib/lifecycle/freshFetch'
import { emailFooterHtml, emailFooterText, unsubscribeHeaders } from '@/lib/emailSuppression'
import { composerUrl } from '@/lib/lifecycle/composerUrl'
import { readBlockedUserIds } from '@/lib/admin/filmNotesRead'

// KINEO-BLACKOUT-WINBACK-2026-07-31 — the second half of the blackout playbook.
//
// The 31/07 OpenAI quota blackout burned 15 external users (196 dead clicks,
// 5h) during the biggest TAAFT signup wave in the company's history. The alarm
// (lib/openaiAlert.ts) fixed DETECTION; this cron fixes RECOVERY: the moment
// the service is verifiably healthy again, every victim gets ONE honest e-mail
// — "it was us, it's fixed, your credits are untouched, come back". Without
// this, a burned first-day user simply never returns, and TAAFT traffic is the
// most expensive traffic we have ever had.
//
// How it decides (all read-only until the send):
//   1. Find BLACKOUT_MARKER_REASONS markers in the last 48h (written by the
//      routes wired to openaiAlert). None → no blackout → exit.
//   2. Recovery = last marker is >= 45 min old AND at least one video COMPLETED
//      after it. Until both are true, do nothing (never e-mail "we're back"
//      while we're down — that would be worse than silence).
//   3. Victims = distinct users with `generation_stage_error` between
//      (first marker − 6h) and the last marker. The 6h lookback exists because
//      the alarm code can be deployed MID-blackout (exactly what happened on
//      31/07: dead at 11:07Z, markers only exist from 15:40Z). Client-side
//      gate reasons (not provider failures) are excluded.
//   4. One e-mail per user per blackout, deduped via a `blackout_winback_sent`
//      event (7-day window — also protects against back-to-back blackouts
//      double-mailing the same person).
//
// Deliberate decisions, documented so nobody "fixes" them later:
//   - PAID users are INCLUDED. This is a service-recovery notice, not a sales
//     e-mail — the paying victim is precisely who we most need to win back.
//   - The 24h lifecycle cross-suppression (lib/lifecycle/suppression.ts) is
//     NOT applied: an outage apology must not queue behind a marketing nudge.
//     It still respects email_opted_out and ships unsubscribe headers.
//   - No discount in the copy. Apology + proof of fix. Discounts teach users
//     that outages are coupons.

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
export const maxDuration = 60

const RESEND_API_KEY = process.env.RESEND_API_KEY ?? ''
const LIFECYCLE_EMAILS_ENABLED = process.env.KINEO_LIFECYCLE_EMAILS_ENABLED === 'true'
const FROM_EMAIL = 'Kineo Team <hello@usekineo.com>'
const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://www.usekineo.com'
const MAX_PER_RUN = 60
const HOUR_MS = 60 * 60 * 1000
const MARKER_LOOKBACK_MS = 48 * HOUR_MS
const PRE_MARKER_WINDOW_MS = 6 * HOUR_MS
// KINEO-WINBACK-WINDOW-TOO-SHORT-2026-08-10 — teto da janela ANTES do primeiro
// marcador. O piso continua sendo PRE_MARKER_WINDOW_MS; o valor real passa a
// ser "desde o último vídeo que deu certo" (ver resolvePreMarkerStart).
// Por que 96h: o apagão de 08–10/08 durou 30 horas e o código de detecção só
// existiu a partir do meio dele, então TODA vítima das primeiras 24h caía fora
// da janela de 6h e nunca receberia o pedido de desculpas. 96h cobre esse caso
// com folga e ainda impede que um fim de semana ocioso arraste erros antigos e
// sem relação para dentro da coorte.
const MAX_PRE_MARKER_WINDOW_MS = 96 * HOUR_MS
const RECOVERY_QUIET_MS = 45 * 60 * 1000
const DEDUPE_WINDOW_MS = 7 * 24 * HOUR_MS
// Client-side gate noise — not provider failures, not blackout victims.
const NON_PROVIDER_REASONS = new Set(['analyze_blocked_active_render_gate'])

// KINEO-OPENAI-HANG-2026-08-05 — every reason that means "a provider took
// generation down for everyone". Keep this list as the ONE place a new
// provider-outage symptom gets registered: detection (lib/openaiAlert.ts) and
// recovery (this cron) must never again know about different sets of symptoms.
// KINEO-CREATOMATE-BLACKOUT-2026-08-10 — `creatomate_rejected` entra aqui no
// MESMO commit que o cria (app/api/compose/route.ts). O apagão de 08–10/08 é a
// prova de que a lista acima estava incompleta pelo pior motivo possível: os
// dois símbolos registrados eram de OpenAI, e o Creatomate é o fornecedor que
// entra em 100% dos renders — Fast e IA. Resultado medido: último vídeo
// concluído 09/08 16:21Z, 55 recusas de 26 pessoas até 10/08 13:18Z, e este
// cron devolvendo `no_blackout_in_window` o tempo inteiro. Detecção e
// recuperação ficaram mudas juntas, de novo.
const BLACKOUT_MARKER_REASONS = ['openai_quota_dead', 'openai_hang', 'creatomate_rejected']

/**
 * Início REAL do apagão: o instante do último vídeo concluído ANTES do primeiro
 * marcador. Limitado por MAX_PRE_MARKER_WINDOW_MS e nunca menor que a janela
 * fixa antiga — um apagão nunca fica com uma coorte MENOR do que teria antes
 * desta mudança.
 *
 * Fail-open de propósito: se a consulta falhar, cai no comportamento antigo
 * (6h). Uma vítima a menos é ruim; um cron de recuperação que não roda por
 * causa de uma consulta auxiliar é pior.
 */
async function resolvePreMarkerStart(
  admin: SupabaseClient<any>,
  firstDead: number,
): Promise<number> {
  const floor = firstDead - PRE_MARKER_WINDOW_MS
  const ceiling = firstDead - MAX_PRE_MARKER_WINDOW_MS
  try {
    const { data, error } = await admin
      .from('videos')
      .select('created_at')
      .eq('status', 'completed')
      .lt('created_at', new Date(firstDead).toISOString())
      .order('created_at', { ascending: false })
      .limit(1)
    const rows = (data ?? []) as Array<{ created_at: string }>
    if (error || rows.length === 0) return floor
    const lastHealthy = new Date(rows[0].created_at).getTime()
    if (!Number.isFinite(lastHealthy)) return floor
    // Nunca depois do piso (coorte não encolhe) e nunca antes do teto.
    return Math.min(floor, Math.max(lastHealthy, ceiling))
  } catch (e) {
    console.warn(
      '[blackout-winback] resolvePreMarkerStart falhou, usando a janela fixa:',
      e instanceof Error ? e.message : String(e),
    )
    return floor
  }
}

function isTestEmail(email: string): boolean {
  const e = email.toLowerCase()
  return (
    e.startsWith('josephsskaf') ||
    e.startsWith('josephskaf') ||
    e.endsWith('@shortsforgeai.com') ||
    e.startsWith('test') ||
    e.includes('mailinator') ||
    e.startsWith('smoketest')
  )
}

// KINEO-CRON-FAILCLOSED-2026-07-27 — fail closed when CRON_SECRET is missing.
function isAuthorized(req: NextRequest): boolean {
  const cronSecret = process.env.CRON_SECRET
  if (!cronSecret) return false
  const auth = req.headers.get('authorization')
  return auth === `Bearer ${cronSecret}`
}

function buildEmail(userId: string) {
  // KINEO-PORTA-DE-EMAIL-2026-09-06: `${APP_URL}/generate` sem query caía na
  // VITRINE (o porteiro degrada visita vazia) e, sem os três sinais de e-mail
  // nosso, mandava cliente cadastrado para /signup. O rótulo antigo vira
  // utm_campaign; source/medium são os defaults que o portão reconhece.
  const makeUrl = composerUrl({ base: APP_URL, campaign: 'blackout_winback' })
  const text = `Hey,

This is the Kineo team.

Recently you tried to generate a video and it failed. That was NOT you and NOT your idea — our AI provider ran out of capacity on our side. The failure was ours.

It's fixed now, and we've verified videos are rendering again. Your free videos and credits were never touched by any of those failed attempts.

Pick up exactly where you left off: ${makeUrl}

If anything still looks off, just reply to this e-mail — a real person reads every message and will make your video happen.

Kineo Team
usekineo.com`

  const html =
    text
      .split('\n')
      .map((line) =>
        line.trim() === ''
          ? '<br/>'
          : `<p style="margin:0 0 2px;font-family:Arial,sans-serif;font-size:14px;color:#111;line-height:1.55;">${line.replace(
              /(https?:\/\/[^\s]+)/g,
              (m) => `<a href="${m}" style="color:#2997ff;font-weight:bold;">${m}</a>`
            )}</p>`
      )
      .join('') + emailFooterHtml(userId)

  return { text: `${text}${emailFooterText(userId)}`, html }
}

export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  if (!LIFECYCLE_EMAILS_ENABLED) {
    return NextResponse.json({ paused: true, sent: 0, reason: 'lifecycle_email_gate' })
  }
  if (!RESEND_API_KEY) {
    console.error('[blackout-winback] RESEND_API_KEY not set')
    return NextResponse.json({ error: 'Email service not configured' }, { status: 500 })
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!supabaseUrl || !serviceKey) {
    return NextResponse.json({ error: 'Supabase service env missing' }, { status: 500 })
  }
  const admin = createAdminClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
    // KINEO-LIFECYCLE-FRESH-READ-2026-08-05 — leitura de cron nunca vem de
    // cache. O reenvio triplo do send-cap-hit nasceu disso; este job lia pelo
    // mesmo caminho. Ver lib/lifecycle/freshFetch.ts.
    global: { fetch: freshFetch },
  })

  const now = Date.now()

  // 1) Blackout markers in the last 48h.
  const { data: markers, error: markersError } = await readAll(() => admin
    .from('events')
    .select('created_at')
    .eq('name', 'generation_stage_error')
    // KINEO-OPENAI-HANG-2026-08-05 — was `.eq(reason, 'openai_quota_dead')`, and
    // that single-symptom key made RECOVERY as blind as detection was. The 05/08
    // blackout wrote no quota marker at all (OpenAI never answered; the lambda
    // was killed before any catch could record one), so this cron would have
    // reported `no_blackout_in_window` while two users — one a first-day TAAFT
    // signup — burned 20 minutes on four dead attempts. Any marker in this set
    // means "a provider took generation down"; recovery must not care which one.
    .in('metadata->>reason', BLACKOUT_MARKER_REASONS)
    .gte('created_at', new Date(now - MARKER_LOOKBACK_MS).toISOString())
    .order('created_at', { ascending: true }), { route: '/api/cron/send-blackout-winback', table: 'events' })
  if (markersError) {
    console.error('[blackout-winback] markers query error:', markersError.message)
    return NextResponse.json({ error: markersError.message }, { status: 500 })
  }
  if (!markers || markers.length === 0) {
    return NextResponse.json({ sent: 0, reason: 'no_blackout_in_window' })
  }

  const firstDead = new Date(markers[0].created_at as string).getTime()
  const lastDead = new Date(markers[markers.length - 1].created_at as string).getTime()

  // 2) Recovery check: quiet for 45 min AND a video completed after the last marker.
  if (now - lastDead < RECOVERY_QUIET_MS) {
    return NextResponse.json({ sent: 0, reason: 'blackout_still_active_or_too_fresh' })
  }
  const { count: healthyCount } = await admin
    .from('videos')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'completed')
    .gt('created_at', new Date(lastDead).toISOString())
  if (!healthyCount || healthyCount < 1) {
    return NextResponse.json({ sent: 0, reason: 'no_completed_video_since_blackout' })
  }

  // 3) Victims inside the window.
  //
  // KINEO-WINBACK-WINDOW-TOO-SHORT-2026-08-10 — a janela deixa de ser uma
  // constante e passa a ser MEDIDA: um apagão começa no instante em que o
  // último vídeo saiu com sucesso, não 6 horas antes do primeiro marcador.
  //
  // O comentário do topo deste arquivo já registrava, em 31/07, que "o código
  // do alarme pode ser deployado NO MEIO do apagão" — e a resposta na época
  // foram 6 horas fixas, calibradas naquele incidente (morto às 11:07Z,
  // marcadores só a partir das 15:40Z: 4h33). Em 08–10/08 o mesmo modo de
  // falha voltou numa escala em que 6h não cobria nada: último vídeo bom em
  // 09/08 16:21:08Z, 30 horas de apagão, e o símbolo `creatomate_rejected` só
  // passa a ser escrito no deploy deste conjunto de commits. Com a janela
  // antiga, as pessoas queimadas nas primeiras 24 horas — inclusive os 30
  // cadastros novos que chegaram DURANTE o apagão, vindos de TAAFT e do
  // ChatGPT — sairiam da coorte em silêncio. São exatamente as pessoas mais
  // caras que já entraram aqui.
  //
  // Uma constante calibrada num incidente é uma constante calibrada no
  // PASSADO. O último vídeo bem-sucedido não precisa de calibração: ele é o
  // começo do apagão, por definição, em qualquer escala.
  const preMarkerStart = await resolvePreMarkerStart(admin, firstDead)
  const windowStart = new Date(preMarkerStart).toISOString()
  console.log(
    `[blackout-winback] janela = ${windowStart} → ${new Date(lastDead).toISOString()} ` +
      `(${((lastDead - preMarkerStart) / HOUR_MS).toFixed(1)}h; ` +
      `${((firstDead - preMarkerStart) / HOUR_MS).toFixed(1)}h antes do 1º marcador)`,
  )
  const windowEnd = new Date(lastDead).toISOString()
  const { data: errs, error: errsError } = await readAll(() => admin
    .from('events')
    .select('user_id, metadata')
    .eq('name', 'generation_stage_error')
    .gte('created_at', windowStart)
    .lte('created_at', windowEnd)
    // KINEO-WINBACK-WINDOW-TOO-SHORT-2026-08-10 — `order` EXPLÍCITO, e ele é
    // parte da correção, não enfeite. Sem ORDER BY o PostgREST devolve ordem
    // física (≈ inserção, mais antigos primeiro); com a janela de 6h isso nunca
    // chegava perto do teto de 5.000, mas a janela nova é até 16× maior. Se o
    // teto for atingido sem ordenação, quem cai fora são as vítimas RECENTES —
    // exatamente as que o comportamento antigo pegava. A invariante "a coorte
    // nunca encolhe" só é verdadeira com esta linha.
    .order('created_at', { ascending: false }), { route: '/api/cron/send-blackout-winback', table: 'events' })
  if (errsError) {
    console.error('[blackout-winback] victims query error:', errsError.message)
    return NextResponse.json({ error: errsError.message }, { status: 500 })
  }

  const victimIds = new Set<string>()
  for (const e of (errs ?? []) as Array<{ user_id?: string | null; metadata?: { reason?: string } | null }>) {
    if (!e.user_id) continue
    if (e.metadata?.reason && NON_PROVIDER_REASONS.has(e.metadata.reason)) continue
    victimIds.add(e.user_id)
  }
  if (victimIds.size === 0) {
    return NextResponse.json({ sent: 0, reason: 'no_victims_in_window' })
  }

  // 4) Dedupe: already winbacked in the last 7 days.
  const { data: already } = await readAll(() => admin
    .from('events')
    .select('user_id')
    .eq('name', 'blackout_winback_sent')
    .gte('created_at', new Date(now - DEDUPE_WINDOW_MS).toISOString()), { route: '/api/cron/send-blackout-winback', table: 'events' })
    // Leitura completa pelo readAll; qualquer falha de página aborta o envio.
  for (const a of (already as Array<{ user_id?: string | null }> | null ?? [])) {
    if (a.user_id) victimIds.delete(a.user_id)
  }
  if (victimIds.size === 0) {
    return NextResponse.json({ sent: 0, reason: 'all_victims_already_winbacked' })
  }

  // 5) Profiles (respect opt-out; paid users deliberately INCLUDED).
  //
  // KINEO-WINBACK-WINDOW-TOO-SHORT-2026-08-10 — EM LOTES, e isto é consequência
  // direta da janela maior. `.in('id', [...])` vira query string num GET: cada
  // UUID custa ~38 bytes, então perto de ~400 vítimas a URL passa de 16 KB, o
  // gateway responde 414 e a rota inteira sai por 500 com ZERO e-mails — em
  // toda execução, enquanto os marcadores estiverem na janela de 48h. A
  // correção de uma consulta teria virado um apagão de recuperação.
  const victimList = Array.from(victimIds)
  const PROFILE_CHUNK = 200
  const profiles: Array<{ id: string; email?: string | null }> = []
  for (let i = 0; i < victimList.length; i += PROFILE_CHUNK) {
    const chunk = victimList.slice(i, i + PROFILE_CHUNK)
    const { data, error: profilesError } = await readAll(() => admin
      .from('profiles')
      .select('id, email')
      .in('id', chunk)
      .eq('email_opted_out', false), { route: '/api/cron/send-blackout-winback', table: 'profiles' })
    if (profilesError) {
      console.error('[blackout-winback] profiles query error:', profilesError.message)
      return NextResponse.json({ error: profilesError.message }, { status: 500 })
    }
    profiles.push(...((data ?? []) as Array<{ id: string; email?: string | null }>))
  }

  const blockedUsers = await readBlockedUserIds(admin, profiles.map(p => p.id))
  let sent = 0
  let skipped = 0
  for (const p of profiles) {
    if (sent >= MAX_PER_RUN) break
    if (blockedUsers.has(p.id)) {
      skipped++
      continue
    }
    const email = p.email?.trim()
    if (!email || isTestEmail(email)) {
      skipped++
      continue
    }
    const { text, html } = buildEmail(p.id)
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: FROM_EMAIL,
          to: [email],
          reply_to: 'support@usekineo.com',
          subject: 'That failed video was our fault — fixed, and your credits are untouched',
          text,
          html,
          headers: unsubscribeHeaders(p.id),
        }),
      })
      if (res.ok) {
        sent++
        await admin.from('events').insert({
          user_id: p.id,
          name: 'blackout_winback_sent',
          metadata: { email: email.toLowerCase(), window_start: windowStart, window_end: windowEnd },
        })
        console.log(`[blackout-winback] sent to ${email}`)
      } else {
        console.error(`[blackout-winback] resend failed for ${email}:`, await res.text())
        // not marked — retried next run
      }
    } catch (err) {
      console.error(`[blackout-winback] error for ${email}:`, err)
    }
  }

  return NextResponse.json({
    sent,
    skipped,
    victims_in_window: victimIds.size,
    window_start: windowStart,
    window_end: windowEnd,
  })
}
