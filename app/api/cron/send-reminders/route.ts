import { readAll } from '@/lib/supabase/readAll'
import { rateLimitWaitMs, sleep } from '@/lib/rateLimit'
import { NextRequest, NextResponse } from 'next/server'
// KINEO-BUGHUNT-FILA-2026-08-08 — `@/lib/supabase/server` (cliente de cookie)
// NÃO é importado aqui de propósito: um cron não tem sessão, e sob RLS o
// cliente anônimo lê 0 linhas de `profiles`. Ver o bloco da coorte.
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { freshFetch } from '@/lib/lifecycle/freshFetch'
import { emailFooterHtml, emailFooterText, unsubscribeHeaders } from '@/lib/emailSuppression'
import { loadLifecycleSuppression } from '@/lib/lifecycle/suppression'
import { getFreeTierOffer, ofertaNaRegra, swapFreeTierCopy as ft, TRIAL_FIRST_FILM_PHRASE } from '@/lib/freeTierOffer'
import { regrasParaTexto } from '@/lib/credits/regraDaConta2701' // KINEO-CREDITO-VITRINE-2612
// ⚠️ KINEO-PRICING-V6-2026-08-19 — a linha de preço deste lembrete era
// "Starter $9.90/mo, then $9.90/mo · Creator $9.90 first month, then
// $24.90/mo". Além dos quatro valores mortos, o "$9.90/mo, then $9.90/mo" do
// Starter é literalmente a mesma quantia escrita duas vezes com um "then" no
// meio — sobra de uma edição anterior que ninguém reviu porque estava dentro
// de uma string HTML de 40 linhas. Agora é uma frase só, derivada.
import { TIER_PRICES, formatCheckoutMoney } from '@/lib/checkoutPricing'
import { samePriceEveryMonth } from '@/lib/billing/monthlyFirstMonthOffer'

const STARTER_PRICE = formatCheckoutMoney('usd', TIER_PRICES.starter.usd)
const CREATOR_PRICE = formatCheckoutMoney('usd', TIER_PRICES.basic.usd)

// [KINEO-TRIAL-SWAP-2026-08-07] — oferta do free tier (flag OFF = atual).
const OFFER = getFreeTierOffer()

// Cron route: fires daily via Vercel Cron (see vercel.json).
// Finds users who signed up 20–28 hours ago and have no paid plan,
// then sends a single reminder email nudging them to use their free Fast access.
//
// Idempotency: we track sent reminders in a `reminder_sent_at` column
// on profiles. If the column is null AND the user hasn't subscribed, we
// send once. Subsequent cron runs skip them.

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
// KINEO-REBASE-2026-07-10 — 30 → 300 (Vercel Pro): this daily cron now also
// triggers the abandon-recovery batch (paced ~700ms/send), which can take
// ~60s on top of the reminder loop.
export const maxDuration = 300

// KINEO-REFUND-CRON-2026-07-27 — o refund sweep NÃO mora mais aqui.
// `sweepStuckRenderDebits()` + `sweepStaleAnimateClaims()` viajavam de carona
// nesta rota só para economizar uma entrada de cron no plano Hobby. A conta é
// Pro (confirmado pelo fundador em 27/07/2026), então eles ganharam rota e
// agendamento próprios: app/api/cron/refund-sweep. Devolver crédito a quem
// pagou por um render que falhou não pode depender de um cron de e-mail
// continuar existindo. NÃO traga as duas chamadas de volta para cá.

const RESEND_API_KEY = process.env.RESEND_API_KEY ?? ''
const LIFECYCLE_EMAILS_ENABLED = process.env.KINEO_LIFECYCLE_EMAILS_ENABLED === 'true'
const FROM_EMAIL = process.env.FROM_EMAIL ?? 'Kineo <support@usekineo.com>'
const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://usekineo.com'

// Guard: only Vercel Cron or the internal secret can call this route.
// KINEO-CRON-FAILCLOSED-2026-07-27 — era `if (!cronSecret) return true`. Um
// endpoint que dispara e-mail para a base inteira não pode ficar público só
// porque uma env sumiu. CRON_SECRET está setada em produção (confirmado pelo
// fundador em 27/07/2026), então isto é blindagem, não conserto de incidente.
// Padrão de referência: app/api/cron/autopilot-generate/route.ts:78.
function isAuthorized(req: NextRequest): boolean {
  const cronSecret = process.env.CRON_SECRET
  if (!cronSecret) return false
  const auth = req.headers.get('authorization')
  return auth === `Bearer ${cronSecret}`
}

export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // Todo o outbound abaixo está pausado por padrão porque se sobrepõe aos
  // outros jobs de recuperação. Retomar exige opt-in explícito depois do
  // "Lote 1 measurement gate".
  //
  // Este portão agora é a PRIMEIRA coisa depois da autenticação. Antes dele
  // rodava o refund sweep, que mudou para app/api/cron/refund-sweep — nada
  // mais nesta rota é independente de e-mail, então nada mais precisa rodar
  // antes do return.
  if (!LIFECYCLE_EMAILS_ENABLED) {
    return NextResponse.json({ paused: true, sent: 0, reason: 'lifecycle_email_gate' })
  }

  // KINEO-REBASE-2026-07-10 — ROBÔ DE ABANDONO NA ROTINA. Piggybacked on this
  // existing daily cron (NOT a new vercel.json entry): one server-to-server
  // call to /api/admin/send-abandon-recovery with the CRON_SECRET bearer
  // (the route accepts it alongside the admin cookie). The endpoint is
  // idempotent by design — profiles.abandon_emailed is flagged on successful
  // send only — so the daily run only ever emails NEW checkout-abandoners.
  // limit=60 keeps the paced batch (~700ms/send) well inside maxDuration and
  // under Resend's daily cap alongside the other lifecycle emails.
  try {
    const cronSecret = process.env.CRON_SECRET
    if (cronSecret) {
      const res = await fetch(
        `${APP_URL}/api/admin/send-abandon-recovery?confirm=SEND&limit=60`,
        { headers: { authorization: `Bearer ${cronSecret}` }, cache: 'no-store' },
      )
      const body = await res.json().catch(() => null)
      console.log('[send-reminders] abandon-recovery daily batch:', res.status, { sent: body?.sent, failed: body?.failed })
    } else {
      console.warn('[send-reminders] CRON_SECRET not set — abandon-recovery batch skipped')
    }
  } catch {
    console.error('[send-reminders] abandon-recovery call failed')
  }

  // KINEO-FREE-UPSELL-2026-07-23 — same daily server-to-server hop for the
  // free-trier upsell: users who USED the free generator but never paid AND
  // never clicked checkout (so abandon-recovery never reaches them). Idempotent
  // via profiles.free_upsell_emailed, so only NEW qualifying users are emailed.
  try {
    const cronSecret = process.env.CRON_SECRET
    if (cronSecret) {
      const res = await fetch(
        `${APP_URL}/api/admin/send-free-upsell?confirm=SEND&limit=40`,
        { headers: { authorization: `Bearer ${cronSecret}` }, cache: 'no-store' },
      )
      const body = await res.json().catch(() => null)
      console.log('[send-reminders] free-upsell daily batch:', res.status, { sent: body?.sent, failed: body?.failed })
    } else {
      console.warn('[send-reminders] CRON_SECRET not set — free-upsell batch skipped')
    }
  } catch {
    console.error('[send-reminders] free-upsell call failed')
  }

  if (!RESEND_API_KEY) {
    console.error('[send-reminders] RESEND_API_KEY not set')
    return NextResponse.json({ error: 'Email service not configured' }, { status: 500 })
  }

  // KINEO-LIFECYCLE-SUPPRESSION-2026-07-27 — a trava cruzada precisa de service
  // role (esta rota lê a coorte pelo cliente de cookie, que não enxerga linha de
  // outro usuário). Sem as duas envs a trava não roda, e enviar sem trava é
  // exatamente o que este trabalho existe para impedir: aborta antes de qualquer
  // envio, igual às outras três rotas de e-mail.
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!supabaseUrl || !serviceKey) {
    console.error('[send-reminders] Supabase service env missing — refusing to send without cross-suppression')
    return NextResponse.json({ error: 'Supabase service env missing' }, { status: 500 })
  }

  // ⚠️ KINEO-BUGHUNT-FILA-2026-08-08 — ERA `createClient()`, O CLIENTE ANÔNIMO.
  //
  // Este cron roda SEM sessão: a chamada vem do agendador da Vercel com o
  // `Bearer CRON_SECRET`, nunca com o cookie de um usuário. O cliente de
  // `@/lib/supabase/server` lê o cookie, não acha nenhum, e emite a requisição
  // como `anon` — que sob RLS não enxerga a linha de NINGUÉM em `profiles`.
  // A coorte abaixo, portanto, voltava SEMPRE vazia: 0 candidatos, 0 envios,
  // 200 OK, nenhum erro em lugar nenhum. A prova está no banco: `reminder_sent_at`
  // é NULL nas 973 linhas de `profiles`, desde sempre.
  //
  // O mesmo cliente também fazia o UPDATE de `reminder_sent_at` (fim do laço) —
  // que pelo mesmo motivo nunca escreveria linha alguma. Se por acaso a leitura
  // um dia voltasse a funcionar sem a escrita, o resultado seria PIOR que o
  // silêncio de hoje: o mesmo e-mail saindo todo dia para a mesma pessoa,
  // porque a marca de idempotência nunca gruda. Por isso os dois passam a usar
  // o MESMO cliente de service_role.
  //
  // O comentário do bloco de supressão logo acima já dizia, desde 27/07, que
  // "esta rota lê a coorte pelo cliente de cookie, que não enxerga linha de
  // outro usuário" — o diagnóstico estava escrito no arquivo; faltou aplicá-lo
  // à coorte, não só à trava.
  //
  // HOJE ISTO ESTÁ MASCARADO pelo portão `KINEO_LIFECYCLE_EMAILS_ENABLED`, que
  // retorna lá em cima. Com a flag OFF nada abaixo desta linha executa, então o
  // comportamento em produção é, comprovadamente, idêntico. A correção entra
  // ANTES de alguém ligar a flag justamente para o dia em que ligarem não ser
  // o dia de descobrir o defeito.
  //
  // As envs já foram validadas acima (o bloco da supressão aborta sem elas), e
  // `freshFetch` entra pelo mesmo motivo do cliente de supressão: leitura de
  // cron nunca vem de cache (KINEO-LIFECYCLE-FRESH-READ-2026-08-05).
  const supabase = createAdminClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
    global: { fetch: freshFetch },
  })

  // Find users who signed up 20–28 hours ago, have no paid plan, and
  // haven't received a reminder yet.
  const now = new Date()
  const from = new Date(now.getTime() - 28 * 60 * 60 * 1000).toISOString()
  const to = new Date(now.getTime() - 20 * 60 * 60 * 1000).toISOString()

  const { data: users, error } = await readAll(() => supabase
    .from('profiles')
    // KINEO-AUTOPILOT-299-2026-07-26 — era `full_name`, coluna que NÃO EXISTE
    // em public.profiles (a coluna se chama `name`). O select inteiro estourava
    // 42703 e a rota devolvia 500 em TODA execução desde 2026-06-16: nenhum
    // email de ativação D+1 saiu em mais de um mês. Conferido em
    // information_schema.columns, não deduzido.
    .select('id, email, name, plan, reminder_sent_at')
    .gte('created_at', from)
    .lte('created_at', to)
    .is('reminder_sent_at', null)
    .in('plan', ['free', null])
    // KINEO-UNSUBSCRIBE-2026-07-26 — quem pediu para sair NUNCA entra em coorte.
    .eq('email_opted_out', false), { route: '/api/cron/send-reminders', table: 'profiles' })

  if (error) {
    console.error('[send-reminders] DB query error:', error.message)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  const candidates = users ?? []

  // KINEO-LIFECYCLE-SUPPRESSION-2026-07-27 — trava cruzada: no máximo UM e-mail
  // de ciclo de vida por usuário por 24h, somando os 4 jobs. Sem isto, quem se
  // encaixa em vários critérios recebe até 4 e-mails no mesmo dia. Falha
  // FECHADA (ver lib/lifecycle/suppression.ts).
  // KINEO-BUGHUNT-FILA-2026-08-08 — era um SEGUNDO cliente de service_role,
  // criado aqui com exatamente as mesmas opções do de cima (incl. o `freshFetch`
  // do KINEO-LIFECYCLE-FRESH-READ-2026-08-05: leitura de cron nunca vem de
  // cache — o reenvio triplo do send-cap-hit nasceu disso). Agora que a coorte
  // também é lida com service_role, os dois são o MESMO cliente: uma rota de
  // e-mail com duas conexões ao mesmo banco é a forma mais fácil de, um dia,
  // alguém consertar uma e esquecer a outra.
  const suppression = await loadLifecycleSuppression(
    supabase,
    candidates.map((u) => u.id as string),
  )
  const naoSuprimidos = candidates.filter((u) => !suppression.isSuppressed(u.id as string))

  // KINEO-CONVERSAO-A-0112 [dono 01/12 ~19:28 "A: conversão primeiro"] — a carta diz "haven't made your first film yet" e
  // ninguém conferia. Medido 01/12 (só SELECT): 130 envios em 30 dias, 2 para quem já tinha filme pronto (35 na história).
  // A régua é a da carta de região (app/api/admin/send-region-first-film): qualquer linha em `videos` com status ≠ 'failed'
  // (pronto ou em produção) = já fez. Falha FECHADA: sem prova de que a pessoa não fez filme, a frase não sai para ninguém.
  const jaFez = new Set<string>()
  if (naoSuprimidos.length > 0) {
    try {
      // readAll lança no erro (não devolve `error`): o catch é a falha fechada.
      const { data: feitos } = await readAll(() => supabase
        .from('videos')
        .select('user_id')
        .in('user_id', naoSuprimidos.map((u) => u.id as string))
        .neq('status', 'failed'), { route: '/api/cron/send-reminders', table: 'videos' })
      if (!Array.isArray(feitos)) throw new Error('videos lookup returned no rows array')
      for (const v of feitos) if (v?.user_id) jaFez.add(String(v.user_id))
    } catch (e) {
      console.error('[send-reminders] videos lookup failed — refusing to send "first film" copy:', e instanceof Error ? e.message : String(e))
      return NextResponse.json({ error: 'videos lookup failed; no email sent' }, { status: 500 })
    }
  }
  const targets = naoSuprimidos.filter((u) => !jaFez.has(u.id as string))

  console.log(
    `[send-reminders] ${targets.length} users to remind (${suppression.suppressedCount} suprimido(s) por e-mail recente, ${jaFez.size} já fizeram vídeo)`,
  )

  let sent = 0
  let failed = 0
  const lerRegra = await regrasParaTexto(supabase, targets.map((u) => u.id as string)) // KINEO-CREDITO-VITRINE-2612

  // Um único ritmo por lote, inclusive depois de uma recusa ou de um erro de rede.
  let proximoEnvio = 0
  async function enviar(pedido: RequestInit) {
    await sleep(proximoEnvio - Date.now())
    proximoEnvio = Date.now() + 125 // no máximo oito inícios por segundo
    return fetch('https://api.resend.com/emails', pedido)
  }

  for (const user of targets) {
    if (!user.email) continue
    const OFFER = ofertaNaRegra(getFreeTierOffer(), lerRegra(user.id as string, 'filme')) // KINEO-CREDITO-VITRINE-2612 — o crédito que esta conta recebeu; sem ler, o menor

    const name = user.name?.split(' ')[0] || null
    const greeting = name ? `Hey ${name},` : 'Hey Creator,'
    const activationUrl = `${APP_URL}/generate?utm_source=lifecycle&utm_medium=email&utm_campaign=d1_activation`

    const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${ft(OFFER, 'Your free Fast previews are waiting', 'Your Creator trial is waiting')} — Kineo</title>
</head>
<body style="margin:0;padding:0;background:#000000;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#000000;padding:40px 20px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
          <tr>
            <td align="center" style="padding-bottom:28px;">
              <span style="font-size:20px;font-weight:900;color:#f5f5f7;">Kineo</span>
            </td>
          </tr>
          <tr>
            <td style="background:#161618;border:1px solid rgba(255,255,255,0.07);border-radius:20px;padding:40px 36px;">
              <p style="color:#e2e8f0;font-size:18px;font-weight:700;margin:0 0 6px;">${greeting}</p>
              <p style="color:#94a3b8;font-size:15px;margin:0 0 24px;line-height:1.6;">You created your account yesterday but haven't made your first film yet.</p>

              <div style="background:rgba(41,151,255,0.08);border:1px solid rgba(41,151,255,0.3);border-radius:14px;padding:20px 24px;margin-bottom:28px;text-align:center;">
                <p style="color:#2997ff;font-size:12px;font-weight:800;letter-spacing:0.1em;text-transform:uppercase;margin:0 0 6px;">⏰ YOUR FAST ACCESS IS READY</p>
                <p style="color:#f1f5f9;font-size:24px;font-weight:900;margin:0 0 4px;">${ft(OFFER, 'Up to 3 Fast videos every 24h.', OFFER.copy.chip)}</p>
                <p style="color:#64748b;font-size:13px;margin:0;">${ft(OFFER, 'No card. Free videos include a Kineo watermark.', `Trial credits are ${TRIAL_FIRST_FILM_PHRASE} — films come out watermarked until you upgrade.`)}</p>
              </div>

              <p style="color:#94a3b8;font-size:14px;margin:0 0 24px;line-height:1.7;">
                In 3 days you could post your first 5 Shorts — AI writes the script, records the voiceover, adds captions, and assembles the video. You just download and post.
              </p>

              <table cellpadding="0" cellspacing="0" style="width:100%;margin-bottom:12px;">
                <tr>
                  <td align="center">
                    <a href="${activationUrl}" style="display:inline-block;background:#2997ff;color:#ffffff;font-size:17px;font-weight:900;text-decoration:none;padding:18px 48px;border-radius:14px;letter-spacing:0.01em;box-shadow:0 6px 28px rgba(41,151,255,0.4);">
                      Make My First Fast Video →
                    </a>
                  </td>
                </tr>
              </table>
              <p style="text-align:center;color:#475569;font-size:12px;margin:0 0 24px;">Starter ${STARTER_PRICE}/mo · Creator ${CREATOR_PRICE}/mo · ${samePriceEveryMonth(Date.now()) ? 'same price every month, ' : ''}worldwide</p>

              <div style="border-top:1px solid rgba(255,255,255,0.06);padding-top:18px;">
                <p style="color:#475569;font-size:12px;margin:0;text-align:center;line-height:1.6;">
                  Questions? Just reply to this email.<br />
                  <a href="${APP_URL}" style="color:#2997ff;text-decoration:none;">usekineo.com</a>
                </p>
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
  <!-- KINEO-UNSUBSCRIBE-2026-07-26 — variante 'dark': este email é o único do
       repo com documento completo e fundo preto, o rodapé claro ficaria
       ilegível aqui. -->
  ${emailFooterHtml(user.id, 'dark')}
</body>
</html>`

    try {
      const pedido: RequestInit = {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: FROM_EMAIL,
          to: [user.email],
          subject: ft(OFFER, 'Your free Fast previews are waiting', 'Your Creator trial is waiting'),
          html,
          text: `${greeting}\n\nYou signed up for Kineo but haven't made your first film yet.\n\n${ft(OFFER, 'Create, watch, download and share up to 3 watermarked Fast videos every 24 hours — no card.', OFFER.copy.headline)}\n\nStart here: ${activationUrl}\n\n— The Kineo Team${emailFooterText(user.id)}`,
          headers: unsubscribeHeaders(user.id),
        }),
      }
      let res = await enviar(pedido)
      if (res.status === 429) {
        const espera = rateLimitWaitMs({ retries: 1, maxWaitMs: 5000, backoffMs: [1000] }, 1, res.headers?.get('retry-after') ?? null)
        await sleep(Math.max(1000, espera))
        res = await enviar(pedido)
      }

      if (res.ok) {
        // Mark the user so we don't send a second reminder.
        await supabase
          .from('profiles')
          .update({ reminder_sent_at: new Date().toISOString() })
          .eq('id', user.id)
        sent++
        console.log(`[send-reminders] sent to ${user.id}`)
      } else {
        failed++
        console.error(`[send-reminders] resend failed for ${user.id}:`, res.status)
      }
    } catch {
      failed++
      console.error(`[send-reminders] error for ${user.id}`)
    }
  }

  return NextResponse.json({
    sent,
    failed,
    total: targets.length,
    candidates: candidates.length,
    suppressed_recent_lifecycle: suppression.suppressedCount,
    suppression_degraded: suppression.degraded,
  })
}
