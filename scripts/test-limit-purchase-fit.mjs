// limit_purchase_fit_v1 — deterministic contract tests.
// No network, database, credentials or production writes.

import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

function findTsc(base) {
  let dir = base
  for (let depth = 0; depth < 8; depth += 1) {
    const candidate = join(dir, 'node_modules', 'typescript', 'bin', 'tsc')
    if (existsSync(candidate)) return candidate
    const parent = dirname(dir)
    if (parent === dir) break
    dir = parent
  }
  throw new Error('TypeScript compiler not found')
}

const temp = mkdtempSync(join(tmpdir(), 'kineo-limit-purchase-fit-'))
const sourceDir = join(temp, 'src')
const outDir = join(temp, 'out')
mkdirSync(sourceDir, { recursive: true })

for (const [source, destination] of [
  ['lib/growth/limitPurchaseFit.ts', 'limitPurchaseFit.ts'],
  ['lib/growth/topupEligibility.ts', 'topupEligibility.ts'],
  ['lib/checkoutPricing.ts', 'checkoutPricing.ts'],
  ['lib/credits/engineCost.ts', 'engineCost.ts'],
  ['lib/credits/regraDoCredito2701.ts', 'regraDoCredito2701.ts'],
  ['lib/kling4PaidPolicy.ts', 'kling4PaidPolicy.ts'],
  ['lib/kling4PaidPricing.ts', 'kling4PaidPricing.ts'],
  ['lib/autopilot/config.ts', 'autopilotConfig.ts'],
]) {
  const content = readFileSync(join(root, source), 'utf8')
    .replace(/from '@\/lib\/checkoutPricing'/g, "from './checkoutPricing'")
    .replace(/from '@\/lib\/growth\/topupEligibility'/g, "from './topupEligibility'")
    .replace(/from '@\/lib\/credits\/engineCost'/g, "from './engineCost'")
    .replace(/from '@\/lib\/autopilot\/config'/g, "from './autopilotConfig'")
    .replace(/from '@\/lib\/(?:credits\/regraDoCredito2701|kling4PaidPolicy|kling4PaidPricing)'/g,
      dep => "from './" + dep.split('/').at(-1))
  writeFileSync(join(sourceDir, destination), content)
}

if (process.argv.includes('--transpile-only')) {
  const { transpileFixtures } = await import('./test-support/transpile-fixtures-45b.mjs')
  transpileFixtures(sourceDir, outDir)
} else execFileSync(process.execPath, [
  findTsc(root),
  join(sourceDir, 'limitPurchaseFit.ts'),
  join(sourceDir, 'topupEligibility.ts'),
  join(sourceDir, 'checkoutPricing.ts'),
  join(sourceDir, 'engineCost.ts'),
  join(sourceDir, 'autopilotConfig.ts'),
  '--outDir', outDir,
  '--rootDir', sourceDir,
  '--module', 'commonjs',
  '--target', 'es2022',
  '--moduleResolution', 'node',
  '--skipLibCheck',
], { stdio: 'pipe' })
writeFileSync(join(outDir, 'package.json'), JSON.stringify({ type: 'commonjs' }))

const requireFromTemp = createRequire(join(outDir, 'runner.cjs'))
const fit = requireFromTemp(join(outDir, 'limitPurchaseFit.js'))
const pricing = requireFromTemp(join(outDir, 'checkoutPricing.js'))

let total = 0
let failed = 0
function check(name, condition, detail = '') {
  total += 1
  if (condition) return
  failed += 1
  console.error(`FAIL ${name}${detail ? ` — ${detail}` : ''}`)
}

console.log('\nKINEO — limit_purchase_fit_v1\n')

const zeroToKling = fit.calculateLimitPurchaseFit({ balance: 0, requiredCredits: 150, isSubscriber: false })
check('known shortage produces a fit contract', zeroToKling !== null)
check('exact shortfall is preserved', zeroToKling?.shortfall === 150)
check('Starter does not falsely cover 150', !zeroToKling?.fittingPlanIds.includes('starter'))
check('Creator covers 150 with its canonical first-purchase grant', zeroToKling?.fittingPlanIds.includes('basic') && fit.firstPurchaseCredits('basic') >= 150)
check('Studio also covers 150 using canonical grant', zeroToKling?.fittingPlanIds.includes('pro') && fit.firstPurchaseCredits('pro') >= 150)
check('Creator is the smallest current subscription that covers 150', zeroToKling?.recommended?.type === 'plan' && zeroToKling?.recommended?.id === 'basic')
check('a non-subscriber is never offered a top-up checkout would reject', zeroToKling?.fittingTopupIds.length === 0 && zeroToKling?.topupPurchasable === false)

const partialToSeedance = fit.calculateLimitPurchaseFit({ balance: 21, requiredCredits: 25, isSubscriber: false })
check('partial balance shortfall is exact', partialToSeedance?.shortfall === 4)
check('Starter is the smallest fitting plan', partialToSeedance?.recommended?.type === 'plan' && partialToSeedance?.recommended?.id === 'starter')
check('partial free balance still does not grant top-up eligibility', partialToSeedance?.fittingTopupIds.length === 0 && partialToSeedance?.recommended?.type !== 'topup')
const eligibility = requireFromTemp(join(outDir, 'topupEligibility.js'))
const none = c => c != null && c.recommended === null && c.fittingTopupIds.length === 0 && c.fittingPlanIds.length === 0
for (const plan of ['starter', 'basic', 'pro', 'business', 'basic_trial', undefined]) {
  const actual = fit.calculateLimitPurchaseFit({ balance: 21, requiredCredits: 25, isSubscriber: true, plan })
  check('live account uses server preview only for ' + plan, none(actual) && !actual.topupPurchasable)
}
// Caso real da política, com dados sintéticos. Nenhuma compra local substitui a prévia do servidor.
const basicRequest = { balance: 51, requiredCredits: 150, isSubscriber: true, plan: 'basic' }
const closedBasic = fit.calculateLimitPurchaseFit(basicRequest)
check('basic 51/150 has a 99-credit shortfall and no local recommendation with packs closed',
  closedBasic?.shortfall === 99 && closedBasic.accountState === 'subscriber' &&
  closedBasic.topupPurchasable === false && none(closedBasic) &&
  !fit.limitPurchaseChoiceFits(closedBasic, { type: 'topup', id: 'topup300' }))
// As provas históricas continuam exercitando os pacotes no módulo isolado, com a chave aberta.
const oldSwitch = eligibility.TOPUP_SALES_OPEN
check('legacy pack gate is closed in the actual product', oldSwitch === false)
try {
  eligibility.TOPUP_SALES_OPEN = true
  const paidPartial = fit.calculateLimitPurchaseFit({ balance: 21, requiredCredits: 25, isSubscriber: true, plan: 'starter' })
  check('simulated open packs: paid Starter gets the smallest fitting canonical top-up', paidPartial?.recommended?.type === 'topup' && paidPartial?.recommended?.id === 'topup40' && pricing.TOPUP_CREDITS.topup40 >= paidPartial.shortfall)

  const subscriber = fit.calculateLimitPurchaseFit(basicRequest)
  check('simulated open packs: subscriber receives no second-plan recommendation', subscriber?.fittingPlanIds.length === 0)
  check('simulated open packs: subscriber gets the smallest fitting top-up', subscriber?.recommended?.type === 'topup' && subscriber?.recommended?.id === 'topup300')
  check('simulated open packs: subscriber recommendation covers exact request', fit.limitPurchaseChoiceFits(subscriber, subscriber.recommended))
} finally {
  eligibility.TOPUP_SALES_OPEN = oldSwitch
}
check('basic 51/150 uses server preview again after the simulation', none(fit.calculateLimitPurchaseFit(basicRequest)))
const hugeRequest = fit.calculateLimitPurchaseFit({ balance: 0, requiredCredits: 500, isSubscriber: false })
check('no option is represented honestly', hugeRequest?.recommended === null)
check('no fitting option counts remain zero', hugeRequest?.fittingPlanIds.length === 0 && hugeRequest?.fittingTopupIds.length === 0)

check('no shortage returns null', fit.calculateLimitPurchaseFit({ balance: 30, requiredCredits: 25, isSubscriber: false }) === null)
check('unknown balance returns null', fit.calculateLimitPurchaseFit({ balance: null, requiredCredits: 25, isSubscriber: false }) === null)
check('invalid requirement returns null', fit.calculateLimitPurchaseFit({ balance: 0, requiredCredits: 0, isSubscriber: false }) === null)

check('balance buckets are bounded', fit.creditAmountBucket(0) === 'zero' && fit.creditAmountBucket(24) === '1_24' && fit.creditAmountBucket(200) === '200_plus')
const telemetry = fit.limitPurchaseFitTelemetry(zeroToKling)
check('telemetry carries no exact credit values', !Object.keys(telemetry).some((key) => ['balance', 'required_credits', 'shortfall'].includes(key)))
check('telemetry uses versioned categorical contract', telemetry.version === 'limit_purchase_fit_v1' && telemetry.required_bucket === '100_199')

check('first-purchase grant never exceeds recurring grant', ['starter', 'basic', 'pro'].every((tier) => fit.firstPurchaseCredits(tier) <= pricing.TIER_CREDITS[tier]))
check('starter first-purchase grant is canonical', fit.firstPurchaseCredits('starter') === Math.min(pricing.TIER_CREDITS.starter, pricing.INTRO_CREDITS.starter))
check('creator first-purchase grant is canonical', fit.firstPurchaseCredits('basic') === Math.min(pricing.TIER_CREDITS.basic, pricing.INTRO_CREDITS.basic))
check('Studio first-purchase grant is canonical', fit.firstPurchaseCredits('pro') === pricing.TIER_CREDITS.pro)
const client = readFileSync(join(root, 'app/(dashboard)/generate/GenerateClient.tsx'), 'utf8')
check('GenerateClient imports the executed fit helper', client.includes("from '@/lib/growth/limitPurchaseFit'"))
check('no sale in old modal', !/<UpgradeModal|upgradeModalCheckout\.launch|topupCheckout\.launch/.test(client))
check('fit uses plan, balance and requested cost', /calculateLimitPurchaseFit\(\{[^}]*balance: credits,[^}]*requiredCredits: selectedCost,[^}]*plan: serverPlanName/.test(client))
check('plans receive the current request', client.includes('editorPlansHref(destino') && client.includes("withIntentCampaign('/pricing')"))
check('the transfer measures request and balance', /trackEvent\('film_credit_plans_opened', \{[^}]*credits: credits [^}]*required_credits: selectedCost/.test(client))
check('no offer from the retired wall', !/trackEvent\('limit_purchase_fit_(viewed|clicked)|fits_request:/.test(client))

console.log(`\n${total - failed}/${total} checks passed`)
if (failed > 0) process.exit(1)
