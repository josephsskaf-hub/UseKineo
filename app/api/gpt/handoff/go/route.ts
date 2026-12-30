import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { writeServerEvent } from '@/lib/serverEvents'
import { normalizeInternalRedirect } from '@/lib/authRedirect'
import {
  GO_PATH_PREFIX,
  HANDOFF_UTM_SOURCE,
  STUDIO_PATH,
  buildStudioDestination,
  isHandoffToken,
} from '@/lib/gptHandoff'
import { handoffPreview } from '@/lib/gptHandoffPreview'
import { findHandoff, markHandoffClicked } from '@/lib/gptHandoffStore'
// KINEO-ENTRADA-SEEDANCE15-2026-09-29 (E2b, B2) — conta com saldo de trial que não paga a duração pedida abre no filme
// de 15 s do Seedance (a mesma régua da entrada: lib/growth/entradaSeedance15.ts; custo da mesma função que cobra).
import { seedance15sVisible } from '@/lib/engineLaunchAccess'
import { creditCostForDuration } from '@/lib/credits/engineCost'
import { regraParaMostrar } from '@/lib/credits/regraDaConta2701' // KINEO-CREDITO-POR-SEGUNDO-2612
import { SEEDANCE_SHORT_SECONDS } from '@/lib/durationByEngine'
import { roteiroCabeNoFilmeCurto } from '@/lib/growth/entradaSeedance15'
import { isTrialActive } from '@/lib/reverseTrial'
import { chatgptSignupDoorEnabled } from '@/lib/mcp/chatgptSignupDoor'

// POST records the new editor passage. GET supports buttons on previously served pages.
export const dynamic = 'force-dynamic'
// KINEO-DATA-CACHE-2026-09-02 (#17): rota SÓ-GET nasce com o Data Cache do
// Next ligado e serviria a MESMA resposta para todo mundo.
export const fetchCache = 'force-no-store'
export const runtime = 'nodejs'

const FALLBACK = `/studio?utm_source=${HANDOFF_UTM_SOURCE}`

// Sent on navigation, not on server render. No script or account supplied by the client.
export async function POST(req: NextRequest) {
  const type = req.headers.get('content-type') ?? ''
  const form = /^multipart\/form-data\s*;/i.test(type)
  if (handoffPreview(req.headers) || req.headers.get('sec-fetch-site') === 'cross-site' ||
    (!form && type !== 'application/json')) return new Response(null, { status: 400 })
  // HTML-only submission. A 307 passes the original form to the home handler
  // without putting the script in a URL or consuming the request body here.
  const body = form
    ? { token: req.nextUrl.searchParams.get('token'), automatic: false }
    : await req.json().catch(() => null)
  if (!isHandoffToken(body?.token) || typeof body.automatic !== 'boolean') return new Response(null, { status: 400 })
  const found = await findHandoff(body.token).catch(() => null)
  if (found?.status !== 'ok' || found.expired) {
    if (form) return NextResponse.redirect(new URL(GO_PATH_PREFIX + body.token, req.nextUrl.origin), 303)
    return new Response(null, { status: 404 })
  }
  const row = found.row
  let userId: string | null = null
  try { userId = (await createClient().auth.getUser()).data.user?.id ?? null } catch { /* visitor */ }
  const sessionId = cookies().get('kineo_event_session_id')?.value ?? null
  const metadata = {
    token: row.token, channel: row.channel, automatic: body.automatic, signed_in: Boolean(userId), bot: false,
    engine_hint: row.engine_hint, duration_sec: row.duration_sec, aspect: row.aspect,
    fit: row.fit, words: row.words, language: row.language, click_count: (row.click_count ?? 0) + 1,
  }
  await Promise.allSettled([
    markHandoffClicked(row, userId),
    writeServerEvent({ name: 'gpt_landing_clicked', userId, path: '/api/gpt/handoff/go', sessionId, metadata }),
    ...(body.automatic ? [writeServerEvent({ name: 'gpt_landing_auto_forwarded', userId, path: '/go/[token]', sessionId, metadata })] : []),
  ])
  if (form) return NextResponse.redirect(new URL('/create/film', req.nextUrl.origin), 307)
  return new Response(null, { status: 204 })
}

export async function GET(req: NextRequest) {
  const origem = req.nextUrl.origin

  // ── 1. O token identifica o roteiro salvo.
  const token = req.nextUrl.searchParams.get('token')
  if (!isHandoffToken(token)) {
    return NextResponse.redirect(`${origem}${FALLBACK}`, 302)
  }

  // ── 2. A linha. Sem linha ou vencida → a página explica ("link expirou").
  const found = await findHandoff(token).catch(() => ({ status: 'unavailable' as const }))
  if (found.status !== 'ok' || found.expired) {
    return NextResponse.redirect(`${origem}${GO_PATH_PREFIX}${token}`, 302)
  }
  const row = found.row

  // ── 3. Quem é (se houver sessão neste navegador). Falha = deslogado.
  let userId: string | null = null
  // KINEO-ENTRADA-SEEDANCE15-2026-09-29 — a entrada curta só é decidida com sessão, conta com a entrada nova ligada
  // (seedance15sVisible), trial ativo ou conta paga, e saldo que paga o 15 s mas NÃO a duração pedida. Falha de leitura
  // = destino de sempre (nunca inventa um filme curto para quem pode pagar o que pediu).
  let entradaCurta: { shortSeconds: number; fitsShort: boolean } | null = null
  try {
    const supabase = createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    userId = user?.id ?? null
    if (user && row.channel !== 'chatgpt_plugin' && seedance15sVisible(user.email)) {
      const { data: prof } = await supabase
        .from('profiles')
        .select('video_credits, has_paid, trial_status, trial_ends_at, trial_credits_used, trial_credits_granted')
        .eq('id', user.id)
        .maybeSingle()
      const saldo = typeof prof?.video_credits === 'number' ? prof.video_credits : null
      const podeSeedance = prof ? prof.has_paid === true || isTrialActive(prof) : false
      const regra = await regraParaMostrar(supabase, user.id) // KINEO-CREDITO-POR-SEGUNDO-2612
      const pedido = creditCostForDuration('cinematic_ai', true, Number(row.duration_sec) || 60, regra)
      const curto = creditCostForDuration('cinematic_ai', true, SEEDANCE_SHORT_SECONDS, regra)
      if (saldo !== null && podeSeedance && saldo < pedido && saldo >= curto) {
        // [TRAVA 8.2 — "vai conserta" do fundador, 29/09] KINEO-PONTAS-15S-IDIOMA-2026-09-29 — o teto na língua que o link leva ao
        // Studio (os 2 primeiros caracteres, como buildStudioDestination), a mesma que a guarda do cinematic vai medir.
        entradaCurta = { shortSeconds: SEEDANCE_SHORT_SECONDS, fitsShort: roteiroCabeNoFilmeCurto(row.script, SEEDANCE_SHORT_SECONDS, String(row.language ?? '').slice(0, 2).toLowerCase()) }
      }
    }
  } catch {
    entradaCurta = null
  }

  // ── 4. O degrau: o clique.
  const bot = handoffPreview(req.headers)
  const wantsSignup = !bot && req.nextUrl.searchParams.get('account') === 'signup' && chatgptSignupDoorEnabled(row.channel)
  try {
    if (!bot) await markHandoffClicked(row, userId)
  } catch {
    // contador é enfeite; o caminho do cliente não é.
  }
  try {
    const sessionId = cookies().get('kineo_event_session_id')?.value ?? null
    const passage = writeServerEvent({
      name: 'gpt_landing_clicked',
      userId,
      path: '/api/gpt/handoff/go',
      sessionId,
      metadata: {
        // O TOKEN E A CHAVE DO FUNIL. Sem ele os degraus "pouso visto" e
        // "clique" nao se ligam ao handoff que os originou, e o SQL do funil
        // marca ZERO ETERNO com qualquer volume de trafego real — falso zero,
        // que e pior que numero ausente porque parece medicao.
        token: row.token,
        signed_in: Boolean(userId),
        bot,
        engine_hint: row.engine_hint,
        duration_sec: row.duration_sec,
        fit: row.fit,
        words: row.words,
        language: row.language,
        click_count: (row.click_count ?? 0) + 1,
      },
    })
    const purpose = `${req.headers.get('sec-purpose') ?? ''} ${req.headers.get('purpose') ?? ''}`
    if (wantsSignup && !userId && process.env.KINEO_CHATGPT_HANDOFF_SIGNUP_EVENTS_ENABLED === 'true' && !/prefetch|prerender/i.test(purpose)) {
      await Promise.all([passage, writeServerEvent({
        name: 'gpt_landing_signup_selected',
        path: '/api/gpt/handoff/go',
        sessionId,
        metadata: {
          token: row.token,
          channel: row.channel,
          browser_user_activation: req.headers.get('sec-fetch-user') === '?1' ? 'reported' : 'unknown',
        },
      })])
    } else {
      await passage
    }
  } catch {
    // idem
  }

  // ── 5. A porta certa.
  let destino = STUDIO_PATH
  try {
    destino = normalizeInternalRedirect(buildStudioDestination(row, entradaCurta)) ?? STUDIO_PATH
  } catch {
    destino = STUDIO_PATH
  }
  let authPath = '/signup'
  try {
    const hasPriorSession = cookies()
      .getAll()
      .some((c) => c.name.startsWith('sb-') && c.name.includes('auth-token') && !c.name.endsWith('code-verifier')) // KINEO-COOKIE-VERIFICADOR-1511
    authPath = hasPriorSession ? '/login' : '/signup'
  } catch {
    authPath = '/signup'
  }
  if (row.channel === 'chatgpt_plugin') {
    authPath = wantsSignup ? '/signup' : '/login'
  }
  const url = userId
    ? `${origem}${destino}`
    : `${origem}${authPath}?redirect=${encodeURIComponent(`${GO_PATH_PREFIX}${token}`)}${row.channel === 'chatgpt_plugin' ? '&source=chatgpt_plugin' : ''}`
  return NextResponse.redirect(url, 302)
}
