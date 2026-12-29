#!/usr/bin/env node
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { runInNewContext } from 'node:vm'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const requireFromRepo = createRequire(join(root, 'package.json'))
const ts = requireFromRepo('typescript')
const source = (rel) => readFileSync(join(root, rel), 'utf8')

function loadTs(rel) {
  const output = ts.transpileModule(source(rel), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    fileName: join(root, rel),
  }).outputText
  const module = { exports: {} }
  new Function('require', 'module', 'exports', output)(
    (id) => { throw new Error(rel + ' imported unexpected module: ' + id) },
    module,
    module.exports,
  )
  return module.exports
}

const policy = loadTs('lib/growth/checkoutCancelledRecovery.ts')
let checks = 0
const equal = (actual, expected, message) => { assert.equal(actual, expected, message); checks++ }
const ok = (value, message) => { assert.ok(value, message); checks++ }

equal(
  policy.decideCheckoutCancelledPrimary({ resolved: false, resumeReason: null }),
  'checking',
  'the existing checkout CTA cannot flash before trial truth resolves',
)
equal(
  policy.decideCheckoutCancelledPrimary({ resolved: true, resumeReason: 'trial_first_delivery_pending' }),
  'first_delivery',
  'the canonical passive-resume reason returns an untouched trial to delivery',
)
equal(
  policy.decideCheckoutCancelledPrimary({ resolved: true, resumeReason: 'already_subscribed' }),
  'checkout',
  'unrelated endpoint reasons do not invent trial eligibility',
)
equal(
  policy.decideCheckoutCancelledPrimary({ resolved: true, resumeReason: null }),
  'checkout',
  'a failed or unauthenticated best-effort probe preserves checkout recovery',
)
equal(
  policy.decideCheckoutCancelledPrimary({ resolved: true, resumeReason: 'TRIAL_FIRST_DELIVERY_PENDING' }),
  'checkout',
  'reason matching is explicit rather than fuzzy',
)

const page = source('app/checkout/cancelled/page.tsx')
const resumeRoute = source('app/api/stripe/checkout/resume/route.ts')
const trialPolicy = source('lib/growth/trialBalanceBridge.ts')
const dollar = String.fromCharCode(36)

ok(page.includes("fetch('/api/stripe/checkout/resume'"), 'live cancelled page probes the owned passive-resume endpoint')
ok(page.includes("credentials: 'same-origin'"), 'probe carries only the same-origin session')
ok(page.includes("cache: 'no-store'"), 'billing and trial truth are never cached')
ok(page.includes('new AbortController()'), 'obsolete probes are aborted')
ok(page.includes("decideCheckoutCancelledPrimary({"), 'live page executes the pure recovery policy')
ok(page.includes("cancelledPrimary === 'checking'"), 'page has an honest resolving state')
ok(page.includes("cancelledPrimary === 'first_delivery'"), 'page has a bounded first-delivery state')
ok(page.includes('Build my {firstDelivery.duration}s film →'), 'primary CTA names the included film without naming the engine')
ok(page.includes('No card · no automatic charge · your saved plan stays available'), 'copy states the three safety guarantees')
ok(page.includes('engine=seedance&duration=' + dollar + '{firstDelivery.duration}'), 'CTA prepares the canonical premium engine and duration')
ok(page.includes('intent_campaign=' + dollar + '{firstDelivery.version}'), 'CTA carries the canonical measurement version')
ok(page.includes("trackEvent('checkout_cancelled_trial_delivery_offered'"), 'offer exposure is measurable')
ok(page.includes("trackEvent('checkout_cancelled_trial_delivery_clicked'"), 'delivery continuation is measurable')
ok(page.includes("display: cancelledPrimary === 'checkout' ? undefined : 'none'"), 'checkout objections cannot compete with trial delivery')
ok(page.includes("cancelledPrimary === 'first_delivery' ? '← Back to studio' : '← Go back to pricing'"), 'secondary navigation follows the same decision')
ok(page.includes("checkout.launch(checkoutSelection, retryHref"), 'existing explicit checkout retry remains implemented')
ok(page.includes('7-day money-back guarantee · cancel anytime in one click'), 'existing checkout reassurance remains implemented')
ok(page.includes("cancelledPrimary === 'checkout' && !cardTrial && !isAutopilotReturn && cheaperTier !== null"), 'downshift is limited to ordinary self-serve recovery, excluding the lower-entry trial')
ok(page.includes('data-checkout-downshift-primary="true"'), 'eligible cancelled checkouts render the lower recurring tier as the primary choice')
// KINEO-ATAQUE-CHECKOUT-3011 — reancorado: a pergunta opcional agora é <PerguntaSaidaCheckout origem="volta"> ("What was missing?").
ok(page.indexOf('data-checkout-downshift-primary="true"') < page.indexOf('<PerguntaSaidaCheckout origem="volta"') && page.indexOf('<PerguntaSaidaCheckout origem="volta"') > 0, 'the actionable lower tier appears before the optional objection question')
ok(page.includes('`Start ${cheaperName} — ${cheaperFirst ? `${cheaperFirst} first month` : `${monthlyOf(cheaperTier)}/month`} →`'), 'primary downshift CTA derives its visible price from canonical pricing')
ok(page.includes('Keep {planName}{todayPrice && ` — ${todayPrice}`}') && /: privatePackPromo\s+\? null/.test(page), 'the originally selected plan remains available as the secondary choice')
ok(page.includes("trackEvent('checkout_downshift_offer_viewed'"), 'primary downshift exposure is measurable')
ok(page.includes("trackEvent('checkout_downshift_offer_clicked'"), 'primary downshift selection is measurable')
ok(page.includes("trackEvent('checkout_downgrade_offer_clicked'"), 'the established downgrade event series remains intact')
ok(page.includes("startDownshiftCheckout('primary')"), 'the primary placement uses the shared downshift launcher')
ok(page.includes("startDownshiftCheckout('objection')"), 'the price-objection placement uses the same downshift launcher')
ok(page.includes('startSavedCheckout()'), 'the saved-plan retry remains reachable through the shared launcher')
ok(!page.includes('Start Starter — $7/month'), 'the new CTA contains no hardcoded Starter price')
ok(resumeRoute.includes("'trial_first_delivery_pending'"), 'server still owns the explicit eligibility reason')
ok(resumeRoute.includes('decideTrialFirstDelivery({'), 'server reason still comes from the canonical trial policy')
ok(resumeRoute.includes('shortFilm: SEEDANCE_15S_PUBLIC'), 'the server uses the public first-film flag')
ok(trialPolicy.includes("TRIAL_FIRST_DELIVERY_VERSION = 'trial_first_seedance_35s_v2'"), 'legacy destination stays valid')
ok(!page.includes('keep the rest of your trial'), 'the included film may consume the full balance')
ok(!/\$\d/.test(source('lib/growth/checkoutCancelledRecovery.ts')), 'new policy contains no commercial price')

// Run the page with a synthetic checkout, a controlled /resume and a manual clock.
const load = createOfflineLoader()
const bridge = load('lib/growth/trialBalanceBridge.ts')
const compiled = ts.transpileModule(page, {
  fileName: 'page.tsx',
  compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText
const flush = () => new Promise(resolve => setImmediate(resolve))
const trial = { reason: 'trial_first_delivery_pending' }
// VOLTA-DOS-PLANOS-2512 — the ordinary return has its own screen; watermark removal keeps the other Stripe screen. Both obey the same recovery policy.
const VOLTA = 'volta-dos-planos'
function mount(shortFilm, answer, { actor, attempt, accept = true, tier = 'starter', billing = 'annual', antiga = false } = {}) {
  let index = 0, signal
  const hooks = [], events = [], timers = new Set(), launches = [], refreshed = []
  const params = new URLSearchParams({ tier, billing, intent_campaign: 'fixture' })
  if (attempt) params.set('editor_attempt', attempt)
  if (antiga) params.set('return', 'wm')
  const jsx = (type, props) => ({ type, props })
  const imports = {
    'react/jsx-runtime': { jsx, jsxs: jsx },
    react: {
      useState(value) {
        const i = index++
        return [i in hooks ? hooks[i] : value, next => { hooks[i] = next }]
      },
      useEffect(effect, deps) {
        const i = index++
        if (!hooks[i] || deps.some((v, j) => v !== hooks[i].deps[j])) hooks[i] = { deps, cleanup: effect() }
      },
    },
    'next/link': { default: 'a' },
    'next/navigation': { useSearchParams: () => new URLSearchParams(params) },
    '@/components/AccountActorContext': { useAccountActor: () => actor },
    '@/lib/create/editorAttemptClient': { refreshCartoonRetry: (href, owner) => refreshed.push([href, owner]) },
    '@/lib/engineLaunch': { SEEDANCE_15S_PUBLIC: shortFilm },
    '@/components/checkout/VoltaDosPlanos': { default: VOLTA },
    '@/lib/growth/voltaDosPlanos2512': load('lib/growth/voltaDosPlanos2512.ts'),
    '@/lib/growth/trialBalanceBridge': bridge,
    '@/lib/growth/checkoutCancelledRecovery': policy,
    '@/lib/create/editorAttempt': load('lib/create/editorAttempt.ts'),
    '@/lib/checkoutPricing': load('lib/checkoutPricing.ts'),
    '@/lib/credits/regraNaTela2701': { useRegraDaConta: () => 'filme', useRegraDaCompra: () => 'filme', useCreditosDosPlanos: () => load('lib/checkoutPricing.ts').TIER_CREDITS, useCustoDoFilme: () => load('lib/credits/engineCost.ts').creditCostForDuration }, // KINEO-CREDITO-POR-SEGUNDO-2612
    '@/lib/growth/autopilotCheckoutReturn': load('lib/growth/autopilotCheckoutReturn.ts'),
    '@/lib/growth/planFitCheckout': { readPlanFitCheckoutReturn: () => null },
    '@/lib/growth/umaSuperficie0912': { marcarStripeAberta0912() {} },
    '@/components/studio/useEpisodeReturn': { useEpisodeReturn: () => ({ retry: href => href }) },
    '@/components/pricing/usePrimeiroMes': { useOfertasDaVolta: () => ({ primeiroMes: false, anual: null, parceiro: false, estado: 'lido' }) }, // o 1º mês é provado em test-primeiro-mes-nas-telas-2512
    '@/components/FreeTierOfferProvider': { useFreeTierOffer: () => null },
    '@/lib/freeTierOffer': { creditosDaContaNova: load('lib/freeTierOffer.ts').creditosDaContaNova }, // KINEO-CREDITO-VITRINE-2612 — o crédito que a conta recebeu
    '@/components/checkout/SavedPlanActions': { useSavedPlanRelease: () => false, shouldPrioritizeSavedPlan: () => false },
    '@/lib/analytics': { trackEvent: (name, data) => events.push([name, data]) },
    '@/lib/trackClick': { trackCheckoutClick() {} },
    '@/lib/checkoutTelemetry': { useCheckoutLaunch: () => ({ pending: null, launch: (key, href) => {
      launches.push([key, href])
      return accept
    } }) },
  }
  const exports = {}
  const reads = []
  runInNewContext(compiled, {
    exports, URLSearchParams, AbortController, require: id => imports[id] ?? {},
    window: { setTimeout(fn, ms) { timers.add(fn); equal(ms, 5000, 'bounded deadline'); return fn }, clearTimeout: fn => timers.delete(fn) },
    fetch(path, opts) { reads.push([path, opts.method || 'GET']); signal = opts.signal; return answer() },
  })
  const render = () => {
    index = 0
    const nodes = []
    function walk(node) {
      if (Array.isArray(node)) node.forEach(walk)
      else if (node?.props) { nodes.push(node); walk(node.props.children) }
    }
    const rail = exports.default().props.children.type()
    walk(rail.type(rail.props))
    return nodes
  }
  if (antiga || attempt) ok(render().some(n => n.props.role === 'status'), 'exposes the pending state')
  else equal(render().find(n => n.type === VOLTA)?.props.esperando, true, 'neither the plan nor the free film shows while the trial is checked')
  assert.deepEqual(reads, [['/api/stripe/checkout/resume', 'GET']])
  return { render, events, timers, launches, refreshed, signal, unmount: () => hooks.forEach(h => h?.cleanup?.()) }
}

for (const antiga of [false, true]) for (const shortFilm of [true, false]) {
  const t = mount(shortFilm, async () => ({ ok: true, json: async () => trial }), { antiga })
  await flush()
  const expected = bridge.decideTrialFirstDelivery({ trialPhase: 'active', credits: shortFilm ? 10 : 25, creditsUsed: 0, shortFilm })
  ok(expected.eligible, 'fixture fits the trial')
  const nodes = t.render()
  const volta = nodes.find(n => n.type === VOLTA)
  equal(Boolean(volta), !antiga, 'only the ordinary return changes screen')
  const link = volta ? { props: { href: volta.props.gratis?.href, onClick: volta.props.gratis?.clicou } } : nodes.find(n => n.props.href?.startsWith('/studio/create?'))
  equal(link?.props.href, `/studio/create?engine=seedance&duration=${expected.duration}&intent_campaign=${expected.version}`, 'exact editor destination')
  if (antiga) ok(nodes.some(n => n.type === 'p' && [n.props.children].flat().join('').includes(`${expected.duration}s film (${expected.cost} credits)`)), 'display matches the same budget')
  link.props.onClick()
  for (const step of ['offered', 'clicked']) {
    const data = t.events.find(([name]) => name === 'checkout_cancelled_trial_delivery_' + step)?.[1]
    equal(data?.target_duration, expected.duration, 'tracked duration')
    equal(data?.version, expected.version, 'tracked version')
  }
  equal(t.timers.size, 0, 'successful probe cancels deadline')
  equal(t.launches.length, 0, 'opening the editor never starts payment')
  t.unmount()
}

for (const antiga of [false, true]) for (const stage of ['fetch', 'body', 'unmount']) {
  let resolve
  const gate = new Promise(done => { resolve = done })
  const t = mount(true, () => stage === 'body' ? Promise.resolve({ ok: true, json: () => gate }) : gate, { antiga })
  await flush()
  if (stage === 'unmount') t.unmount()
  else for (const fire of t.timers) fire()
  equal(t.signal.aborted, true, 'pending read stopped at ' + stage)
  resolve(stage === 'body' ? trial : { ok: true, json: async () => trial })
  await flush()
  equal(t.timers.size, 0, 'no timer left behind')
  if (stage === 'unmount') continue
  const nodes = t.render(), volta = nodes.find(n => n.type === VOLTA)
  ok(volta ? volta.props.gratis === null && volta.props.esperando === false : !nodes.some(n => n.props.href?.startsWith('/studio/create?')), 'late trial cannot replace the saved checkout')
  equal(t.launches.length, 0, 'timeout never launches checkout')
  const retry = volta ? { props: { onClick: volta.props.continuar } } : nodes.find(n => n.props.children === 'Try secure checkout again →')
  equal(Boolean(volta), !antiga, 'only the ordinary return changes screen'); ok(retry, 'manual retry appears after a stalled ' + stage)
  retry.props.onClick({ preventDefault() {} })
  assert.deepEqual(t.launches, [['starter', `/api/stripe/checkout?tier=starter&billing=annual${antiga ? '&return=wm' : ''}&intent_campaign=fixture`]])
  equal(t.refreshed.length, 0, 'ordinary retries do not refresh a draft')
  t.unmount()
}

for (const [tier,billing,expected] of [['starter','annual','annual'],['basic','monthly','monthly'],
  ['business','annual','monthly'],['pro','invalid','monthly']]) {
  const attempt = '01234567-89ab-4def-8123-456789abcdef'
  const t = mount(true, async () => ({ ok:true, json:async () => ({ reason:null }) }), { tier,billing,attempt })
  await flush()
  const back = t.render().find(n => n.props.children === '← Go back to pricing')
  const url = new URL(back.props.href,'https://example.invalid')
  equal(url.pathname, '/pricing', 'back to comparison')
  assert.deepEqual(Object.fromEntries(url.searchParams), { billing:expected,intent_campaign:'fixture',editor_attempt:attempt })
  equal(t.launches.length,0,'comparison does not open checkout')
  t.unmount()
}

for (const accept of [true, false]) {
  const attempt = '01234567-89ab-4def-8123-456789abcdef'
  const actor = 'fixture-owner'
  const t = mount(true, async () => ({ ok: true, json: async () => ({ reason: null }) }), { actor, attempt, accept })
  await flush()
  const retry = t.render().find(n => n.props.children === 'Try secure checkout again →')
  ok(retry, 'draft keeps the manual checkout option')
  equal(t.launches.length, 0, 'opening a cancelled checkout does not retry it')
  equal(t.refreshed.length, 0, 'rendering recovery does not extend the return window')
  retry.props.onClick({ preventDefault() {} })
  equal(t.launches.length, 1, 'one checkout launch requested per click')
  const href = t.launches[0][1]
  equal(new URL(href, 'https://example.invalid').searchParams.get('editor_attempt'), attempt, 'same return key')
  ok(!href.includes(actor), 'account stays out of the checkout link')
  assert.deepEqual(t.refreshed, accept ? [[href, actor]] : [])
  t.unmount()
}

console.log('\n' + checks + '/' + checks + ' checkout-cancel deliver-first checks passed')
