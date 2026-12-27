// KINEO-PRICING-CONFIANCA-3011 — guardião (dono 30/11: "como podemos aumentar fluxo, cadastros e compras"; missão da CEO).
// O QUE ELE PROVA:
//   P. preço só do código: os arquivos novos não escrevem valor (US$, R$, $9…); a /pricing segue lendo lib/checkoutPricing.ts.
//   B. a frase do real só para o Brasil do servidor: linhaDeCobranca('brl') fala de reais, ('usd') não; a /pricing pública não
//      renderiza CHECKOUT_CURRENCY_DISCLOSURE fora do WATCH; o FAQ troca a frase pela tarifa do banco quando a moeda não é BRL.
//   K. o link do Kit Black Friday some sozinho: visível 1 ms antes de KIT_BF_SALE_ENDS_AT, invisível no instante do fim e depois.
//   T. nenhum "8–20 min" em texto de tela (app, components, lib); o tempo novo bate com a medida gravada (medianas e p75 ≤ 8 min).
//   F. a faixa do topo: título exato, 3 filmes da vitrine com prévia e pôster no disco, vídeo mudo e em loop, acima dos planos, e o
//      convite antigo não aparece mais na /pricing (um cartão só).
//   E. uma tabela por motor: o cartão não monta a dele quando a página pede; o acordeão "See credits by engine" fica fechado.
//   M. mutantes: cada regra fica vermelha quando a quebramos de propósito.
import fs from 'node:fs'
import path from 'node:path'
import * as C from '../lib/pricingConfianca3011'
import { KIT_BF_SALE_ENDS_AT } from '../lib/ads/kitBfSale'
import { CHECKOUT_CURRENCY_DISCLOSURE } from '../lib/marketingPrice'
import { ANNUAL_REFUND_DAYS, MONEY_BACK_GUARANTEE, MONTHLY_REFUND_DAYS } from '../lib/checkoutPricing'

const raiz = path.resolve(import.meta.dirname, '..')
const ler = (f: string) => fs.readFileSync(path.join(raiz, f), 'utf8').replace(/\r\n/g, '\n')
let verdes = 0
const erros: string[] = []
const ok = (c: unknown, m: string) => { if (c) verdes++; else erros.push(m) }

const PRICING = 'app/pricing/PricingClient.tsx'
const FAIXA = 'components/pricing/PricingFilmeGratisTopo.tsx'
const MODULO = 'lib/pricingConfianca3011.ts'
const CARTAO = 'components/pricing/PlanValueStage.tsx'
const BUSINESS = 'components/pricing/PricingBusinessBlock.tsx'
const semComentario = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1').replace(/\{\/\*[\s\S]*?\*\/\}/g, '')

// ── regras como funções puras sobre o texto (os mutantes reusam) ──
const precoDigitado = (s: string) => /(?:US\$|R\$|\$)\s?\d|\d+[.,]\d{2}\s?(?:USD|BRL)/.test(semComentario(s))
const discloseForaDoWatch = (s: string) => semComentario(s).split('\n').some((l) => /(^|[^$])\{CHECKOUT_CURRENCY_DISCLOSURE\}/.test(l) && !l.includes('watchPricing &&'))
const faqTrocaMoeda = (s: string) => /const faqTexto = \(a: string\): string => settlementCurrency === 'brl' \? a : a\.replace\(CHECKOUT_CURRENCY_DISCLOSURE, NOTA_TARIFA_DO_BANCO\)/.test(s)
  && (s.match(/\{faqTexto\(item\.a\)\}/g) ?? []).length === 2
const notaPorMoeda = (s: string) => (s.match(/\{linhaDeCobranca\(settlementCurrency, billing === 'annual' \? 'annual' : 'monthly'\)(?: \/\*[^*]*\*\/)?\}/g) ?? []).length === 2
// [revisor da CEO 30/11] — grátis só onde há: os dois caminhos de visitante (sem cookie e 401) passam pelo país do /api/geo.
const visitanteRegra = (s: string) => /const comoVisitante = \(\): void => \{ const v = visitanteVeGratis\(paisComGratis\); if \(v !== 'lendo'\) setEstado\(\{ tipo: v === 'sim' \? 'visitante' : 'sem_gratis' \}\) \}/.test(s) && (s.match(/comoVisitante\(\)/g) ?? []).length === 2
const bfPorData = (s: string) => /\{linkKitBfVisivel\(\) \? <a href=\{BF_EN_PATH\} data-kineo="pricing-bf-link">/.test(s) && (s.match(/pricing-bf-link/g) ?? []).length === 1
const oitoAVinte = (s: string) => /['"`][^'"`\n]*\b8\s?[–-]\s?20\s?min/.test(semComentario(s))
const faixaAcimaDosPlanos = (s: string) => {
  const faixa = s.indexOf('<PricingFilmeGratisTopo signedIn={signedIn} paisComGratis={paisComGratis} />'), planos = s.indexOf('<div id="plans"')
  return faixa > 0 && planos > faixa && !/<ConviteFilmeGratisAntes/.test(s)
}
const videoMudoEmLoop = (s: string) => /<video src=\{f\.video\} poster=\{f\.poster\} muted loop playsInline /.test(s)
const cartaoSemTabela = (s: string) => !/<details className="pv-more">/.test(s) && /data-kineo="plano-filmes-15"/.test(s) && /creditCostForDuration\('cinematic_ai', true, 15, regra\)/.test(s)
const acordeaoFechado = (s: string) => /<details className="pricing-engines" data-pricing-engines /.test(s) && !/<details className="pricing-engines"[^>]*\bopen\b/.test(s)
  && /<summary>See credits by engine<\/summary><CreditosPorMotor \/>/.test(s) && (s.match(/<details className="pricing-engines"/g) ?? []).length === 1

// P
for (const f of [FAIXA, MODULO]) ok(!precoDigitado(ler(f)), `P: ${f} não escreve preço`)
ok(/from '@\/lib\/checkoutPricing'/.test(ler(PRICING)), 'P: a /pricing lê o preço de lib/checkoutPricing.ts')

// B
ok(/reais|BRL/.test(C.linhaDeCobranca('brl', 'monthly')) && /reais|BRL/.test(C.linhaDeCobranca('brl', 'annual')), 'B: a linha do Brasil fala de reais')
ok(!/Brazil|reais|BRL/.test(C.linhaDeCobranca('usd', 'monthly')) && C.linhaDeCobranca('usd', 'monthly').startsWith('Billed in USD by Stripe'), 'B: a linha dos outros países é a da cobrança em USD, sem o Brasil')
// [revisor da CEO 30/11] — os dias seguem o plano à vista (a régua de MONEY_BACK_GUARANTEE) e as carteiras dizem "when available".
ok(C.linhaCobrancaUsd('monthly') === `Billed in USD by Stripe · Visa, Mastercard, or Apple Pay / Google Pay when available · ${MONTHLY_REFUND_DAYS}-day money-back guarantee · Cancel anytime` && MONTHLY_REFUND_DAYS === 7, 'B: mensal = 7 dias, carteiras "when available"')
ok(C.linhaCobrancaUsd('annual').includes(`${ANNUAL_REFUND_DAYS}-day money-back guarantee`) && ANNUAL_REFUND_DAYS === 14 && MONEY_BACK_GUARANTEE.includes(`${ANNUAL_REFUND_DAYS} days on annual`), 'B: anual = 14 dias, a mesma régua da frase única')
ok(!/Apple Pay, Google Pay/.test(C.linhaCobrancaUsd('monthly')) && /when available/.test(C.linhaCobrancaUsd('annual')), 'B: Apple Pay e Google Pay nunca sem "when available"')
ok(!/reais|Customers in Brazil|BRL/.test(C.NOTA_TARIFA_DO_BANCO) && /bank/.test(C.NOTA_TARIFA_DO_BANCO) && /Stripe account is registered in Brazil/.test(C.NOTA_TARIFA_DO_BANCO), 'B: a nota do FAQ fala da tarifa do banco (a conta da Stripe é brasileira), sem a frase do real')
const pricing = ler(PRICING)
ok(!discloseForaDoWatch(pricing), 'B: CHECKOUT_CURRENCY_DISCLOSURE não aparece na /pricing pública (só no WATCH, desligado)')
ok(notaPorMoeda(pricing), 'B: as duas notas de moeda leem a moeda do servidor')
ok(faqTrocaMoeda(pricing), 'B: o FAQ troca a frase do real pela tarifa do banco fora do Brasil')
ok(pricing.includes(CHECKOUT_CURRENCY_DISCLOSURE) === false, 'B: a frase não está digitada na página')

// K
const fim = Date.parse(KIT_BF_SALE_ENDS_AT)
ok(C.linkKitBfVisivel(fim - 1) === true, 'K: 1 ms antes do fim, o link aparece')
ok(C.linkKitBfVisivel(fim) === false && C.linkKitBfVisivel(fim + 86_400_000) === false, 'K: no fim e depois, o link some')
ok(bfPorData(ler(BUSINESS)), 'K: o link do Business passa pela data')

// T
for (const f of [PRICING, 'app/(dashboard)/studio/StudioClient.tsx', 'app/ph/page.tsx', 'app/ai-shorts-without-filming/page.tsx', 'lib/growth/homeTextos.ts', FAIXA, MODULO]) {
  ok(!oitoAVinte(ler(f)), `T: sem "8–20 min" em ${f}`)
}
const m = C.RENDER_TIME_MEDIDO
ok(C.RENDER_TIME_TYPICAL === 'Usually 4–8 minutes' && C.RENDER_TIME_RANGE === '4–8 min', 'T: a frase é "Usually 4–8 minutes"')
ok(m.porMotor.every((e) => e.medianaMin >= 4 && e.medianaMin <= 8) && m.p75Min <= 8, 'T: as medianas por motor e o p75 cabem em 4–8 min')
ok(m.porMotor.reduce((s, e) => s + e.filmes, 0) === m.filmes, 'T: os filmes por motor somam o total medido')
ok(C.renderTimeAnswer().includes('Usually 4–8 minutes') && C.renderTimeAnswer().includes(`${m.porMotor.filter((e) => C.renderTimeAnswer().includes(e.motor)).reduce((s, e) => s + e.filmes, 0)} customer films`), 'T: a resposta cita a medida, só dos motores que nomeia (test-telas-de-acordo-2512)')
ok(!/Seedance 1\.5 film takes|5\.9 minutes/.test(ler('lib/growth/homeTextos.ts')), 'T: a home não diz mais Seedance 1.5 / 5,9 min')

// F
ok(C.FAIXA_FILME_GRATIS_TITULO === 'Make your first 15-second film free — no card', 'F: título exato')
ok(/supported countries/.test(C.FAIXA_FILME_GRATIS_TEXTO) && /watermark/.test(C.FAIXA_FILME_GRATIS_TEXTO), 'F: diz os países e a marca d\'água, sem esconder')
const filmes = C.filmesDaFaixa()
ok(filmes.length === 3, 'F: 3 filmes')
ok(filmes.every((f) => fs.existsSync(path.join(raiz, 'public', f.video)) && fs.existsSync(path.join(raiz, 'public', f.poster))), 'F: prévia e pôster de cada filme existem no site')
ok(filmes.every((f) => f.views === null || /^\d+(\.\d)?K?$/.test(f.views)), 'F: views só do número real (ou nada)')
const faixa = ler(FAIXA)
ok(videoMudoEmLoop(faixa), 'F: vídeo mudo, em loop, inline')
ok(faixaAcimaDosPlanos(pricing), 'F: a faixa vem antes dos planos e o convite antigo saiu da /pricing')
ok(/deveConvidarAoFilmeGratis\(await r\.json\(\), filmeGratisNaCaixa\)/.test(faixa) && /EVENTOS_SAIDA\.conviteVisto/.test(faixa) && /EVENTOS_SAIDA\.conviteClicado/.test(faixa), 'F: conta logada usa a mesma prova e os mesmos eventos do convite do ataque')
ok(/data-oculto=\{estado\.tipo === 'decidindo'/.test(faixa), 'F: enquanto decide, o título não aparece')
const { visitanteVeGratis } = C
ok(visitanteVeGratis(true) === 'sim' && visitanteVeGratis(false) === 'nao' && visitanteVeGratis(null) === 'nao' && visitanteVeGratis(undefined) === 'lendo', 'F: visitante fora da lista (ou país desconhecido) não lê grátis; sem geo ainda, espera')
ok(/setPaisComGratis\(typeof first_film_country_eligible === 'boolean' \? first_film_country_eligible : null\)/.test(pricing) && /setPaisComGratis\(null\)/.test(pricing), 'F: o país vem do /api/geo (first_film_country_eligible); sem resposta, sem promessa')
ok(visitanteRegra(faixa), 'F: os dois caminhos de visitante passam pelo país')
ok(/`\$\{RENDER_TIME_RANGE\} for 15-second films`/.test(ler('app/(dashboard)/studio/StudioClient.tsx')), 'T: o Studio diz que o tempo é o de filmes de 15 s')

// E
ok(cartaoSemTabela(ler(CARTAO)), 'E: o cartão não monta a tabela por motor quando a página pede')
ok(acordeaoFechado(pricing), 'E: um acordeão "See credits by engine", fechado, abaixo dos planos')
ok(!/pricing-compare/.test(pricing) && (pricing.match(/<TwoProductsPricing regra=\{regra\} \/>/g) ?? []).length === 1 && !/<table/.test(pricing), 'E: o "Compare" separado saiu; as tabelas moram no acordeão (nenhuma <table> na página)')

// M — mutantes
const vermelho = (nome: string, regra: (s: string) => boolean, original: string, de: string, para: string, esperado: boolean) => {
  if (!original.includes(de)) { erros.push(`M: mutante "${nome}" não achou o trecho`); return }
  const mutado = original.replace(de, para)
  ok(regra(mutado) === esperado, `M: mutante "${nome}" fica vermelho`)
}
vermelho('preço digitado na faixa', precoDigitado, faixa, "{FAIXA_FILME_GRATIS_BOTAO} →", "{FAIXA_FILME_GRATIS_BOTAO} · $9 →", true)
vermelho('frase do real de volta', discloseForaDoWatch, pricing, "{linhaDeCobranca(settlementCurrency, billing === 'annual' ? 'annual' : 'monthly')}{/* KINEO-PRICING-CONFIANCA-3011 */}", '{CHECKOUT_CURRENCY_DISCLOSURE}', true)
vermelho('visitante sem país vira convite', visitanteRegra, faixa, 'if (r.status === 401) { comoVisitante(); return }', "if (r.status === 401) { setEstado({ tipo: 'visitante' }); return }", false)
vermelho('FAQ sem troca', faqTrocaMoeda, pricing, "settlementCurrency === 'brl' ? a : a.replace", "settlementCurrency === 'usd' ? a : a.replace", false)
vermelho('link BF sem data', bfPorData, ler(BUSINESS), '{linkKitBfVisivel() ? <a href', '{true ? <a href', false)
vermelho('8–20 de volta', oitoAVinte, ler('app/ph/page.tsx'), '`${RENDER_TIME_TYPICAL} on the AI engines', "'Usually 8–20 min' + `${RENDER_TIME_TYPICAL} on the AI engines", true)
vermelho('faixa abaixo dos planos', faixaAcimaDosPlanos, pricing, '<PricingFilmeGratisTopo signedIn={signedIn} paisComGratis={paisComGratis} />', '', false)
vermelho('convite duplicado', faixaAcimaDosPlanos, pricing, '<PricingSavedCheckout />', '<ConviteFilmeGratisAntes superficie="pricing" /><PricingSavedCheckout />', false)
vermelho('vídeo com som', videoMudoEmLoop, faixa, 'muted loop playsInline', 'loop playsInline', false)
vermelho('cartão com tabela', cartaoSemTabela, ler(CARTAO), '{/* KINEO-PRICING-CONFIANCA-3011 [CEO 30/11, auditoria do Gemini] — a tabela', '<details className="pv-more"><summary>x</summary></details>{/* a tabela', false)
vermelho('acordeão aberto', acordeaoFechado, pricing, '<details className="pricing-engines" data-pricing-engines ', '<details className="pricing-engines" data-pricing-engines open ', false)

if (erros.length) { console.error(`VERMELHO ${erros.length} (verdes ${verdes})\n- ${erros.join('\n- ')}`); process.exit(1) }
console.log(`OK ${verdes} verificações (KINEO-PRICING-CONFIANCA-3011)`)
