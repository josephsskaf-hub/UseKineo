#!/usr/bin/env node
// Guardião do PAGAMENTO-FLUXO-0912 (dono 09/12 17:45: "temos um fluxo ruim no pagamento agora entao, vamos arrumar").
// Executa os módulos puros (transpilados com o typescript do projeto) e lê o código das telas e da rota. Cada mutante
// altera UMA peça e o guardião tem de ficar vermelho; se um mutante passar, o guardião falha.
//   1. o filme da pessoa na página do Stripe   (lib/growth/checkoutFilmProof0912.ts + app/api/stripe/checkout/route.ts)
//   2. o botão de retomar não morre             (lib/growth/checkoutLaunchLock0912.ts + lib/checkoutTelemetry.ts)
//   3. uma superfície de cobrança por vez       (lib/growth/umaSuperficie0912.ts + telas)
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import ts from 'typescript'

const root = process.cwd()
// KINEO-PAGAMENTO-TELA-0912 — o lembrete de 1 h (itens 4/8) sai em entrega própria, com a migration revisada pelo outro CEO.
// Neste ramo a migration não existe: os checks e mutantes do lembrete ficam DESLIGADOS e o guardião diz isso em voz alta.
const LEMBRETE_1H_NESTE_RAMO = fs.existsSync(path.join(root, 'supabase/migrations/20261209210000_checkout_reminder_1h_0912.sql'))
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n')

const FILES = {
  filmProof: 'lib/growth/checkoutFilmProof0912.ts',
  lock: 'lib/growth/checkoutLaunchLock0912.ts',
  uma: 'lib/growth/umaSuperficie0912.ts',
  route: 'app/api/stripe/checkout/route.ts',
  telemetry: 'lib/checkoutTelemetry.ts',
  modal: 'components/TrialDowngradeModal.tsx',
  pergunta: 'components/checkout/PerguntaSaidaCheckout.tsx',
  cancelled: 'app/checkout/cancelled/page.tsx',
  // KINEO-LEMBRETE-1H-0912 (itens 4/8) e KINEO-CANCELA-NA-FRENTE-0912 / KINEO-CREDITO-VIRA-FILME-0912 (itens 6/7)
  letter: 'lib/lifecycle/checkoutReminder2611.ts',
  reminderServer: 'lib/lifecycle/checkoutReminder2611Server.ts',
  vercel: 'vercel.json',
  migration: 'supabase/migrations/20261209210000_checkout_reminder_1h_0912.sql',
  value: 'lib/growth/checkoutValueContext.ts',
  engineCost: 'lib/credits/engineCost.ts',
  kling4Policy: 'lib/kling4PaidPolicy.ts',
  kling4Pricing: 'lib/kling4PaidPricing.ts',
  bridge: 'lib/growth/trialBalanceBridge.ts',
}

function load(source, filename, extraGlobals = {}) {
  const out = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText
  const box = { exports: {} }
  vm.runInNewContext(out, {
    module: box, exports: box.exports, URL, URLSearchParams, Number, String, Array, Date, Math, JSON,
    require: (id) => { throw new Error(`unmocked import ${id} in ${filename}`) },
    ...extraGlobals,
  }, { filename })
  return box.exports
}

const SUPA = 'https://cqqukkvjjrguayiyjvhh.supabase.co'
const THUMB = `${SUPA}/storage/v1/object/public/renders/thumbnails/abc-123.jpg`
const ICON = 'https://www.usekineo.com/icon-512.png'

function suite(src) {
  const fails = []
  let checks = 0
  const check = (ok, label) => { checks++; if (!ok) fails.push(label) }
  const safe = (label, fn) => { try { fn() } catch (e) { fails.push(`${label}: ${e.message}`) } }

  // ── 1. filme no Stripe ───────────────────────────────────────────────────
  safe('film module', () => {
    const m = load(src.filmProof, FILES.filmProof)
    const proof = m.resolveCheckoutFilmProof0912([{ title: 'The bulldog who ran for mayor of a tiny Bavarian town', topic: 'x', thumbnail_url: THUMB }], SUPA, true)
    check(proof && proof.imageUrl === THUMB, 'film thumbnail from our public renders bucket is used')
    const images = m.checkoutLineItemImages0912(proof, ICON)
    check(Array.isArray(images) && images.length === 1 && images[0] === THUMB, 'line item image is the buyer film, not the icon')
    check(m.checkoutLineItemImages0912(null, ICON)[0] === ICON, 'no film → the old icon')
    const desc = m.filmProofDescription0912(proof, '40 credits a month · Cancel anytime')
    check(/^Keep making films like ".+" · 40 credits a month · Cancel anytime$/.test(desc), 'description leads with the film, plan text kept')
    check(proof.label.length <= 41, 'label cut to ~40 chars')
    check(m.filmProofDescription0912(null, 'PLAN') === 'PLAN', 'no film → plan text unchanged')
    check(m.resolveCheckoutFilmProof0912([], SUPA, true) === null, 'no completed film → fallback')
    check(m.resolveCheckoutFilmProof0912([{ title: 'a', thumbnail_url: null, thumb_url: null }], SUPA, true) === null, 'no thumbnail → fallback')
    check(m.resolveCheckoutFilmProof0912([{ title: 'a', thumbnail_url: THUMB }], SUPA, false) === null, 'switch off → fallback')
    check(m.resolveCheckoutFilmProof0912([{ title: 'b', thumbnail_url: 'https://fal.media/files/x.jpg' }, { title: 'c', thumb_url: THUMB }], SUPA, true)?.label === 'c', 'skips a vendor host, takes the next valid film')
    const rejects = [
      'https://fal.media/files/abc.jpg',
      'https://v3.fal.media/files/abc.jpg',
      'https://otherproject.supabase.co/storage/v1/object/public/renders/a.jpg',
      'http://cqqukkvjjrguayiyjvhh.supabase.co/storage/v1/object/public/renders/a.jpg',
      `${SUPA}/storage/v1/object/sign/renders/a.jpg?token=abc`,
      `${SUPA}/storage/v1/object/sign/renders/a.jpg`,
      `${SUPA}/storage/v1/object/public/renders/a.jpg?token=abc`,
      `${SUPA}/storage/v1/object/authenticated/renders/a.jpg`,
      `${SUPA}/storage/v1/object/public/renders/a.mp4`,
      `${SUPA}.evil.com/storage/v1/object/public/renders/a.jpg`,
      'https://user:pw@cqqukkvjjrguayiyjvhh.supabase.co/storage/v1/object/public/renders/a.jpg',
      'javascript:alert(1)',
      42,
    ]
    for (const r of rejects) check(m.publicFilmThumbnailUrl0912(r, SUPA) === null, `rejects ${String(r)}`)
    check(m.publicFilmThumbnailUrl0912(THUMB, undefined) === null, 'no Supabase URL configured → nothing accepted')
  })
  {
    const r = src.route
    check(r.includes('images: checkoutLineItemImages0912(checkoutFilmProof, CHECKOUT_VISUAL_PROOF.imageUrl)'), 'route sends the film image to Stripe')
    check(/description: withCheckoutPaymentGuidance\(filmProofDescription0912\(checkoutFilmProof,/.test(r), 'route leads the description with the film')
    check(r.includes("eq('user_id', user.id)") && /from\('videos'\)\s*\.select\('title, topic, thumbnail_url, thumb_url'\)\s*\.eq\('user_id', user\.id\)\s*\.eq\('status', 'completed'\)\s*\.order\('created_at', \{ ascending: false \}\)/.test(r), 'route reads only this user\'s newest completed films')
    check(r.includes('line_items: sessionParams.line_items,'), 'line item stays inside the idempotency signature')
    check(/line_items: wantsTrial && !isAnnual \? \[lineItem, trialEntryFeeItem\] : \[lineItem\]/.test(r), 'the film line item is the one sent')
    check(!/never customer footage/.test(r), 'old "never customer footage" comment updated')
    check(!/without the watermark/i.test(src.filmProof), 'no "without the watermark" promise in the Stripe text (clean copy is not on every subscriber path)')
  }

  // ── 2. botão vivo ────────────────────────────────────────────────────────
  safe('lock module', () => {
    const m = load(src.lock, FILES.lock)
    const t0 = 1_000_000
    check(m.travaAindaVale0912(t0, t0 + 800) === true, 'double click within the same visit is still suppressed')
    check(m.travaAindaVale0912(t0, t0 + 25_000) === false, 'a 25 s old lock no longer blocks')
    check(m.travaAindaVale0912(null, t0) === false, 'no lock → not blocked')
    check(m.soltarNaVolta0912(t0, true, t0 + 40_000) === true, 'tab hidden after the click and visible again → release')
    check(m.soltarNaVolta0912(t0, false, t0 + 40_000) === false, 'never hidden → no release by visibility')
    check(m.soltarNaVolta0912(t0, true, t0 + 500) === false, 'the jump to Stripe itself is not a return')
  })
  {
    const t = src.telemetry
    check(/if \(lockedRef\.current && travaAindaVale0912\(lockedAtRef\.current, Date\.now\(\)\)\)/.test(t), 'launch only suppresses while the lock is fresh')
    check(t.includes("document.addEventListener('visibilitychange', onVisibility)"), 'visibility return is listened to')
    check(/soltarNaVolta0912\(lockedAtRef\.current, hiddenSinceLockRef\.current, Date\.now\(\)\)\)\s*\{[\s\S]{0,260}release\(\)/.test(t), 'visibility return releases the lock')
    check(/const onPageShow = \(\) => \{\s*clearStalledCheckout\(\)\s*release\(\)/.test(t), 'pageshow still releases the lock')
    check(/lockedRef\.current = true\s*lockedAtRef\.current = Date\.now\(\)/.test(t), 'lock time is recorded')
    check(t.includes('marcarStripeAberta0912()'), 'launch marks this tab as gone to Stripe')
  }

  // ── 3. uma superfície por vez ────────────────────────────────────────────
  safe('uma module', () => {
    const m = load(src.uma, FILES.uma)
    const agora = 5_000_000
    const voltou = { stripeAbertaEm: agora - 60_000, perguntaJaVista: false, agora }
    const podem = (estado) => ['checkout_resume_banner', 'exit_question_retorno', 'trial_downgrade_modal'].filter((s) => m.superficiePodeAparecer0912(s, estado, true))
    const juntas = podem(voltou)
    check(juntas.length === 1 && juntas[0] === 'checkout_resume_banner', `after a Stripe return only the resume banner (got ${juntas.join(',')})`)
    check(m.superficiePodeAparecer0912('exit_question_volta', voltou, true) === true, 'the cancel page question is the one question')
    check(m.superficiePodeAparecer0912('exit_question_volta', { ...voltou, perguntaJaVista: true }, true) === false, 'never a second exit question in the same visit')
    check(m.superficiePodeAparecer0912('exit_question_retorno', { stripeAbertaEm: null, perguntaJaVista: true, agora }, true) === false, 'no second retorno question either')
    const longe = { stripeAbertaEm: agora - 31 * 60_000, perguntaJaVista: false, agora }
    check(podem(longe).length === 3, 'after 30 min everything is back to normal')
    check(podem({ stripeAbertaEm: null, perguntaJaVista: false, agora }).length === 3, 'no Stripe visit → unchanged')
    check(podem({ ...voltou }).length === 1 && ['checkout_resume_banner', 'exit_question_retorno', 'trial_downgrade_modal'].every((s) => m.superficiePodeAparecer0912(s, voltou, false)), 'one constant turns the guard off')
  })
  {
    check(/if \(!podeMostrarAgora0912\('trial_downgrade_modal'\)\) \{[\s\S]{0,300}return\s*\}/.test(src.modal), 'trial_downgrade modal asks the shared guard before opening')
    check(src.pergunta.includes("if (!podeMostrarAgora0912('exit_question_retorno')) return"), 'global exit question asks the shared guard')
    check(src.pergunta.includes("if (!podeMostrarAgora0912('exit_question_volta')) return"), 'cancel-page exit question asks the shared guard')
    check(src.pergunta.includes('marcarPerguntaVista0912()'), 'a shown question is recorded for the visit')
    check(src.cancelled.includes('useEffect(() => { marcarStripeAberta0912() }, [])'), 'the cancel page marks the Stripe return')
  }

  // ── 4/8. a carta única, 1 h depois, com o filme da pessoa ─────────────────
  if (LEMBRETE_1H_NESTE_RAMO) safe('reminder letter', () => {
    const m = load(src.letter, FILES.letter)
    check(m.CHECKOUT_REMINDER_DELAY === 60 * 60 * 1000, 'the one letter waits 1 hour, not 24')
    const facts = { userId: 'u', sessionId: 's', mailbox: 'p@example.invalid', tier: 'basic', billing: 'monthly', recoveryUrl: 'https://checkout.stripe.com/c/pay/cs_live_x', film: { imageUrl: THUMB, label: 'The bulldog <mayor>' } }
    const l = m.makeReminderLetter(facts)
    check(typeof l.html === 'string' && l.html.includes('src="' + THUMB + '"'), 'the letter shows the person own film')
    check(l.html.includes('href="https://checkout.stripe.com/c/pay/cs_live_x"') && (l.html.match(/<a /g) || []).length === 2, 'film and ONE button go back to the saved checkout')
    check(!l.html.includes('<mayor>'), 'title is escaped')
    check(!/discount|% off|coupon|promo/i.test(l.text + l.html), 'no discount')
    const vendor = m.makeReminderLetter({ ...facts, film: { imageUrl: 'https://fal.media/files/x.jpg', label: 'x' } })
    check(!vendor.html.includes('fal.media'), 'vendor URLs never reach the letter')
    const signed = m.makeReminderLetter({ ...facts, film: { imageUrl: SUPA + '/storage/v1/object/sign/renders/x.jpg?token=t', label: 'x' } })
    check(!signed.html.includes('token='), 'signed URLs never reach the letter')
    const plain = m.makeReminderLetter({ ...facts, recoveryUrl: null, film: null })
    check(plain.html.includes('https://www.usekineo.com/pricing?') && !plain.html.includes('<img'), 'no film and no session → plan page, no image')
  })
  if (LEMBRETE_1H_NESTE_RAMO) {
    check(/export function liveCheckoutUrl[\s\S]{0,400}session\.status === 'open'[\s\S]{0,200}RECOVERY_MIN_LIFE\) return null[\s\S]{0,80}stripeRecoveryUrl\(session\.url\)/.test(src.reminderServer), 'an open session goes back to the same Stripe page while it lives 1 h more')
    check(src.reminderServer.includes('return { recoveryUrl: liveCheckoutUrl(session, Date.now()) }'), 'verification uses the open-session link')
    check(src.reminderServer.includes('film: await readOwnFilm(admin, candidate.userId),'), 'the batch reads the person own film')
    check(src.reminderServer.includes('html: letter.html + emailFooterHtml(facts.userId)'), 'the HTML letter carries the unsubscribe footer')
    check(/CHECKOUT_REMINDER_MAX_AGE = 24 \* 60 \* 60 \* 1000/.test(src.reminderServer), 'still inside the 24 h lifecycle window')
    check(src.reminderServer.includes('const suppression = await loadLifecycleSuppression(admin, [candidate.userId])'), 'suppression is still read before sending')
    const cron = JSON.parse(src.vercel).crons.filter((c) => c.path === '/api/cron/send-recovery')
    check(cron.length >= 1 && cron.every((c) => /^\d{1,2} \* \* \* \*$/.test(c.schedule)), 'the reminder cron runs every hour')
    check(/antes constant text := 'started\.created_at<=now\(\)-interval ''24 hours''';/.test(src.migration) && /depois constant text := 'started\.created_at<=now\(\)-interval ''1 hour''';/.test(src.migration) && /if n <> 1 then\s+raise exception/.test(src.migration), 'the SQL floor goes 24 h → 1 h, one exact line or nothing')
  }

  // ── 6/7. página da Stripe: cancelar primeiro; crédito em filmes de 15 s ─────
  safe('value context', () => {
    const k4policy = load(src.kling4Policy, FILES.kling4Policy, { process: { env: {} } })
    const k4pricing = load(src.kling4Pricing, FILES.kling4Pricing, { require: (id) => { if (id === '@/lib/kling4PaidPolicy') return k4policy; throw new Error('unmocked ' + id) } })
    const engine = load(src.engineCost, FILES.engineCost, { require: (id) => ({ '@/lib/kling4PaidPolicy': k4policy, '@/lib/kling4PaidPricing': k4pricing })[id] ?? (() => { throw new Error('unmocked ' + id) })() })
    const bridge = load(src.bridge, FILES.bridge, { require: (id) => { if (id === '@/lib/credits/engineCost') return engine; throw new Error('unmocked ' + id) } })
    const v = load(src.value, FILES.value, { require: (id) => ({ '@/lib/credits/engineCost': engine, '@/lib/growth/trialBalanceBridge': bridge, '@/lib/checkoutPricing': {} })[id] ?? (() => { throw new Error('unmocked ' + id) })() })
    const per15 = engine.creditCostForDuration('cinematic_ai', true, 15)
    for (const credits of [40, 85, 90, 180]) {
      const line = v.checkoutPlanLine(credits, 'monthly')
      check(line === `About ${Math.floor(credits / per15)} films of 15 s a month (${credits} credits) · Cancel anytime`, `${credits} credits read as films of 15 s, rounded down`)
    }
    check(v.checkoutPlanLine(85, 'annual').endsWith(' · Billed yearly · Cancel anytime') && v.checkoutPlanLine(85, 'annual').startsWith('About 8 films of 15 s'), 'annual line keeps billed yearly')
    check(v.checkoutPlanLine(5, 'monthly') === '5 credits a month · Cancel anytime', 'below one film → the old credits line (never "About 0 films")')
    const m = v.buildCheckoutValueContext({ billing: 'monthly', credits: 40, intentCampaign: undefined, tier: 'starter' })
    const a = v.buildCheckoutValueContext({ billing: 'annual', credits: 40, intentCampaign: undefined, tier: 'starter' })
    check(m.submitMessage.startsWith('Cancel anytime from Account.') && a.submitMessage.startsWith('Cancel anytime from Account.'), 'the cancel sentence leads the pay-button text')
    check(m.submitMessage.includes('Renews monthly at the price shown.') && m.submitMessage.includes('7-day money-back guarantee.') && a.submitMessage.includes('Renews yearly at the price shown.'), 'existing guidance kept')
    check((m.submitMessage.match(/Cancel anytime/g) || []).length === 1, 'said once')
    const promo = v.buildCheckoutValueContext({ billing: 'monthly', credits: 90, intentCampaign: undefined, tier: 'basic', kling4Promo: true })
    check(promo.submitMessage.length <= 500, 'Stripe custom text limit')
  })

  return { fails, checks }
}

const LEMBRETE_KEYS = ['letter', 'reminderServer', 'vercel', 'migration']
const base = Object.fromEntries(Object.entries(FILES).filter(([k]) => LEMBRETE_1H_NESTE_RAMO || !LEMBRETE_KEYS.includes(k)).map(([k, f]) => [k, read(f)]))
if (!LEMBRETE_1H_NESTE_RAMO) console.log('  AVISO: lembrete de 1 h fora deste ramo (migration ausente) — checks 4/8 e seus mutantes não rodam aqui')
const result = suite(base)
if (result.fails.length) {
  console.error(`FAIL — ${result.fails.length} of ${result.checks}:\n  ✗ ${result.fails.join('\n  ✗ ')}`)
  process.exit(1)
}

// ── mutantes: cada um tem de deixar o guardião vermelho ─────────────────────
const mutate = (key, from, to) => {
  if (!(key in base)) return null
  const text = base[key]
  assert.ok(text.includes(from), `mutant anchor missing in ${FILES[key]}: ${from.slice(0, 80)}`)
  return { ...base, [key]: text.replace(from, to) }
}
const MUTANTS_ALL = [
  ['film image dropped (route back to the icon)', mutate('route', 'images: checkoutLineItemImages0912(checkoutFilmProof, CHECKOUT_VISUAL_PROOF.imageUrl)', 'images: [CHECKOUT_VISUAL_PROOF.imageUrl]')],
  ['film image dropped (helper ignores the film)', mutate('filmProof', 'return [proof?.imageUrl ?? fallbackImageUrl]', 'return [fallbackImageUrl]')],
  ['film description dropped', mutate('filmProof', 'return `Keep making films like "${proof.label}" · ${planDescription}`', 'return planDescription')],
  ['non-Supabase URL accepted (host check removed)', mutate('filmProof', '  if (u.hostname.toLowerCase() !== host) return null\n', '')],
  ['signed URL accepted (public prefix check removed)', mutate('filmProof', '  if (!u.pathname.startsWith(PUBLIC_STORAGE_PREFIX)) return null\n', '')],
  ['query token accepted', mutate('filmProof', "  if (u.search || u.hash || value.includes('?') || value.includes('#')) return null\n", '')],
  ['lock not reset (stale lock still blocks)', mutate('lock', 'return idade >= 0 && idade < LAUNCH_LOCK_MAX_MS_0912', 'return idade >= 0')],
  ['lock not reset (visibility listener removed)', mutate('telemetry', "    document.addEventListener('visibilitychange', onVisibility)\n", '')],
  ['lock not reset (launch ignores lock age)', mutate('telemetry', 'if (lockedRef.current && travaAindaVale0912(lockedAtRef.current, Date.now()))', 'if (lockedRef.current)')],
  ['two surfaces together (trial modal allowed after Stripe)', mutate('uma', "  if (superficie === 'trial_downgrade_modal') return !voltou\n", '')],
  ['two surfaces together (retorno question beside the banner)', mutate('uma', "  if (superficie === 'exit_question_retorno') return !estado.perguntaJaVista && !voltou\n", '')],
  ['two surfaces together (modal skips the guard)', mutate('modal', "if (!podeMostrarAgora0912('trial_downgrade_modal')) {", 'if (false) {')],
  ['letter waits 24 h again', mutate('letter', 'export const CHECKOUT_REMINDER_DELAY = 60 * 60 * 1000', 'export const CHECKOUT_REMINDER_DELAY = 24 * 60 * 60 * 1000')],
  ['letter without the film', mutate('letter', '  const filmBlock = film\n', '  const filmBlock = false\n')],
  ['letter accepts any image host', mutate('letter', "  const film = facts.film && FILM_THUMB.test(facts.film.imageUrl) ? facts.film : null", '  const film = facts.film ?? null')],
  ['letter title unescaped', mutate('letter', "'<p style=\"margin:0 0 16px;text-align:center;font-weight:bold;color:#0f172a\">' + escapeHtml(film.label)", "'<p style=\"margin:0 0 16px;text-align:center;font-weight:bold;color:#0f172a\">' + film.label")],
  ['verification back to the expired-session link only', mutate('reminderServer', 'return { recoveryUrl: liveCheckoutUrl(session, Date.now()) }', 'return { recoveryUrl: liveRecoveryUrl(session, Date.now()) }')],
  ['suppression read removed', mutate('reminderServer', 'const suppression = await loadLifecycleSuppression(admin, [candidate.userId])', 'const suppression = { optedOut: new Set(), unsubscribed: new Set() }')],
  ['open session ignored', mutate('reminderServer', "  if (session.status === 'open') {", '  if (false) {')],
  ['batch skips the film', mutate('reminderServer', 'film: await readOwnFilm(admin, candidate.userId),', 'film: null,')],
  ['HTML letter without unsubscribe footer', mutate('reminderServer', 'html: letter.html + emailFooterHtml(facts.userId)', 'html: letter.html')],
  ['cron back to every 2 h', mutate('vercel', '"20 * * * *"', '"20 */2 * * *"')],
  ['migration keeps 24 h', mutate('migration', "depois constant text := 'started.created_at<=now()-interval ''1 hour''';", "depois constant text := 'started.created_at<=now()-interval ''24 hours''';")],
  ['cancel sentence back at the end', mutate('value', "    ? `Cancel anytime from Account. Renews ${renewal} at the price shown. ${CHECKOUT_ANNUAL_REFUND_SENTENCE}`", "    ? `Renews ${renewal} at the price shown. Cancel anytime from Account. ${CHECKOUT_ANNUAL_REFUND_SENTENCE}`")],
  ['films rounded up', mutate('value', 'Math.floor(credits / cost)', 'Math.ceil(credits / cost)')],
  ['films from a typed number', mutate('value', "  const cost = creditCostForDuration('cinematic_ai', true, FILME_PADRAO_15S_SEGUNDOS_0212)", '  const cost = 8')],
  ['credits line without films', mutate('value', '  const head = films >= 1', '  const head = false')],
  ['two exit questions in one visit', mutate('uma', "  if (superficie === 'exit_question_volta') return !estado.perguntaJaVista\n", "  if (superficie === 'exit_question_volta') return true\n")],
]
const MUTANTS = MUTANTS_ALL.filter((m) => m[1] !== null)
let killed = 0
for (const [name, src] of MUTANTS) {
  const r = suite(src)
  if (r.fails.length === 0) {
    console.error(`FAIL — mutant survived: ${name}`)
    process.exit(1)
  }
  killed++
  console.log(`  mutant killed: ${name} (${r.fails.length} red)`)
}
console.log(`PASS — ${result.checks}/${result.checks} checks · ${killed}/${MUTANTS.length} mutants killed`)
