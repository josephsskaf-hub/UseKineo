#!/usr/bin/env node
// MONEY-TRUTH — contrato executável das promessas comerciais públicas.
//
// Sem rede, banco, env ou credencial. Executa os módulos canônicos reais e
// inspeciona apenas literais de código (comentários e números de concorrentes
// não entram no inventário). Rodar:
//   node scripts/test-money-truth-contract.mjs

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const requireFromRepo = createRequire(join(root, 'package.json'))
const ts = requireFromRepo('typescript')

function source(rel) {
  return readFileSync(join(root, rel), 'utf8')
}

function loadTs(rel, mocks = {}) {
  const filename = join(root, rel)
  const output = ts.transpileModule(readFileSync(filename, 'utf8'), {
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
    throw new Error(`${rel} tentou importar módulo não permitido no teste: ${id}`)
  }
  const execute = new Function('require', 'module', 'exports', 'process', `${output}\n//# sourceURL=${filename}`)
  execute(localRequire, module, module.exports, { env: {} })
  return module.exports
}

const engine = loadTs('lib/credits/engineCost.ts', {
  '@/lib/kling4PaidPolicy': loadTs('lib/kling4PaidPolicy.ts'),
  '@/lib/kling4PaidPricing': loadTs('lib/kling4PaidPricing.ts'),
})
const autopilot = loadTs('lib/autopilot/config.ts', {
  '@/lib/credits/engineCost': engine,
})
const checkout = loadTs('lib/checkoutPricing.ts', {
  '@/lib/credits/engineCost': engine,
  '@/lib/autopilot/config': autopilot,
})
const creditRule = loadTs('lib/credits/regraDoCredito2701.ts', { '@/lib/checkoutPricing': checkout })
const marketing = loadTs('lib/marketingPrice.ts', {
  '@/lib/credits/regraDoCredito2701': creditRule,
  '@/lib/checkoutPricing': checkout,
  '@/lib/credits/engineCost': engine,
})
// A porta de entrada (VERSAO B, 08/09) virou dependencia REAL de freeTierOffer.
// Carregamos o modulo de verdade, nunca um stub: um stub faria o contrato
// aprovar uma politica que a casa nao aplica.
const nomes = loadTs('lib/cinematic/nomeMotor0201.ts')
const omni = loadTs('lib/cinematic/geminiNaEsteiraChave2511.ts')
const freeFilm = loadTs('lib/freeFilmEngine.ts', {
  './kling4TrialPolicy': loadTs('lib/kling4TrialPolicy.ts'),
  './cinematic/nomeMotor0201': nomes, './cinematic/geminiNaEsteiraChave2511': omni,
  './cinematic/trialOmni0212': loadTs('lib/cinematic/trialOmni0212.ts'),
})
const entryPolicy = loadTs('lib/entryPolicy.ts', { './freeFilmEngine': freeFilm })
const freeTier = loadTs('lib/freeTierOffer.ts', {
  './freeFilmEngine': freeFilm,
  './credits/engineCost': engine,
  './entryPolicy': entryPolicy,
})
const engineLaunch = loadTs('lib/engineLaunch.ts', { './cinematic/nomeMotor0201': nomes, './cinematic/geminiNaEsteiraChave2511': omni })
const standard = loadTs('lib/seo/citacoesRotina1711.ts', { '../cinematic/nomeMotor0201': nomes, '../cinematic/geminiNaEsteiraChave2511': omni })
const publicRule = loadTs('lib/credits/regraDaVitrine2612.ts', { '@/lib/credits/regraDoCredito2701': creditRule })
const publicCredits = loadTs('lib/credits/vitrine2701.ts', {
  '@/lib/credits/engineCost': engine,
  '@/lib/credits/regraDaVitrine2612': publicRule,
  '@/lib/credits/regraDoCredito2701': creditRule,
  '@/lib/entryPolicy': entryPolicy,
  '@/lib/freeTierOffer': freeTier,
  '@/lib/marketingPrice': marketing,
})
const comparisons = loadTs('lib/comparisons.ts', {
  '@/lib/credits/vitrine2701': publicCredits,
  '@/lib/engineLaunch': engineLaunch,
  '@/lib/seo/citacoesRotina1711': standard,
  '@/lib/checkoutPricing': checkout,
  '@/lib/freeTierOffer': freeTier,
  '@/lib/marketingPrice': marketing,
  '@/lib/ads/team': loadTs('lib/ads/team.ts'),
})

let passed = 0
const failures = []
function check(name, fn) {
  try {
    fn()
    passed += 1
    console.log(`✓ ${name}`)
  } catch (error) {
    failures.push({ name, error })
    console.error(`✗ ${name}`)
    console.error(`  ${error instanceof Error ? error.message : String(error)}`)
  }
}

const qualities = [
  'fast',
  'cinematic_ai',
  'cinematic_h3',
  'cinematic_kling',
  'cinematic_veo',
  'cinematic_hollywood',
  'cinematic_omni',
  'presenter',
  'avatar',
]

console.log('\nMONEY-TRUTH — economia canônica e inventário público\n')

for (const quality of qualities) {
  check(`${quality}: marketing usa o custo real de 60s`, () => {
    assert.equal(
      marketing.creditsPerReferenceVideo(quality),
      engine.creditCostForDuration(quality, true, 60),
    )
  })
}

for (const tier of ['starter', 'basic', 'pro']) {
  for (const quality of ['fast', 'cinematic_ai', 'cinematic_h3', 'cinematic_kling', 'cinematic_hollywood']) {
    check(`${tier}/${quality}: quantidade = grant ÷ custo de 60s`, () => {
      const expected = Math.floor(
        checkout.TIER_CREDITS[tier] / engine.creditCostForDuration(quality, true, 60),
      )
      assert.equal(marketing.videosPerMonth(tier, quality), expected)
    })
  }
}

for (const [id, credits] of Object.entries({
  starter: checkout.PACK_CREDITS.starter,
  starter290: checkout.PACK_CREDITS.starter290,
  ...checkout.TOPUP_CREDITS,
})) {
  // O nome e o custo públicos vêm dos módulos de produção da vitrine.
  // catálogo público); custo do 15 s = creditCostForDuration, créditos vendidos intactos.
  check(`${id}: mix anunciado não inventa parcelas zero`, () => {
    const safe = Math.max(0, Math.floor(credits))
    const longCost = marketing.creditsPerReferenceVideo('cinematic_ai')
    const shortCost = engine.creditCostForDuration('cinematic_ai', true, marketing.SEEDANCE_SHORT_FILM_SECONDS)
    const long = Math.floor(safe / longCost)
    const short = Math.floor((safe - long * longCost) / shortCost)
    const noun = `${marketing.SEEDANCE_SHORT_FILM_SECONDS}-second Seedance film`
    const parts = []
    if (long > 0) parts.push(marketing.formatResultCount(long, 'Seedance film'))
    if (short > 0) parts.push(marketing.formatResultCount(short, noun))
    const expected = parts.length > 0 ? parts.join(' plus ') : marketing.formatResultCount(0, noun)
    assert.equal(marketing.SEEDANCE_SHORT_FILM_SECONDS, 15)
    const actual = marketing.describeSeedanceMix(credits)
    assert.equal(actual, expected)
    assert.doesNotMatch(actual, /(?:^|\s)0\s+(?:Seedance|Kineo)/)
  })
}

check('trial traduz grant pelo custo Seedance de 60s', () => {
  // 08/09: sob a porta unica de $1 o grant em vigor e CARD_ENTRY_TRIAL_CREDITS,
  // nao o espelho historico TRIAL_GRANT_CREDITS_COPY. A verificacao passa a ler
  // O MESMO seletor que o codigo usa — se a porta mudar, ela acompanha sozinha.
  const grantEmVigor = entryPolicy.CARD_ENTRY_ONLY
    ? entryPolicy.CARD_ENTRY_TRIAL_CREDITS
    : freeTier.TRIAL_GRANT_CREDITS_COPY
  assert.equal(
    freeTier.TRIAL_FILMS,
    Math.floor(grantEmVigor / engine.creditCostForDuration('cinematic_ai', true, 60)),
  )
})

check('valor de créditos no Creator deriva de preço e grant canônicos', () => {
  assert.equal(
    marketing.planCreditSpendUsd('basic', 10),
    (checkout.TIER_PRICES.basic.usd / 100) * (10 / checkout.TIER_CREDITS.basic),
  )
  // Escada 9/19/39. Dez dos 150 créditos de US$ 19 custam US$ 1,27.
  assert.equal(checkout.TIER_PRICES.basic.usd, 1900)
  assert.equal(checkout.TIER_CREDITS.basic, 150)
  assert.equal(marketing.formatUsd(marketing.planCreditSpendUsd('basic', 10)), '$1.27')
})

check('checker canônico de pricing fica verde', () => {
  assert.deepEqual(checkout.checkPricingInvariants(), [])
})

check('moeda de referência canônica permanece USD em qualquer país', () => {
  for (const country of [null, 'US', 'BR', 'IN', 'NG']) {
    assert.equal(checkout.resolveCheckoutCurrency(country), 'usd')
  }
})

check('disclosure público separa referência USD, liquidação BRL e taxas do banco', () => {
  assert.match(marketing.CHECKOUT_CURRENCY_DISCLOSURE, /lists reference plan prices in USD/i)
  assert.match(marketing.CHECKOUT_CURRENCY_DISCLOSURE, /Customers in Brazil pay in reais \(BRL\) at checkout/i)
  assert.match(marketing.CHECKOUT_CURRENCY_DISCLOSURE, /checkout shows the final charge currency/i)
  assert.match(marketing.CHECKOUT_CURRENCY_DISCLOSURE, /your bank may add conversion or cross-border fees/i)
  assert.doesNotMatch(marketing.CHECKOUT_CURRENCY_DISCLOSURE, /Kineo converts|shown in local currency/i)
})

check('packs mortos não mantêm chaves BRL/INR na rota Stripe', () => {
  const route = source('app/api/stripe/checkout/route.ts')
  for (const name of ['PACK_PRICES', 'PACK290_PRICES']) {
    const declaration = route.match(new RegExp(`const ${name}:[^\\n]+`))?.[0] ?? ''
    assert.match(declaration, /\{ usd:/, `${name} sem chave USD`)
    assert.doesNotMatch(declaration, /\b(?:brl|inr):/i, `${name} ainda tem chave regional morta`)
  }
})

check('rota aposentada não promete moeda local', () => {
  const literals = literalText('app/api/admin/send-india-price/route.ts')
  assert.match(literals, /listed and charged in USD/i)
  assert.doesNotMatch(literals, /shown in local currency/i)
})

const requiredReferences = {
  'app/api/stripe/checkout/route.ts': [
    'TIER_CREDITS.basic',
    'TOPUP_CREDITS.topup100',
    'describeSeedanceMix',
    'videosForCredits',
  ],
  'app/pricing/PricingClient.tsx': [
    'creditsPerReferenceVideo',
    'videosPerMonth',
    'TIER_CREDITS.pro',
  ],
  'components/PricingCards.tsx': ['videosPerMonth'],
  'components/WelcomeOfferModal.tsx': ['TIER_CREDITS.basic', 'TIER_CREDITS.pro', 'videosPerMonth'],
  'components/Creator30OfferModal.tsx': ['TIER_CREDITS.basic', 'videosPerMonth', 'Claim {percent}% off'],
  'components/UpgradeModal.tsx': ['videosPerMonth'],
  'app/(dashboard)/generate/LowCreditsUpsell.tsx': ['videosPerMonth'],
  // The approved slider replaced fixed pack cards; guard its actual pricing and capacity callers.
  'components/CreditsTopupModal.tsx': ['sliderPriceUsdMinor(amount)', '<CreditMinutesSummary credits={amount} live />'],
  'components/AvatarLandingClient.tsx': ["creditsPerReferenceVideo('avatar')"],
  'components/StructuredData.tsx': ["videosPerMonth('basic', 'cinematic_ai', REGRA)", "videosPerMonth('basic', 'fast')"],
  'components/TrialActiveBanner.tsx': ['TRIAL_FREE_FILM_SECONDS', 'filmeGratisNaCaixa(conta)'],
  // A linha não mede capacidade em filmes. Proteja os valores que a pessoa de fato vê.
  'components/TrialDowngradeModal.tsx': ['creditosDosPlanos(regraDaCompra)', '{firstMonthCredits} credits',
    "primaryCredits + '/month'", 'Creator · {TIER_CREDITS.basic} cr', '`${primaryName} · ${price}`'],
  // K17 replaced the single Creator snapshot constant with per-card calls.
  // Guard the canonical calculator and grant source, not the old symbol name;
  // test-plan-film-language executes the resulting Starter/Creator values.
  // sprint16h V1 (2026-09-27): the free panel now derives its film count from
  // TRIAL_KINEO1_FILMS (Kineo 1, the engine the 10-credit grant actually buys)
  // instead of TRIAL_FILMS (Seedance, which printed 0). Same intent: the number
  // comes from lib/freeTierOffer's calculator, never typed in the component.
  // KINEO-FILME-GRATIS-15S-2026-09-29 — reancorado com motivo: o painel grátis deriva do filme Seedance de 15 s (TRIAL_SEEDANCE15_FILMS).
  'components/ExitIntentOffer.tsx': ['TRIAL_SEEDANCE15_FILMS', 'videosPerMonth', 'TIER_CREDITS'],
  'components/PostVideoPaywall.tsx': ['packPriceLabel()', 'PACK_CREDITS.starter'],
  'app/(dashboard)/generate/Offer290Banner.tsx': [
    'OFFER290_FILM_SECONDS = PACK_ADVERTISED_SECONDS.starter290',
    "PACK_CREDITS.starter290 / creditCostForDuration('cinematic_ai', true, OFFER290_FILM_SECONDS)",
    'formatResultCount(OFFER290_FILMS',
  ],
  'app/(dashboard)/generate/GenerateClient.tsx': [
    "creditCostForDuration('cinematic_hollywood', true, duration)",
    // 2026-09-28: the ready-screen credits line no longer divides by the fixed
    // Seedance 60s reference (seedanceReferenceCost, removed); it counts with
    // the engine + duration just used. Same intent — derived, never typed:
    // the call site is anchored here and executed with the real engineCost in
    // scripts/test-creditos-restantes-e-resgate-2026-09-28.mjs.
    'readyCreditsLine({',
  ],
  'lib/growth/readyCreditsLine.ts': ['creditCostForDuration(q, input.isPaidAccount, seconds, input.regra)', 'engineLabelFor(q)'],
  'app/cheapest-ai-shorts-maker/ShortCostCalculator.tsx': [
    // The calculator moved from three direct 60s-only lookups to the Plan Fit
    // contract so engine + 35/60/90s + monthly volume share Checkout's ruler.
    // Anchoring the removed helper names made this inventory red while the
    // executed calculation was stronger. These needles describe behavior.
    'calculatePlanFit({ quality, seconds, monthlyFilms: videos, currency, regra })',
    "PUBLIC_ENGINES.filter((option) => option.quality !== 'cinematic_hollywood' || seconds === 60).map",
    'PUBLIC_DURATIONS.map',
    'oneFilm.filmCredits',
  ],
  'app/ai-video-upscaler/page.tsx': [
    "creditsPerReferenceVideo('cinematic_ai')",
    "planCreditSpendUsd('basic', ENHANCE_CREDITS)",
  ],
  'lib/growth/enginePageCatalog.ts': [
    "creditsPerReferenceVideo('cinematic_h3')",
    "videosPerMonth('basic', 'cinematic_hollywood')",
    "videosPerMonth('pro', 'cinematic_hollywood')",
  ],
  'lib/comparisons.ts': ['KINEO_ENGINE_METERING', 'TIER_CREDITS.starter', 'creditsPerReferenceVideo'],
  'lib/kineoFacts.ts': ['creditsPerReferenceVideo', 'videosPerMonth'],
}

check('o modal de pacotes fixos saiu do editor', () => {
  assert.doesNotMatch(source('app/(dashboard)/generate/GenerateClient.tsx'), /<UpgradeModal|TOPUP_CREDITS[.]topup300|Kling 4[.]0 films . best value/)
})

// Since 36273d3c1 H3 is an archive. Never reintroduce a per-plan sales claim.
check('H3 and H3 Max stay out of purchasable monthly examples', () => {
  const catalog = source('lib/growth/enginePageCatalog.ts')
  const retired = catalog.match(/export const OFFER_RETIRED_ENGINE_SLUGS[^\n]*/)?.[0] ?? ''
  for (const slug of ['minimax-h3', 'minimax-h3-max']) assert.ok(retired.includes("'" + slug + "'"))
  assert.doesNotMatch(catalog, /videosPerMonth\([^)]*['"]cinematic_h3(?:max)?['"]/)
  assert.match(catalog, /!OFFER_RETIRED_ENGINE_SLUGS\.includes\(slug\)/)
})

for (const [file, needles] of Object.entries(requiredReferences)) {
  for (const needle of needles) {
    check(`${file}: ancora ${needle}`, () => {
      assert.ok(source(file).includes(needle), `referência ausente: ${needle}`)
    })
  }
}

check('fim do teste: preço e créditos das duas regras, sem promessa de capacidade', () => {
  const src = source('components/TrialDowngradeModal.tsx').replace(/\r/g, '')
  const firstMonth = loadTs('lib/billing/monthlyFirstMonthOffer.ts', { '@/lib/billing/annualWelcomeOffer': {} })
  function verify(text) {
    const calc = text.slice(text.indexOf('const TIER_CREDITS ='), text.indexOf('// ═══ KINEO-PORTA-1DOLAR-NO-FIM-DO-TRIAL', text.indexOf('const TIER_CREDITS =')))
    const label = text.match(/const price = trialDoor\.visible[\s\S]*?\n\s*: null/)[0]
    const { formatCheckoutMoney, getTierPrice, getIntroPrice, hasIntroOffer, INTRO_CREDITS, CURRENCY_DISPLAY } = checkout
    const scope = { formatCheckoutMoney, getTierPrice, getIntroPrice, hasIntroOffer, INTRO_CREDITS, CURRENCY_DISPLAY,
      creditosDosPlanos: creditRule.creditosDosPlanos, currency: 'usd', region: 'standard', trialDoor: { visible: false }, metade: 0, monthlyFirstMonthMinor: firstMonth.monthlyFirstMonthMinor }
    const compute = new Function(...Object.keys(scope), 'regraDaCompra', 'TRIAL_CTA_PRIMARY_TIER',
      calc + '\n' + label + '\nreturn {price, primaryCredits, firstMonthCredits}')
    for (const rule of ['filme', 'segundo']) for (const tier of ['starter', 'basic']) {
      const intro = checkout.hasIntroOffer(tier, 'usd', 'standard')
      const credits = creditRule.creditosDosPlanos(rule)[tier]
      const money = n => checkout.formatCheckoutMoney('usd', n)
      const price = (intro ? money(checkout.getIntroPrice(tier,'usd','standard')) + ' first month, then ' : '') +
        money(checkout.getTierPrice(tier,'usd','standard')) + '/month · ' + checkout.CURRENCY_DISPLAY.usd.label
      assert.deepEqual(compute(...Object.values(scope), rule, tier), { price, primaryCredits: credits,
        firstMonthCredits: intro ? checkout.INTRO_CREDITS[tier] : credits })
      // January 2027: the button says what this account pays today, and the same credits.
      if (!intro) assert.deepEqual(compute(...Object.values({ ...scope, metade: 50 }), rule, tier), { primaryCredits: credits, firstMonthCredits: credits,
        price: money(firstMonth.monthlyFirstMonthMinor(checkout.getTierPrice(tier,'usd','standard'), 50)) + ' first month, then ' + price })
    }
    assert.doesNotMatch(text.slice(text.indexOf('<div data-trial-line')), /films?\s*(?:\/|per)\s*month|per (?:AI )?film|videosPerMonth/i)
  }
  verify(src)
  for (const bad of [src.replace('creditosDosPlanos(regraDaCompra)', "creditosDosPlanos('filme')"),
    src.replace('getTierPrice(TRIAL_CTA_PRIMARY_TIER,', "getTierPrice('basic',"),
    src.replace('Your trial ended', 'Your trial ended · 10 films/month')]) assert.throws(() => verify(bad), assert.AssertionError)
})

function literalText(file) {
  const sf = ts.createSourceFile(file, source(file), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const values = []
  function visit(node) {
    if (
      ts.isStringLiteral(node) ||
      ts.isNoSubstitutionTemplateLiteral(node) ||
      ts.isTemplateHead(node) ||
      ts.isTemplateMiddle(node) ||
      ts.isTemplateTail(node)
    ) {
      values.push(node.text)
    }
    ts.forEachChild(node, visit)
  }
  visit(sf)
  return values.join('\n')
}

const stalePublicPatterns = [
  /140 credits(?:\s*\/\s*month)?/i,
  /320 credits(?:\s*\/\s*month)?/i,
  /1 Hollywood film included \(or ~7/i,
  /Creator Mode[^\n]*then 1 credit/i,
  /AI Generated (?:uses |)20(?: credits)?/i,
  /Seedance[^\n]{0,24}20 credits/i,
  /Veo[^\n]{0,24}90 credits/i,
  /Avatar[^\n]{0,24}120 credits/i,
  /roughly seven cinematic/i,
]

const publicFiles = [
  'app/api/stripe/checkout/route.ts',
  'app/pricing/PricingClient.tsx',
  'components/PricingCards.tsx',
  'components/WelcomeOfferModal.tsx',
  'components/Creator30OfferModal.tsx',
  'components/UpgradeModal.tsx',
  'components/CreditsTopupModal.tsx',
  'components/AvatarLandingClient.tsx',
  'components/StructuredData.tsx',
  'components/TrialActiveBanner.tsx',
  'components/TrialDowngradeModal.tsx',
  'components/ExitIntentOffer.tsx',
  'components/PostVideoPaywall.tsx',
  'app/(dashboard)/generate/LowCreditsUpsell.tsx',
  'app/(dashboard)/generate/Offer290Banner.tsx',
  'app/(dashboard)/generate/GenerateClient.tsx',
  'lib/growth/readyCreditsLine.ts',
  'app/cheapest-ai-shorts-maker/ShortCostCalculator.tsx',
  'app/cheapest-ai-shorts-maker/page.tsx',
  'app/ai-shorts-without-filming/page.tsx',
  'app/ai-robot-video-generator/page.tsx',
  'app/omni-flash-vs-sora/page.tsx',
  'app/ai-video-generator/[engine]/page.tsx',
  'lib/growth/enginePageCatalog.ts',
  'app/ai-video-generator/page.tsx',
  'app/ai-video-upscaler/page.tsx',
  'lib/kineoFacts.ts',
]

for (const file of publicFiles) {
  const literals = literalText(file)
  for (const pattern of stalePublicPatterns) {
    check(`${file}: sem literal comercial antigo ${pattern}`, () => {
      assert.doesNotMatch(literals, pattern)
    })
  }
}

check('comparações: literais Kineo antigos morreram sem varrer dados dos concorrentes', () => {
  const literals = literalText('lib/comparisons.ts')
  const kineoOnly = [
    /Kineo[^\n]{0,240}(?:Fast 1|Fast video (?:is|costs|costing) 1|AI Generated 20)/i,
    /Kineo Starter[^\n]{0,80}(?:for |: )25 credits/i,
    /Kineo counts render engines:[^\n]*(?:Fast 1|AI Generated 20)/i,
    /Kineo[^\n]{0,160}4\.90 for a first month/i,
  ]
  for (const pattern of kineoOnly) assert.doesNotMatch(literals, pattern)
})

check('comparações: preço derivado não pode sair como placeholder literal', () => {
  for (const file of ['lib/comparisons.ts', 'app/alternatives/[competitor]/page.tsx']) {
    assert.doesNotMatch(
      literalText(file),
      /\$\{(?:K\(|TIER_|STARTER_|KINEO_)/,
      `${file} contém interpolação escrita dentro de string comum`,
    )
  }
})

check('comparações: Kineo vs Submagic usa o preço e o nome atuais do Standard', () => {
  const pair = comparisons.PAIRS.find((item) => item.slug === 'kineo-vs-submagic')
  assert.ok(pair, 'par kineo-vs-submagic ausente')
  const renderedContract = JSON.stringify(pair)
  // KINEO-FILME-GRATIS-15S-2026-09-29 — reancorado com motivo: as comparações medem o Kineo pelo Seedance 1.5 (Kineo 1 fora do catálogo).
  const engineName = standard.STANDARD_FILM_NAME
  assert.equal(engineName, 'Gemini Omni Flash 1.2')
  const cost = engine.creditCostForDuration('cinematic_ai', true, 60, publicRule.REGRA_DA_VITRINE)
  assert.ok(renderedContract.includes(`60-second ${engineName} film costing ${cost} credits`))
  assert.doesNotMatch(renderedContract, /Kineo 1/)
  assert.ok(
    renderedContract.includes(
      `Kineo Starter is ${checkout.formatCheckoutMoney('usd', checkout.TIER_PRICES.starter.usd)}/month`,
    ),
    'preço Starter derivado não chegou ao objeto renderizado',
  )
  assert.doesNotMatch(renderedContract, /\$\{|4\.90 for a first month|Fast video costing 1\b/i)
})

check('calculadora não mantém tabela numérica paralela de custo', () => {
  assert.doesNotMatch(source('app/cheapest-ai-shorts-maker/ShortCostCalculator.tsx'), /creditCost:\s*(?:1|20|50)\b/)
})

check('topup100 preserva ID legado sem prometer 100 créditos', () => {
  const literals = literalText('app/api/stripe/checkout/route.ts')
  assert.match(source('app/api/stripe/checkout/route.ts'), /topup100/)
  assert.doesNotMatch(literals, /\+100 credits|One-time:\s*100 credits|5 AI-generated videos/i)
})

console.log(`\n${passed} verificações passaram; ${failures.length} falharam.`)
if (failures.length > 0) process.exit(1)
