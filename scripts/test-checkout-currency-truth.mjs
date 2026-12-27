#!/usr/bin/env node
// KINEO-CURRENCY-TRUTH-2026-09-01
// Contrato sem rede/credencial: a moeda real do checkout governa a copy e
// nenhuma superfície de venda volta a prometer conversão automática.

import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const requireFromRepo = createRequire(join(root, 'package.json'))
const ts = requireFromRepo('typescript')
const source = (rel) => readFileSync(join(root, rel), 'utf8')
const sourceFiles = (rel) =>
  readdirSync(join(root, rel), { recursive: true })
    .filter((entry) => /\.(?:ts|tsx)$/.test(String(entry)))
    .map((entry) => join(rel, String(entry)))

function stringLiterals(rel) {
  const filename = join(root, rel)
  const parsed = ts.createSourceFile(
    filename,
    source(rel),
    ts.ScriptTarget.ES2022,
    true,
    rel.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  )
  const values = []
  const visit = (node) => {
    if (
      ts.isStringLiteral(node) ||
      ts.isNoSubstitutionTemplateLiteral(node) ||
      node.kind === ts.SyntaxKind.TemplateHead ||
      node.kind === ts.SyntaxKind.TemplateMiddle ||
      node.kind === ts.SyntaxKind.TemplateTail
    ) {
      values.push(node.text)
    }
    ts.forEachChild(node, visit)
  }
  visit(parsed)
  return values
}

function loadTs(rel, mocks = {}) {
  const filename = join(root, rel)
  const output = ts.transpileModule(source(rel), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
    fileName: filename,
  }).outputText
  const module = { exports: {} }
  const localRequire = (id) => {
    if (Object.prototype.hasOwnProperty.call(mocks, id)) return mocks[id]
    throw new Error(rel + ' imported unexpected module: ' + id)
  }
  new Function('require', 'module', 'exports', output)(localRequire, module, module.exports)
  return module.exports
}

const engine = createOfflineLoader()('lib/credits/engineCost.ts')
const autopilot = loadTs('lib/autopilot/config.ts', {
  '@/lib/credits/engineCost': engine,
})
const checkout = loadTs('lib/checkoutPricing.ts', {
  '@/lib/credits/engineCost': engine,
  '@/lib/autopilot/config': autopilot,
})
const marketing = loadTs('lib/marketingPrice.ts', {
  '@/lib/checkoutPricing': checkout,
  '@/lib/credits/engineCost': engine,
  '@/lib/credits/regraDoCredito2701': loadTs('lib/credits/regraDoCredito2701.ts', { '@/lib/checkoutPricing': checkout }), // KINEO-CREDITO-POR-SEGUNDO-2612
})

let checks = 0
const ok = (value, message) => { assert.ok(value, message); checks += 1 }
const equal = (actual, expected, message) => { assert.deepEqual(actual, expected, message); checks += 1 }

const disclosure =
  // KINEO-LEVA-2410: liquidação brasileira aprovada em 23/10; USD continua a referência.
  'Kineo lists reference plan prices in USD. Customers in Brazil pay in reais (BRL) at checkout. Elsewhere, the checkout shows the final charge currency; your bank may add conversion or cross-border fees.'

equal(Object.keys(checkout.CURRENCY_DISPLAY), ['usd'], 'checkout exposes only USD')
for (const country of [null, 'US', 'BR', 'IN', 'DE', 'PK']) {
  equal(checkout.resolveCheckoutCurrency(country), 'usd', String(country || 'unknown') + ' resolves to USD')
}
equal(marketing.CHECKOUT_CURRENCY_DISCLOSURE, disclosure, 'canonical disclosure states the real currency and bank caveat')
ok(marketing.CHECKOUT_CURRENCY_DISCLOSURE.includes(checkout.CURRENCY_DISPLAY.usd.label), 'disclosure derives the canonical USD label')
ok(!marketing.CHECKOUT_CURRENCY_DISCLOSURE.includes('automatically'), 'disclosure does not promise automatic conversion')

const requiredUses = {
  'app/KineoLanding.tsx': 2,
  'components/StructuredData.tsx': 2,
  'app/pricing/PricingClient.tsx': 3,
  'components/PricingCards.tsx': 2,
  'app/cheapest-ai-shorts-maker/page.tsx': 2,
  'app/(dashboard)/generate/GenerateClient.tsx': 3,
}
for (const [file, minimum] of Object.entries(requiredUses)) {
  const matches = source(file).match(/CHECKOUT_CURRENCY_DISCLOSURE/g) ?? []
  ok(matches.length >= minimum, file + ' imports and renders the canonical disclosure')
}

const home = source('app/KineoLanding.tsx')
const structured = source('components/StructuredData.tsx')
// KINEO-REANCORA-FAQ-2026-09-07 — a trava exigia a ADJACÊNCIA literal
// `{CHECKOUT_CURRENCY_DISCLOSURE} New accounts get free credits`. As duas
// frases ganharam `<UiLabel>` por dentro e deixaram de ser vizinhas no texto,
// sem que uma vírgula da resposta mudasse para quem lê a página. É a quinta
// vez hoje que uma trava casa com FORMA e morre no primeiro wrapper. Agora ela
// exige a mesma verdade por estrutura: a resposta VISÍVEL do "quanto custa"
// carrega a divulgação canônica de moeda E a frase dos créditos grátis.
{
  const faq = (home.split('\n').find((l) => l.includes('CHECKOUT_CURRENCY_DISCLOSURE') && l.includes('<details')) ?? '')
  ok(faq.length > 0, 'the visible pricing FAQ answer exists on the home')
  ok(faq.includes('{CHECKOUT_CURRENCY_DISCLOSURE}'), 'visible home FAQ uses canonical disclosure')
  ok(faq.includes('Every new account${GRANT_COUNTRY_CLAUSE} starts free with ${TRIAL_CREDITS_SHOWN} credits') && faq.includes('${TRIAL_FIRST_FILM_PHRASE}'), 'same visible answer uses canonical grant, country clause and first film')
}
ok(structured.includes('${CHECKOUT_CURRENCY_DISCLOSURE} Every new account${GRANT_COUNTRY_CLAUSE} starts free with ${TRIAL_CREDITS_SHOWN} credits') && structured.includes('${TRIAL_FIRST_FILM_PHRASE}'), 'FAQ JSON-LD uses the same canonical disclosure and qualified grant')
ok(!home.includes(disclosure), 'visible FAQ does not duplicate the disclosure literal')
ok(!structured.includes(disclosure), 'JSON-LD does not duplicate the disclosure literal')

const pricing = source('app/pricing/PricingClient.tsx')
ok(pricing.includes('{CHECKOUT_CURRENCY_DISCLOSURE}'), 'pricing header renders the canonical disclosure')
ok(pricing.includes('${CHECKOUT_CURRENCY_DISCLOSURE}'), 'pricing FAQ renders the canonical disclosure')

// Scan every runtime TypeScript string, not a hand-picked list of the screens
// that happened to be wrong on 01/09. Comments may retain historical context;
// executable strings may never promise a currency the checkout does not use.
const runtimeFiles = ['app', 'components', 'lib'].flatMap(sourceFiles)
const forbidden = [
  /show it in your local currency/i,
  /shown in your local checkout currency/i,
  /switches to your local currency/i,
  /current local subscription prices/i,
  /local first-month and renewal price/i,
  /local prices matched to checkout/i,
  /checking local price/i,
  /local price loads before checkout/i,
]
for (const file of runtimeFiles) {
  const literals = stringLiterals(file)
  for (const pattern of forbidden) {
    ok(!literals.some((literal) => pattern.test(literal)), file + ' excludes stale promise ' + String(pattern))
  }
}

for (const file of ['app', 'components', 'lib'].flatMap(sourceFiles)) {
  ok(!/same price worldwide/i.test(source(file)), file + ' does not make the stale worldwide-price promise')
}

ok(source('app/cheapest-ai-shorts-maker/page.tsx').includes('USD prices matched to Checkout'), 'calculator landing names USD before checkout')
ok(source('app/cheapest-ai-shorts-maker/ShortCostCalculator.tsx').includes('Checking USD price…'), 'calculator loading state names USD')

const factsSource = source('lib/kineoFacts.ts')
ok(factsSource.includes('currencies: Object.values(CURRENCY_DISPLAY).map(({ label }) => label)'), 'AEO currency list derives from canonical checkout display')
ok(!factsSource.includes("currencies: ['USD', 'BRL', 'INR']"), 'AEO source does not retain the retired multi-currency list')
ok(source('app/facts/page.tsx').includes('Checkout currency: ${PRODUCT.currencies.join'), 'human facts page publishes the singular canonical checkout currency')
const llms = await createOfflineLoader({ globals: { Response } })('app/llms.txt/route.ts').GET().text()
ok(llms.includes('Published plan amounts are reference prices in USD. Customers in Brazil normally pay in BRL; check the checkout for the currency and amount.'), 'real llms.txt GET publishes USD references and Brazilian BRL settlement')
equal(checkout.checkPricingInvariants(), [], 'canonical pricing invariants remain green')

console.log('\n' + checks + '/' + checks + ' checkout currency-truth checks passed')
