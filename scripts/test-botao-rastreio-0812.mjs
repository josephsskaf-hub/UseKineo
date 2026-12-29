#!/usr/bin/env node
// KINEO-BOTAO-RASTREIO-0812 — guardião executável com mutantes (Faixa 3).
// Garante que a origem buy_creator_<página> sobreviva de /pricing até Stripe session.metadata e payment_success
// SEM quebrar nem perder a campanha MRR (mrr0610_v1_*), que viaja junto em mrr_campaign:
//   R1. conversionCheckoutHref preserva intent_campaign=buy_creator_<página> e envia mrr_campaign=mrr0610_v1_*.
//   R2. O lembrete mantém a origem nos seis planos/ciclos. As demais campanhas comuns usam o marcador MRR.
//   R3. PricingClient.tsx + conversionCheckoutHref: clique em plano preserva buy_creator_* + mrr_campaign.
//   R4. lib/stripe/guestCheckout.ts: buildGuestSubscriptionSessionParams propaga intent_campaign e mrr_campaign
//       para session.metadata e subscription_data.metadata (e omite mrr_campaign quando ausente).
//   R5. app/api/stripe/checkout/route.ts e app/api/stripe/webhook/route.ts propagam mrr_campaign + intent_campaign
//       até Stripe metadata e payment_success (logado, convidado e pack).
//   R6. Mutantes em memória, incluindo a perda de atribuição da retomada e do idioma da porta.
// Rodar: node scripts/test-botao-rastreio-0812.mjs

import { existsSync, readFileSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, posix } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const nodeRequire = createRequire(join(ROOT, 'package.json'))
const ts = nodeRequire('typescript')

const MRR_REL = 'lib/offers/mrrAttribution.ts'
const GUEST_REL = 'lib/stripe/guestCheckout.ts'
const CHECKOUT_REL = 'app/api/stripe/checkout/route.ts'
const WEBHOOK_REL = 'app/api/stripe/webhook/route.ts'
const PRICING_REL = 'app/pricing/PricingClient.tsx'

const disk = new Map()
const readSrc = (rel) => {
  if (!disk.has(rel)) disk.set(rel, readFileSync(join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n'))
  return disk.get(rel)
}

function resolveFile(rel) {
  for (const cand of [rel, `${rel}.ts`, `${rel}.tsx`, `${rel}/index.ts`]) {
    const abs = join(ROOT, cand)
    if (existsSync(abs) && statSync(abs).isFile()) return cand
  }
  return null
}

function loadModule(entry, overrides = {}) {
  const cache = new Map()
  const load = (rel) => {
    if (cache.has(rel)) return cache.get(rel).exports
    const src = overrides[rel] ?? readSrc(rel)
    const out = ts.transpileModule(src, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
      fileName: rel,
    }).outputText
    const mod = { exports: {} }
    cache.set(rel, mod)
    const req = (spec) => {
      let target = null
      if (spec.startsWith('@/')) target = resolveFile(spec.slice(2))
      else if (spec.startsWith('.')) target = resolveFile(posix.normalize(posix.join(posix.dirname(rel), spec)))
      if (target) return load(target)
      return nodeRequire(spec)
    }
    new Function('require', 'module', 'exports', out)(req, mod, mod.exports)
    return mod.exports
  }
  return load(entry)
}

function runSuite(overrides = {}) {
  const failures = []
  const check = (cond, label) => { if (!cond) failures.push(label) }

  const mrr = loadModule(MRR_REL, overrides)
  const guest = loadModule(GUEST_REL, overrides)
  const reminder = loadModule('lib/lifecycle/checkoutReminder2611.ts', overrides)
  const choices = loadModule('lib/growth/pricingPlanChoiceAttribution.ts', overrides)
  const handoff = loadModule('lib/growth/pricingTierHandoff.ts', overrides)
  for (const tier of ['starter','basic','pro']) for (const billing of ['monthly','annual']) {
    const mail = reminder.makeReminderLetter({tier,billing,mailbox:'fixture@example.invalid',recoveryUrl:null})
    const plan = new URL(mail.text.split('\n\n').at(-1))
    const params = Object.fromEntries(plan.searchParams)
    const campaign = choices.sanitizePricingIntentCampaign(params.intent_campaign)
    check(handoff.sanitizePricingTierHandoff(params.tier) === tier, 'plano original do lembrete')
    check(choices.pricingBillingHandoff(params).initialBilling === billing, 'ciclo original do lembrete')
    const href = '/api/stripe/checkout?' + new URLSearchParams({tier, billing, intent_campaign:campaign})
    const result = new URL(mrr.conversionCheckoutHref(href,'pricing',tier+'_'+billing),plan)
    check(result.searchParams.get('intent_campaign') === 'checkout_reminder_24h_2611','origem do lembrete preservada')
    check(result.searchParams.get('mrr_campaign') === mrr.MRR_CONVERSION_VERSION+'_pricing_'+tier+'_'+billing,'versão da oferta preservada')
    check(!result.searchParams.has('promo') && !result.searchParams.has('go'), 'sem reativar a oferta nem abrir o pagamento')
  }
  for (const [source,surface,offer] of [['checkout_reminder_24h_2611x','pricing','basic_monthly'],['checkout_reminder_24h_2611','upgrade','pro_annual'],['checkout_reminder_24h_2611','pricing','pass']]) {
    const href = mrr.conversionCheckoutHref('/api/stripe/checkout?intent_campaign='+source,surface,offer)
    check(!href.includes('checkout_reminder'), 'sem atribuir outro caminho ao lembrete')
  }

  // Cartoon → comparar planos → checkout. A escolha MRR acompanha a origem do editor.
  for (const tier of ['starter','basic','pro']) for (const billing of ['monthly','annual']) {
    const url = new URL('/api/stripe/checkout', 'https://www.usekineo.com')
    url.search = new URLSearchParams({ tier, billing, intent_campaign: 'cartoon_series', promo: 'KEPT' })
    const choice = tier + '_' + billing
    const tagged = new URL(mrr.conversionCheckoutHref(url.pathname + url.search, 'pricing', choice), url)
    check(tagged.searchParams.get('mrr_campaign') === mrr.MRR_CONVERSION_VERSION + '_pricing_' + choice, 'Cartoon mantém a atribuição do plano')
    tagged.searchParams.delete('mrr_campaign')
    check(tagged.href === url.href, 'Cartoon mantém origem e parâmetros de compra')
  }
  const route = '/api/stripe/checkout?tier=basic&billing=monthly&intent_campaign=cartoon_series'
  for (const [extra, surface, choice] of [
    ['_other','pricing','basic_monthly'],['','upgrade','basic_monthly'],['','pricing','pro_monthly'],
    ['&intent_campaign=other','pricing','basic_monthly'],['&tier=pro','pricing','basic_monthly'],
    ['&billing=annual','pricing','basic_monthly'],['&return=wm','pricing','basic_monthly'],
    ['&m1_attempt=test','pricing','basic_monthly'],['&pack=starter','pricing','basic_monthly'],
  ]) {
    const q = new URL(mrr.conversionCheckoutHref(route + extra, surface, choice), 'https://www.usekineo.com').searchParams
    check(!q.has('mrr_campaign') && q.get('intent_campaign') === mrr.MRR_CONVERSION_VERSION + '_' + surface + '_' + choice,
      'Cartoon não classifica origens parecidas, escolhas divergentes nem fluxos mistos')
  }

  // R1. Preserva buy_creator_<página> em intent_campaign e leva mrr0610_v1 em mrr_campaign
  check(mrr.MRR_CONVERSION_ENABLED === true, 'R1: MRR_CONVERSION_ENABLED deve seguir true')
  for (const campaign of ['buy_creator_text_to_video_shorts', 'buy_creator_vs_fliki_alternative', 'buy_creator_niche_cartoon']) {
    for (const surface of ['pricing', 'upgrade']) {
      for (const offer of ['starter_monthly', 'basic_monthly', 'basic_annual', 'pro_annual', 'pass']) {
        const inputHref = `/api/stripe/checkout?tier=starter&billing=monthly&intro=1&intent_campaign=${campaign}&promo=KEPT`
        const outHref = mrr.conversionCheckoutHref(inputHref, surface, offer)
        const parsed = new URL(outHref, 'https://www.usekineo.com')
        check(
          parsed.searchParams.get('intent_campaign') === campaign,
          `R1(${campaign}/${offer}): intent_campaign deve ficar ${campaign}, veio ${parsed.searchParams.get('intent_campaign')}`,
        )
        check(
          parsed.searchParams.get('mrr_campaign') === `${mrr.MRR_CONVERSION_VERSION}_${surface}_${offer}`,
          `R1(${campaign}/${offer}): mrr_campaign deve ser ${mrr.MRR_CONVERSION_VERSION}_${surface}_${offer}, veio ${parsed.searchParams.get('mrr_campaign')}`,
        )
        check(parsed.searchParams.get('promo') === 'KEPT', `R1(${campaign}/${offer}): params existentes preservados`)
      }
    }
  }

  // R2. Campanhas sem tratamento especial continuam usando o marcador MRR.
  const normalHref = mrr.conversionCheckoutHref('/api/stripe/checkout?tier=basic&billing=monthly&intro=1', 'pricing', 'basic_monthly')
  const normalUrl = new URL(normalHref, 'https://www.usekineo.com')
  check(normalUrl.searchParams.get('intent_campaign') === 'mrr0610_v1_pricing_basic_monthly', 'R2: sem buy_creator_, intent_campaign recebe mrr0610_v1')
  check(normalUrl.searchParams.get('mrr_campaign') === null, 'R2: sem buy_creator_, mrr_campaign não é adicionado')

  const otherCampaignHref = mrr.conversionCheckoutHref('/api/stripe/checkout?tier=basic&billing=monthly&intent_campaign=seo_blog', 'pricing', 'basic_monthly')
  const otherUrl = new URL(otherCampaignHref, 'https://www.usekineo.com')
  check(otherUrl.searchParams.get('intent_campaign') === 'mrr0610_v1_pricing_basic_monthly', 'R2: campanha não buy_creator_ mantém regra MRR anterior')

  check(mrr.isBuyCreatorIntentCampaign('buy_creator_text_to_video_shorts') === true, 'R2: buy_creator válida aceita')
  check(mrr.isBuyCreatorIntentCampaign('buy_creator_<script>') === false, 'R2: buy_creator com caracteres inválidos recusada')
  check(mrr.isBuyCreatorIntentCampaign('buy_creator_' + 'a'.repeat(120)) === false, 'R2: buy_creator acima de 100 chars recusada')
  check(mrr.isBuyCreatorIntentCampaign('other_campaign') === false, 'R2: outro prefixo recusado')

  // R3. PricingClient passa intent_campaign sanitizado para conversionCheckoutHref
  const pricingSrc = overrides[PRICING_REL] ?? readSrc(PRICING_REL)
  check(
    pricingSrc.includes("const intentParam = intentCampaign ? `&intent_campaign=${encodeURIComponent(intentCampaign)}` : ''") &&
      pricingSrc.includes("conversionCheckoutHref(`/api/stripe/checkout?tier=${tier}${billingParam}${promoParam}${introParam}${intentParam}${affiliateLanguageParam}`, 'pricing', `${tier}_${effectiveBilling}`)"),
    'R3: PricingClient envia intent_campaign para conversionCheckoutHref',
  )

  // R4. Guest checkout (buildGuestSubscriptionSessionParams) propaga intent_campaign + mrr_campaign
  const baseGuestInput = {
    appUrl: 'https://www.usekineo.com',
    tier: 'starter',
    billing: 'monthly',
    interval: 'month',
    unitAmount: 900,
    listCurrency: 'usd',
    region: 'standard',
    chargeCurrency: 'usd',
    chargeAmount: 900,
    settlementReason: 'default_usd',
    ipCountry: 'US',
    planName: 'Starter',
    lineItemDescription: '40 credits a month · Cancel anytime',
    imageUrl: 'https://www.usekineo.com/og.png',
    planCredits: 40,
    introRequested: true,
    intentCampaign: 'buy_creator_text_to_video_shorts',
    mrrCampaign: 'mrr0610_v1_pricing_starter_monthly',
    valueContext: { version: 'v3', variant: 'standard_result_count', outputCount: 1, submitMessage: 'Cancel anytime.' },
    paymentGuidanceVersion: 'v1',
    visualProofVersion: 'v1',
    windowHours: 24,
    windowVersion: 'v1',
    expiresAt: 1800000000,
    nonceHash: 'a'.repeat(64),
    affiliateCode: null,
    affiliateClickId: null,
    rewardfulReferral: null,
    autopilotPriceId: null,
  }
  const { params: guestWithMrr } = guest.buildGuestSubscriptionSessionParams(baseGuestInput)
  check(guestWithMrr.metadata?.intent_campaign === 'buy_creator_text_to_video_shorts', 'R4: guest session.metadata preserva intent_campaign')
  check(guestWithMrr.metadata?.mrr_campaign === 'mrr0610_v1_pricing_starter_monthly', 'R4: guest session.metadata grava mrr_campaign')
  check(guestWithMrr.subscription_data?.metadata?.intent_campaign === 'buy_creator_text_to_video_shorts', 'R4: guest subscription_data.metadata preserva intent_campaign')
  check(guestWithMrr.subscription_data?.metadata?.mrr_campaign === 'mrr0610_v1_pricing_starter_monthly', 'R4: guest subscription_data.metadata grava mrr_campaign')
  check(String(guestWithMrr.cancel_url ?? '').includes('intent_campaign=buy_creator_text_to_video_shorts'), 'R4: guest cancel_url preserva intent_campaign')

  const { params: guestNoMrr } = guest.buildGuestSubscriptionSessionParams({ ...baseGuestInput, mrrCampaign: null })
  check(!Object.prototype.hasOwnProperty.call(guestNoMrr.metadata ?? {}, 'mrr_campaign'), 'R4: sem mrrCampaign, chave mrr_campaign não entra na metadata')

  // R5. Checkout server route + webhook propagam intent_campaign e mrr_campaign até Stripe e payment_success
  const checkoutSrc = overrides[CHECKOUT_REL] ?? readSrc(CHECKOUT_REL)
  // Compare only the JSON parameters that identify a checkout, using synthetic data.
  const match = checkoutSrc.match(/const checkoutSignature = JSON\.stringify\((\{[\s\S]*?\n    \})\)/)
  check(!!match, 'Cartoon identifica parâmetros do pedido')
  if (match) {
    const params = {
      user: { id: 'offline' }, finalCustomerId: 'synthetic', tier: 'pro', billing: 'monthly', currency: 'usd',
      unitAmount: 1, chargeCurrency: 'usd', chargeAmount: 1, interval: 'month', intro: false,
      discountApplied: false, planFitContext: null, checkoutWindow: 1,
      regraDoCredito: 'filme', carimboDaRegra: () => ({}), // KINEO-CREDITO-POR-SEGUNDO-2612
    }
    // buildAndRedirect resolves the film before the signature fragment. Ordinary checkouts get null.
    const inputs = new Function(...Object.keys(params), 'sessionParams', 'doorFilm', 'return (' + match[1] + ')')
    const read = (metadata, doorFilm = null, tier = params.tier) =>
      inputs(...Object.values({ ...params, tier }), { metadata, locale: doorFilm?.locale }, doorFilm)
    const source = {intent_campaign: 'cartoon_series'}
    const viaPlans = {...source, mrr_campaign: mrr.MRR_CONVERSION_VERSION + '_pricing_pro_monthly'}
    const direct = read(source), compared = read(viaPlans)
    check(compared.mrr_campaign === viaPlans.mrr_campaign, 'Comparação distinta do pedido direto do Cartoon')
    check(JSON.stringify(compared) === JSON.stringify(read(viaPlans)), 'Repetir o mesmo pedido preserva seus parâmetros')
    delete compared.mrr_campaign
    check(JSON.stringify(direct) === JSON.stringify(compared), 'Preço, plano e elegibilidade sem diferença')
    check(!('mrr_campaign' in read({...viaPlans, intent_campaign:'buy_creator_demo'})), 'Demais origens sem mudança')
    const order = { intent_campaign: loadModule('lib/growth/filmComplete.ts', overrides).FILM_COMPLETE_CAMPAIGN }
    check(!('locale' in direct) && !('locale' in read(order, null, 'starter')), 'Assinaturas sem a porta conservam os campos anteriores')
    for (const locale of ['fr', 'de']) {
      check(read(order, { locale }, 'starter').locale === locale, 'A assinatura da porta identifica o idioma enviado ao Stripe')
    }
  }
  const webhookSrc = overrides[WEBHOOK_REL] ?? readSrc(WEBHOOK_REL)
  check(/function mrrCampaignFrom\(req: NextRequest\)/.test(checkoutSrc), 'R5: checkout/route.ts define mrrCampaignFrom')
  check(checkoutSrc.includes('const mrrCampaign = mrrCampaignFrom(req)'), 'R5: buildAndRedirect lê mrrCampaign')
  check(
    checkoutSrc.includes("...(intentCampaign ? { intent_campaign: intentCampaign } : {}),\n      ...(mrrCampaign ? { mrr_campaign: mrrCampaign } : {}),"),
    'R5: checkout/route.ts grava mrr_campaign na session.metadata logada',
  )
  check(
    checkoutSrc.includes("...(intentCampaign ? { intent_campaign: intentCampaign } : {}),\n        ...(mrrCampaign ? { mrr_campaign: mrrCampaign } : {}),"),
    'R5: checkout/route.ts grava mrr_campaign na subscription_data.metadata logada',
  )
  check(checkoutSrc.includes('mrrCampaign: ctx.mrrCampaign ?? null,'), 'R5: checkout/route.ts passa mrrCampaign ao convidado')
  check(checkoutSrc.includes('...(packMrrCampaign ? { mrr_campaign: packMrrCampaign } : {}),'), 'R5: checkout/route.ts grava mrr_campaign no pack')
  check(
    webhookSrc.includes('intent_campaign: session.metadata?.intent_campaign ?? null,') &&
      webhookSrc.includes('...(session.metadata?.mrr_campaign ? { mrr_campaign: session.metadata.mrr_campaign } : {}),'),
    'R5: webhook/route.ts grava intent_campaign e mrr_campaign em payment_success',
  )

  return failures
}

const baseFailures = runSuite()
if (baseFailures.length > 0) {
  console.error('FALHA NA SUITE BASE:')
  for (const f of baseFailures) console.error('  ✗', f)
  process.exit(1)
}
console.log('BASE OK · todas as asserções R1–R5 verdes.')

function mutateOnce(rel, target, replacement, label) {
  const src = readSrc(rel)
  const parts = src.split(target)
  if (parts.length !== 2) {
    throw new Error(`Âncora do mutante ${label} não é única em ${rel} (ocorrências=${parts.length - 1})`)
  }
  const mutated = parts.join(replacement)
  if (mutated === src) throw new Error(`Mutante ${label} não alterou ${rel}`)
  return { [rel]: mutated }
}

const MUTANTS = [
  {
    id: 'M1',
    desc: 'conversionCheckoutHref volta a sobrescrever intent_campaign=buy_creator_* com mrr0610_v1',
    overrides: () => mutateOnce(
      MRR_REL,
      "  if (isBuyCreatorIntentCampaign(campaign) || reminder || cartoon) {\n    url.searchParams.set('mrr_campaign', mrrToken)\n  } else {\n    url.searchParams.set('intent_campaign', mrrToken)\n  }",
      "  url.searchParams.set('intent_campaign', mrrToken)",
      'M1',
    ),
  },
  {
    id: 'M1b',
    desc: 'sobrescreve somente a origem do lembrete',
    overrides: () => mutateOnce(MRR_REL, 'isBuyCreatorIntentCampaign(campaign) || reminder', 'isBuyCreatorIntentCampaign(campaign)', 'M1b'),
  },
  {
    id: 'M1c',
    desc: 'sobrescreve apenas a origem da comparação do Cartoon',
    overrides: () => mutateOnce(MRR_REL, ' || reminder || cartoon)', ' || reminder)', 'M1c'),
  },
  {
    id: 'M1d',
    desc: 'perde a diferença entre compra direta e comparação de Cartoon',
    overrides: () => mutateOnce(CHECKOUT_REL, "metadata?.intent_campaign === 'cartoon_series' && sessionParams.metadata.mrr_campaign", "metadata?.intent_campaign === 'cartoon_offline' && sessionParams.metadata.mrr_campaign", 'M1d'),
  },
  {
    id: 'M1e',
    desc: 'perde o idioma da porta na assinatura do checkout',
    overrides: () => mutateOnce(CHECKOUT_REL, '...(doorFilm ? { locale: sessionParams.locale } : {}),', '', 'M1e'),
  },
  {
    id: 'M2',
    desc: 'preserva buy_creator_ mas derruba mrr_campaign',
    overrides: () => mutateOnce(
      MRR_REL,
      "url.searchParams.set('mrr_campaign', mrrToken)",
      'void mrrToken',
      'M2',
    ),
  },
  {
    id: 'M3',
    desc: 'quebra atribuição MRR quando não há buy_creator_',
    overrides: () => mutateOnce(
      MRR_REL,
      "url.searchParams.set('intent_campaign', mrrToken)",
      "url.searchParams.set('mrr_campaign', mrrToken)",
      'M3',
    ),
  },
  {
    id: 'M4',
    desc: 'isBuyCreatorIntentCampaign aceita caracteres inválidos (<script>)',
    overrides: () => mutateOnce(
      MRR_REL,
      'return clean.startsWith(BUY_CREATOR_CAMPAIGN_PREFIX) && /^[A-Za-z0-9._~-]{1,100}$/.test(clean)',
      'return clean.startsWith(BUY_CREATOR_CAMPAIGN_PREFIX)',
      'M4',
    ),
  },
  {
    id: 'M5',
    desc: 'guestCheckout omite mrr_campaign da metadata Stripe',
    overrides: () => mutateOnce(
      GUEST_REL,
      '    ...(input.mrrCampaign ? { mrr_campaign: input.mrrCampaign } : {}),\n',
      '',
      'M5',
    ),
  },
  {
    id: 'M6',
    desc: 'checkout/route.ts omite mrr_campaign da session.metadata logada',
    overrides: () => mutateOnce(
      CHECKOUT_REL,
      '      ...(intentCampaign ? { intent_campaign: intentCampaign } : {}),\n      ...(mrrCampaign ? { mrr_campaign: mrrCampaign } : {}),\n      ...(planFitContext ?? {}),\n    },\n    subscription_data: {',
      '      ...(intentCampaign ? { intent_campaign: intentCampaign } : {}),\n      ...(planFitContext ?? {}),\n    },\n    subscription_data: {',
      'M6',
    ),
  },
  {
    id: 'M7',
    desc: 'checkout/route.ts omite mrr_campaign da subscription_data.metadata logada',
    overrides: () => mutateOnce(
      CHECKOUT_REL,
      '        ...(intentCampaign ? { intent_campaign: intentCampaign } : {}),\n        ...(mrrCampaign ? { mrr_campaign: mrrCampaign } : {}),\n        ...(planFitContext ?? {}),',
      '        ...(intentCampaign ? { intent_campaign: intentCampaign } : {}),\n        ...(planFitContext ?? {}),',
      'M7',
    ),
  },
  {
    id: 'M8',
    desc: 'webhook/route.ts omite mrr_campaign de payment_success',
    overrides: () => mutateOnce(
      WEBHOOK_REL,
      '      ...(session.metadata?.mrr_campaign ? { mrr_campaign: session.metadata.mrr_campaign } : {}),\n',
      '',
      'M8',
    ),
  },
]

let killed = 0
for (const m of MUTANTS) {
  const f = runSuite(m.overrides())
  if (f.length === 0) {
    console.error(`MUTANTE SOBREVIVEU: ${m.id} (${m.desc})`)
    process.exit(1)
  }
  killed++
  console.log(`  ✓ ${m.id} morto (${m.desc}) -> ${f[0]}`)
}

console.log(`\nPASS · test-botao-rastreio-0812: R1–R5 OK · ${killed}/${MUTANTS.length} mutantes mortos.`)
