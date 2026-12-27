#!/usr/bin/env node
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import ts from 'typescript'

const root = process.cwd()
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8')
let checks = 0
const check = (value, label) => { assert.ok(value, label); checks += 1 }
const equal = (actual, expected, label) => { assert.deepEqual(actual, expected, label); checks += 1 }

function executeTs(file, mocks = {}) {
  const output = ts.transpileModule(read(file), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText
  const moduleBox = { exports: {} }
  vm.runInNewContext(output, {
    module: moduleBox,
    exports: moduleBox.exports,
    require: (id) => {
      if (Object.hasOwn(mocks, id)) return mocks[id]
      throw new Error(`unmocked import: ${id}`)
    },
    Math,
    process: { env: {} },
  }, { filename: file })
  return moduleBox.exports
}

const engineCost = executeTs('lib/credits/engineCost.ts', { '@/lib/kling4PaidPolicy': executeTs('lib/kling4PaidPolicy.ts'), '@/lib/kling4PaidPricing': executeTs('lib/kling4PaidPricing.ts') })
const bridge = executeTs('lib/growth/trialBalanceBridge.ts', {
  '@/lib/credits/engineCost': engineCost,
})
const policy = executeTs('lib/growth/checkoutValueContext.ts', {
  '@/lib/growth/trialBalanceBridge': bridge,
  '@/lib/credits/engineCost': engineCost,
})

equal(policy.CHECKOUT_VALUE_CONTEXT_VERSION, 'checkout_value_context_v3', 'experiment has a stable version')

const creatorBridge = policy.buildCheckoutValueContext({
  billing: 'monthly',
  credits: 90,
  intentCampaign: bridge.TRIAL_BALANCE_BRIDGE_VERSION,
  tier: 'basic',
})
equal(creatorBridge.variant, 'trial_balance_seedance', 'Creator bridge is personalized')
// KINEO-SEEDANCE-35CR-2026-10-04 — o custo do Seedance de 35 s é LIDO da função (21 cr; era 15) e a contagem segue dele.
const SEEDANCE_35S = engineCost.creditCostForDuration('cinematic_ai', true, 35)
const SEEDANCE_60S = engineCost.creditCostForDuration('cinematic_ai', true, 60)
equal(creatorBridge.outputCount, Math.floor(90 / SEEDANCE_35S), `Creator translates 90 credits into canonical ${SEEDANCE_35S}-credit films`)
check(creatorBridge.lineItemDescription.includes(`up to ${Math.floor(90 / SEEDANCE_35S)} standard 35s films`) /* KINEO-STRIPE-SEM-MOTOR-1211 */, 'Creator names the tangible output')
check(creatorBridge.lineItemDescription.endsWith('· Cancel anytime'), 'the bridge is one short line too (KINEO-CHECKOUT-FINO-0411)')

const studioBridge = policy.buildCheckoutValueContext({
  billing: 'monthly',
  credits: 180,
  intentCampaign: bridge.TRIAL_BALANCE_BRIDGE_VERSION,
  tier: 'pro',
})
equal(studioBridge.outputCount, Math.floor(180 / SEEDANCE_35S), 'Studio translates its canonical grant into films (KINEO-SEEDANCE-35CR-2026-10-04)')
check(studioBridge.lineItemDescription.includes('180 credits a month'), 'Studio uses the runtime grant')

for (const [input, label] of [
  [{ billing: 'monthly', credits: 400, intentCampaign: bridge.TRIAL_BALANCE_BRIDGE_VERSION, tier: 'autopilot' }, 'Autopilot keeps its done-for-you description'],
  [{ billing: 'annual', credits: 90, intentCampaign: bridge.TRIAL_BALANCE_BRIDGE_VERSION, tier: 'basic' }, 'annual checkout does not imply a monthly annual grant'],
]) {
  const result = policy.buildCheckoutValueContext(input)
  equal(result.variant, 'standard_result_count', label)
  equal(result.lineItemDescription, null, `${label}: line-item copy is untouched`)
  equal(result.outputCount, null, `${label}: no invented output count`)
}

const starter = policy.buildCheckoutValueContext({ billing: 'monthly', credits: 40, intentCampaign: undefined, tier: 'starter' })
equal(starter.variant, 'standard_result_count', 'ordinary Starter receives result-count copy')
// KINEO-PAGINAS-QUE-VENDEM-2026-10-12 — reancorado com motivo (fundador 12/10, "tudo sim"): a linha da Stripe contava
// "Fast Shorts" (Kineo 1), motor que a conta NOVA não recebe desde 29/09 — o comprador que chega pelo botão "Get Creator"
// lia na Stripe uma promessa que o produto não cumpre para ele. A trava continua a mesma ideia (contagem DERIVADA da
// função que cobra, nada digitado), agora em filmes de Seedance 1.5, e passa a EXIGIR a ausência de Fast e da fila prioritária.
const SEEDANCE_35S_STARTER = engineCost.creditCostForDuration('cinematic_ai', true, 35)
equal(starter.outputCount, Math.floor(40 / SEEDANCE_60S), `Starter derives Seedance 60s films from canonical ${SEEDANCE_60S}-credit cost`)
// KINEO-CHECKOUT-FINO-0411 [fundador 04/11: "mais fino"] — a contagem sai da linha da Stripe; ela segue em outputCount (telemetria) e no /pricing.
// KINEO-CREDITO-VIRA-FILME-0912 — o crédito traduzido em filmes padrão de 15 s, pela função que cobra (10 cr cada).
const FILME_15S = engineCost.creditCostForDuration('cinematic_ai', true, engineCost.FILME_PADRAO_15S_SEGUNDOS_0212)
equal(starter.lineItemDescription, `About ${Math.floor(40 / FILME_15S)} films of 15 s a month (40 credits) · Cancel anytime`, 'Starter is one short line, in films')
void SEEDANCE_35S_STARTER
check(!/Fast/.test(starter.lineItemDescription), 'Starter no longer promises Kineo 1 (Fast) output to a new buyer')

const creator = policy.buildCheckoutValueContext({ billing: 'monthly', credits: 90, intentCampaign: 'unrelated', tier: 'basic' })
equal(creator.variant, 'standard_result_count', 'ordinary Creator receives result-count copy')
// KINEO-SEEDANCE-35CR-2026-10-04 — custo do Seedance de 60 s lido da função (35 cr; era 25).
equal(creator.outputCount, Math.floor(90 / SEEDANCE_60S), `Creator derives Seedance films from canonical ${SEEDANCE_60S}-credit cost`)
equal(creator.lineItemDescription, `About ${Math.floor(90 / FILME_15S)} films of 15 s a month (90 credits) · Cancel anytime`, 'Creator is one short line, in films')
check(!/Fast/.test(creator.lineItemDescription), 'Creator no longer promises Kineo 1 (Fast) output to a new buyer') // KINEO-PAGINAS-QUE-VENDEM-2026-10-12

const studio = policy.buildCheckoutValueContext({ billing: 'monthly', credits: 180, intentCampaign: undefined, tier: 'pro' })
equal(studio.outputCount, 1, 'Studio derives one Kling 3 film from canonical 150-credit cost')
// KINEO-PAGINAS-QUE-VENDEM-2026-10-12 — o resto do Studio era "Fast Shorts, priority queue": Kineo 1 (fora da entrada) e
// uma fila prioritária que não existe. Agora: a alternativa em Seedance 60 s, da mesma função que cobra.
equal(studio.lineItemDescription, `About ${Math.floor(180 / FILME_15S)} films of 15 s a month (180 credits) · Cancel anytime`, 'Studio is one short line, in films')
check(!/Fast|priority queue/.test(studio.lineItemDescription), 'Studio promises neither Kineo 1 nor a priority queue')

equal(
  creatorBridge.submitMessage,
  // KINEO-AVULSO-GARANTIA-2810 — o mensal fecha com "refazemos ou devolvemos" (fundador 28/10).
  // KINEO-CANCELA-NA-FRENTE-0912 — a frase que tranquiliza vem primeiro, logo acima do botão de pagar.
  "Cancel anytime from Account. 7-day money-back guarantee. Renews monthly at the price shown. Not happy with your first film? We'll redo it or refund you — just reply to your receipt.",
  'monthly settlement, renewal, cancellation and guarantee are explicit',
)
const annual = policy.buildCheckoutValueContext({ billing: 'annual', credits: 90, intentCampaign: undefined, tier: 'basic' })
check(annual.submitMessage.includes('Renews yearly at the price shown.'), 'annual checkout says yearly, not monthly')
check(annual.submitMessage.startsWith('Cancel anytime from Account.'), 'annual checkout leads with the cancel sentence') // KINEO-CANCELA-NA-FRENTE-0912
check(!creatorBridge.submitMessage.includes('one click'), 'checkout does not make an unverified click-count promise')
check(creatorBridge.submitMessage.length <= 500, 'Stripe custom text stays under its documented limit')
check(creatorBridge.lineItemDescription.length <= 500, 'Stripe product description stays under its documented limit')

const policySource = read('lib/growth/checkoutValueContext.ts')
check(!policySource.includes('/api/'), 'policy cannot create a checkout or mutate data')
check(!/\$\d/.test(policySource), 'policy contains no copied commercial price')
check(policySource.includes('TRIAL_BALANCE_BRIDGE_COST'), 'output math imports the canonical per-film cost')
check(policySource.includes('TRIAL_BALANCE_BRIDGE_DURATION'), 'output label imports the canonical duration')
check(!policySource.includes("creditCostForDuration('fast'"), 'no standard count is made in Kineo 1 (Fast) any more') // KINEO-PAGINAS-QUE-VENDEM-2026-10-12
check(policySource.includes("creditCostForDuration('cinematic_ai', true, 60, input.regra)"), 'standard Seedance count uses the canonical engine-cost function')
check(policySource.includes("creditCostForDuration('cinematic_hollywood', true, 60)"), 'standard Kling count uses the canonical engine-cost function')

const route = read('app/api/stripe/checkout/route.ts')
check(route.includes("import { buildCheckoutValueContext } from '@/lib/growth/checkoutValueContext'"), 'live route imports the executable policy')
check(route.includes('const checkoutValueContext = buildCheckoutValueContext({'), 'live route executes the policy')
check(route.includes(': checkoutValueContext.lineItemDescription ?? annualLineItemDescription('), 'campaign description reaches the Stripe line item')
check(route.includes('message: checkoutValueContext.submitMessage'), 'settlement copy reaches Stripe custom text')
check((route.match(/checkout_value_context: checkoutValueContext\.version/g) ?? []).length >= 3, 'version reaches event, Session and Subscription metadata')
check(route.includes('checkout_value_variant: checkoutValueContext.variant'), 'variant is attributable')
check(route.includes('line_items: sessionParams.line_items'), 'idempotency signature covers displayed product copy')
check(route.includes('custom_text: sessionParams.custom_text'), 'idempotency signature covers submit copy')
check(route.includes('version: 8'), 'subscription idempotency payload is versioned after session-window change') // v8: KINEO-MOEDA-LOCAL-2026-09-09
check(route.includes('kineo-sub-v6:'), 'subscription idempotency namespace is advanced for the new expiry')
const executableRoute = route.replace(/\/\/.*$/gm, '')
check(!/\bpayment_method_types\s*:/.test(executableRoute), 'dynamic payment methods stay enabled')

const webhook = read('app/api/stripe/webhook/route.ts')
for (const field of ['intent_campaign', 'checkout_value_context', 'checkout_value_variant', 'checkout_value_output_count']) {
  check(webhook.includes(`${field}: session.metadata?.${field} ?? null`), `payment_success copies ${field}`)
}

const previewPath = 'docs/previews/CHECKOUT-VALUE-CONTEXT-2026-08-29.html'
check(fs.existsSync(path.join(root, previewPath)), 'before/after preview exists')
const preview = read(previewPath)
for (const marker of ['BEFORE · DESKTOP', 'AFTER · DESKTOP', 'BEFORE · MOBILE', 'AFTER · MOBILE', 'MEASUREMENT']) {
  check(preview.includes(marker), `preview contains ${marker}`)
}
check(!/https?:\/\//i.test(preview), 'preview has no external dependency')

console.log(`PASS — ${checks}/${checks} checkout value-context checks`)
