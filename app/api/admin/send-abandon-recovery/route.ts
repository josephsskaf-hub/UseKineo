import { freshFetch } from '@/lib/lifecycle/freshFetch'
import { checkoutReminderAuthority } from '@/lib/lifecycle/checkoutReminderCutover2611'
import { CHECKOUT_REMINDER_24H_ENABLED } from '@/lib/lifecycle/checkoutReminder2611'
import { readAll } from '@/lib/supabase/readAll'
// Cart-abandonment recovery blast (admin-only) — idempotent + batched.
//
// KINEO-ABANDON-RECOVERY-2026-07-08 — email everyone who clicked a checkout
// button (*_checkout_clicked event) but never paid, offering 20% off any plan
// with code KINEO20 (auto-applied via the link). Attacks the #1 leak: abandonment
// at the decision moment. Idempotent via profiles.abandon_emailed; only flags on a
// successful send; paces sends under Resend's free 100/day cap.
//
// MODES (admin- or cron-gated, GET):
//   (no params)            → DRY RUN: who would receive it (count + sample).
//   ?confirm=SEND&limit=N  → send to the next N unflagged recipients (default 90),
//                            pacing each send, marking the flag on success.
//
// KINEO-REBASE-2026-07-10 — ROBÔ NA ROTINA: besides the admin cookie, the
// route now accepts `Authorization: Bearer ${CRON_SECRET}` so the daily
// send-reminders cron (10:00 UTC, vercel.json) can call it server-to-server
// every day. Idempotency is already built in (profiles.abandon_emailed,
// flagged on SUCCESSFUL send only), so a daily call only ever emails NEW
// abandoners — nobody gets the offer twice.
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { emailFooterHtml, unsubscribeHeaders } from '@/lib/emailSuppression'
import { loadLifecycleSuppression } from '@/lib/lifecycle/suppression'
// ⚠️ KINEO-PRICING-V6-2026-08-19 — ESTE E-MAIL VENDIA UM PREÇO QUE NÃO EXISTE.
// O assunto era "First month $4.90" e o corpo prometia "half price … renews at
// $9.90/mo" mais "Creator (150 credits + 1 Hollywood film/month) also half
// off". Quatro afirmações, quatro falsas: o 1º mês com desconto morreu em
// 17/08, o Starter é $7, o Creator concede 90 créditos (não 150) e um filme
// Hollywood custa 150 — não cabe no plano de jeito nenhum.
// Um e-mail é pior que uma landing nesse aspecto: fica na caixa de entrada
// com data, e a pessoa volta nele DEPOIS de ver a fatura. Todo número aqui
// passa a sair da tabela que a Stripe cobra.
import { TIER_PRICES, formatCheckoutMoney } from '@/lib/checkoutPricing'
import { TIER_CREDITS, videosPerMonth } from '@/lib/credits/vitrine2701' // KINEO-CREDITO-VITRINE-2612 — a carta fala do plano que a pessoa levaria agora
import { PAID_PLANS } from '../_shared/mrr'

const STARTER_PRICE = formatCheckoutMoney('usd', TIER_PRICES.starter.usd)
const CREATOR_PRICE = formatCheckoutMoney('usd', TIER_PRICES.basic.usd)
const CREATOR_AI_FILMS = videosPerMonth('basic', 'cinematic_ai') // KINEO-CREDITO-VITRINE-2612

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

const ADMIN_EMAILS = new Set([
  'josephsskaf@gmail.com',
  'josephskaf@hotmail.com',
])

// hello@ = prospecção/resgate de leads (support@ is reserved for support).
const FROM_EMAIL = 'Joseph at Kineo <hello@usekineo.com>'
const REPLY_TO = 'support@usekineo.com'
// KINEO-INTRO-MONTH-2026-07-13 — oferta trocada: 20% off (KINEO20) → 1º mês
// do Starter por $4.90. Desconto mais fundo (50% vs 20%) E recorrente por
// design: quem resgata vira assinatura, não cupom avulso.
// KINEO-PRICING-V6-2026-08-19 — o assunto era "First month $4.90". Sem intro,
// o argumento de resgate deixa de ser desconto e passa a ser o PREÇO, que
// caiu de verdade ($9.90 → $7). É um argumento melhor e, ao contrário do
// outro, é verdadeiro.
const SUBJECT = `Still thinking it over? Kineo starts at ${STARTER_PRICE}/mo`

// The checkout-click events fired across pricing, homepage, and the watermark moment.
const CHECKOUT_EVENTS = [
  'starter_checkout_clicked',
  'basic_checkout_clicked',
  'pro_checkout_clicked',
  'starter_pack_checkout_clicked',
  // AQUISICAO T1 (14/08) — os nomes NOVOS do funil de checkout (medidos no
  // banco em 12-14/08: checkout_started 3-4/dia, checkout_cta_clicked,
  // inline_pricing_checkout_clicked) nao estavam na lista: o blast diario de
  // recuperacao estava CEGO para todo abandono recente. Com eles aqui, o cron
  // de 10:00 UTC passa a pegar todos os abandonos, para sempre.
  'checkout_started',
  'checkout_cta_clicked',
  'inline_pricing_checkout_clicked',
  'checkout_attempted',
]

// Ramon already bought — never email him a recovery offer.
const RAMON = 'ramonwilliamson@gmail.com'

// Disposable / throwaway inbox domains — sending to these hurts sender reputation.
const DISPOSABLE_DOMAINS = new Set([
  'yopmail.com', 'gmeenramy.com', 'kinws.com', 'doefy.com', 'x-box.in',
  'mailinator.com', 'guerrillamail.com', 'sharklasers.com', 'tempmail.com',
  '10minutemail.com', 'trashmail.com', 'getnada.com', 'dispostable.com',
  'maildrop.cc', 'mohmal.com', 'temp-mail.org', 'fakeinbox.com',
])

function isInternal(email: string): boolean {
  if (email === RAMON) return true
  if (ADMIN_EMAILS.has(email)) return true
  if (email.startsWith('josephsskaf') || email.startsWith('josephskaf')) return true
  if (email.startsWith('joseph+') || email.startsWith('joseph-')) return true
  if (email === 'victoriaskaf96@gmail.com') return true
  const dom = email.split('@')[1] ?? ''
  if (dom === 'shortsforgeai.com' || dom === 'usekineo.com' || dom === 'theresanaiforthat.com') return true
  return false
}
function isValidExternalEmail(email: string): boolean {
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return false
  if (email.includes('example.com') || email.startsWith('test@') || email.startsWith('smoketest')) return false
  const dom = email.split('@')[1] ?? ''
  if (DISPOSABLE_DOMAINS.has(dom)) return false
  if (isInternal(email)) return false
  return true
}

// KINEO-CHECKOUT-TRIAGE-2026-07-25 — these two CTAs used to point straight at
// https://usekineo.com/api/stripe/checkout?tier=...&intro=1. Corporate mail
// scanners (Outlook Safe Links, Proofpoint, Mimecast) GET every link in an
// email before the human ever sees it, so each send minted Stripe Sessions
// nobody clicked. Both now land on /pricing, which is a plain page.
//
// Intent is preserved: /pricing reads ?promo= and ?intent_campaign= and
// forwards them to the checkout route. (KINEO-PRICING-V6-2026-08-19: o
// &intro=1 que o /pricing anexa continua indo, mas não desconta mais nada —
// INTRO_PRICES == TIER_PRICES. Este e-mail não promete desconto nenhum.)
// NOTE: /pricing does NOT currently read
// ?tier=, so that param is carried for attribution only; the reader still
// picks the plan card themselves.
//
// KINEO-UNSUBSCRIBE-2026-07-26 — recebe userId para montar o rodapé com o link
// de descadastro (CAN-SPAM §7704(a)(3)/(a)(5)).
function emailHtml(userId: string): string {
  return `
<div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;color:#1e293b;line-height:1.6">
  <p>Hey — Joseph here, founder of <b>Kineo</b> 🎬</p>
  <p>I noticed you got as far as checkout but didn't finish. No pressure — but if price was the thing holding you back, let me help.</p>
  <p style="font-size:18px;margin:18px 0"><b>Starter is now ${STARTER_PRICE}/month</b> — ${TIER_CREDITS.starter} credits, watermark-free videos, cancel anytime.</p>
  <p style="margin:26px 0">
    <a href="https://usekineo.com/pricing?tier=starter&intent_campaign=abandon_recovery" style="background:#2997ff;color:#ffffff;padding:13px 24px;border-radius:10px;text-decoration:none;font-weight:bold">Start for ${STARTER_PRICE} &rarr;</a>
  </p>
  <p style="color:#475569;font-size:14px">Same price every month — no intro trick, cancel anytime with two clicks · 7-day money-back guarantee. Want more power? The Creator plan (${TIER_CREDITS.basic} credits ≈ ${CREATOR_AI_FILMS} AI films a month) is <a href="https://usekineo.com/pricing?tier=basic&intent_campaign=abandon_recovery" style="color:#2997ff">${CREATOR_PRICE}/month</a>.</p>
  <p>If something else held you back — a feature or a question — just reply to this email. It comes straight to me.</p>
  <p>— Joseph, founder<br/>Kineo · https://usekineo.com</p>
</div>
${emailFooterHtml(userId)}`
}

function adminClient() {
  return createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL as string,
    process.env.SUPABASE_SERVICE_ROLE_KEY as string,
    { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: freshFetch } },
  )
}

export async function GET(req: NextRequest) {
  try {
    // KINEO-REBASE-2026-07-10 — cron auth path: the daily send-reminders cron
    // calls this route with the CRON_SECRET bearer (no admin cookie on a
    // server-to-server hop). Only honored when CRON_SECRET is actually set.
    const cronSecret = process.env.CRON_SECRET
    const isCronCall =
      !!cronSecret && req.headers.get('authorization') === `Bearer ${cronSecret}`

    if (!isCronCall) {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      const email = (user?.email ?? '').toLowerCase()
      if (!user || !ADMIN_EMAILS.has(email)) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
      }
    }
    if (CHECKOUT_REMINDER_24H_ENABLED) {
      return NextResponse.json({ paused: true, sent: 0, reason: 'checkout_reminder_24h_owns_checkout' })
    }
    if (!process.env.RESEND_API_KEY) {
      return NextResponse.json({ error: 'RESEND_API_KEY not configured' }, { status: 500 })
    }
    if (!process.env.SUPABASE_SERVICE_ROLE_KEY || !process.env.NEXT_PUBLIC_SUPABASE_URL) {
      return NextResponse.json({ error: 'Service credentials not configured' }, { status: 500 })
    }

    const admin = adminClient()

    if (await checkoutReminderAuthority(admin) !== 'legacy') {
      return NextResponse.json({ paused: true, sent: 0, reason: 'checkout_reminder_cutover' })
    }

    // 1) user_ids that fired a checkout-click event (the universe of abandoners).
    const { data: evRows, error: evErr } = await readAll(() => admin
      .from('events')
      .select('user_id')
      .in('name', CHECKOUT_EVENTS)
      .not('user_id', 'is', null), { route: '/api/admin/send-abandon-recovery', table: 'events' })
    if (evErr) {
      return NextResponse.json({ error: `events query failed: ${evErr.message}` }, { status: 500 })
    }
    const clickerIds = Array.from(
      new Set((evRows ?? []).map((e) => (e as { user_id: string | null }).user_id).filter(Boolean) as string[]),
    )
    if (clickerIds.length === 0) {
      return NextResponse.json({ mode: 'DRY_RUN', remaining_unemailed: 0, note: 'no checkout-click events yet' })
    }

    // 2) those clickers' profiles: unpaid + not yet recovery-emailed.
    const { data: rows, error } = await readAll(() => admin
      .from('profiles')
      .select('id, email, plan, is_pro, has_paid')
      .in('id', clickerIds)
      .eq('abandon_emailed', false)
      // KINEO-UNSUBSCRIBE-2026-07-26 — quem pediu para sair NUNCA entra em coorte.
      .eq('email_opted_out', false), { route: '/api/admin/send-abandon-recovery', table: 'profiles' })
    if (error) {
      return NextResponse.json({ error: `profiles query failed: ${error.message}` }, { status: 500 })
    }

    type Row = {
      id: string
      email: string | null
      plan: string | null
      is_pro: boolean | null
      has_paid: boolean | null
    }

    const seen = new Set<string>()
    const recipients = (rows ?? [])
      .map((r) => {
        const row = r as Row
        return { id: row.id, email: (row.email ?? '').trim().toLowerCase(), plan: (row.plan ?? '').toLowerCase(), is_pro: !!row.is_pro, has_paid: !!row.has_paid }
      })
      // free / unpaid only — never chase someone who already pays
      .filter((r) => !r.has_paid && !r.is_pro && !PAID_PLANS.has(r.plan))
      // valid external, non-disposable, non-internal, non-Ramon
      .filter((r) => isValidExternalEmail(r.email))
      // de-dupe by email
      .filter((r) => (seen.has(r.email) ? false : (seen.add(r.email), true)))

    // KINEO-LIFECYCLE-SUPPRESSION-2026-07-27 — trava cruzada de 24h. Esta rota é
    // chamada de dentro do cron diário send-reminders, no MESMO minuto em que
    // send-free-upsell é chamada e logo depois de o próprio send-reminders ter
    // enviado a coorte dele. As coortes se cruzam de verdade — quem gerou um
    // vídeo grátis E clicou no checkout está em duas delas.
    //
    // Direção de ENTRADA apenas: aqui respeitamos os 4 jobs datados. O carimbo
    // desta rota (`profiles.abandon_emailed`) é BOOLEAN, sem data, então o envio
    // daqui continua invisível para os outros por 24h. Fechar isso exige
    // converter a coluna para timestamptz — migration, autorização separada.
    const suppression = await loadLifecycleSuppression(admin, recipients.map((r) => r.id))
    const suppressedCount = suppression.suppressedCount
    const eligible = recipients.filter((r) => !suppression.isSuppressed(r.id))

    const confirm = req.nextUrl.searchParams.get('confirm') === 'SEND'
    const limitParam = Number(req.nextUrl.searchParams.get('limit'))
    const batchSize = Number.isFinite(limitParam) && limitParam > 0 ? Math.min(limitParam, 1000) : 90

    if (!confirm) {
      return NextResponse.json({
        mode: 'DRY_RUN',
        cohort: 'clicked checkout, unpaid, non-disposable, not yet recovery-emailed',
        clickers_total: clickerIds.length,
        remaining_unemailed: eligible.length,
        suppressed_recent_lifecycle: suppressedCount,
        suppression_degraded: suppression.degraded,
        next_batch_size: Math.min(batchSize, eligible.length),
        sample: eligible.slice(0, 8).map((r) => r.email),
        subject: SUBJECT,
        from: FROM_EMAIL,
        hint: 'Append &confirm=SEND (optionally &limit=N) to send the next batch.',
      })
    }

    const batch = eligible.slice(0, batchSize)
    let sent = 0
    let failed = 0
    for (const r of batch) {
      try {
        if (await checkoutReminderAuthority(admin) !== 'legacy') {
          return NextResponse.json({ paused: true, sent: 0, reason: 'checkout_reminder_cutover' })
        }
        const res = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            from: FROM_EMAIL,
            to: [r.email],
            reply_to: REPLY_TO,
            subject: SUBJECT,
            html: emailHtml(r.id),
            headers: unsubscribeHeaders(r.id),
          }),
        })
        if (res.ok) {
          sent += 1
          // Flag on success only — a failed send stays pending for the next batch.
          await admin.from('profiles').update({ abandon_emailed: true }).eq('id', r.id)
        } else {
          failed += 1
          console.error(`[abandon-recovery] resend failed for ${r.email}:`, await res.text())
        }
      } catch (e) {
        failed += 1
        console.error(`[abandon-recovery] send threw for ${r.email}:`, e instanceof Error ? e.message : String(e))
      }
      await new Promise((res) => setTimeout(res, 700))
    }

    console.log(`[abandon-recovery] batch done: sent=${sent} failed=${failed}`)
    return NextResponse.json({ mode: 'SENT', sent, failed, batch_size: batch.length })
  } catch (err) {
    console.error('[abandon-recovery] unexpected:', err)
    return NextResponse.json({ error: 'Unexpected error' }, { status: 500 })
  }
}
