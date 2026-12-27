// KINEO-FUNIL2-0112 — guardião do funil #2 (dono 01/12 ~20:35: "pós-1º filme → pagante: subir de 3,2% para 6%+").
// Executa as regras reais (lib/growth/downloadUpsell.ts, lib/growth/funil2Pricing0112.ts, lib/billing/blackFriday2026.ts,
// lib/growth/pricingPlanChoiceAttribution.ts, lib/growth/filmComplete.ts) sem rede, e confere onde as telas as ligam
// (GenerateClient, DownloadUpsell, PricingClient, FilmReadyFullVersionUpsell). Cada mutante muda UMA fonte e precisa
// deixar ao menos uma verificação vermelha: é a prova de que o guardião morde.
//   (1) filme LIMPO de conta grátis provada: cartão do próximo filme no clique do download, Starter mensal, sem atrasar o arquivo;
//   (2a) a Black Friday some sozinha em BF2026_ENDS_AT; (2b) o /pricing sem parâmetro abre no mensal, "Save N%" do código;
//   (2c) o WelcomeOfferModal não abre com outra oferta na tela;
//   (3) o botão do filme pronto volta ao Starter, diz quantos filmes ele paga (mrrFilmCapacity) e cita MONEY_BACK_GUARANTEE.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const raiz = process.cwd()
const lf = (rel) => fs.readFileSync(path.join(raiz, rel), 'utf8').replace(/\r\n/g, '\n')

const F = {
  dl: 'lib/growth/downloadUpsell.ts',
  card: 'components/growth/DownloadUpsell.tsx',
  gen: 'app/(dashboard)/generate/GenerateClient.tsx',
  f2: 'lib/growth/funil2Pricing0112.ts',
  pricing: 'app/pricing/PricingClient.tsx',
  bf: 'lib/billing/blackFriday2026.ts',
  bfBanner: 'components/BlackFridayBanner.tsx',
  billing: 'lib/growth/pricingPlanChoiceAttribution.ts',
  fc: 'lib/growth/filmComplete.ts',
  ready: 'components/FilmReadyFullVersionUpsell.tsx',
  cp: 'lib/checkoutPricing.ts',
  mrr: 'lib/growth/mrrRevenueFollowthrough.ts',
}

function mundo(mutar = {}) {
  const load = createOfflineLoader({ source: (rel, src) => (mutar[rel] ? mutar[rel](src) : src) })
  const fonte = (rel) => (mutar[rel] ? mutar[rel](lf(rel)) : lf(rel))
  return { load, fonte }
}

/** Um trecho de `src` entre dois marcadores (o fim é o 1º `fim` depois do início). */
function trecho(src, inicio, fim) {
  const i = src.indexOf(inicio)
  assert(i >= 0, `marcador ausente: ${inicio}`)
  const j = src.indexOf(fim, i + inicio.length)
  assert(j > i, `fim ausente depois de: ${inicio}`)
  return src.slice(i, j)
}

function verificar({ load, fonte }) {
  const cp = load(F.cp)
  const mrr = load(F.mrr)
  const dl = load(F.dl)
  const f2 = load(F.f2)

  // ── (1) a regra do cartão do filme limpo ──────────────────────────────────────────────────────────────────────
  const base = { downloadClicked: true, hasWatermark: false, confirmedFree: true, hasPaid: false, trialActive: false, fullVersionOffer: false, dismissed: false }
  assert.equal(dl.decideCleanDownloadUpsell(base).visible, true, '(1) filme limpo + conta grátis provada + clique = cartão')
  assert.equal(dl.decideCleanDownloadUpsell(base).version, 'download_upsell_clean_0112')
  for (const [campo, valor] of [
    ['downloadClicked', false], ['hasWatermark', true], ['confirmedFree', null], ['confirmedFree', false],
    ['hasPaid', null], ['hasPaid', true], ['trialActive', true], ['fullVersionOffer', true], ['dismissed', true],
  ]) {
    assert.equal(dl.decideCleanDownloadUpsell({ ...base, [campo]: valor }).visible, false, `(1) ${campo}=${valor} não mostra o cartão limpo`)
  }
  // o cartão da marca segue igual: filme limpo continua sem ele
  assert.equal(dl.decideDownloadUpsell({ downloadClicked: true, hasWatermark: false, hasPaid: false, unlocking: false, dismissed: false }).reason, 'no_watermark')
  assert.equal(dl.decideDownloadUpsell({ downloadClicked: true, hasWatermark: true, hasPaid: false, unlocking: false, dismissed: false }).visible, true)

  // o link: plano de entrada, mensal, direto na Stripe, com a campanha do cartão; nada de remontagem nem anual
  const link = new URL(dl.DOWNLOAD_UPSELL_CLEAN_CHECKOUT_PATH, 'https://x.test')
  assert.equal(link.pathname, '/api/stripe/checkout')
  assert.equal(link.searchParams.get('tier'), 'starter', '(1) Starter')
  assert.equal(link.searchParams.get('billing'), 'monthly', '(1) mensal')
  assert.equal(link.searchParams.get('return'), null, '(1) filme limpo não remonta nada')
  assert.equal(link.searchParams.get('intent_campaign'), dl.DOWNLOAD_UPSELL_CLEAN_VERSION)

  // a copy: preço, número e garantia vêm de fora (fontes únicas), nunca digitados
  const preco = cp.formatCheckoutMoney('usd', cp.TIER_PRICES.starter.usd)
  const cap = mrr.mrrFilmCapacity('starter', 'cinematic_h3', 10)
  assert(cap && cap.films > 1, 'H3 de 10 s: o Starter paga mais de um')
  const en = dl.cleanDownloadUpsellCopy({ priceLabel: preco, films: cap.films, guarantee: cp.MONEY_BACK_GUARANTEE })
  assert(en.button.includes(`${preco}/mo`), '(1) preço do Starter no botão')
  assert(en.button.includes(`${cap.films} films like this a month`), '(1) quantos filmes o Starter paga')
  assert.equal(en.sub, cp.MONEY_BACK_GUARANTEE, '(1) a garantia é a frase única')
  assert(!/full version|60 ?s/i.test(en.title + en.button), '(1) não promete a versão completa de 60 s (só existe para Seedance curto, 35 s)')
  assert(!/download/i.test(en.eyebrow), '(1) v2: o título não afirma que o download deu certo (ele pode falhar)')
  // v2 [revisão 01/12] — o custo que o SERVIDOR cobra. Kling 4 de 15 s pago = kling4PaidCredits(15) = 45 > 40 do Starter: nada de "1 film".
  const k4 = load('lib/kling4PaidPricing.ts')
  const offK4 = f2.cleanUpsellOffer({ quality: 'cinematic_hollywood', seconds: 15, kling4PaidLive: true })
  assert.equal(f2.cleanUpsellFilmCost({ quality: 'cinematic_hollywood', seconds: 15, kling4PaidLive: true }), k4.kling4PaidCredits(15), '(1) Kling 4 pago: o custo do servidor')
  assert(Math.floor(cp.TIER_CREDITS.starter / k4.kling4PaidCredits(15)) < 1, 'premissa: o Starter não paga um Kling 4 de 15 s')
  assert.equal(offK4.tier, 'basic', '(1) Starter não paga nenhum Kling 4 igual: o link vai ao Creator')
  assert.equal(offK4.films, Math.floor(cp.TIER_CREDITS.basic / k4.kling4PaidCredits(15)), '(1) com o número do Creator')
  assert.equal(new URL(offK4.href, 'https://x.test').searchParams.get('tier'), 'basic')
  assert.equal(new URL(offK4.href, 'https://x.test').searchParams.get('billing'), 'monthly')
  const copyK4 = dl.cleanDownloadUpsellCopy({ priceLabel: preco, films: offK4.films, guarantee: cp.MONEY_BACK_GUARANTEE, tier: offK4.tier })
  assert(copyK4.button.startsWith('Get Creator') && !/\b1 film\b/.test(copyK4.button), '(1) Kling 4 de 15 s: nunca "1 film" no Starter')
  const semLeitura = f2.cleanUpsellOffer({ quality: 'cinematic_hollywood', seconds: 15, kling4PaidLive: null })
  assert.deepEqual([semLeitura.tier, semLeitura.films], ['starter', null], '(1) disponibilidade do Kling 4 não lida: Starter sem número')
  const h3 = f2.cleanUpsellOffer({ quality: 'cinematic_h3', seconds: 10, kling4PaidLive: null })
  assert.deepEqual([h3.tier, h3.films, h3.href], ['starter', cap.films, dl.DOWNLOAD_UPSELL_CLEAN_CHECKOUT_PATH], '(1) H3 de 10 s: Starter com o número')
  const nada = f2.cleanUpsellOffer({ quality: 'cinematic_hollywood', seconds: 45, kling4PaidLive: true })
  assert.deepEqual([nada.tier, nada.films], ['starter', null], '(1) duração que o Kling 4 pago não vende (45 s): custo desconhecido, Starter sem número')
  const semNumero = dl.cleanDownloadUpsellCopy({ priceLabel: null, films: null, guarantee: cp.MONEY_BACK_GUARANTEE })
  assert(!/\d/.test(semNumero.button), '(1) sem preço e sem número lidos, o botão não inventa número')
  assert(!/\$\s?\d/.test(trecho(fonte(F.dl), 'KINEO-FUNIL2-0112', 'Na estante não há veredito')), '(1) nenhum preço digitado na lib')

  // a tela do filme: o clique marca o estado ANTES de baixar e sem exigir marca; o download não espera o cartão
  const gen = fonte(F.gen)
  const down = trecho(gen, 'async function handleDownload(e: React.MouseEvent<HTMLAnchorElement>) {', 'const outcome = await downloadVideoFile({')
  assert(down.includes('if (!hasPaid && downloadUpsellKey) {'), '(1) o filme limpo também marca o clique')
  assert(down.includes('setDownloadUpsellClick({ key: downloadUpsellKey, anchor })'), '(1) o clique vira estado de tela antes do arquivo')
  assert(!/await[^\n]*(trackEvent|Upsell)/.test(down), '(1) nada do cartão é esperado antes do download')
  const decisao = trecho(gen, 'const cleanDownloadUpsell = decideCleanDownloadUpsell({', '})')
  assert(decisao.includes("confirmedFree: cleanOfferAccount !== null && activationAccountStatus === 'free' && notPaidProven"), '(1) conta grátis PROVADA')
  assert(decisao.includes('trialActive: trialActive === true'))
  assert(decisao.includes('fullVersionOffer: fullVersionOfferEligible'), '(1) com a versão completa na tela, uma oferta só')
  const render = trecho(gen, 'const renderDownloadUpsell = (anchor', ') : null')
  assert(render.includes("cleanDownloadUpsell.visible && (cleanReadySlot && !offerAfterDownload ? anchor === 'top' : downloadUpsellClick?.anchor === anchor) ? (\n      <CleanDownloadUpsellCard"), '(1) o cartão limpo sai ao lado do botão apertado')
  assert(render.includes('<CleanDownloadUpsellCard') && render.includes('href={cleanUpsell.href}') && render.includes('tier={cleanUpsell.tier}') && render.includes('guarantee: MONEY_BACK_GUARANTEE'))
  assert(gen.includes('kling4PaidLive: kling4DispatchAvailability == null ? null : kling4DispatchAvailability.paidLive === true,') && gen.includes('const cleanUpsell = cleanUpsellOffer({') && !gen.includes("mrrFilmCapacity('starter', planFitNormalizedQuality"), '(1) o número vem do custo do servidor (Kling 4 pela disponibilidade lida)')
  assert(gen.includes("const showReadyOffer = (fullVersionOfferEligible && !offerAfterDownload) || (!cleanReadySlot && !cleanDownloadUpsell.visible &&\n    (deliveryOfferSlot === 'next_film' || Boolean(firstFilmContinuation)))") && gen.includes('{showReadyOffer && !sameFilmRequested && !readyPlansBelowPlayer && (\n                  <div className="done-ready-offer"'),
    '(1) com o cartão limpo na tela, o "Make another film" sai (uma oferta só)')
  const card = trecho(fonte(F.card), 'export function CleanDownloadUpsellCard(', '\n}\n')
  assert(card.includes("const BuyAction = confirmPlan ? 'button' : 'a'") &&
    /<BuyAction\s+\{\.\.\.\(confirmPlan \? \{ type: 'button' as const, disabled: checkout\.pending !== null \} : \{ href \}\)\}/.test(card),
    '(1) sem confirmação, o cartão continua com link direto ao checkout')
  assert(card.includes("useStudioCheckoutPlanStep('film_ready_download', confirmPlan)") &&
    /planStep\.open\(tier, copy\.sub, \(\) => \{\s*if \(checkout\.launch\(tier, href, metadata\)\)/.test(card),
    '(1) quando solicitada, a confirmação preserva a ligação ao checkout canônico')
  assert(card.includes("trackEvent('download_upsell_clicked', metadata)") && card.includes('const metadata = { version: DOWNLOAD_UPSELL_CLEAN_VERSION,'), '(1) o clique grava download_upsell_clicked com a versão original')
  assert(card.includes('checkout.launch(tier, href, metadata)') && !card.includes('await '), '(1) o checkout canônico navega sem esperar a telemetria')

  // ── (2a) a Black Friday some sozinha ──────────────────────────────────────────────────────────────────────────
  const bf = load(F.bf)
  assert.equal(bf.bf2026Open(Date.parse('2026-12-02T04:59:00.000Z')), true, '(2a) 01/12 23:59 em Nova York ainda é BF (a promessa pública)')
  assert.equal(bf.bf2026Open(Date.parse('2026-12-02T05:00:00.000Z')), false, '(2a) 02/12 00:00 em Nova York acabou')
  assert.equal(bf.bf2026Open(Date.parse('2026-12-02T15:00:00.000Z')), false, '(2a) 02/12 de dia: sem BF')
  const pricing = fonte(F.pricing)
  assert(pricing.includes("{billing === 'annual' ? <Bf2026PricingBadge /> : null}"))
  const selo = trecho(fonte(F.bfBanner), 'export function Bf2026PricingBadge() {', '\n}\n')
  assert(selo.includes('const open = useBf2026Open(true)') && selo.includes('if (!open) return null'), '(2a) o selo depende do relógio da BF')

  // ── (2b) mensal por padrão, o "save" do código ────────────────────────────────────────────────────────────────
  const billing = load(F.billing)
  assert.equal(billing.pricingBillingHandoff({}).initialBilling, 'monthly', '(2b) /pricing sem parâmetro abre no mensal')
  assert.equal(billing.pricingBillingHandoff({ billing: 'annual' }).initialBilling, 'annual', '(2b) ?billing=annual explícito segue no anual')
  assert(pricing.includes('<>Save {ANNUAL_DISCOUNT_PERCENT}%</>'), '(2b) o "Save N%" lê ANNUAL_DISCOUNT_PERCENT')
  assert.equal(cp.annualSavingsPercent('starter'), cp.ANNUAL_DISCOUNT_PERCENT, '(2b) o número do selo é o desconto real')

  // ── (2c) no máximo 1 oferta por visita ────────────────────────────────────────────────────────────────────────
  const calmo = { affiliateChecked: true, affiliateOffer: false, welcome20OnCard: false, monthlyOfferLive: false, annualOfferLive: false, welcomeInBfLive: false, bfOpen: false }
  assert.equal(f2.pricingWelcomeModalAllowed(calmo), true, '(2c) sem outra oferta, o modal pode abrir')
  assert.equal(f2.pricingWelcomeModalAllowed({ ...calmo, affiliateChecked: false }), false)
  for (const campo of ['affiliateOffer', 'welcome20OnCard', 'monthlyOfferLive', 'annualOfferLive', 'welcomeInBfLive', 'bfOpen']) {
    assert.equal(f2.pricingWelcomeModalAllowed({ ...calmo, [campo]: true }), false, `(2c) ${campo} na tela: o modal não abre`)
  }
  const modal = trecho(pricing, '{pricingWelcomeModalAllowed({', '<WelcomeOfferModal delayMs={20000} surface="pricing" />')
  for (const ligacao of ['affiliateChecked: affiliateOfferChecked', 'affiliateOffer: Boolean(affiliateOffer)', 'welcome20OnCard: PRICING_WELCOME20_ON_CARD',
    'monthlyOfferLive: monthlyOfferDeadline !== null && !planSwitch.subscribed', 'annualOfferLive,', 'welcomeInBfLive,', 'bfOpen: bf2026Open(),']) {
    assert(modal.includes(ligacao), `(2c) o /pricing passa ${ligacao}`)
  }
  assert.equal(pricing.split('<WelcomeOfferModal').length, 2, '(2c) um modal só, o da regra')

  // ── (3) o degrau mais leve ────────────────────────────────────────────────────────────────────────────────────
  const fc = load(F.fc)
  assert.equal(fc.FILM_READY_CREATOR_PRIMARY_2511, 'off', '(3) o botão do filme pronto volta ao Starter')
  assert.equal(fc.filmReadyOfferMetadata().offer_tier, 'starter', '(3) a impressão e o clique gravam o Starter')
  assert.equal(fc.filmCompleteOfferTier(), 'starter')
  const fcost = load('lib/credits/engineCost.ts').creditCostForDuration('cinematic_ai', true, fc.FILM_COMPLETE_TARGET_SECONDS)
  for (const s of [10, 15]) {
    const n = mrr.mrrFilmCapacity('starter', 'cinematic_ai', s).films
    const custo = mrr.mrrFilmCapacity('starter', 'cinematic_ai', s).cost, k = Math.floor((cp.TIER_CREDITS.starter - fcost) / custo)
    assert(k >= 1)
    assert.equal(f2.filmReadyStarterFilmsLine('en', s), `Starter: this full version + ${k} more ${k === 1 ? 'film' : 'films'} like your free one this month, then ${n} a month`, `(3) ${s} s: a versão completa sai dos créditos do mês; números do código`)
  }
  assert.equal(f2.filmReadyStarterFilmsLine('en', null), null, '(3) sem duração, sem número')
  assert.equal(f2.filmReadyStarterFilmsLine('fr', 15), null, '(3) sem tradução, sem linha')
  const ready = fonte(F.ready)
  assert(ready.includes("import { MONEY_BACK_GUARANTEE, TIER_CREDITS } from '@/lib/checkoutPricing'"))
  assert(ready.includes('>{MONEY_BACK_GUARANTEE}</p>'), '(3) a garantia aparece')
  assert(ready.includes("const filmsLine = copy.tier === 'starter' ? filmReadyStarterFilmsLine(language, freeFilmSeconds, regra) : null"))
  const botao = trecho(ready, 'data-cta-primario=""', '</a>')
  assert(botao.includes('{filmsLine && !historia ?') && botao.includes('{historia.button}'), '(3) o número de filmes está DENTRO do botão; com as próximas cenas na tela (24/12) o botão leva só a ação')
  assert(ready.includes('{copy.more && !umaOferta ?'), '(3) no quadro único, uma oferta só')
  assert(gen.includes('<FilmReadyFullVersionUpsell videoId={publicVideoId} actor={initialUserId} umaOferta={umQuadro} freeFilmSeconds={finalVideoSeconds ?? duration} />'))
}

verificar(mundo())
console.log('ok · real: (1) cartão do filme limpo, (2a) fim da BF, (2b) mensal, (2c) uma oferta, (3) Starter com filmes e garantia')

const troca = (a, b) => (src) => {
  assert.equal(src.split(a).length, 2, `mutante sem alvo único: ${a.slice(0, 70)}`)
  return src.replace(a, b)
}
const MUTANTES = [
  ['M1 cartão limpo aparece em filme com marca', { [F.dl]: troca("  if (input.hasWatermark) return { visible: false, reason: 'has_watermark', version }\n", '') }],
  ['M2 conta não lida conta como grátis', { [F.dl]: troca('if (input.confirmedFree !== true)', 'if (input.confirmedFree === false)') }],
  ['M3 teste grátis vê o cartão', { [F.dl]: troca("  if (input.trialActive && input.trialCanAffordAnother !== false && !(OFERTA_APOS_DOWNLOAD_0312 === 'on' && input.deliveredThisFilm && input.downloadClicked)) return { visible: false, reason: 'trial', version }\n", '') }],
  ['M4 o link abre o anual', { [F.dl]: troca('tier=starter&billing=monthly&intro=1', 'tier=starter&billing=annual&intro=1') }],
  ['M5 a garantia sai da copy', { [F.dl]: troca('    sub: input.guarantee,\n', "    sub: 'Cancel anytime',\n") }],
  ['M6 o clique só marca filme com marca', { [F.gen]: troca('    if (!hasPaid && downloadUpsellKey) {', '    if (currentResultHasWatermark && !hasPaid && downloadUpsellKey) {') }],
  ['M7 duas ofertas na tela do filme', { [F.gen]: troca("(!cleanReadySlot && !cleanDownloadUpsell.visible &&\n    (deliveryOfferSlot === 'next_film' || Boolean(firstFilmContinuation)))", "(deliveryOfferSlot === 'next_film' || Boolean(firstFilmContinuation))") }],
  ['M8 o relógio das 3 h não segura o modal', { [F.f2]: troca(' || i.monthlyOfferLive', '') }],
  ['M9 o /pricing volta à regra antiga do modal', { [F.pricing]: troca('bfOpen: bf2026Open(),', 'bfOpen: false,') }],
  ['M10 a BF passa de 01/12', { [F.bf]: troca("BF2026_ENDS_AT = '2026-12-02T05:00:00.000Z'", "BF2026_ENDS_AT = '2026-12-03T05:00:00.000Z'") }],
  ['M11 o /pricing abre no anual', { [F.billing]: troca("KINEO_PRICING_MENSAL_1111 = 'on'", "KINEO_PRICING_MENSAL_1111 = 'off'") }],
  ['M12 o Creator volta ao botão', { [F.fc]: troca("FILM_READY_CREATOR_PRIMARY_2511 = 'off'", "FILM_READY_CREATOR_PRIMARY_2511 = 'on'") }],
  ['M13 o Creator volta ao quadro único', { [F.ready]: troca('{copy.more && !umaOferta ?', '{copy.more ?') }],
  ['M14 número de filmes digitado', { [F.f2]: troca('const n = cap?.films ?? 0', 'const n = 4') }],
  ['M16 Kling 4 pelo custo do navegador (38)', { [F.f2]: troca('    if (input.kling4PaidLive) return s === 15 || s === 30 || s === 60 ? kling4PaidCredits(s) : null\n', '') }],
  ['M17 Kling 4 sem leitura vira número', { [F.f2]: troca('    if (input.kling4PaidLive === null) return null\n', '') }],
  ['M18 Starter que não paga continua com o link', { [F.f2]: troca('if (cost && starter < 1 && creator >= 1)', 'if (false)') }],
  ['M19 a linha ignora a versão completa', { [F.f2]: troca('const k = Math.floor(sobra / cap.cost)', "const k = Math.floor(creditosDoPlano('starter', regra) / cap.cost)") }],
  ['M20 o título volta a dizer que está baixando', { [F.dl]: troca("    eyebrow: 'This film has no watermark',", "    eyebrow: '✓ Your film is downloading — no watermark',") }],
  ['M15 o clique grava a versão velha', { [F.card]: troca('const metadata = { version: DOWNLOAD_UPSELL_CLEAN_VERSION', 'const metadata = { version: DOWNLOAD_UPSELL_VERSION') }],
  ['M21 o atalho anterior ao download duplica a oferta', { [F.gen]: troca('{showReadyOffer && !sameFilmRequested && !readyPlansBelowPlayer && (', '{showReadyOffer && !sameFilmRequested && (') }],
  ['M22 o link direto perde o href', { [F.card]: troca("disabled: checkout.pending !== null } : { href })}", "disabled: checkout.pending !== null } : {})}") }],
]
let mortos = 0
for (const [nome, mutar] of MUTANTES) {
  let morreu = false
  try { verificar(mundo(mutar)) } catch (e) { morreu = e?.code === 'ERR_ASSERTION' && !String(e.message).startsWith('mutante sem alvo') }
  assert(morreu, `mutante vivo (o guardião não morde): ${nome}`)
  mortos++
  console.log(`  ✗ morto: ${nome}`)
}
console.log(`ok · ${mortos}/${MUTANTES.length} mutantes mortos`)
