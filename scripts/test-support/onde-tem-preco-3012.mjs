// JANEIRO-50-3012 — todo lugar que pode escrever o preço MENSAL de um plano, achado no código e não de memória.
// Uma tela com botão de compra passa pela regra do 1º mês e tem uma prova que a monta (PASSA). O resto diz por que não precisa (FORA), e o motivo é conferido.
// Tela nova com preço mensal: o teste acusa até ela entrar numa das duas listas.
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'

/** De onde sai o preço mensal de um plano. Não há outro lugar: número digitado numa tela tem guardião próprio. */
const FONTE = /\b(?:TIER_PRICES\s*[.[]|getTierPrice\(|monthlyPriceMinor\(|getIntroPrice\(|INTRO_PRICES\s*[.[]|PLAN_FACTS\b|CITATION_PLANS\b|precoDoMes\(|PLANS\.(?:starter|basic|pro)\.price)/
/** Passou pela regra do 1º mês: a resposta do servidor para esta pessoa, ou a conta dela. */
const REGRA = /\b(?:useLinhaDeJaneiro|useMetadeDeJaneiro|usePrimeiroMes|useOfertasDaVolta|useWelcomeOffers|useSameFilmQuote|januaryPercent|precoDoMes|janeiroParaVisitante|precoDaVolta2512|monthlyFirstMonth(?:Minor|Answer|Decision))\b/
/** Abre o pagamento de um plano mensal. */
const COMPRA = /\/api\/stripe\/checkout\?(?![^'"`]*billing=annual)[^'"`]*tier=/
/** Bibliotecas que fazem a conta do preço para outras; quem as importa é que aparece aqui. */
const BASE = new Set(['lib/checkoutPricing.ts', 'lib/pricing.ts', 'lib/settlementCurrency.ts', 'lib/billing/precoDoMes3012.ts'])

/** arquivo → as telas da prova (TELAS) que o montam. */
export const PASSA = {
  'app/(dashboard)/account/AccountClient.tsx': ['conta (/account)'],
  'app/(dashboard)/ads/v2/AdsV2Escolha.tsx': ['anúncio: planos depois da amostra'],
  'app/(dashboard)/animate/AnimateClient.tsx': ['sem crédito na foto animada'],
  'app/(dashboard)/avatar/AvatarStudioClient.tsx': ['estúdio de avatar sem crédito'],
  'app/(dashboard)/generate/GenerateClient.tsx': ['filme pronto: botões do Starter', 'cartão depois de baixar'],
  'app/(dashboard)/history/HistoryClient.tsx': ['biblioteca: depois do 1º filme', 'biblioteca: filme aberto', 'cartão depois de baixar'],
  'app/(dashboard)/my-videos/MyVideosClient.tsx': ['meus vídeos'],
  'app/ai-photo-to-video/PhotoToVideoHeroCta.tsx': ['página da foto que vira vídeo'],
  'app/checkout/cancelled/StarterRetryTerms.tsx': ['volta com o filme'],
  'app/checkout/cancelled/page.tsx': ['volta do pagamento'],
  'app/create/[tab]/page.tsx': ['linha da home e do /create/film'],
  'app/film-complete/page.tsx': ['pedido do filme guardado'],
  'app/page.tsx': ['linha da home e do /create/film', 'planos da home'],
  'app/pricing/PricingClient.tsx': ['planos (/pricing)'],
  'components/BuyCreatorCta.tsx': ['botão das páginas de resposta'],
  'components/FilmReadyFullVersionUpsell.tsx': ['versão completa', 'versão completa, em reais', 'versão completa, em turco'],
  'components/LandingPlanPrice.tsx': ['planos da home'],
  'components/OutOfCreditsPlansModal.tsx': ['sem crédito nas imagens'],
  'components/TrialDowngradeModal.tsx': ['fim do teste'],
  'components/checkout/ValorNoCheckout.tsx': ['qual plano me serve'],
  'components/growth/LinhaDeJaneiro.tsx': ['linha das páginas de resposta'],
  'components/growth/MrrEpisodeValue.tsx': ['quanto o plano rende no próximo episódio'],
  'components/growth/PlanFitCard.tsx': ['plano sob medida'],
  'components/growth/PortaDoFilme2912.tsx': ['porta do filme pronto'],
  'components/growth/SameFilmDownloadOffer.tsx': ['baixar sem marca'],
  'components/kidsCartoon/CartoonPlanDialog.tsx': ['planos do desenho'],
  'components/offers/ConversionUpgrade.tsx': ['janela de planos (parede)'],
  'components/premiere/FilmDeliveryPlanOffer.tsx': ['cartão depois da entrega'],
  'components/premiere/FirstFilmWaitOffer.tsx': ['cartão na espera do 1º filme'],
  'app/api/scene-preview/pricing-strip/route.ts': ['faixa da prévia'],
}

const DESLIGADA = { 'os cartões de promoção': ['lib/growth/promoCards', 'PROMO_CARDS_LIVE'], 'o teste de US$ 1': ['lib/checkoutPricing', 'CARD_TRIAL_LIVE'], 'o anúncio no Studio': ['lib/produtosVisiveis', 'ADS_VISIVEL'] }
/** motivo → arquivos. `fato` = diz a mensalidade como dado, e o botão dela leva aos planos, ao cadastro ou ao estúdio, nunca ao pagamento. */
export const FORA = {
  'fato: a conta do mês inteiro, com botão para os planos': 'app/cheapest-ai-shorts-maker/ShortCostCalculator.tsx',
  'fato: escreve que são os preços mensais regulares': 'app/free-ai-shorts/[niche]/CartoonLandingOffer.tsx app/showcase/ShowcaseExperience.tsx',
  'fato: quanto o plano rende, com botão para o estúdio': 'components/ScriptToSeedanceBridge.tsx',
  'fato: a comissão sobre a mensalidade': 'components/affiliate/AffiliateProgramLanding.tsx',
  'fato: só o nome do motor ou a conta de créditos, sem preço de plano': 'components/AvatarLandingClient.tsx components/Kineo1RetiredNotice.tsx components/create/CaixaNovaDoFilme.tsx components/create/StudioNaMoldura.tsx components/fluxoA/FilmeNoFluxo.tsx components/growth/MrrShareFooter.tsx components/pricing/ProximoFilmeNosPlanos.tsx app/(dashboard)/studio/film-ready/FilmReadyReveal.tsx components/pricing/StudioCheckoutPlanStep1012.tsx',
  'pronto: recebe o preço da página da volta, que passa pela regra': 'components/checkout/VoltaDosPlanos.tsx',
  'anual: a Black Friday, que é do plano anual': 'components/BlackFridayBanner.tsx components/BlackFridayCountdown.tsx',
  'assinante: só quem já paga vê, e a metade não vale para ele': 'components/billing/SubscriberUpgradeNudge.tsx components/TrialContinueNowBanner.tsx',
  'desligada: os cartões de promoção': 'components/Creator30OfferModal.tsx components/ExitIntentOffer.tsx components/WelcomeOfferModal.tsx',
  'desligada: o teste de US$ 1': 'components/CardEntryBanner.tsx components/PostFilmCreatorOffer.tsx',
  'desligada: o anúncio no Studio': 'app/(dashboard)/studio/StudioClient.tsx',
}
/** O servidor: e-mail, dinheiro de quem já assina e respostas sem botão. */
export const SERVIDOR = {
  'o caixa': 'app/api/stripe/checkout/route.ts',
  'assinante: troca, cancelamento e fim do teste de quem já paga': 'app/api/stripe/cancel-save/route.ts app/api/stripe/change-plan/route.ts app/api/stripe/end-trial-now/route.ts',
  'e-mail: diz a mensalidade, porque pode ser aberto depois de janeiro; o caixa cobra menos no 1º mês': 'app/api/admin/send-abandon-recovery/route.ts app/api/admin/send-checkout-rescue/route.ts app/api/admin/send-day19-creator20/route.ts app/api/admin/send-free-upsell/route.ts app/api/admin/send-hot-upsell/route.ts app/api/admin/send-hotlead-blast/route.ts app/api/admin/send-price-drop/route.ts app/api/admin/send-weekly-quota/route.ts app/api/cron/send-cap-hit/route.ts app/api/cron/send-reminders/route.ts app/api/cron/send-video-rescue/route.ts app/api/notify-video-ready/route.ts',
  'fato: resposta de limite, sem botão de compra': 'app/api/generate/route.ts',
  'anual: a Black Friday': 'app/api/offers/black-friday/route.ts',
}

const lf = (s) => s.replace(/\r\n/g, '\n')
const semComentario = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').filter((l) => !/^\s*(\/\/|\*|import |\} from )/.test(l)).join('\n')

/** Lê o código e devolve o que está errado nas listas: [] = tudo no lugar. */
export function lugaresErrados({ fontes = {}, telas, valorDe }) {
  const todos = execFileSync('git', ['ls-files', '-co', '--exclude-standard', 'app', 'components', 'lib', 'middleware.ts'], { encoding: 'utf8', maxBuffer: 1 << 28 }).split('\n').filter((f) => /\.tsx?$/.test(f) && fs.existsSync(f)), existe = new Set(todos)
  const cru = new Map(todos.map((f) => [f, lf(fontes[f] ?? fs.readFileSync(f, 'utf8'))])), limpo = new Map([...cru].map(([f, s]) => [f, semComentario(s)])), quem = new Map()
  const acha = (de, n) => { const b = n.startsWith('@/') ? n.slice(2) : n.startsWith('.') ? path.posix.normalize(path.posix.join(path.posix.dirname(de), n)) : null; return b && [b, b + '.ts', b + '.tsx', b + '/index.ts', b + '/index.tsx'].find((x) => existe.has(x)) }
  for (const [f, s] of cru) for (const m of s.matchAll(/(?:^|\n)\s*(?:import|export)\s+(type\s+)?[^'"]*?from\s*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)|(?:^|\n)import\s+['"]([^'"]+)['"]/g)) { const alvo = !m[1] && acha(f, m[2] ?? m[3] ?? m[4]); if (alvo) (quem.get(alvo) ?? quem.set(alvo, new Set()).get(alvo)).add(f) }
  /** Alguma página ou rota do site chega nele? (as de /dev só a casa abre) */
  const viva = (f) => { const visto = new Set([f]), fila = [f]; while (fila.length) { const x = fila.pop(); if (/(^|\/)(page|layout|route|error|not-found|template|default)\.tsx?$/.test(x) && !/^app\/dev\//.test(x)) return true; for (const q of quem.get(x) ?? []) if (!visto.has(q)) { visto.add(q); fila.push(q) } } return false }
  const contas = todos.filter((f) => f.startsWith('lib/') && !BASE.has(f) && FONTE.test(limpo.get(f)))
  const daCasa = (f) => /^app\/(admin|dev)\/|\(dashboard\)\/admin\/|^components\/admin\//.test(f)
  const telasComPreco = todos.filter((f) => /^(app|components)\/.*\.tsx$/.test(f) && !daCasa(f) && (FONTE.test(limpo.get(f)) || contas.some((c) => quem.get(c)?.has(f))))
  const erros = [], lista = (o) => new Map(Object.entries(o).flatMap(([porque, fs_]) => fs_.split(' ').map((f) => [f, porque]))), fora = lista(FORA), servidor = lista(SERVIDOR), contagem = { passa: 0, fixa: 0, semUso: 0, fora: 0, servidor: 0 }
  for (const f of telasComPreco) {
    const passa = REGRA.test(limpo.get(f))
    if (PASSA[f]) { contagem.passa++; if (!passa) erros.push(f + ': está em PASSA e não usa a regra do 1º mês') }
    else if (!viva(f)) contagem.semUso++
    else if (fora.has(f)) contagem.fora++
    else if (!/^\s*['"]use client/.test(cru.get(f)) && !COMPRA.test(limpo.get(f))) contagem.fixa++ // página ou peça do servidor, sem botão de compra: a mensalidade como dado
    else if (f === 'app/KineoLanding.tsx' && /<Planos\b/.test(limpo.get(f))) contagem.fora++ // os links dela são entregues aos cartões da home, que passam pela regra
    else erros.push(f + ': escreve preço mensal e não está em PASSA nem em FORA')
  }
  for (const [f, provas] of Object.entries(PASSA)) { if (!existe.has(f)) erros.push(f + ': está em PASSA e não existe'); for (const t of provas) if (!telas.includes(t)) erros.push(f + ': a prova "' + t + '" não existe') }
  for (const [f, porque] of fora) {
    if (!telasComPreco.includes(f)) erros.push(f + ': está em FORA e não escreve preço mensal')
    if (/^(fato|anual)/.test(porque) && COMPRA.test(limpo.get(f))) erros.push(f + ': está como "' + porque + '" e abre o pagamento de um plano mensal')
    if (porque.startsWith('desligada: ')) { const [onde, chave] = DESLIGADA[porque.slice(11)]; if (valorDe(onde, chave) !== false) erros.push(f + ': ' + chave + ' foi ligada, e a tela não passa pela regra') }
  }
  for (const f of todos.filter((x) => /^app\/api\/.*route\.ts$/.test(x) && FONTE.test(limpo.get(x)))) { if (PASSA[f] || servidor.has(f)) contagem.servidor++; else erros.push(f + ': rota com preço mensal fora da lista SERVIDOR') }
  for (const [f] of servidor) if (!existe.has(f) || !FONTE.test(limpo.get(f))) erros.push(f + ': está em SERVIDOR e não tem preço mensal')
  return { erros, contagem }
}
