// KINEO-PLANOS-ABAS-0411 [fundador 04/11: "planos pessoa física e pessoa jurídica... teams plans e business plans"] — guardião sem rede.
// As duas portas do /pricing, sem preço novo: nenhum valor digitado; o Business continua lendo lib/businessPlan; o link antigo /pricing#business abre a aba certa.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
let ok = 0, falhas = 0
const checa = (n, c) => { if (c) { ok++; console.log('  ok  ' + n) } else { falhas++; console.log('  FALHA ' + n) } }
const lf = (t) => t.replace(/\r\n/g, '\n')
const comp = lf(fs.readFileSync('components/pricing/PricingAudience.tsx', 'utf8'))
const pag = lf(fs.readFileSync('app/pricing/PricingClient.tsx', 'utf8'))
const codigo = comp.split('\n').filter((l) => !l.trim().startsWith('//')).join('\n')
checa('nenhum preço digitado na aba nova', !/[$€£]\s*\d|\bUS\$|\d+\s*\/\s*mo\b/.test(codigo))
const m = createOfflineLoader({ source: (_r, t) => t })('lib/pricingAudience.ts')
checa('/pricing#business abre empresas', m.audienciaDoEndereco('#business', '') === 'team')
checa('?for=business abre empresas', m.audienciaDoEndereco('', '?for=business') === 'team')
checa('?for=team abre empresas', m.audienciaDoEndereco('', '?for=team') === 'team')
checa('sem nada abre pessoas', m.audienciaDoEndereco('', '') === 'individual' && m.audienciaDoEndereco('#faq', '?billing=annual') === 'individual')
// KINEO-PRECOS-CARTAS-2312: uma página só. Os planos de pessoas ficam sempre à vista e o Business mora numa gaveta que abre
// sozinha em ?for=business e #business. A prévia fechada (WATCH) não leva a gaveta.
function panelContract(source) {
  const corte = source.indexOf('<div className="pc"')
  const [previa, pagina] = [source.slice(0, corte), source.slice(corte)]
  const gaveta = pagina.match(/<details className="pc-gaveta" data-testid="pricing-team-panel" ([\s\S]*?)<\/details>/)?.[1] ?? ''
  const binding = source.match(/const businessPlans\s*=([^\n]+)/)?.[1] ?? ''
  const content = gaveta.includes('{businessPlans}') ? binding : ''
  const antes = pagina.slice(0, pagina.indexOf('{gradeDePlanos}'))
  return {
    'team-content': content.includes('<PricingBusinessBlock onBuy') && content.includes('<PricingTeamsBlock'),
    'default': source.includes("useState<PricingAudience>('individual')"),
    'people-visible': pagina.split('{gradeDePlanos}').length === 2 && antes.split('<details').length === antes.split('</details>').length && !/hidden=/.test(antes),
    'team-opens': gaveta.startsWith("open={audience === 'team'}"),
    'watch-isolation': corte > 0 && !previa.includes('data-testid="pricing-team-panel"') && pagina.split('{businessPlans}').length === 2,
    'checkout': content.includes("handleBuy('business')"),
  }
}
const panels = panelContract(pag)
checa('os planos de pessoas ficam sempre à vista', panels['people-visible'])
checa('o Business e Teams ficam na gaveta de empresas', panels['team-content'])
checa('pessoas é o padrão', panels.default)
checa('a gaveta de empresas segue no HTML e abre para quem chega por empresas', panels['team-opens'])
checa('a prévia WATCH não leva a gaveta de empresas', panels['watch-isolation'])
checa('a barra fixa de baixo saiu da página (KINEO-PRECOS-0511)', !pag.includes('mobile-sticky-cta'))
checa('o botão do Business continua no checkout de sempre', panels.checkout)
const bloco = lf(fs.readFileSync('components/pricing/PricingBusinessBlock.tsx', 'utf8'))
checa('o preço do Business continua vindo de lib/businessPlan', bloco.includes('BUSINESS_PRICE_LABEL') && bloco.includes("from '@/lib/businessPlan'"))
const mutations = [
  ['Business ausente do fragmento', 'team-content', '<PricingBusinessBlock onBuy', '<PricingTeamsBlock onBuy'],
  ['Teams ausente do fragmento', 'team-content', '<PricingTeamsBlock />', '<span />'],
  ['gaveta não usa o fragmento', 'team-content', '            {businessPlans}\n', '            {null}\n'],
  ['pessoas escondidas', 'people-visible', '        {gradeDePlanos}\n        {avisosDoCheckout}\n        <div id="pricing-cookie-slot"', '        <details>{gradeDePlanos}</details>\n        {avisosDoCheckout}\n        <div id="pricing-cookie-slot"'],
  ['gaveta não abre em ?for=business', 'team-opens', "data-testid=\"pricing-team-panel\" open={audience === 'team'}", 'data-testid="pricing-team-panel" open={false}'],
  ['empresas duplica na página', 'watch-isolation', '            {businessPlans}\n', '            {businessPlans}{businessPlans}\n'],
  ['empresas abre por padrão', 'default', "useState<PricingAudience>('individual')", "useState<PricingAudience>('team')"],
  ['Business compra outro plano', 'checkout', "handleBuy('business')", "handleBuy('starter')"],
]
for (const [name, guard, from, to] of mutations) {
  const changed = pag.replace(from, to)
  assert.notEqual(changed, pag, 'mutante precisa aplicar: ' + name)
  assert.throws(() => assert(panelContract(changed)[guard], '[' + guard + ']'), error => error instanceof assert.AssertionError && error.message.startsWith('[' + guard + ']'), 'mutante deve falhar no alvo: ' + name)
  checa('mutante rejeitado: ' + name, true)
}
console.log(`\n${ok} ok, ${falhas} falha(s)`)
process.exit(falhas ? 1 : 0)
