// KINEO-CREDITO-VITRINE-2612 — prova da segunda parte do "um crédito, um segundo": texto público, e-mail e o presente por opinião.
//   até 31/12/2026 23:59:59 em Nova York, tudo sai igual ao que era, byte a byte; a partir de 01/01/2027 00:00:00, os números de quem chega agora.
// Cada exame roda o código de verdade e traz contraprovas: o mesmo exame, com uma linha estragada de propósito, tem de acusar. Sem rede e sem banco.
// Uso: node scripts/test-credito-vitrine-2612.mjs              (tudo, uma parte por processo)
//      node scripts/test-credito-vitrine-2612.mjs paginas 0/4  (só essa fatia das páginas)
//      node scripts/test-credito-vitrine-2612.mjs emails       (só esse exame; com MOSTRA=1 diz o que cada contraprova acusou)
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { datasErradas, enderecoDe, mapaErrado, mudouDeVerdade } from './test-support/datas-credito-vitrine-2612.mjs'
import { arvoreAntiga, comRelogio, Desvio, entrega, frasesDe, git, lerDaArvore, mundo, React, textoDe } from './test-support/vitrine-credito-2612.mjs'

const ANTES = Date.parse('2027-01-01T04:59:59Z'), DEPOIS = Date.parse('2027-01-01T05:00:00Z') // 31/12/2026 23:59:59 e 01/01/2027 00:00:00 em Nova York
Object.assign(process.env, { KINEO_REVERSE_TRIAL_ENABLED: 'true', NEXT_PUBLIC_SUPABASE_URL: 'https://exemplo.supabase.co', NEXT_PUBLIC_SUPABASE_ANON_KEY: 'x', SUPABASE_SERVICE_ROLE_KEY: 'x', VIDEO_SHARE_SECRET: 'segredo-de-teste-0123456789' })
globalThis.fetch = async () => { throw new Error('sem rede') }
for (const nivel of ['error', 'warn', 'info']) console[nivel] = () => {} // os avisos das páginas não são deste teste
const VITRINE = 'lib/credits/vitrine2701.ts', REGRA = 'lib/credits/regraDaVitrine2612.ts'
const DataReal = Date
const parado = (ms) => class extends DataReal { constructor(...a) { super(...(a.length ? a : [ms])) } static now() { return ms } }
/** O carregador de sempre num relógio parado, com uma linha trocada (contraprova) ou com a árvore de antes. */
function carregador({ quando = DEPOIS, troca, antiga = {}, mocks = {}, globals = {}, env = {}, expoe = {} } = {}) {
  const source = (arquivo, texto) => {
    let t = antiga[arquivo] ?? texto
    if (troca && arquivo === troca[1]) { assert.equal(t.split(troca[2]).length, 2, `contraprova "${troca[0]}" sem âncora única em ${arquivo}`); t = t.replace(troca[2], () => troca[3]) }
    return expoe[arquivo] ? t + `\nexport { ${expoe[arquivo]} }\n` : t
  }
  return createOfflineLoader({ mocks, env: { KINEO_REVERSE_TRIAL_ENABLED: 'true', VIDEO_SHARE_SECRET: 'segredo-de-teste-0123456789', ...env }, globals: { Date: parado(quando), Intl, Response, Request, Headers, FormData, ...globals }, source })
}
const comTroca = (troca) => { const t = lerDaArvore(troca[1]); assert.equal(t.split(troca[2]).length, 2, `contraprova "${troca[0]}" sem âncora única em ${troca[1]}`); return { [troca[1]]: t.replace(troca[2], () => troca[3]) } }

const partes = []
const parte = (nome, exame, contraprovas = [], fatias = 0) => partes.push({ nome, exame, contraprovas, fatias })

// ── 1. quem lê o quê: nenhum texto novo lê a tabela direto, e ninguém que cobra lê a vitrine ──────────────────────────
const DA_TABELA = {
  'lib/credits/engineCost': ['creditCostForDuration', 'creditCostFor'],
  'lib/checkoutPricing': ['TIER_CREDITS'],
  'lib/marketingPrice': ['STARTER_CREDITS', 'creditsPerReferenceVideo', 'videosForCredits', 'videosPerMonth', 'planCreditSpendUsd', 'videoMixForCredits', 'SEEDANCE_SHORT_FILM_CREDITS', 'describeSeedanceMix', 'STARTER_AI_FILMS', 'CREATOR_AI_FILMS', 'STUDIO_AI_FILMS', 'filmsAndScenes', 'costPerFilmUsd', 'BEST_COST_PER_FILM', 'BEST_COST_PER_FILM_USD', 'bestCostPerFilm', 'imagesFor', 'nanoBananasFor', 'voiceoversFor', 'filmsOn'],
  'lib/freeTierOffer': ['TRIAL_GRANT_CREDITS_COPY', 'TRIAL_CREDITS_SHOWN', 'trialFilmsForEngine', 'TRIAL_FREE_FILM_CREDITS', 'TRIAL_SEEDANCE15_FILMS', 'getFreeTierOffer', 'buildFreeTierOffer'],
  'lib/entryPolicy': ['CARD_ENTRY_COPY', 'FREE_ENTRY_CREDITS'],
}
const PODEM_LER_A_TABELA = new Set(`
  app/(dashboard)/account/AccountClient.tsx app/(dashboard)/generate/GenerateClient.tsx app/(dashboard)/generate/Offer290Banner.tsx app/(dashboard)/generate/LowCreditsUpsell.tsx app/(dashboard)/studio/StudioClient.tsx app/(dashboard)/studio/create/page.tsx
  app/KineoLanding.tsx app/pricing/PricingClient.tsx components/AccountPanel.tsx components/Creator30OfferModal.tsx components/ExitIntentOffer.tsx components/FilmReadyFullVersionUpsell.tsx components/FreeTierOfferProvider.tsx components/PricingCards.tsx
  components/StructuredData.tsx components/TrialDowngradeModal.tsx components/UpgradeModal.tsx components/WelcomeOfferModal.tsx components/kidsCartoon/KidsCartoonPages.tsx components/kidsCartoon/KidsCartoonTemplate.tsx components/offers/ContinuationCreditModal.tsx
  components/pricing/CreditosPorMotor.tsx components/pricing/PlanValueStage.tsx components/pricing/TwoProductsPricing.tsx components/video/WaitingShowcase.tsx
  components/AvatarLandingClient.tsx components/CardEntryBanner.tsx components/CardEntryDoor.tsx components/TrialContinueNowBanner.tsx components/UpgradeModalTrialDoor.tsx components/kidsCartoon/BabyPodcastTemplate.tsx
  app/api/ads/render/route.ts app/api/autopilot/schedules/route.ts app/api/compose/route.ts app/api/compose/status/[renderId]/route.ts app/api/compose/unlock/route.ts app/api/cron/autopilot-generate/route.ts app/api/generate-video-cinematic/route.ts
  app/api/generate-video-fast/route.ts app/api/gpt/handoff/go/route.ts app/api/next-action/route.ts app/api/season/route.ts app/api/stripe/checkout/route.ts app/api/stripe/end-trial-now/route.ts app/api/stripe/webhook/route.ts
  app/api/cron/send-activation-nudge/route.ts app/api/cron/send-credits-back/route.ts app/api/cron/send-episode2/route.ts app/api/cron/send-failure-recovery/route.ts app/api/cron/send-momentum-nudge/route.ts app/api/cron/send-reminders/route.ts
  app/api/cron/trial-lifecycle-emails/route.ts app/api/send-welcome/route.ts lib/filmFeedback.ts lib/lifecycle/abandonoRapido.ts lib/lifecycle/bfBase2311.ts lib/lifecycle/subscriberIdle.ts lib/lifecycle/trialFilmPlans.ts lib/lifecycle/trialReachLine.ts
  lib/lifecycle/videoReadyFooter.ts lib/avatar/reservation.ts lib/billing/annualRefill.ts lib/billing/blackFriday2026.ts lib/billing/loadCreditBalanceNotice.ts lib/businessPlan.ts lib/checkoutPricing.ts lib/contaDeFilmes.ts lib/create/filmNaMoldura.ts
  lib/create/motorOpcional.ts lib/credits/creditMinutes.ts lib/credits/filmeNaCompra2612.ts lib/credits/regraDoCredito2701.ts lib/credits/regraNaTela2701.ts lib/dodoCatalog.ts lib/filmComplete/server.ts lib/freeTierOffer.ts lib/freeWeeklyFilm.ts
  lib/growth/checkoutValueContext.ts lib/growth/filmCompleteCopy.ts lib/growth/funil2Pricing0112.ts lib/growth/limitPurchaseFit.ts lib/growth/mrrFirstFilm.ts lib/growth/mrrRevenueFollowthrough.ts lib/growth/planFit.ts lib/growth/postVideoCapacity.ts
  lib/growth/readyCreditsLine.ts lib/growth/refazerPrimeiroFilme.ts lib/growth/telaPronta2212.ts lib/growth/trialBalanceBridge.ts lib/growth/trialRepeatBeforeCheckout.ts lib/home/twoDoorsShowcase.ts lib/kidsCartoon/cartoonPlans.ts lib/kidsVenda/cron.ts
  lib/library/libraryEpisode2Server.ts lib/library/seasonGuide.ts lib/marketingPrice.ts lib/mcp/studioMcp.ts lib/offers/continuationCreditModal.ts lib/offers/mrrConversion.ts lib/offers/studio50View.ts lib/oneTimeItem.ts lib/payments/apple/catalog.ts lib/payments/apple/telaDoApp.ts
  lib/paypalCatalog.ts lib/planoDetalhado.ts lib/pricing.ts lib/pricingTwoProducts.ts lib/reverseTrial.ts lib/seo/paginasCitadas0511.ts lib/seo/trafficCitation2310.ts lib/serieAuto/serieAuto.ts lib/settlementCurrency.ts lib/temporada2612/pedido.ts lib/valorNoCheckout.ts`.split(/\s+/).filter(Boolean))
const QUEM_COBRA = /^(app\/api\/(stripe|paypal|dodo|apple|compose|generate-video|season|next-action|gpt|credits|clips|ads|avatar)|lib\/(billing|payments|avatar|cinematic|filmComplete|serieAuto|kidsVenda|paypal|reverseTrial|checkoutPricing|settlementCurrency|dodo|credits\/(debit|regraDoCredito|engineCost)))/
function quemLe(arquivos, ler) {
  const daTabela = [], daVitrine = []
  for (const f of arquivos) {
    const t = ler(f); if (!/engineCost|checkoutPricing|marketingPrice|freeTierOffer|entryPolicy|vitrine2701/.test(t)) continue
    ts.createSourceFile(f, t, ts.ScriptTarget.ES2022, false, f.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS).forEachChild((n) => {
      if (!(ts.isImportDeclaration(n) || ts.isExportDeclaration(n)) || !n.moduleSpecifier) return
      const m = n.moduleSpecifier.text, de = m.startsWith('@/') ? m.slice(2) : m.startsWith('.') ? new URL(m, 'http://x/' + f).pathname.slice(1) : m
      if (de === 'lib/credits/vitrine2701') daVitrine.push(f)
      const nomes = DA_TABELA[de]; if (!nomes) return
      const lista = ts.isImportDeclaration(n) ? n.importClause?.namedBindings : n.exportClause
      if (!lista?.elements) { if (lista && f !== VITRINE) daTabela.push([f, '* as']); return }
      for (const e of lista.elements) if (nomes.includes((e.propertyName ?? e.name).text)) daTabela.push([f, (e.propertyName ?? e.name).text])
    })
  }
  return { daTabela, daVitrine: [...new Set(daVitrine)] }
}
const doSite = git('ls-files', '-co', '--exclude-standard', 'app', 'components', 'lib').split('\n').filter((f) => /\.tsx?$/.test(f) && !/\.d\.ts$/.test(f) && !/(^|\/)(admin|dev)(\/|$)/.test(f) && fs.existsSync(f))
parte('fonte', (troca) => {
  const ler = (f) => (troca && troca[1] === f ? (troca[2] ? comTroca(troca)[f] : troca[3]) : lerDaArvore(f)), arquivos = troca && !troca[2] ? [...doSite, troca[1]] : doSite
  assert.ok(arquivos.length > 1500, 'a varredura viu o site inteiro: ' + arquivos.length)
  const { daTabela, daVitrine } = quemLe(arquivos, ler)
  // o rótulo curto do botão ("Get started") não tem número: quem só usa ele pode ler da fonte
  const soOCurto = ([f, nome]) => nome === 'CARD_ENTRY_COPY' && [...ler(f).matchAll(/CARD_ENTRY_COPY(?!\s*[,}])(\.\w+)?/g)].every((m) => m[1] === '.ctaShort')
  const direto = daTabela.filter(([f, nome]) => f !== VITRINE && !PODEM_LER_A_TABELA.has(f) && !soOCurto([f, nome]))
  assert.deepEqual(direto, [], 'texto que lê a tabela do crédito direto: importe de @/lib/credits/vitrine2701 (texto público) ou use a regra da conta')
  assert.ok(daVitrine.length > 110, 'arquivos na vitrine: ' + daVitrine.length)
  assert.deepEqual(daVitrine.filter((f) => QUEM_COBRA.test(f)), [], 'quem cobra ou concede não lê a vitrine')
  // carta automática que mora na área interna: a que a agenda chama também não lê a tabela direto. As duas de fora: a da temporada mede com a regra de cada
  // conta, e a do assinante parado usa a tabela só para escolher quem recebe
  const agenda = [ler('vercel.json'), ...arquivos.filter((f) => /^app\/api\/cron\/.*route\.ts$/.test(f)).map(ler)].join('\n'), agendadas = [...new Set([...agenda.matchAll(/(?:"path": *"|\$\{APP_URL\})\/api\/admin\/([a-z0-9-]+)\?/g)].map((m) => `app/api/admin/${m[1]}/route.ts`))]
  assert.ok(agendadas.includes('app/api/admin/send-abandon-recovery/route.ts') && agendadas.includes('app/api/admin/send-subscriber-idle/route.ts') && agendadas.length > 8, agendadas.join(' '))
  assert.deepEqual(quemLe(agendadas, ler).daTabela.filter(([f]) => !['app/api/admin/send-season-letter/route.ts', 'app/api/admin/send-subscriber-idle/route.ts'].includes(f)), [], 'carta agendada que lê a tabela do crédito direto')
  // a moldura do site escreve a regra no <html>, e o navegador lê de lá
  assert.match(ler('app/layout.tsx'), /<html [^>]*\{\.\.\.MARCA_DA_VITRINE\}>/); assert.match(ler('app/layout.tsx'), /const OFFER = getFreeTierOffer\(\)/)
  assert.match(ler('app/layout.tsx'), /import \{ getFreeTierOffer \} from '@\/lib\/credits\/vitrine2701'/)
}, [
  ['uma página nova lê a tabela', 'app/pagina-nova/page.tsx', '', "import { TIER_CREDITS } from '@/lib/checkoutPricing'\nexport default function P() { return TIER_CREDITS.starter }"],
  ['uma página nova lê o preço por caminho relativo', 'lib/growth/novoTexto.ts', '', "import { creditCostFor } from '../credits/engineCost'\nexport const x = creditCostFor('cinematic_ai', true)"],
  ['uma página volta à tabela', 'app/facts/page.tsx', "from '@/lib/comparisons'", "from '@/lib/comparisons'\nimport { STARTER_CREDITS } from '@/lib/marketingPrice'"],
  ['o caixa passa a ler a vitrine', 'app/api/stripe/webhook/route.ts', '', "import { TIER_CREDITS } from '@/lib/credits/vitrine2701'"],
  ['uma carta diária volta à tabela', 'app/api/admin/send-free-upsell/route.ts', "import { PAID_PLANS } from '../_shared/mrr'", "import { PAID_PLANS } from '../_shared/mrr'\nimport { TIER_CREDITS as antiga } from '@/lib/checkoutPricing'"],
  ['a marca some do <html>', 'app/layout.tsx', ' {...MARCA_DA_VITRINE}>', '>'],
])

// ── 2. os nomes da vitrine: na regra de hoje são a tabela; na nova, os números da decisão ─────────────────────────────
const MOTORES = ['fast', 'basic', 'pro', 'cinematic_ai', 'cinematic_h3', 'cinematic_kling', 'cinematic_hollywood', 'cinematic_s25', 'avatar', 'presenter'], PLANOS = ['starter', 'basic', 'pro'], SEGUNDOS = [5, 15, 16, 30, 35, 45, 60, 62, 90]
parte('nomes', (troca) => {
  const L = (quando, mais) => carregador({ quando, troca, ...mais })
  for (const ligado of ['true', 'false']) {
    const load = L(ANTES, { env: { KINEO_REVERSE_TRIAL_ENABLED: ligado } }), V = load(VITRINE), P = load('lib/marketingPrice.ts'), O = load('lib/freeTierOffer.ts'), E = load('lib/entryPolicy.ts'), C = load('lib/credits/engineCost.ts'), K = load('lib/checkoutPricing.ts')
    assert.equal(V.REGRA_DA_VITRINE, 'filme'); assert.equal(JSON.stringify(load(REGRA).MARCA_DA_VITRINE), '{}')
    for (const nome of ['STARTER_CREDITS', 'CREATOR_CREDITS', 'STUDIO_CREDITS', 'SEEDANCE_SHORT_FILM_CREDITS']) assert.equal(V[nome], P[nome], nome)
    for (const nome of ['TRIAL_GRANT_CREDITS_COPY', 'TRIAL_CREDITS_SHOWN', 'TRIAL_FREE_FILM_CREDITS', 'TRIAL_SEEDANCE15_FILMS']) assert.equal(V[nome], O[nome], nome)
    assert.deepEqual({ ...V.TIER_CREDITS }, { ...K.TIER_CREDITS }); assert.equal(V.FREE_ENTRY_CREDITS, E.FREE_ENTRY_CREDITS); assert.equal(JSON.stringify(V.CARD_ENTRY_COPY), JSON.stringify(E.CARD_ENTRY_COPY)); assert.equal(JSON.stringify(V.getFreeTierOffer()), JSON.stringify(O.getFreeTierOffer()))
    for (const q of MOTORES) {
      for (const pago of [true, false]) { assert.equal(V.creditCostFor(q, pago), C.creditCostFor(q, pago), q); for (const s of SEGUNDOS) assert.equal(V.creditCostForDuration(q, pago, s), C.creditCostForDuration(q, pago, s), `${q} ${s}`) }
      assert.equal(V.creditsPerReferenceVideo(q), P.creditsPerReferenceVideo(q)); assert.equal(V.videosForCredits(150, q), P.videosForCredits(150, q))
      for (const t of PLANOS) { assert.equal(V.videosPerMonth(t, q), P.videosPerMonth(t, q)); assert.equal(V.costPerFilmUsd(t, q), P.costPerFilmUsd(t, q)); assert.equal(V.filmsAndScenes(t, q), P.filmsAndScenes(t, q)); assert.equal(V.planCreditSpendUsd(t, 41), P.planCreditSpendUsd(t, 41)) }
    }
    for (const n of [0, 1, 7, 10, 11, NaN, -3]) assert.equal(V.trialFilmsForEngine(n), O.trialFilmsForEngine(n), String(n))
    assert.equal(V.dataDoPreco('2026-10-09'), '2026-10-09'); assert.deepEqual(['en', 'pt', 'es', 'fr', 'de', 'iso'].map((l) => V.creditosDesde('2026-10-09', l)).concat(V.termosDesde('2026-10-09')), Array(7).fill('')) // na regra de hoje nenhuma nota aparece
  }
  const V = L(DEPOIS)(VITRINE), P = L(DEPOIS)('lib/marketingPrice.ts')
  assert.equal(V.REGRA_DA_VITRINE, 'segundo'); assert.equal(JSON.stringify(L(DEPOIS)(REGRA).MARCA_DA_VITRINE), '{"data-credit-rule":"segundo"}')
  assert.deepEqual(PLANOS.map((t) => V.TIER_CREDITS[t]), [60, 150, 320]); assert.deepEqual([V.STARTER_CREDITS, V.CREATOR_CREDITS, V.STUDIO_CREDITS], [60, 150, 320]); assert.equal(V.TIER_CREDITS.business, 500)
  assert.deepEqual([15, 30, 35, 60].map((s) => V.creditCostForDuration('cinematic_ai', true, s)), [15, 30, 35, 60]); assert.equal(V.creditCostFor('cinematic_ai', true), 60); assert.equal(V.creditsPerReferenceVideo('cinematic_ai'), 60)
  assert.deepEqual(PLANOS.map((t) => V.videosPerMonth(t, 'cinematic_ai')), [1, 2, 5]); assert.equal(V.SEEDANCE_SHORT_FILM_CREDITS, 15)
  for (const q of MOTORES.filter((x) => x !== 'cinematic_ai')) { assert.equal(V.creditCostFor(q, true), P.creditsPerReferenceVideo(q) && L(ANTES)(VITRINE).creditCostFor(q, true), q); assert.equal(V.creditCostForDuration(q, true, 60), L(ANTES)(VITRINE).creditCostForDuration(q, true, 60), q) } // os outros motores não mudam
  assert.deepEqual([V.TRIAL_GRANT_CREDITS_COPY, V.TRIAL_CREDITS_SHOWN, V.FREE_ENTRY_CREDITS, V.TRIAL_FREE_FILM_CREDITS, V.TRIAL_SEEDANCE15_FILMS], [15, 15, 15, 15, 1]) // o mesmo filme grátis
  const falas = JSON.stringify([V.CARD_ENTRY_COPY, V.getFreeTierOffer()]); assert.match(falas, /Start free — 15 credits →/); assert.match(falas, /15 free credits/); assert.doesNotMatch(falas, /\b10[- ](free )?credits?/)
  assert.equal(V.dataDoPreco('2026-10-09'), '2027-01-01'); assert.equal(V.dataDoPreco('2027-03-02'), '2027-03-02'); assert.equal(V.DIA_DA_VIRADA, '2027-01-01'); assert.equal(V.dataPorExtenso(V.DIA_DA_VIRADA), 'January 1, 2027'); assert.equal(V.dataPorExtenso('2026-11-05', 'pt-BR'), '5 de novembro de 2026')
  // a nota que separa a nossa data da leitura de um rival: some sozinha quando a página é relida depois da virada
  assert.deepEqual(['en', 'pt', 'es', 'fr', 'de', 'iso'].map((l) => V.creditosDesde('2026-10-09', l)), [' · Kineo credits since January 1, 2027', ' · créditos da Kineo desde 1 de janeiro de 2027', ' · créditos de Kineo desde el 1 de enero de 2027', ' · crédits Kineo depuis le 1 janvier 2027', ' · Kineo-Credits seit 1. Januar 2027', ' · Kineo credits since 2027-01-01'])
  assert.equal(V.termosDesde('2026-07'), '; Kineo credit terms in effect since January 1, 2027'); assert.deepEqual([V.creditosDesde('2027-01-01'), V.creditosDesde('2027-03-02', 'pt'), V.termosDesde('2027-03-02')], ['', '', ''])
  // a virada é uma publicação: a versão montada antes dela mostra a conta de hoje em qualquer hora. Vale quando a peça da publicação está na árvore
  if (/KINEO_MONTADA_EM_MS/.test(lerDaArvore('lib/credits/regraDoCredito2701.ts'))) {
    const montada = (ms, quando) => { const l = L(quando, { env: { KINEO_MONTADA_EM_MS: String(ms) } }), v = l(VITRINE); return [v.REGRA_DA_VITRINE, v.STARTER_CREDITS, v.creditosDesde('2026-10-09'), l('lib/seo/viradaDoCredito2612.ts').carimbaVirada2612([{ url: 'https://www.usekineo.com/vs', lastModified: '2026-09-17' }])[0].lastModified === '2026-09-17'] }
    assert.deepEqual(montada(ANTES, DEPOIS + 9e7), ['filme', 40, '', true]); assert.deepEqual(montada(DEPOIS, DEPOIS + 9e7), ['segundo', 60, ' · Kineo credits since January 1, 2027', false])
  }
  // o servidor carrega a moldura e as telas em horas diferentes: num mesmo processo a primeira leitura vale para as duas
  { const processo = {}, metade = (quando) => L(quando, { globals: { globalThis: processo } })(REGRA).REGRA_DA_VITRINE; assert.deepEqual([metade(ANTES), metade(DEPOIS)], ['filme', 'filme']); assert.equal(L(DEPOIS, { globals: { globalThis: {} } })(REGRA).REGRA_DA_VITRINE, 'segundo') }
  // no navegador o relógio da pessoa não decide: vale o que o servidor escreveu na página
  const pagina = (marca) => ({ documentElement: { dataset: marca ? { creditRule: marca } : {} } }), noNavegador = (quando, marca) => L(quando, { globals: { document: pagina(marca) } })(VITRINE).REGRA_DA_VITRINE
  assert.deepEqual([noNavegador(DEPOIS, null), noNavegador(DEPOIS + 1e10, null), noNavegador(ANTES, 'segundo'), noNavegador(0, 'segundo'), noNavegador(DEPOIS, 'outra')], ['filme', 'filme', 'segundo', 'segundo', 'filme'])
}, [
  ['o Starter fica com 40', VITRINE, 'creditosDosPlanos(regra)', "creditosDosPlanos('filme')"],
  ['o filme fica no preço antigo', VITRINE, 'custoPorDuracao(quality, isPaidUser, seconds, regra)', 'custoPorDuracao(quality, isPaidUser, seconds)'],
  ['o preço de referência fica em 35', VITRINE, "quality === 'cinematic_ai' && regra === 'segundo'", "quality === 'fast' && regra === 'segundo'"],
  ['outro motor muda de preço', VITRINE, ': custoFixo(quality, isPaidUser)', ": custoFixo('cinematic_ai', isPaidUser)"],
  ['a conta nova fica com 10', VITRINE, 'oferta.creditosDaContaNova(regra)', "oferta.creditosDaContaNova('filme')"],
  ['o botão fica com 10', VITRINE, 'frase.replaceAll(', 'frase.replace(/zzz/, '],
  ['a oferta fica com 10', VITRINE, 'oferta.ofertaNaRegra(oferta.getFreeTierOffer(), regra)', 'oferta.getFreeTierOffer()'],
  ['o relógio da pessoa decide', REGRA, "typeof document === 'undefined'", 'true'],
  ['cada metade do servidor decide sozinha', REGRA, 'processo.kineoRegraDaVitrine ??= regraDeQuemChega(Date.now())', 'regraDeQuemChega(Date.now())'],
  ['a marca sai antes da virada', REGRA, "REGRA_DA_VITRINE === 'segundo' ? { 'data-credit-rule': 'segundo' } : {}", "{ 'data-credit-rule': 'segundo' }"],
  ['a data do preço fica a antiga', VITRINE, '? DIA_DA_VIRADA : lidaEm', '? lidaEm : lidaEm'],
  ['a nota aparece antes da virada', VITRINE, "if (dataDoPreco(lidaEm) === lidaEm) return ''", "if (lidaEm >= DIA_DA_VIRADA) return ''"],
  ['a nota não some na página relida', VITRINE, "if (dataDoPreco(lidaEm) === lidaEm) return ''", "if (regra !== 'segundo') return ''"],
])

// ── 3. todas as páginas públicas, desenhadas de verdade ───────────────────────────────────────────────────────────────
const CREDITO = '(?:credits?|cr\\b|crédit(?:o|os|s)?|Credits|crediti|kredyt(?:ów|y)?|kredit?|kredi|кредит(?:ов|ів|а|ы|и)?|tín dụng|क्रेडिट|کریڈٹ|رصيدًا|أرصدة)'
const ANTIGO = new RegExp(`(?<![\\d.,$])(?:10|18|21|35|40|53)[- ](?:free |trial |paid |monthly |starting |gratis |ücretsiz |kostenlose |darmowych |gratuits? )?${CREDITO}|\\b(?:four|nine|4|8|9|15|17|32) (?:\\w+ ){0,3}(?:films?|filmes|videos) (?:of|de|a month|\\w+ month)|45[ -]s[^.]{0,20}\\b27 ${CREDITO}`, 'i')
/** Frases com um desses números que não são da nossa conta de filme: outro produto, outro site, ou exemplo de vigência. */
const NAO_E_NOSSO = [
  /Enhance|Topaz|2 free enhances/i, // HD Enhance: 10 e 40, não mudam
  /Creatify|Runway|Faceless\.video|^Starter: USD 20|Free plan(?: with|:) 10 |10 monthly credits, up to 2 video ads|Submagic|Synthesia|^Free \(10 credits\/mo|Yes\. 10 credits a month|credits per second/, // outros sites
  /Runway walk|Cozy sweater flip|Cost: 8 s = 45 credits/, // troca de rosto: preço próprio
]
const PROIBIDO_DEPOIS = [/60[- ]second[^.;]{0,60}\b35 credits/i, /\b35 credits (?:for|per) (?:a )?60/i, /15[- ]second[^.;]{0,60}\b10 credits/i, /Starter[^.;]{0,40}\b40 credits/i, /\b10[- ](?:free |trial )?credits? (?:trial|on signup|with no card|, no card)/i, /(?<!\$)\b(?:4|9|four|nine) (?:\w+ ){0,3}films? of 60/i]
const TENDENCIAS = 'app/(dashboard)/viral-now/page.tsx' // a única tela da área logada que está no mapa do site
const paginasDoSite = doSite.filter((f) => f === TENDENCIAS || (/(^|\/)page\.tsx$/.test(f) && !/\(dashboard\)|\/internal\//.test(f))).sort()
const PEDIDOS = { 'app/recreate/[id]/page.tsx': [{ id: 'effect-product-360' }, { id: 'passarela' }], 'app/create/[tab]/page.tsx': [{ tab: 'film' }, { tab: 'cartoon' }], 'app/go/[token]/page.tsx': [{ token: 'a'.repeat(24) }], 'app/v/[id]/page.tsx': [{ id: '11111111-2222-4333-8444-555555555555' }], 'app/revive/[handle]/page.tsx': [{ handle: 'x' }] }
/** Os efeitos não têm lista na própria página: ela está no mapa do site. */
const efeitos = (m) => m.noRelogio(() => m.carrega('lib/clips/clipEffectPages').effectSitemapEntries()).map((e) => new URL(e.url).pathname.split('/').slice(2))
const pedidosDe = (m, f) => (f === 'app/effects/[slug]/page.tsx' ? efeitos(m).filter((x) => x.length === 1).map(([slug]) => ({ slug })) : f === 'app/effects/[slug]/[lang]/page.tsx' ? efeitos(m).filter((x) => x.length === 2).map(([slug, lang]) => ({ slug, lang })) : PEDIDOS[f])
/** As duas páginas que dependem do banco recebem uma linha de exemplo: o roteiro guardado, e o filme que não abriu. O rodapé comum sai marcado, igual nos dois lados. */
const comBanco = (m) => ({
  '@/components/Footer': ((R) => ({ ...R, __esModule: true, default: (p) => React.createElement('pe-do-site', null, React.createElement(R.default, p)) }))(m.carrega('components/Footer')),
  '@/lib/gptHandoffStore': { ...m.carrega('lib/gptHandoffStore'), markHandoffViewed: async () => true, findHandoff: async (token) => ({ status: 'ok', expired: false, row: { id: '1', token, script: 'A story. '.repeat(20), duration_sec: 60, aspect: '9:16', engine_hint: 'seedance', language: 'en', topic: 'A story', words: 40, seconds: 20, fit: 'ok', created_at: '2026-12-20T00:00:00Z', expires_at: '2027-02-01T00:00:00Z', viewed_at: null, clicked_at: null, click_count: 0, channel: 'gpt_store' } }) },
  '@/lib/publicVideos': { ...m.carrega('lib/publicVideos'), getPublicVideoResult: async () => ({ status: 'unavailable' }) },
  '@/lib/serverEvents': { __esModule: true, writeServerEvent: async () => true },
})
async function desenha(arquivos, { quando, trocas = {} }) {
  const m = mundo({ quando, trocas, proprios: comBanco(mundo({ quando, trocas })) }), saida = new Map()
  for (const f of arquivos) {
    let lista = pedidosDe(m, f)
    if (!lista) { const gerados = /\[/.test(f) ? await m.carrega(f).generateStaticParams?.() : null; lista = gerados ?? [{}] }
    for (const params of lista) { const nome = f + (Object.keys(params).length ? ' ' + JSON.stringify(params) : ''); try { const p = await m.pagina(f, { params, searchParams: {} }); saida.set(nome, { html: p.html, dados: p.dados }) } catch (e) { if (!(e instanceof Desvio)) throw new Error(`${nome}: ${e?.stack ?? e}`); saida.set(nome, { desvio: e.message }) } }
  }
  return saida
}
const frasesDaPagina = (p) => (p.desvio ? [] : frasesDe(textoDe(p.html) + '\n' + p.dados))
/** As posições de `b` cuja frase é a MESMA de `a`, no mesmo lugar da página ("35 cr" muda de coluna: era o filme de 60 s, vira o de 35 s). */
function paradas(a, b) {
  if (a.length === b.length) return new Set(b.flatMap((s, i) => (s === a[i] ? [i] : [])))
  const w = b.length + 1, t = new Int32Array((a.length + 1) * w), r = new Set()
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) t[i * w + j] = a[i] === b[j] ? t[(i + 1) * w + j + 1] + 1 : Math.max(t[(i + 1) * w + j], t[i * w + j + 1])
  for (let i = 0, j = 0; i < a.length && j < b.length;) if (a[i] === b[j]) { r.add(j); i++; j++ } else if (t[(i + 1) * w + j] >= t[i * w + j + 1]) i++; else j++
  return r
}
/** O que sobrou da conta antiga: frase com um número antigo que não mudou na virada, ou frase nova com uma conta que não existe mais. */
export function sobras(antes, depois) {
  const l = []
  for (const [nome, p] of depois) {
    const eram = frasesDaPagina(antes.get(nome) ?? { desvio: 1 }), sao = frasesDaPagina(p), ficou = paradas(eram, sao)
    sao.forEach((s, i) => {
      if (NAO_E_NOSSO.some((r) => r.test(s))) return
      if ((ficou.has(i) && ANTIGO.test(s)) || PROIBIDO_DEPOIS.some((r) => r.test(s))) l.push(`${nome}: ${s.slice(0, 200)}`)
    })
  }
  return l
}
/** A virada troca número e a frase que depende dele: parágrafo, título, tabela, linha de tabela, item de lista e a palavra "faceless" continuam lá, na mesma quantidade. */
const peso = (p) => (p.desvio ? p.desvio : ['<p[ >]', '<h[1-4][ >]', '<table[ >]', '<tr[ >]', '<li[ >]', '<details[ >]', 'faceless'].map((r) => ((p.html + p.dados).match(new RegExp(r, 'gi')) ?? []).length).join(' '))
/** As páginas em que a própria conta tira ou põe uma linha, e por quê. */
const MUDAM_DE_FORMA = {
  'app/pricing/page.tsx': 'o Starter ganha a linha do anúncio: 60 créditos pagam um', 'app/pricing-preview/page.tsx': 'idem',
  'app/ai-ugc-ads/product-photo-ads/page.tsx': 'o Starter cobre os três níveis: sai o aviso de crédito que faltava', 'app/ads/for/[segment]/page.tsx': 'não há mais zero na tabela: sai a nota que explicava o zero',
}
/** JANEIRO-50-3012 — na mesma virada entra a linha discreta do preço de janeiro, só nas duas páginas que o servidor desenha a cada pedido. Ela é conferida à parte: um parágrafo à vista depois, nenhum antes, nenhum em outra página; e o resto da forma continua igual. */
const GANHAM_A_LINHA = new Set(['app/page.tsx', 'app/create/[tab]/page.tsx {"tab":"film"}'])
const LINHA_A_VISTA = /<p class="linha-janeiro" data-linha-janeiro="[a-z_]+">(?:(?!<p[ >]).)*?<\/p>/gs
const semALinha = (p) => (p.desvio ? p : { ...p, html: p.html.replace(LINHA_A_VISTA, '') }), linhas = (p) => (p.html?.match(LINHA_A_VISTA) ?? []).length
function mesmaForma(antes, depois) {
  for (const [nome, p] of depois) {
    assert.deepEqual([linhas(antes.get(nome)), linhas(p)], [0, GANHAM_A_LINHA.has(nome) ? 1 : 0], `${nome}: a linha do preço de janeiro`)
    const [a, b] = [antes.get(nome), p].map((x) => peso(semALinha(x)).split(' '))
    if (MUDAM_DE_FORMA[nome.split(' {')[0]]) assert.equal(b.at(-1), a.at(-1), nome); else assert.deepEqual(b, a, `${nome}: a virada tirou ou pôs um pedaço da página`)
  }
}
/** O mapa do site num relógio, e a lista dos endereços que mudam na virada. */
const doMapa = (quando, trocas = {}) => { const m = mundo({ quando, trocas }); return { mapa: m.noRelogio(() => m.carrega('app/sitemap.ts').default()), muda: m.carrega('lib/seo/viradaDoCredito2612').mudaNaVirada } }
/** As datas de um grupo de páginas nos dois relógios, e a lista do mapa conferida contra o que o desenho mostra. */
function confereDatas(antes, depois, { mapa, muda }) {
  const noMapa = new Set(mapa.map((e) => new URL(e.url).pathname))
  assert.deepEqual([...depois].flatMap(([nome, p]) => datasErradas(nome, antes.get(nome), p)), [], 'data ao lado dos nossos números')
  assert.deepEqual([...depois].filter(([nome]) => noMapa.has(enderecoDe(nome))).filter(([nome, p]) => muda(enderecoDe(nome)) !== mudouDeVerdade(antes.get(nome), p)).map(([nome]) => `${enderecoDe(nome)}: ${muda(enderecoDe(nome)) ? 'está' : 'falta'} na lista dos que mudam`), [], 'lib/seo/viradaDoCredito2612.ts')
}
const daBase = () => { const e = entrega(); if (!e) return null; const a = arvoreAntiga(e); return { ...e, ...a } }
parte('paginas', async (_troca, k = 0, n = 1) => {
  const minhas = paginasDoSite.filter((_f, i) => i % n === k), base = daBase()
  assert.ok(paginasDoSite.length > 190, 'páginas públicas: ' + paginasDoSite.length)
  const novas = await desenha(minhas, { quando: ANTES }), depois = await desenha(minhas, { quando: DEPOIS }), vistas = [...novas.values()].filter((p) => !p.desvio).length
  assert.ok(vistas >= minhas.length * 0.6, `só ${vistas} páginas desenhadas de ${minhas.length} arquivos`)
  if (base && !base.depois.length) {
    const antigas = await desenha(minhas, { quando: ANTES, trocas: base.trocas })
    assert.deepEqual([...novas.keys()], [...antigas.keys()])
    for (const [nome, p] of novas) { const a = antigas.get(nome); assert.ok(p.html === a.html && p.dados === a.dados && p.desvio === a.desvio, `antes da virada, ${nome} não saiu igual ao de ${base.base.slice(0, 9)}`) }
    console.log(`   ${novas.size} páginas iguais às de ${base.base.slice(0, 9)} em 31/12/2026 23:59:59 (Nova York)`)
  } else console.log(`   comparação com a base: pulada (${base ? base.depois.length + ' arquivos mudaram depois desta entrega' : 'a entrega não está na história'})`)
  assert.deepEqual(sobras(novas, depois), [], 'frase com a conta antiga depois da virada')
  mesmaForma(novas, depois)
  confereDatas(novas, depois, doMapa(DEPOIS))
  console.log(`   ${[...depois].filter(([nome, p]) => p.html !== novas.get(nome)?.html || p.dados !== novas.get(nome)?.dados).length} de ${depois.size} páginas mudam em 01/01/2027 00:00:00`)
}, [], 4)
// o exame das datas acima, em poucas páginas, com defeitos plantados: a data do rival que anda, a nossa que falta, a de máquina que mente
const AMOSTRA = {
  'app/vs/[pair]/page.tsx': [{ pair: 'heygen-vs-kineo' }, { pair: 'kineo-vs-opus-clip' }, { pair: 'heygen-vs-synthesia' }], 'app/vs/page.tsx': [{}], 'app/facts/page.tsx': [{}], 'app/vs/revid-alternative/page.tsx': [{}], 'app/vs/kineo-vs-heygen-faceless-shorts/page.tsx': [{}],
  'app/vs/capcut-alternatives-no-editing-shorts/page.tsx': [{}], 'app/vs/invideo-alternatives-faceless-shorts/page.tsx': [{}], 'app/guides/[slug]/page.tsx': [{ slug: 'elevenlabs-alternatives-narrated-video' }, { slug: 'weekly-video-ads-approval' }],
  'app/best-ai-shorts-generators/page.tsx': [{}], 'app/alternatives/[competitor]/page.tsx': [{ competitor: 'invideo' }, { competitor: 'runwayml' }], 'app/seedance-vs-veo-vs-kling/page.tsx': [{}], 'app/how-much-does-tiktok-pay/page.tsx': [{}], 'app/tools/page.tsx': [{}],
}
const DIZEM = [
  ['/vs/heygen-vs-kineo', [/Head-to-head — HeyGen prices verified July 26, 2026/, /Credit terms in effect since January 1, 2027 — read from https:\/\/www\.usekineo\.com\/pricing/, /Verified July 26, 2026 — read from https:\/\/www\.heygen\.com\/pricing/, /Every HeyGen figure below was read off the vendor’s own pricing page on July 26, 2026; the Kineo column has its own date, January 1, 2027\./, /HeyGen checked on July 26, 2026, Kineo credit terms in effect since January 1, 2027/, /"dateModified":"2027-01-01","datePublished":"2026-07-26"/, /typed topic\. Verified pricing on both, and an honest account/]],
  ['/vs/kineo-vs-opus-clip', [/OpusClip figures from its own pricing page on July 26, 2026/]],
  ['/vs', [/46 comparisons — competitor prices verified July 26, 2026/, /From-scratch generator · 9 comparisons · credit terms in effect since January 1, 2027/, /AI avatar platform · 9 comparisons · verified July 26, 2026/]],
  ['/facts', [/Kineo Facts & Data — Pricing, Engines, Generation Time \(2027\)/, /usekineo\.com\/facts, competitor prices verified July 26, 2026; Kineo credit terms in effect since January 1, 2027/, /Competitor prices verified July 26, 2026; Kineo credit terms in effect since January 1, 2027/]],
  ['/vs/kineo-vs-heygen-faceless-shorts', [/HeyGen and Kineo · sources checked 2026-12-01 · Kineo credits since 2027-01-01/, /HeyGen read on its official page on 1 December 2026/, /Reviewed 2026-12-01 · Kineo credits since 2027-01-01/]],
  ['/vs/invideo-alternatives-faceless-shorts', [/Public fact sheet \(2027-01-01\)/, /InVideo pricing sources checked 2026-11-03/]],
  ['/guides/elevenlabs-alternatives-narrated-video', [/Public prices checked October 16, 2026, in USD · Kineo credits since January 1, 2027/]],
  ['/best-ai-shorts-generators', [/tested data and prices checked 8 October 2026 · Kineo credits since January 1, 2027/]],
  ['/how-much-does-tiktok-pay', [/updated November 18, 2026 · Kineo credits since January 1, 2027/]],
]
parte('datas', async (troca) => {
  const trocas = troca ? comTroca(troca) : {}, quais = Object.entries(AMOSTRA).filter(([f]) => !troca?.[4] || troca[4].includes(f))
  const ver = async (quando) => { const m = mundo({ quando, trocas, proprios: comBanco(mundo({ quando, trocas })) }), r = new Map(); for (const [f, lista] of quais) for (const params of lista) r.set(f + (Object.keys(params).length ? ' ' + JSON.stringify(params) : ''), await m.pagina(f, { params, searchParams: {} })); return r }
  const antes = await ver(ANTES), depois = await ver(DEPOIS); assert.ok(quais.length)
  confereDatas(antes, depois, doMapa(DEPOIS, trocas))
  const textos = new Map([...depois].map(([nome, p]) => [enderecoDe(nome), (textoDe(p.html) + ' ' + p.dados).replace(/\s+/g, ' ')]))
  for (const [onde, tem] of DIZEM) if (textos.has(onde)) for (const r of tem) assert.match(textos.get(onde), r, onde)
  for (const [onde, x] of textos) if (/^\/vs\/.*kineo|^\/facts$/.test(onde)) assert.doesNotMatch(x, /Verified 2026|Generation Time \(2026\)/, onde + ': o ano da leitura dos rivais fala pelos nossos números')
  // antes da virada nenhuma nota aparece: a página não fala de 2027
  for (const [nome, p] of antes) assert.doesNotMatch(textoDe(p.html) + p.dados, /Kineo credit(?:s since| terms (?:are )?in effect since) (?:January 1, 2027|2027)/, nome)
}, [
  ['a leitura do rival anda com a virada', 'lib/comparisons.ts', "    source: 'https://www.heygen.com/pricing',\n    homepage: 'https://www.heygen.com/',\n    verified: VERIFIED_ON,", "    source: 'https://www.heygen.com/pricing',\n    homepage: 'https://www.heygen.com/',\n    verified: REGRA_DA_VITRINE === 'segundo' ? 'January 1, 2027' : VERIFIED_ON,", ['app/vs/[pair]/page.tsx']],
  ['a nossa ficha fica com a data dos rivais', 'lib/comparisons.ts', "...(REGRA_DA_VITRINE === 'segundo' ? { inEffectSince: dataPorExtenso(DIA_DA_VIRADA) } : {}),", '', ['app/vs/[pair]/page.tsx']],
  ['a descrição do par volta a datar os dois em 2026', 'lib/comparisons.ts', "p.description.replace('Verified 2026 pricing', 'Verified pricing')", 'p.description', ['app/vs/[pair]/page.tsx']],
  ['"both" volta a falar por nós', 'app/vs/[pair]/page.tsx', "desde && kineoIsInvolved ? `${rivais} checked on ` : 'both checked on '", "'both checked on '", ['app/vs/[pair]/page.tsx']],
  ['a tabela do rival perde a nossa data', 'components/VsLote0112.tsx', "<caption>{c.name} and Kineo · sources checked {iso}{creditosDesde(iso, 'iso')}</caption>", '<caption>{c.name} and Kineo · sources checked {iso}</caption>', ['app/vs/kineo-vs-heygen-faceless-shorts/page.tsx']],
  ['a descrição diz que leu cada página oficial', 'lib/growth/vsLote0112Answers.ts', '(creditosDesde(SEO_LOTE_0112_CHECKED_ISO) ? `${rival} read on its official page on 1 December 2026` :', '(false ? `${rival}` :', ['app/vs/kineo-vs-heygen-faceless-shorts/page.tsx']],
  ['o selo do guia fala pelos nossos números', 'components/CitationAnswerPage.tsx', "Reviewed {reviewDate}{creditosDesde(reviewDate, 'iso')}", 'Reviewed {reviewDate}', ['app/vs/revid-alternative/page.tsx']],
  ['o guia sem número nosso ganha a nota', 'components/GuiaIaPage.tsx', "{creditosDesdeEm(guiaIaPath(guide.slug), GUIAS_IA_REVIEWED_ISO, 'iso')}", "{creditosDesdeEm('/guides/x', GUIAS_IA_REVIEWED_ISO, 'iso')}", ['app/guides/[slug]/page.tsx']],
  ['a data para máquina fica em julho', 'app/vs/[pair]/page.tsx', 'dateModified: dataDoPreco(VERIFIED_ON_ISO)', 'dateModified: VERIFIED_ON_ISO', ['app/vs/[pair]/page.tsx']],
  ['a página parece publicada na virada', 'app/vs/page.tsx', 'datePublished: VERIFIED_ON_ISO', 'datePublished: dataDoPreco(VERIFIED_ON_ISO)', ['app/vs/page.tsx']],
  ['a medição ganha a data da virada', 'app/seedance-vs-veo-vs-kling/page.tsx', 'dateModified: s.measuredOn,', "dateModified: Date.now() >= Date.parse('2027-01-01T05:00:00Z') ? '2027-01-01' : s.measuredOn,", ['app/seedance-vs-veo-vs-kling/page.tsx']],
  ['o retrato do preço do rival anda', 'app/vs/invideo-alternatives-faceless-shorts/page.tsx', "inLanguage: 'en', dateModified: VS_RIVAIS_CHECKED_ISO,", "inLanguage: 'en', dateModified: dataDoPreco(VS_RIVAIS_CHECKED_ISO),", ['app/vs/invideo-alternatives-faceless-shorts/page.tsx']],
  ['a nota sai antes da virada', 'components/VsRivalComparison.tsx', "{vsRivalCheckedLabel(id)}{creditosDesde(vsRivalCheckedIso(id))}. Prices", '{vsRivalCheckedLabel(id)} · Kineo credits since January 1, 2027. Prices', ['app/vs/revid-alternative/page.tsx']],
  ['um endereço que muda sai da lista', 'lib/seo/viradaDoCredito2612.ts', ' /facts ', ' ', ['app/facts/page.tsx']],
  ['um endereço que não muda entra na lista', 'lib/seo/viradaDoCredito2612.ts', ' /widget ', ' /widget /tools ', ['app/tools/page.tsx']],
])

// o mapa do site: antes da virada, o de sempre; depois, só os endereços que mudaram levam o dia dela
parte('mapa', (troca) => {
  const trocas = troca ? comTroca(troca) : {}, a = doMapa(ANTES, trocas), d = doMapa(DEPOIS, trocas), base = troca ? null : daBase(), limpo = (l) => l.map((e) => ({ ...e, lastModified: e.lastModified && new Date(e.lastModified).toISOString() }))
  assert.ok(a.mapa.length > 500, 'endereços: ' + a.mapa.length); assert.deepEqual(mapaErrado(a.mapa, d.mapa, d.muda, DEPOIS), [])
  assert.ok(a.mapa.every((e) => new Date(e.lastModified ?? 0) < DEPOIS), 'antes da virada ninguém leva a data dela')
  if (base && !base.depois.length) assert.deepEqual(limpo(a.mapa), limpo(doMapa(ANTES, base.trocas).mapa))
  const mudam = a.mapa.filter((e) => d.muda(new URL(e.url).pathname)).length; assert.ok(mudam > 300 && mudam < 400, 'endereços que mudam: ' + mudam)
  // data mais nova fica, e o que não é da lista não é tocado
  const C = mundo({ quando: DEPOIS, trocas }).carrega('lib/seo/viradaDoCredito2612').carimbaVirada2612, u = 'https://www.usekineo.com', nova = '2027-02-03'
  assert.deepEqual(C([{ url: u + '/vs', lastModified: nova }, { url: u + '/tools', lastModified: '2026-09-17' }, { url: u, lastModified: '2026-12-12' }, { url: u + '/pricing' }]).map((e) => (e.lastModified instanceof Date ? e.lastModified.toISOString() : e.lastModified)), [nova, '2026-09-17', '2027-01-01T05:00:00.000Z', '2027-01-01T05:00:00.000Z'])
  if (troca) return
  // todo endereço do mapa é uma página que o exame das páginas desenha, menos o arquivo de avaliação, que não tem número nosso e sai igual
  const m = mundo({ quando: DEPOIS }), desenhadas = new Set(paginasDoSite.flatMap((f) => { let l = pedidosDe(m, f); if (!l) l = /\[/.test(f) ? m.noRelogio(() => m.carrega(f).generateStaticParams?.()) ?? [{}] : [{}]; return Array.isArray(l) ? l.map((p) => enderecoDe(f + (Object.keys(p).length ? ' ' + JSON.stringify(p) : ''))) : [] }))
  assert.deepEqual(a.mapa.map((e) => new URL(e.url).pathname).filter((p) => !desenhadas.has(p)), ['/short-form-video-vendor-evaluation.csv'])
  console.log(`   ${a.mapa.length} endereços; ${mudam} levam 1º de janeiro, ${a.mapa.length - mudam} ficam com a data deles`)
}, [
  ['o mapa muda antes da virada', 'lib/seo/viradaDoCredito2612.ts', "  if (REGRA_DA_VITRINE !== 'segundo') return mapa\n", ''],
  ['a data mais nova é atropelada', 'lib/seo/viradaDoCredito2612.ts', '&& !(e.lastModified && new Date(e.lastModified) >= virada) ?', '?'],
  ['todo o mapa é datado de novo', 'lib/seo/viradaDoCredito2612.ts', "SOLTAS.has(caminho || '/') ||", 'true ||'],
  ['o mapa esquece a virada', 'app/sitemap.ts', 'return carimbaVirada2612(mapaDatado())', 'return mapaDatado()'],
  ['a revisão empurra a data do ChatGPT para o meio-dia', 'lib/seo/paginasCitadas0511.ts', 'buyerDate && Date.parse(buyerDate) > atual ?', 'buyerDate ?'],
])
// a linha do preço de janeiro só passa onde ela mora, uma vez, e não esconde outra mudança da página
parte('linha', async () => {
  const pg = (html) => ({ html, dados: '' }), l = '<p class="linha-janeiro" data-linha-janeiro="home"><a href="/pricing">$4.50</a></p>', guardada = '<p class="linha-janeiro" data-linha-janeiro="home" hidden=""></p>'
  const dia = (nome, a, d) => mesmaForma(new Map([[nome, pg(a)]]), new Map([[nome, pg(d)]])), casa = 'app/page.tsx', outra = 'app/arena/page.tsx'
  dia(casa, '<p>x</p>', '<p>x</p>' + l); dia(outra, '<p>x</p>' + guardada, '<p>x</p>' + guardada)
  for (const [porque, ...caso] of [['a linha não entrou', casa, '<p>x</p>', '<p>x</p>'], ['entrou antes da hora', casa, '<p>x</p>' + l, '<p>x</p>' + l], ['entrou duas vezes', casa, '<p>x</p>', '<p>x</p>' + l + l], ['entrou em outra página', outra, '<p>x</p>', '<p>x</p>' + l],
    ['outro parágrafo entrou junto', casa, '<p>x</p>', '<p>x</p><p>y</p>' + l], ['um parágrafo saiu no lugar dela', casa, '<p>x</p><p>y</p>', '<p>x</p>' + l]]) assert.throws(() => dia(...caso), assert.AssertionError, porque)
})
// a comparação acima enxerga uma palavra trocada e uma virada fora da hora
parte('comparacao', async (troca) => {
  const base = daBase(), umaSo = async (trocas) => { const p = await mundo({ quando: ANTES, trocas }).pagina('app/arena/page.tsx'); return p.html + p.dados }
  if (!base || base.depois.length) { if (troca) throw new Error('sem base para comparar'); return }
  assert.equal(await umaSo(troca ? comTroca(troca) : {}), await umaSo(base.trocas))
}, [
  ['uma página de hoje muda uma palavra', 'app/arena/page.tsx', 'Plans from {STARTER_PRICE_LABEL}/month', 'Plans at {STARTER_PRICE_LABEL}/month'],
  ['a virada adianta um segundo', 'lib/credits/regraDoCredito2701.ts', '2027-01-01T05:00:00Z', '2027-01-01T04:59:59Z'],
])

// ── 4. as frases que a pessoa mais vê, uma a uma, e as contraprovas do desenho ────────────────────────────────────────
const uma = async (arquivo, quando, trocas, params = {}) => { const p = await mundo({ quando, trocas, proprios: comBanco(mundo({ quando, trocas })) }).pagina(arquivo, { params, searchParams: {} }); return { ...p, texto: textoDe(p.html).replace(/\s+/g, ' ') } }
const FRASES = [
  ['app/pricing/page.tsx', {}, [/60 credits every month\./, /(?<!\d)4films a month15 seconds, 15 credits each/, /10films a month15 seconds, 15 credits each/, /21films a month15 seconds, 15 credits each/, /10 × 15 s, or 4 × 35 s, or 2 × 60 s/, /60 per film; 60\/month on Starter/, /Updated: January 1, 2027/], [/40 credits every month/, /32films a month/]],
  ['app/facts/page.tsx', {}, [/includes 60 credits each billing month/, /about 2 Standard videos/, /up to 5 on Standard/, /in effect since January 1, 2027/], [/includes 40 credits/, /about 4 Standard/]],
  ['app/text-to-video-shorts/page.tsx', {}, [/Four 15-second Standard Shorts use 60 credits/, /Get Creator · 2 films of 60 s/], [/use 40 credits/, /4 films of 60 s/]],
  ['app/arena/page.tsx', {}, [/starts free with 15 credits, no card/, /60 credits \/ 60 s film/], [/with 10 credits/]],
  ['app/ai-voice-generator/page.tsx', {}, [/Your 15 trial credits cover 7 takes or more/], [/80 trial credits/]],
  ['app/kineo-in-claude/page.tsx', {}, [/15 s · from 15 credits/, /60 s · from 60 credits/], [/from 35 credits.{0,4}90 s/]],
  ['app/cheapest-ai-shorts-maker/page.tsx', {}, [/12 × 60s Standard videos · 60 credits each/, /720/], [/35 credits each/]],
  ['app/seedance-kling-veo-in-one-place/page.tsx', {}, [/costs from 60 credits on Gemini Omni Flash 1\.2/, /Prices as of 1 January 2027/], [/from 45 credits/, /costs from \d+ credits on MiniMax H3/]],
  ['app/vs/invideo-alternatives-faceless-shorts/page.tsx', {}, [/Starter \$9\/month \(60 credits\)/, /Prices as of 1 January 2027/], [/\(40 credits\)/]],
  ['app/seedance-vs-veo-vs-kling/page.tsx', {}, [/\. Choose by strength: /], [/for the lowest price of the three/]],
  ['app/go/[token]/page.tsx', { token: 'a'.repeat(24) }, [/Open the editor/], [/credits|payment|trial|no card|sign up free/i]],
  ['app/v/[id]/page.tsx', { id: '11111111-2222-4333-8444-555555555555' }, [/\(15 free credits/], [/10 free credits/]],
  ['app/watch-preview/page.tsx', {}, [/Starter at \$9\.00 for 60 credits/], [/for 40 credits/]],
  ['app/black-friday/page.tsx', {}, [/60 credits every month · annual/], [/40 credits/]],
]
parte('frases', async (troca) => {
  const trocas = troca ? comTroca(troca) : {}, quais = troca?.[4] ? FRASES.filter(([f]) => troca[4].includes(f)) : FRASES
  assert.ok(quais.length)
  for (const [arquivo, params, tem, nao] of quais) {
    const p = await uma(arquivo, DEPOIS, trocas, params), t = p.texto + ' ' + p.dados
    for (const r of tem) assert.match(t, r, arquivo)
    for (const r of nao) assert.doesNotMatch(t, r, arquivo)
    if (troca) { const a = new Map([[arquivo, await uma(arquivo, ANTES, trocas, params)]]); assert.deepEqual(sobras(a, new Map([[arquivo, p]])), []) }
  }
  if (troca) return
  // o quadro citável dentro da página de planos fala a regra de quem lê: quem já assina na conta de hoje continua vendo a conta dele
  const m = mundo({ quando: DEPOIS }), { CitationDetails } = m.carrega('components/seo/TrafficCitation2310'), quadro = async (regra) => textoDe(await m.desenha(() => React.createElement(CitationDetails, { page: 'home', regra }))).replace(/\s+/g, ' ')
  assert.match(await quadro('filme'), /35 per film; 40\/month on Starter/); assert.match(await quadro('filme'), /with 40 monthly credits/); assert.match(await quadro('filme'), /15 × 15 s, or 7 × 35 s, or 4 × 60 s/); assert.match(await quadro('filme'), /Updated: November 5, 2026/)
  assert.match(await quadro('segundo'), /60 per film; 60\/month on Starter/); assert.equal(await quadro(undefined), await quadro('segundo'))
}, [
  ['promessa universal no roteiro', 'app/go/[token]/HandoffNotice.tsx', 'Your script is ready', 'All new accounts get 10 credits', ['app/go/[token]/page.tsx']],
  ['os fatos voltam à tabela', 'lib/kineoFacts.ts', 'creditsPerMonth: TIER_CREDITS[id],', 'creditsPerMonth: plan.credits,', ['app/facts/page.tsx']],
  ['um número volta a ser escrito à mão', 'app/arena/page.tsx', 'starts free with ${TRIAL_CREDITS_SHOWN} credits, no card.`}', 'starts free with 10 credits, no card.`}', ['app/arena/page.tsx']],
  ['a calculadora esquece a regra', 'app/cheapest-ai-shorts-maker/ShortCostCalculator.tsx', 'monthlyFilms: videos, currency, regra })', 'monthlyFilms: videos, currency })', ['app/cheapest-ai-shorts-maker/page.tsx']],
  ['o conector volta ao preço de hoje', 'app/kineo-in-claude/page.tsx', 'engineCatalog(UNAVAILABLE_ENGINE_KEYS, undefined, REGRA_DA_VITRINE)', 'engineCatalog(UNAVAILABLE_ENGINE_KEYS)', ['app/kineo-in-claude/page.tsx']],
  // With H3 excluded, the first item can already be selectable. Reintroduce the obsolete leader and disable reordering to reproduce the defect.
  ['o mais barato vira um motor que não se escolhe', 'lib/seo/citableHubPages.ts', 'const primeiro = out.findIndex((e) => isPublicFilmEngine(e.param))', 'out.unshift({ ...out[0], name: "MiniMax H3 Turbo", param: "h3" })\n  const primeiro = -1', ['app/seedance-kling-veo-in-one-place/page.tsx']],
  ['a data do preço fica em outubro', 'app/seedance-kling-veo-in-one-place/page.tsx', 'const PRICES_AS_OF = dayMonthYear(dataDoPreco(HUB_REVIEWED_ISO))', 'const PRICES_AS_OF = dayMonthYear(HUB_REVIEWED_ISO)', ['app/seedance-kling-veo-in-one-place/page.tsx']],
  ['a narração promete os 80 créditos de antes', 'app/ai-voice-generator/page.tsx', "REGRA_DA_VITRINE === 'segundo' ?", 'false ?', ['app/ai-voice-generator/page.tsx']],
  ['o botão do Creator promete quatro filmes', 'lib/growth/buyCreatorOffer.ts', 'Math.floor(TIER_CREDITS.basic / cost)', '4', ['app/text-to-video-shorts/page.tsx']],
  ['a home de conferência fica sem a regra', 'app/watch-preview/page.tsx', ' regra={REGRA_DA_VITRINE}', '', ['app/watch-preview/page.tsx']],
])

// ── 5. o que os assistentes leem: llms.txt, os fatos e o conector; e todo módulo de texto que mudou ───────────────────
async function leituras({ quando, trocas = {} }) {
  const m = mundo({ quando, trocas }), { NextRequest } = createRequire(import.meta.url)('next/server'), r = {}
  const guarda = {}
  for (const f of ['app/llms.txt/route.ts', 'app/api/facts/route.ts', 'app/short-form-video-vendor-evaluation.csv/route.ts']) { const rota = m.carrega(f), resposta = await m.noRelogio(() => rota.GET(new NextRequest('https://www.usekineo.com/x'))); r[f] = await resposta.text(); guarda[f] = [resposta.headers.get('cache-control'), rota.dynamic, rota.revalidate] }
  const fatos = m.carrega('lib/kineoFacts'), con = m.carrega('lib/mcp/connectorFacts2512'), { selectFacts, FACTS_TOPICS } = m.carrega('lib/mcp/kineoMcp'), tudo = m.noRelogio(() => con.connectorFacts(fatos.getKineoFacts(), quando))
  r.conector = JSON.stringify(tudo, null, 1)
  for (const assunto of ['all', ...Object.keys(FACTS_TOPICS)]) r['conector ' + assunto] = JSON.stringify(selectFacts(tudo, assunto))
  Object.defineProperty(r, 'guarda', { value: guarda }) // fora da comparação com a base: o cabeçalho mudou de propósito
  return r
}
/** As seções do llms.txt pelo título. */
const secoes = (llms) => { const m = new Map(); let k = 'topo'; for (const l of llms.split('\n')) { if (/^#{1,3} /.test(l)) k = l.replace(/ · Kineo credits since 2027-01-01/, '').replace(/2027-01-01/, 'DATA').replace(/20\d\d-\d\d-\d\d/, 'DATA'); const s = m.get(k) ?? { titulo: /^#/.test(l) ? l : '', corpo: '' }; if (l !== s.titulo) s.corpo += l + '\n'; m.set(k, s) } return m }
parte('assistentes', async (troca) => {
  const trocas = troca ? comTroca(troca) : {}, antes = await leituras({ quando: ANTES, trocas }), depois = await leituras({ quando: DEPOIS, trocas })
  if (!troca) { const base = daBase(); if (base && !base.depois.length) assert.deepEqual(antes, await leituras({ quando: ANTES, trocas: base.trocas })) }
  const llms = depois['app/llms.txt/route.ts'], fatos = JSON.parse(depois['app/api/facts/route.ts']), c = JSON.parse(depois.conector)
  assert.match(llms, /\*\*Starter\*\* — \$9\/month[^\n]* 60 credits per billing month/); assert.match(llms, /Around 2 Standard films of 60 seconds a month/); assert.match(llms, /Or 5 Standard films of the same length/); assert.match(llms, /15 free credits on signup/)
  assert.match(llms, /\n- 2027-01-01: for new accounts and new purchases, a Standard film costs one credit per second \(15 s = 15, 30 s = 30, 60 s = 60\)\. Starter includes 60 credits a month, and the free trial is 15 credits for the same free 15-second film\. /); assert.doesNotMatch(antes['app/llms.txt/route.ts'], /2027-01-01/)
  assert.deepEqual(c.plans.map((p) => p.creditsPerMonth).slice(0, 3), [60, 150, 320]); assert.equal(c.trialAccess.credits, 15); assert.equal(c.trialAccess.freeFilm.creditsPerFilm, 15); assert.equal(c.offerEffectiveSince, '2027-01-01')
  const padrao = c.engines.find((e) => /Standard/.test(e.name)).creditsByLength; assert.deepEqual([padrao['15s'], padrao['30s'], padrao['60s']], [15, 30, 60])
  assert.ok(JSON.stringify(fatos).includes('"creditsPerMonth":60')); assert.ok(!JSON.stringify(fatos).includes('"creditsPerMonth":40'))
  // as datas: a leitura dos concorrentes continua em julho, em todo lugar; os nossos créditos dizem a deles, e para quem valem
  const RESSALVA = 'existing subscribers keep the monthly credits and film costs they signed up with', jaEram = JSON.parse(antes['app/api/facts/route.ts'])
  assert.deepEqual([fatos.lastVerified, fatos.competitorPricesVerified, fatos.competitorPricesVerifiedHuman], ['2026-07-26', '2026-07-26', 'July 26, 2026']); assert.deepEqual(fatos.competitors.map((x) => x.verified), jaEram.competitors.map((x) => x.verified)); assert.ok(fatos.competitors.length > 8 && fatos.competitors.every((x) => x.verified === 'July 26, 2026'))
  assert.equal(fatos.citation.license, 'Free to quote and cite with attribution to Kineo (usekineo.com). Prices are USD. Kineo credit terms are in effect since January 1, 2027; competitor prices were verified on July 26, 2026.')
  assert.deepEqual([fatos.creditTermsEffectiveSince, fatos.creditTermsEffectiveSinceHuman, fatos.creditTermsApplyTo], ['2027-01-01', 'January 1, 2027', `New accounts and new purchases; ${RESSALVA}.`]); assert.ok(!('creditTermsEffectiveSince' in jaEram))
  // o conector leva a mesma ressalva do histórico do llms.txt, em todo assunto que traz crédito
  assert.ok(llms.includes(`Plan prices did not change; ${RESSALVA}.`)); assert.deepEqual(c.creditTerms, { effectiveSince: '2027-01-01', appliesTo: `New accounts and new purchases; ${RESSALVA}.` })
  for (const [k, t] of Object.entries(depois)) if (/^conector ./.test(k)) { assert.equal(/credit/i.test(t.replace(/"creditTerms":\{[^}]*\},?/, '')) && /creditsPerMonth|creditsByLength/.test(t), t.includes(RESSALVA), k); assert.ok(!antes[k].includes('creditTerms'), k) }
  // no llms.txt, título com data só ganha a nossa quando a seção dele mudou
  { const a = secoes(antes['app/llms.txt/route.ts']), d = secoes(llms); let vistos = 0; for (const [k, s] of d) { assert.ok(a.has(k), k); if (!/20\d\d-\d\d-\d\d/.test(s.titulo)) continue; vistos++; assert.equal(/2027-01-01/.test(s.titulo), a.get(k).corpo !== s.corpo, s.titulo) } assert.ok(vistos > 8, String(vistos)) }
  assert.match(llms, /\nProduct information reviewed: 2026-10-23 · Kineo credits since 2027-01-01\.\n/); assert.match(llms, /Competitor reference prices below were last verified: July 26, 2026 \(2026-07-26\)/)
  // nenhuma cópia fora do site vale depois da troca da versão: o arquivo pronto troca com ela, e quem lê confere sempre
  for (const r of [antes, depois]) for (const f of ['app/llms.txt/route.ts', 'app/api/facts/route.ts']) assert.deepEqual(r.guarda[f], ['public, max-age=0, must-revalidate', 'force-static', undefined], f)
  assert.equal(antes['app/short-form-video-vendor-evaluation.csv/route.ts'], depois['app/short-form-video-vendor-evaluation.csv/route.ts'])
  const linhas = (t) => new Map([['x', { html: t.replace(/&/g, '&amp;').replace(/</g, '&lt;'), dados: '' }]])
  // as linhas de vigência contam o que valia numa data: ficam como são
  const sem = (t) => t.split('\n').filter((l) => !/^\s*- 20\d\d-\d\d-\d\d:/.test(l) && !/At that time|Accounts created before/.test(l)).join('\n')
  for (const k of Object.keys(depois)) assert.deepEqual(sobras(linhas(sem(antes[k])), linhas(sem(depois[k]))), [], k)
}, [
  ['o conector perde a regra', 'lib/mcp/connectorFacts2512.ts', "creditCostForDuration('cinematic_ai', true, s)", "({ 15: 10, 30: 18, 45: 27, 60: 35 })[s]"],
  ['o plano do llms.txt fica com 40', 'lib/kineoFacts.ts', 'creditsPerMonth: TIER_CREDITS[id],', 'creditsPerMonth: plan.credits,'],
  ['o histórico não diz a conta nova', 'app/llms.txt/route.ts', '${CREDIT_PER_SECOND_RELEASE}', ''],
  ['a vigência fica a de setembro', 'lib/kineoFacts.ts', "dataDoPreco('2026-09-29')", "'2026-09-29'"],
  ['a licença volta a falar por todos', 'lib/kineoFacts.ts', "(REGRA_DA_VITRINE === 'segundo' ? `. Kineo credit terms", "(false ? `. Kineo credit terms"],
  ['a leitura dos concorrentes anda', 'lib/kineoFacts.ts', 'competitorPricesVerified: LAST_VERIFIED_ISO,', 'competitorPricesVerified: dataDoPreco(LAST_VERIFIED_ISO),'],
  ['o conector esquece quem já assinava', 'lib/mcp/connectorFacts2512.ts', 'creditTerms: facts.creditTermsEffectiveSince &&', 'creditTerms: undefined &&'],
  ['o preço por motor sai sem a ressalva', 'lib/mcp/kineoMcp.ts', "engines: ['creditTerms', 'engines'],", "engines: ['engines'],"],
  ['a seção com o preço novo fica com a data de outubro', 'lib/seo/geoRodada3Answers.ts', "${creditosDesde(GEO_RODADA3_REVIEWED_ISO, 'iso')})", ')'],
  ['a cópia de fora volta a valer por um dia', 'app/api/facts/route.ts', "'public, max-age=0, must-revalidate'", "'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400'"],
])

/** O que um módulo de texto diz: os valores dele e o que as funções sem pedido devolvem. */
function fala(m) {
  const r = {}
  for (const [k, v] of Object.entries(m)) { let x = v; if (typeof v === 'function') { if (v.length) continue; try { x = v() } catch { continue } if (x && typeof x.then === 'function') { x.catch?.(() => {}); continue } } try { r[k] = JSON.stringify(x, (_c, y) => (typeof y === 'function' ? 'fn' : y instanceof Map || y instanceof Set ? [...y] : y)) } catch { /* não é texto */ } }
  return r
}
parte('modulos', () => {
  const base = daBase(); if (!base) return console.log('   a entrega não está na história: pulado')
  const textos = base.mudados.filter((f) => /^lib\/.*\.ts$/.test(f) && base.trocas[f] !== undefined && !/lib\/(ui\/interface|lifecycle|filmFeedback|credits\/)/.test(f)); assert.ok(textos.length > 35, String(textos.length))
  const E = { KINEO_REVERSE_TRIAL_ENABLED: 'true' }, novo = carregador({ quando: ANTES, env: E }), velho = carregador({ quando: ANTES, env: E, antiga: base.trocas }), depois = carregador({ quando: DEPOIS, env: E }); let mudam = 0, vistos = 0
  for (const f of textos) {
    let a, b, c; try { a = fala(novo(f)); b = fala(velho(f)); c = fala(depois(f)) } catch (e) { if (/tsx|Unexpected import/.test(String(e))) continue; throw e } // módulo que puxa uma tela já está nas páginas
    vistos++
    if (!base.depois.includes(f)) for (const k of Object.keys(b)) if (k !== 'FACTS_TOPICS') assert.equal( /* a lista de assuntos do conector não sai para ninguém: o que ele responde é comparado inteiro no exame dos assistentes */ a[k], b[k], `${f} ${k}: antes da virada saiu diferente`)
    if (JSON.stringify(a) !== JSON.stringify(c)) mudam++
    if (Object.keys(DA_TABELA).some((d) => f === d + '.ts')) continue // a própria tabela guarda a conta de hoje; quem fala dela para fora é a vitrine
    const pag = (o) => new Map([['x', { html: '', dados: JSON.stringify(o).replace(/\\"/g, '"') }]])
    assert.deepEqual(sobras(pag(a), pag(c)), [], f)
  }
  assert.ok(vistos > 30, 'módulos lidos: ' + vistos); console.log(`   ${vistos} módulos de texto: iguais antes, ${mudam} mudam depois`)
})

// ── 6. as telas pequenas, na regra que a página entrega ───────────────────────────────────────────────────────────────
parte('telas', async (troca) => {
  const trocas = troca ? comTroca(troca) : {}, m = mundo({ quando: DEPOIS, trocas }), { RegrasDoCredito } = m.carrega('lib/credits/regraNaTela2701'), { FreeTierOfferProvider } = m.carrega('components/FreeTierOfferProvider'), offer = m.carrega('lib/freeTierOffer').getFreeTierOffer()
  const tela = async (arquivo, props, conta, compra = conta) => { const T = m.carrega(arquivo).default; return textoDe(await m.desenha(() => React.createElement(FreeTierOfferProvider, { offer }, React.createElement(RegrasDoCredito, { valor: { conta, compra } }, React.createElement(T, props))))).replace(/\s+/g, ' ') }
  const semSaldo = { product: 'images', unitCost: 2, credits: 0, plan: 'free', madeThisSession: 0, onClose() {} }
  assert.match(await tela('components/OutOfCreditsPlansModal', semSaldo, 'filme'), /40 cr\/mo = 20 images/); assert.match(await tela('components/OutOfCreditsPlansModal', semSaldo, 'filme', 'segundo'), /60 cr\/mo = 30 images/)
  assert.match(await tela('components/UpgradeModal', { onClose() {} }, 'filme'), /1–9 Standard films/); assert.match(await tela('components/UpgradeModal', { onClose() {} }, 'filme', 'segundo'), /1–5 Standard films/)
  assert.match(await tela('components/growth/MrrPricingProof', {}, 'filme'), /15 films a month/); assert.match(await tela('components/growth/MrrPricingProof', {}, 'filme', 'segundo'), /9 films a month/)
  assert.match(await tela('app/cheapest-ai-shorts-maker/ShortCostCalculator', {}, 'filme'), /35 credits each/); assert.match(await tela('app/cheapest-ai-shorts-maker/ShortCostCalculator', {}, 'filme', 'segundo'), /60 credits each/)
  const barra = { isLoggedIn: false }; assert.match(await tela('components/Sidebar', barra, 'segundo'), /Creator trial: 15 free credits/); assert.match(await tela('components/Sidebar', barra, 'filme'), /Creator trial: 10 free credits/)
  const A = m.carrega('lib/animate/paywall'); assert.deepEqual(A.animatePlanRows('segundo').map((l) => [l.credits, l.clips]), [[60, 12], [150, 30], [320, 64]]); assert.deepEqual(A.animatePlanRows().map((l) => l.credits), [40, 150, 320])
  // sem ninguém entregando a regra (página pública), a tela usa a mesma da página: a de quem chega agora
  const solta = async (quando) => { const w = mundo({ quando, trocas }); const T = w.carrega('components/growth/MrrPricingProof').default; return textoDe(await w.desenha(() => React.createElement(T))).replace(/\s+/g, ' ') }
  assert.match(await solta(ANTES), /15 films a month/); assert.match(await solta(DEPOIS), /9 films a month/)
}, [
  ['a janela de sem crédito esquece a regra', 'components/OutOfCreditsPlansModal.tsx', 'planRowsForUnit(unitCost, useRegraDaCompra())', 'planRowsForUnit(unitCost)'],
  ['a janela de planos esquece a regra', 'components/UpgradeModal.tsx', "videosPerMonth('pro', 'cinematic_ai', regra)", "videosPerMonth('pro', 'cinematic_ai')"],
  ['a barra lateral fica com 10', 'components/Sidebar.tsx', 'creditosDaContaNova(regra)', "creditosDaContaNova('filme')"],
  ['a tela solta fica na conta de hoje', 'lib/credits/regraNaTela2701.ts', 'createContext<RegrasNaTela>({ conta: REGRA_DA_VITRINE, compra: REGRA_DA_VITRINE })', "createContext<RegrasNaTela>({ conta: 'filme', compra: 'filme' })"],
  ['o Animate fica com 40', 'lib/animate/paywall.ts', 'credits: creditosDoPlano(tier, regra),', "credits: creditosDoPlano(tier, 'filme'),"],
])

// ── 7. os e-mails que falam com uma conta ─────────────────────────────────────────────────────────────────────────────
/** Um banco com `profiles` na memória. `modo`: ok, coluna (a coluna ainda não existe), erro, lanca. */
function banco(perfis, modo = 'ok') {
  const lido = []
  return { lido, from: (tabela) => ({ select: (campos) => ({ in: async (_c, ids) => { lido.push([tabela, campos, ids.length]); if (modo === 'lanca') throw new Error('fora do ar'); if (modo === 'coluna') return { data: null, error: { code: '42703' } }; if (modo === 'erro') return { data: null, error: { code: '08006' } }; return { data: perfis.filter((p) => ids.includes(p.id)), error: null } } }) }) }
}
parte('emails', async (troca) => {
  const L = carregador({ troca }), D = L('lib/credits/regraDaConta2701.ts'), F = L('lib/credits/filmeNaCompra2612.ts'), T = L('lib/lifecycle/trialFilmPlans.ts'), V = L('lib/lifecycle/videoReadyFooter.ts'), R = L('lib/lifecycle/trialReachLine.ts'), I = L('lib/lifecycle/subscriberIdle.ts')
  const perfis = [{ id: 'a', credit_rule: 'segundo' }, { id: 'b', credit_rule: null }, { id: 'c', credit_rule: 'filme' }]
  // antes da virada nada é lido; depois, uma leitura só, e a coluna que ainda não existe quer dizer que todo mundo está na conta de hoje
  { const b = banco(perfis), ler = await D.regrasParaTexto(b, ['a', 'b'], ANTES); assert.deepEqual([ler('a'), ler('b'), ler('zz'), b.lido.length], ['filme', 'filme', 'filme', 0]) }
  { const b = banco(perfis), ler = await D.regrasParaTexto(b, ['a', 'b', 'c', 'a', ''], DEPOIS); assert.deepEqual([ler('a'), ler('b'), ler('c')], ['segundo', 'filme', 'filme']); assert.deepEqual(b.lido, [['profiles', 'id, credit_rule', 3]]); assert.deepEqual([ler('sumiu'), ler('sumiu', 'filme'), ler('sumiu', null), ler(null)], ['segundo', 'filme', null, 'segundo']) }
  { const b = banco([], 'ok'); await D.regrasParaTexto(b, Array.from({ length: 401 }, (_x, i) => 'c' + i), DEPOIS); assert.deepEqual(b.lido.map((x) => x[2]), [150, 150, 101]) }
  assert.equal((await D.regrasParaTexto(banco(perfis, 'coluna'), ['a'], DEPOIS))('a'), 'filme')
  // na versão montada antes da virada ninguém nasce em 'segundo': a conta que não deu para ler também fica na de hoje
  if (/KINEO_MONTADA_EM_MS/.test(lerDaArvore('lib/credits/regraDoCredito2701.ts'))) { const A = carregador({ troca, env: { KINEO_MONTADA_EM_MS: String(ANTES) } })('lib/credits/regraDaConta2701.ts'); assert.deepEqual([(await A.regrasParaTexto(banco(perfis, 'erro'), ['a'], DEPOIS))('a'), (await A.regrasParaTexto(banco(perfis), ['a'], DEPOIS))('a')], ['filme', 'segundo']) }
  for (const modo of ['erro', 'lanca']) { const ler = await D.regrasParaTexto(banco(perfis, modo), ['a'], DEPOIS); assert.deepEqual([ler('a'), ler('a', 'filme'), ler('a', null)], ['segundo', 'filme', null], modo) }
  const regras = async (id, assina, quando = DEPOIS) => ({ ...(await D.regrasDoEmail(banco(perfis), id, assina, quando)) })
  assert.deepEqual(await regras('b', false), { conta: 'filme', compra: 'segundo', presente: 'filme' }); assert.deepEqual(await regras('b', true), { conta: 'filme', compra: 'filme', presente: 'filme' }) // quem já assina troca de plano na regra dele
  assert.deepEqual(await regras('a', false), { conta: 'segundo', compra: 'segundo', presente: 'segundo' }); assert.deepEqual(await regras('b', false, ANTES), { conta: 'filme', compra: 'filme', presente: 'filme' })
  // o filme que a pessoa fez, no plano que ela levaria
  const muda = { conta: 'filme', compra: 'segundo' }, venda = (custo, segundos, qualidade = 'cinematic_ai', r = muda) => F.filmeNaCompra({ custo, segundos, qualidade }, r)
  assert.equal(venda(35, 62, 'cinematic_ai', { conta: 'filme', compra: 'filme' }), undefined)
  assert.deepEqual([[10, 15], [18, 30], [21, 35], [27, 45], [35, 62], [53, 90]].map(([c, s]) => venda(c, s).custo), [15, 30, 35, 45, 60, 90])
  assert.equal(venda(35, null).custo, 60); assert.equal(venda(35, 62, null).custo, 60); assert.ok(venda(25, 62).custo >= 60) // preço de outra época: nunca menos que o de hoje
  for (const [q, c] of [['cinematic_hollywood', 150], ['fast', 3], ['cinematic_kling', 75]]) assert.equal(venda(c, 60, q).custo, c, q)
  assert.equal(venda(15, 15, 'cinematic_ai', { conta: 'segundo', compra: 'segundo' }).custo, 15); for (const x of [null, 0, NaN, -3, undefined]) assert.equal(venda(x, 60).custo, null)
  const colunas = (custo, v, nome) => { const l = T.filmsPerPlan(custo, v); return l ? Array.from(l, (x) => x[nome]) : null }, filmes = (custo, v) => colunas(custo, v, 'films')
  assert.deepEqual(filmes(35), [1, 4, 9]); assert.deepEqual(filmes(35, venda(35, 62)), [1, 2, 5]); assert.deepEqual(filmes(10, venda(10, 15)), [4, 10, 21]); assert.equal(filmes(null, venda(null, 60)), null); assert.deepEqual(colunas(35, venda(35, 62), 'credits'), [60, 150, 320])
  // o rodapé do "seu filme está pronto"
  const filme = { isSubscriber: false, creditsRemaining: 12, cost: 35, topic: 'The lake', durationSeconds: 62, appUrl: 'https://www.usekineo.com', hasPaid: false, plan: 'free' }, rodape = (r, mais = {}) => V.videoReadyFooter({ ...filme, ...mais, ...F.numerosDoRodape({ custo: (mais.cost ?? 35), qualidade: 'cinematic_ai', segundos: 62 }, r) })
  const hoje = V.videoReadyFooter(filme); assert.equal(JSON.stringify(rodape({ conta: 'filme', compra: 'filme' })), JSON.stringify(hoje)); assert.equal(hoje.kind, 'trial_episode2'); assert.match(hoje.html, /Creator &mdash; 4 films like this a month/)
  { const r = rodape(muda); assert.equal(r.kind, 'trial_episode2'); assert.match(r.html, /cost <strong[^>]*>35 credits<\/strong> \(60 on a plan started now\)\. Starter &mdash; 1 film like this a month &middot; Creator &mdash; 2 films[^.]*Studio &mdash; 5 films/) }
  assert.equal(rodape({ conta: 'segundo', compra: 'segundo' }).kind, 'plan_films'); assert.equal(rodape({ conta: 'segundo', compra: 'segundo' }, { creditsRemaining: 15 }).kind, 'trial_episode2') // 12 créditos pagam 15 s só na conta de hoje
  assert.equal(rodape({ conta: 'segundo', compra: 'segundo' }, { isSubscriber: true, creditsRemaining: 90 }).kind, 'subscriber_next'); assert.match(rodape(muda, { cost: 0, creditsRemaining: null, topic: '' }).html, /Want a clean export and \d+ more Fast Shorts/)
  // o saldo do teste, quem assina e está parado, e o filme grátis de quem deixou a compra aberta
  assert.deepEqual([R.trialFilmsWithinReach(40), R.trialFilmsWithinReach(40, 'segundo'), R.trialFilmsWithinReach(60, 'segundo'), R.trialReachClause(10), R.trialReachClause(15, 'segundo')], [1, 0, 1, null, null])
  assert.deepEqual({ ...I.filmsFor(150) }, { seedance: 4, fast: 30, short: 15 }); assert.deepEqual({ ...I.filmsFor(150, 'segundo') }, { seedance: 2, fast: 30, short: 10 })
  const parado0 = { id: 'x', email: 'a@exemplo.test', plan: 'basic', credits: 150, daysIdle: 9, lastTitle: null }; assert.match(I.buildEmail(parado0).text, /That's 4 full AI films, or 15 short/); assert.match(I.buildEmail({ ...parado0, regra: 'segundo' }).text, /That's 2 full AI films, or 10 short/)
  // o contador do teste na tela de criar: "N of M", com o M que a conta recebeu
  { const S = L('lib/reverseTrial.ts'), linha = (recebeu, usou) => ({ trial_status: 'active', trial_ends_at: new DataReal(DEPOIS + 5 * 864e5).toISOString(), trial_credits_used: usou, trial_credits_granted: recebeu, has_paid: false, plan: 'free' }), teto = (r, u, quando) => S.trialUiState(linha(r, u), quando).cap
    assert.deepEqual([teto(15, 5, DEPOIS), teto(10, 5, DEPOIS), teto(10, 5, ANTES), teto(30, 5, ANTES), S.trialUiState(null, DEPOIS).cap], [15, 10, 10, 10, 10]); assert.equal(S.trialUiState(linha(15, 12), DEPOIS).phase, 'active') }
  const B = L('lib/lifecycle/abandonoRapido.ts'), perfil = { has_paid: false, trial_status: 'active', trial_ends_at: new DataReal(DEPOIS + 5 * 864e5).toISOString(), trial_credits_used: 0, trial_credits_granted: 15, video_credits: 12 }, convite = (regra, p = perfil) => B.conviteDoFilmeGratis({ temFilme: false, perfil: p, ideia: null, agoraMs: DEPOIS, regra })
  assert.ok(convite()); assert.equal(convite('segundo'), null); assert.ok(convite('segundo', { ...perfil, video_credits: 15 }))
}, [
  ['lê o banco antes da virada', 'lib/credits/regraDaConta2701.ts', 'if (agora < VIRADA_DO_CREDITO_2701_MS) return', 'if (agora < 0) return'],
  ['sem ler, promete a conta antiga', 'lib/credits/regraDaConta2701.ts', 'semLer: RegraDoCredito | null = regraDeQuemChega(agora)', "semLer: RegraDoCredito | null = 'filme'"],
  ['quem já assina é tratado como quem chega', 'lib/credits/regraDaConta2701.ts', 'compra: assina ? dela : regraDeQuemChega(agora)', 'compra: regraDeQuemChega(agora)'],
  ['a compra segue a regra antiga', 'lib/credits/regraDaConta2701.ts', 'compra: assina ? dela : regraDeQuemChega(agora)', 'compra: dela'],
  ['a coluna que falta derruba a leitura', 'lib/credits/regraDaConta2701.ts', "error?.code === '42703' ||", ''],
  ['lê uma conta por vez', 'lib/credits/regraDaConta2701.ts', 'i += 150', 'i += 1'],
  ['o filme fica no preço antigo', 'lib/credits/filmeNaCompra2612.ts', 'if (exata) return { custo: preco(exata, compra), creditos }', 'if (exata) return { custo: pago, creditos }'],
  ['o Kling muda de preço', 'lib/credits/filmeNaCompra2612.ts', "(filme.qualidade && filme.qualidade !== 'cinematic_ai')", 'false'],
  ['preço de outra época promete mais', 'lib/credits/filmeNaCompra2612.ts', 'Math.max(preco(perto, compra), ', 'Math.min(preco(perto, compra), '],
  ['os planos do e-mail ficam com 40', 'lib/lifecycle/trialFilmPlans.ts', 'creditos = venda?.creditos ?? TIER_CREDITS', 'creditos = TIER_CREDITS'],
  ['o e-mail mede com o preço antigo', 'lib/lifecycle/trialFilmPlans.ts', 'venda ? venda.custo : cost', 'cost'],
  ['o episódio 2 aparece sem saldo', 'lib/lifecycle/videoReadyFooter.ts', '(input.proximoFilme ?? NEXT_VIDEO_MIN_CREDITS)', 'NEXT_VIDEO_MIN_CREDITS'],
  ['quem assina lê a conta de quem chega', 'lib/lifecycle/subscriberIdle.ts', 'filmsFor(t.credits, t.regra)', "filmsFor(t.credits, 'segundo')"],
  ['o contador do teste fica em 10', 'lib/reverseTrial.ts', "regraDeQuemChega(now) === 'segundo' ? trialCapFor(profile) : TRIAL_CREDIT_CAP", 'TRIAL_CREDIT_CAP'],
  ['o contador do teste muda antes da virada', 'lib/reverseTrial.ts', "regraDeQuemChega(now) === 'segundo' ? trialCapFor(profile) : TRIAL_CREDIT_CAP", 'trialCapFor(profile)'],
  ['o convite aparece sem saldo', 'lib/lifecycle/abandonoRapido.ts', "input.regra === 'segundo' ?", 'false ?'],
])

// ── 8. as cartas dentro das rotas, com a conta de quem recebe ─────────────────────────────────────────────────────────
const CARTAS = { 'app/api/cron/trial-lifecycle-emails/route.ts': 'buildEmail', 'app/api/cron/send-recovery/route.ts': 'buildMadeFilmEmail', 'app/api/cron/send-failure-recovery/route.ts': 'buildFilmLongEmail', 'app/api/cron/send-activation-nudge/route.ts': 'buildEmail', 'app/api/cron/send-video-ready/route.ts': 'buildEmail', 'app/api/admin/send-abandon-recovery/route.ts': 'emailHtml', 'app/api/admin/send-free-upsell/route.ts': 'emailHtml' }
const DIARIAS = ['app/api/admin/send-abandon-recovery/route.ts', 'app/api/admin/send-free-upsell/route.ts']
const semNada = { 'next/server': createRequire(import.meta.url)('next/server'), 'next/headers': { cookies: () => ({ getAll: () => [], get: () => undefined }), headers: () => new Headers() }, '@supabase/ssr': { createServerClient: () => ({}) }, stripe: { __esModule: true, default: class {} }, 'server-only': {}, '../_shared/mrr': { PAID_PLANS: new Set(['starter', 'basic', 'pro', 'business']) } }
parte('cartas', (troca) => {
  const L = (quando) => carregador({ quando, troca, expoe: CARTAS, mocks: semNada }), R = L(DEPOIS), F = R('lib/credits/filmeNaCompra2612.ts'), muda = { conta: 'filme', compra: 'segundo', presente: 'filme' }, nova = { conta: 'segundo', compra: 'segundo', presente: 'segundo' }
  // a perda do teste, com o filme na mão: medido no plano que ela levaria
  const { buildEmail: teste } = R('app/api/cron/trial-lifecycle-emails/route.ts'), pessoa = { id: 'x', email: 'a@exemplo.test', kind: 'downgraded_loss', variant: '7d', status: 'downgraded', creditsLeft: 0, creditsUsed: 35, creditsLost: 0, msLeft: 0, videosMade: 1, failedOnUs: false, lastTopic: 'The lake', lastCost: 35, lastDuration: 62, lastQuality: 'cinematic_ai', burnedWithFilm: true, otherMade: { clips: 0, images: 0, audio: 0 } }
  const naVenda = (r) => F.filmeNaCompra({ custo: 35, qualidade: 'cinematic_ai', segundos: 62 }, r)
  assert.match(teste(pessoa).text, /Creator — 4 films like that a month/); assert.match(teste({ ...pessoa, regra: 'filme', venda: naVenda(muda) }).text, /Starter — 1 film like that a month\n- Creator — 2 films like that a month\n- Studio — 5 films/)
  for (const kind of ['expired_offer_d5', 'expired_lastcall_d10']) assert.match(teste({ ...pessoa, kind, venda: naVenda(muda) }).text, /That's 2 films like that one every month/, kind)
  // a compra que ficou no meio
  const { buildMadeFilmEmail: meio } = R('app/api/cron/send-recovery/route.ts'), feito = { count: 1, title: 'The lake', topic: 'The lake', cost: 35, durationSeconds: 62 }
  assert.match(meio('Creator', 'basic', 'x', 3, feito, 'The lake').text, /Creator — 4 films/); assert.match(meio('Creator', 'basic', 'x', 3, { ...feito, venda: naVenda(muda) }, 'The lake').text, /Creator — 2 films/)
  // o roteiro que passou do filme curto: a saída mais longa só aparece para quem tem crédito para ela, no preço da conta
  const { buildFilmLongEmail: longo } = R('app/api/cron/send-failure-recovery/route.ts'), f = { requestedSec: 15, suggestedSec: 30, estSec: 28 }
  assert.match(longo('x', 20, f).text, /pick 30 seconds \(18 credits\)/); assert.doesNotMatch(longo('x', 20, f, 'segundo').text, /pick 30 seconds/); assert.match(longo('x', 30, f, 'segundo').text, /pick 30 seconds \(30 credits\)/)
  // o lembrete de quem não fez filme: o crédito que esta conta recebeu
  const { buildEmail: lembrete } = R('app/api/cron/send-activation-nudge/route.ts'); assert.match(lembrete('x').text, /\(10 free credits/); assert.match(lembrete('x', [], null, 'segundo').text, /\(15 free credits/)
  // sem conseguir ler a conta, as duas cartas que dizem o crédito JÁ recebido dizem o menor
  { const fonte = (f) => (troca?.[1] === f ? comTroca(troca)[f] : lerDaArvore(f)); assert.match(fonte('app/api/cron/send-activation-nudge/route.ts'), /\(await regrasParaTexto\(admin, \[u\.id as string\]\)\)\(u\.id as string, 'filme'\)/); assert.match(fonte('app/api/cron/send-reminders/route.ts'), /lerRegra\(user\.id as string, 'filme'\)/) }
  // o lembrete do filme pronto: o presente por opinião
  const { buildEmail: pronto } = R('app/api/cron/send-video-ready/route.ts'), v = { id: '11111111-2222-4333-8444-555555555555', title: 'The lake', topic: 'The lake', thumb: null, creditsUsed: 35, duration: 62, qualityMode: 'cinematic_ai' }, ctx = { sawIt: false, footer: { html: '', kind: 'plan_films' }, pack: null, film60: false }
  assert.match(pronto('x', v, ctx).text, /we add 10 credits/); assert.match(pronto('x', v, { ...ctx, presente: nova.presente }).text, /we add 15 credits/)
  // as duas cartas diárias vendem o plano de agora
  for (const rota of DIARIAS) { const t = R(rota).emailHtml('x'); assert.match(t, /— 60 credits, /, rota); assert.match(t, /150 credits ≈ 2 AI films a month/, rota); const h = L(ANTES)(rota).emailHtml('x'); assert.match(h, /— 40 credits, /); assert.match(h, /150 credits ≈ 4 AI films a month/) }
  // antes da virada, e para quem fica na conta de hoje, a carta é a mesma da base
  const base = !troca && daBase(); if (base && !base.depois.length) {
    const a = L(ANTES), b = carregador({ quando: ANTES, antiga: base.trocas, expoe: CARTAS, mocks: semNada }); let n = 0
    for (const kind of ['d0_welcome', 'ending_soon', 'downgraded_loss', 'expired_offer_d5', 'expired_lastcall_d10', 'trial_extended']) for (const burnedWithFilm of [true, false]) for (const videosMade of [0, 1, 3]) for (const creditsLeft of [0, 10, 40]) { const p = { ...pessoa, kind, burnedWithFilm, videosMade, creditsLeft, msLeft: 3e7 }, corpo = (w) => { try { return JSON.stringify(w('app/api/cron/trial-lifecycle-emails/route.ts').buildEmail(p)) } catch (e) { return 'lança ' + e.message } }; assert.equal(corpo(a), corpo(b), kind); n++ }
    for (const [rota, pedido] of [['app/api/cron/send-recovery/route.ts', (w) => w.buildMadeFilmEmail('Creator', 'basic', 'x', 3, feito, 'The lake')], ['app/api/cron/send-failure-recovery/route.ts', (w) => w.buildFilmLongEmail('x', 40, f)], ['app/api/cron/send-activation-nudge/route.ts', (w) => w.buildEmail('x')], ['app/api/cron/send-video-ready/route.ts', (w) => w.buildEmail('x', v, ctx)], ...DIARIAS.map((d) => [d, (w) => w.emailHtml('x')])]) { assert.equal(JSON.stringify(pedido(a(rota))), JSON.stringify(pedido(b(rota))), rota); n++ }
    console.log(`   ${n} cartas iguais às de ${base.base.slice(0, 9)}`)
  }
}, [
  ['a perda do teste ignora a venda', 'app/api/cron/trial-lifecycle-emails/route.ts', 'const rows = filmsPerPlan(c.lastCost, c.venda)', 'const rows = filmsPerPlan(c.lastCost)'],
  ['a compra no meio ignora a venda', 'app/api/cron/send-recovery/route.ts', 'filmsPerPlan(sanitizeFilmCost(film.cost), film.venda)', 'filmsPerPlan(sanitizeFilmCost(film.cost))'],
  ['a carta da falha usa o preço de hoje', 'app/api/cron/send-failure-recovery/route.ts', "creditCostForDuration('cinematic_ai', true, f.suggestedSec, regra)", "creditCostForDuration('cinematic_ai', true, f.suggestedSec)"],
  ['o lembrete fica com 10', 'app/api/cron/send-activation-nudge/route.ts', 'ofertaNaRegra(getFreeTierOffer(), regra)', 'getFreeTierOffer()'],
  ['sem ler a conta, o lembrete diz o maior', 'app/api/cron/send-reminders/route.ts', "lerRegra(user.id as string, 'filme')", 'lerRegra(user.id as string)'],
  ['a carta diária fica com 40', 'app/api/admin/send-abandon-recovery/route.ts', '${TIER_CREDITS.starter} credits', '40 credits'],
  ['a carta diária promete quatro filmes', 'app/api/admin/send-free-upsell/route.ts', "videosPerMonth('basic', 'cinematic_ai')", '4'],
  ['o presente fica com 10 no lembrete', 'app/api/cron/send-video-ready/route.ts', "feedbackRowText(video.id, APP_URL, 'video_ready_email', ctx.presente)", "feedbackRowText(video.id, APP_URL, 'video_ready_email')"],
])

// ── 9. o presente por opinião: 10 na conta de hoje, o filme de 15 s na nova, e nada no escuro ─────────────────────────
function bancoDoPresente({ regra, modo = 'ok', saldo = 3, usados = 0, jaEste = false }) {
  const gravou = { perfil: [], eventos: [] }, dono = 'aaaaaaaa-0000-4000-8000-000000000001'
  const cliente = { from: (t) => ({
    select: (campos, op) => { const fim = async () => {
      if (t === 'videos') return { data: { user_id: dono }, error: null }
      if (t === 'events') return op?.head ? { count: usados, error: null } : { data: jaEste ? [{ id: 1 }] : [], error: null }
      if (campos === 'id, credit_rule') return modo === 'ok' ? { data: [{ id: dono, credit_rule: regra }], error: null } : { data: null, error: { code: modo } }
      return { data: { video_credits: saldo }, error: null } }
    const c = { eq: () => c, in: () => fim(), limit: () => fim(), maybeSingle: () => fim(), then: (ok, ruim) => fim().then(ok, ruim) }; return c },
    insert: async (l) => { gravou.eventos.push(...[l].flat()); return { error: null } }, update: (v) => ({ eq: async () => { gravou.perfil.push(v.video_credits); return { error: null } } }),
  }) }
  return { cliente, gravou }
}
parte('presente', async (troca) => {
  const video = '11111111-2222-4333-8444-555555555555'
  const pede = async (quando, conf, metodo = 'POST', antiga) => {
    const { cliente, gravou } = bancoDoPresente(conf), L = carregador({ quando, troca, antiga, mocks: { ...semNada, '@/app/api/admin/_shared/db': { serviceClient: () => cliente } } }), rota = L('app/api/film-feedback/route.ts'), link = new URL(L('lib/filmFeedback.ts').feedbackHref(video, 'down', 'https://www.usekineo.com', 'x')), t = link.searchParams.get('t')
    const corpo = new FormData(); for (const [k, v] of Object.entries({ v: video, t, r: 'down', comment: 'The voice did not match the story I wrote.' })) corpo.set(k, v)
    const res = metodo === 'GET' ? await rota.GET({ url: String(link) }) : await rota.POST({ formData: async () => corpo }); return { texto: await res.text(), ...gravou, credito: gravou.eventos.find((e) => e.name === 'film_feedback_credit')?.metadata, rastro: gravou.eventos.find((e) => e.name === 'admin_credits_granted')?.metadata }
  }
  for (const [quando, conf, vale] of [[ANTES, { regra: 'segundo' }, 10], [DEPOIS, { regra: null }, 10], [DEPOIS, { regra: 'segundo' }, 15], [DEPOIS, { regra: 'segundo', modo: '42703' }, 10]]) {
    const r = await pede(quando, conf); assert.deepEqual(r.perfil, [3 + vale]); assert.equal(r.credito.credits, vale); assert.equal(r.credito.after, 3 + vale); assert.match(r.texto, new RegExp(`${vale} credits were added`)); assert.equal(r.rastro.reason, `feedback escrito do filme (${vale} cr para refazer) — decisão do fundador 16/09`)
    assert.match((await pede(quando, conf, 'GET')).texto, new RegExp(`we add ${vale} credits to your account`)) // o que o convite promete é o que entra
  }
  { const r = await pede(DEPOIS, { regra: 'segundo', modo: '08006' }); assert.deepEqual(r.perfil, []); assert.equal(r.credito, undefined); assert.ok(r.eventos.some((e) => e.name === 'film_feedback')); assert.match(r.texto, /Your note is saved/); assert.match((await pede(DEPOIS, { regra: 'segundo', modo: '08006' }, 'GET')).texto, /we add 10 credits/) }
  // antes da virada, a página e o que fica gravado são os de antes desta entrega
  const base = !troca && daBase(); if (base && !base.depois.length) for (const metodo of ['GET', 'POST']) for (const conf of [{ regra: null }, { regra: null, jaEste: true }, { regra: null, usados: 3 }]) assert.equal(JSON.stringify(await pede(ANTES, conf, metodo)), JSON.stringify(await pede(ANTES, conf, metodo, base.trocas)), metodo)
  assert.deepEqual((await pede(DEPOIS, { regra: 'segundo', jaEste: true })).perfil, []); assert.deepEqual((await pede(DEPOIS, { regra: 'segundo', usados: 3 })).perfil, []) // uma vez por filme, três por conta
}, [
  ['o presente fica com 10', 'lib/filmFeedback.ts', "(regra === 'segundo' ?", '(false ?'],
  ['a conta antiga ganha 15', 'app/api/film-feedback/route.ts', 'presente = creditosDoPresente(regra)\n', "presente = creditosDoPresente('segundo')\n"],
  ['sem ler a conta, dá crédito', 'app/api/film-feedback/route.ts', 'else if (!regra) creditado', 'else if (false) creditado'],
  ['o convite promete mais do que entra', 'app/api/film-feedback/route.ts', "(userId, 'filme')", "(userId, 'segundo')"],
  ['o rastro diz outro número', 'app/api/film-feedback/route.ts', 'metadata: { video_id: videoId, credits: presente,', 'metadata: { video_id: videoId, credits: 10,'],
])

// ── 10. duas rotas inteiras, do banco ao envio: o lembrete do dia seguinte e as boas-vindas ───────────────────────────
/** Roda a rota com banco e correio de mentira e devolve o que sairia: { endereço: carta }. */
async function correio(rota, pedido, { quando, troca, antiga, perfis = [], pessoa }) {
  const enviados = {}, manda = async (url, op) => { if (String(url).includes('resend.com')) { const c = JSON.parse(op.body); enviados[[c.to].flat()[0]] = JSON.stringify(c) } return new Response('{"id":"x"}') }
  const cliente = { from: () => ({ select: () => ({ in: async (_c, ids) => ({ data: perfis.filter((p) => ids.includes(p.id) && !p.sumiu).map((p) => ({ id: p.id, credit_rule: p.credit_rule ?? null })), error: null }) }), update: () => ({ eq: async () => ({ error: null }) }) }), auth: { getUser: async () => ({ data: { user: pessoa } }) } }
  const L = carregador({ quando, troca, antiga, globals: { fetch: manda, setTimeout: (f, ms) => { assert.equal(ms, 125); f() } }, env: { CRON_SECRET: 'x', RESEND_API_KEY: 'x', KINEO_LIFECYCLE_EMAILS_ENABLED: 'true', NEXT_PUBLIC_SUPABASE_URL: 'https://exemplo.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'x' }, mocks: { ...semNada, '@supabase/supabase-js': { createClient: () => cliente }, '@/lib/supabase/server': { createClient: () => cliente },
    '@/lib/supabase/readAll': { readAll: async (_f, { table }) => ({ data: table === 'profiles' ? perfis.map((p) => ({ id: p.id, email: p.id + '@exemplo.test', name: 'Ana Lima', plan: 'free', reminder_sent_at: null })) : [], error: null }) }, '@/lib/lifecycle/suppression': { loadLifecycleSuppression: async () => ({ isSuppressed: () => false, suppressedCount: 0, degraded: false }) } } })
  const r = await pedido(L(rota)); assert.equal(r.status, 200, rota); return enviados
}
parte('rotas', async (troca) => {
  const base = !troca && daBase(), antiga = base && !base.depois.length ? base.trocas : null
  const LEMBRETE = 'app/api/cron/send-reminders/route.ts', perfis = [{ id: 'nova', credit_rule: 'segundo' }, { id: 'antiga' }, { id: 'sumiu', sumiu: true }], chama = (m) => m.GET({ headers: { get: (n) => (n === 'authorization' ? 'Bearer x' : null) }, nextUrl: new URL('https://www.usekineo.com/x') })
  const antes = await correio(LEMBRETE, chama, { quando: ANTES, troca, perfis }), depois = await correio(LEMBRETE, chama, { quando: DEPOIS, troca, perfis }), diz = (c) => [...c.matchAll(/\b(\d+) free credits/g)].map((m) => Number(m[1]))
  assert.deepEqual(Object.keys(depois).sort(), ['antiga@exemplo.test', 'nova@exemplo.test', 'sumiu@exemplo.test'])
  for (const [quem, carta] of Object.entries(antes)) { const n = diz(carta); assert.ok(n.length > 0 && n.every((x) => x === 10), quem) }
  for (const [quem, vale] of [['nova', 15], ['antiga', 10], ['sumiu', 10]]) { const n = diz(depois[quem + '@exemplo.test']); assert.ok(n.length > 0 && n.every((x) => x === vale), `${quem}: ${n}`) }
  if (antiga) assert.deepEqual(antes, await correio(LEMBRETE, chama, { quando: ANTES, antiga, perfis }))
  // boas-vindas: o crédito com que a conta nasceu, em toda língua da carta
  const VINDAS = 'app/api/send-welcome/route.ts', oi = async (nasceu, language, mais = {}) => Object.values(await correio(VINDAS, (m) => m.POST({ json: async () => ({ email: 'a@exemplo.test', language }) }), { quando: nasceu + 6e4, troca, pessoa: { id: 'a', email: 'a@exemplo.test', created_at: new DataReal(nasceu).toISOString(), user_metadata: {} }, ...mais }))[0]
  for (const lingua of ['en', 'pt', 'es', 'de', 'fr', 'it']) {
    const velha = await oi(ANTES, lingua), nova = await oi(DEPOIS, lingua); assert.match(velha, /\b10 /, lingua); assert.match(nova, /\b15 (free|créditos|kostenlose|crédits|crediti)/, lingua); assert.equal(nova.replace(/\b15 (?=free cr|cr[ée]d|kostenlose|crediti)/g, '10 '), velha, lingua + ': só o número muda')
    if (antiga) assert.equal(velha, await oi(ANTES, lingua, { antiga }), lingua)
  }
}, [
  ['o lembrete esquece a conta', 'app/api/cron/send-reminders/route.ts', "ofertaNaRegra(getFreeTierOffer(), lerRegra(user.id as string, 'filme'))", 'getFreeTierOffer()'],
  ['o lembrete promete 15 a todos', 'app/api/cron/send-reminders/route.ts', "lerRegra(user.id as string, 'filme')", "'segundo'"],
  ['as boas-vindas ficam com 10', 'app/api/send-welcome/route.ts', "nascida === 'segundo' ?", 'false ?'],
  ['as boas-vindas dizem 15 a quem nasceu antes', 'app/api/send-welcome/route.ts', 'regraDeQuemChega(Date.parse(String(user.created_at)))', "'segundo' as const"],
])

// ── 11. a camada que os guardiões antigos usam: tirar esta entrega devolve o arquivo de antes, inteiro ─────────────────
parte('volta', async () => {
  const base = daBase(); if (!base) return console.log('   a entrega não está na história: pulado')
  const { semCreditoVitrine2612, CREDITO_VITRINE_2612_ARQUIVOS } = await import('./test-support/desfaz-credito-vitrine-2612.mjs')
  assert.ok(CREDITO_VITRINE_2612_ARQUIVOS.length > 6)
  for (const f of CREDITO_VITRINE_2612_ARQUIVOS) { const agora = lerDaArvore(f); if (!base.depois.includes(f)) assert.equal(semCreditoVitrine2612(agora, f), base.trocas[f], f); assert.equal(semCreditoVitrine2612(base.trocas[f], f), base.trocas[f]); assert.equal(semCreditoVitrine2612(agora + 'x', 'outro.ts'), agora + 'x') }
})

// ── rodar ──
const [, aqui, qual, fatia] = process.argv
if (!qual) {
  // uma parte por processo; no computador de casa, uma por vez
  const t0 = performance.now(), passos = partes.flatMap((p) => (p.fatias ? Array.from({ length: p.fatias }, (_x, i) => [p.nome, `${i}/${p.fatias}`]) : [[p.nome]])), fila = [...passos]; let ruins = 0
  const roda = (passo) => new Promise((ok) => { let dito = ''; const r = spawn(process.execPath, [...process.execArgv, fileURLToPath(import.meta.url), ...passo], { env: process.env }); for (const s of [r.stdout, r.stderr]) s.on('data', (d) => { dito += d }); r.on('close', (c) => { process.stdout.write(dito); if (c !== 0) { ruins++; console.log('✗ parou em', passo.join(' ')) } ok() }) })
  await Promise.all(Array.from({ length: process.env.CI ? 3 : 1 }, async () => { while (fila.length) await roda(fila.shift()) }))
  console.log(`${passos.length} partes · ${ruins} com erro · ${Math.round((performance.now() - t0) / 1000)} s`); process.exit(ruins ? 1 : 0)
}
void aqui
const p = partes.find((x) => x.nome === qual); assert.ok(p, 'parte que não existe: ' + qual)
const t0 = performance.now(), [k, n] = (fatia ?? '0/1').split('/').map(Number)
await p.exame(undefined, k, n)
let pegas = 0
for (const c of p.contraprovas) { let acusou = false; try { await p.exame(c) } catch (e) { assert.ok(!/sem âncora/.test(String(e?.message)), String(e?.message)); acusou = true; if (process.env.MOSTRA) console.log('   ' + c[0] + ' → ' + String(e?.message).replace(/\s+/g, ' ').slice(0, 260)) } assert.ok(acusou, `a contraprova "${c[0]}" passou sem ser vista`); pegas++ }
console.log(`✓ ${qual}${fatia ? ' ' + fatia : ''} · ${pegas} contraprova(s) · ${((performance.now() - t0) / 1000).toFixed(1)} s · ${Math.round(process.memoryUsage().rss / 1e6)} MB`)
void comRelogio
process.exit(0)
