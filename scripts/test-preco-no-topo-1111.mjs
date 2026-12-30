// KINEO-PRECO-NO-TOPO-1111 [CEO 11/11, tarefa 5 do fundador "design mais bonito"]: no /pricing do celular o preço fica ao lado do nome do plano
// (no topo do cartão), o Starter de US$ 9 é o 1º cartão (a ordem do computador) e o aviso de moeda desce para baixo dos cartões. Não muda
// qual aba abre, preço nem texto de oferta: o preço do topo é o MESMO das props do bloco de baixo. Offline: renderiza o PlanValueCard real.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { join } from 'node:path'

const require = createRequire(import.meta.url)
const { loader, read, ROOT } = require('../docs/recreate-0911/test-recreate.cjs')
const React = require(join(ROOT, 'node_modules/react'))
const { renderToStaticMarkup } = require(join(ROOT, 'node_modules/react-dom/server'))
const { render } = require('../docs/revisoes/pricing-enxuta-1711/preview.cjs')
const { findPricingMarkers } = require('./test-support/pricing-markup.cjs')

const FOLHA = 'components/pricing/estilosDaPrevia.ts'
const STAGE = 'components/pricing/PlanValueStage.tsx'
const PRICING = 'app/pricing/PricingClient.tsx'
const CARTAS = 'components/pricing/PlanoEmCartas.tsx'
let passed = 0
const ok = (cond, msg) => { assert(cond, msg); passed++ }
const text = h => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()

function all(o = {}) {
  const src = p => (o[p] ?? read(p)).replace(/\r\n/g, '\n')
  const stage = loader({}, o)(STAGE.replace(/\.tsx$/, ''))
  const props = (tier, name, popular, extra = {}) => ({
    tier, name, popular, requested: false, credits: { starter: 40, basic: 150, pro: 470 }[tier], ctaLabel: `Get ${name}`, ctaDisabled: false,
    onBuy() {}, onSelect() {}, selected: popular, included: ['No watermark'], amount: '$9', per: '/month', ...extra,
  })
  // 1) O preço do topo é o mesmo do bloco de baixo, com o riscado e o "por" de cada aba.
  for (const [nome, extra] of [['mensal', {}], ['anual', { amount: '$6.33', was: '$9', per: '/month, $76 billed yearly' }], ['1º mês com desconto', { amount: '$6.30', was: '$9', per: 'first month, then $9/month' }]]) {
    const html = renderToStaticMarkup(React.createElement(stage.PlanValueCard, props('starter', 'Starter', false, extra)))
    const topo = html.match(/<span class="pv-toprice"[^>]*>([\s\S]*?)<\/span><\/span><\/div>/)
    ok(topo, `${nome}: o preço do topo existe, dentro da linha do nome`)
    const baixo = html.match(/<div class="pv-price">([\s\S]*?)<\/div>/)[1]
    const valor = s => text(s).replace(/\s/g, '')
    ok(valor(topo[1]) === valor(baixo.replace(/<span class="pv-per">[\s\S]*?<\/span>/, '')), `${nome}: o topo mostra o mesmo preço do bloco de baixo (${valor(topo[1])})`)
    ok(html.includes(`<p class="pv-toper">${extra.per ?? '/month'}</p>`), `${nome}: o "por" fica logo abaixo do preço do topo`)
    ok(html.indexOf('pv-toprice') < html.indexOf('pv-films'), `${nome}: o preço vem antes da lista`)
  }
  // 2) CSS: no computador nada muda; no celular o topo aparece, o de baixo some, e o Creator não sobe mais para o 1º lugar.
  const css = src(FOLHA)
  const base = css.slice(0, css.indexOf('@media (max-width:900px)'))
  const cel = css.slice(css.indexOf('@media (max-width:900px)'))
  ok(/\.pv-toprice\{display:none;/.test(base) && /\.pv-toper\{display:none;/.test(base), 'computador: o preço do topo fica escondido (o cartão segue igual)')
  ok(/\.pv-toprice\{display:block\}/.test(cel) && /\.pv-toper\{display:block\}/.test(cel), 'celular: o preço aparece ao lado do nome')
  ok(/\.pv-head \.pv-price\{display:none\}/.test(cel) && !/\.pv-head \.pv-price\{display:none\}/.test(base), 'celular: o preço junto ao nome aparece uma vez; computador: aparece a versão horizontal')
  ok(!/\.pv-card\[data-popular=true\]\{order:-1\}/.test(css.replace(/\/\*[\s\S]*?\*\//g, '')), 'celular: o Creator não pula mais para antes do Starter')
  ok(!/\.pv-card\[data-tier=[^\]]*\]\{order:/.test(css), 'nenhuma outra troca de ordem')
  // 3) KINEO-PRECOS-CARTAS-2312 — /pricing: o aviso de moeda vem DEPOIS dos cartões, à vista e uma vez só; o preço de cada
  // cartão aparece antes do botão de compra, os planos seguem do menor para o maior e o CSS não troca a ordem no celular.
  const stages = html => html.match(/<section class="pv-stage"[^>]*>[\s\S]*?<\/section>/)
  const notes = html => findPricingMarkers(html, 'data-testid', 'pricing-currency-note')
  for (const billing of ['monthly', 'annual']) {
    const html = render(false, false, false, { billing, sourceOverride: src(PRICING), moduleSources: { [CARTAS]: src(CARTAS) } })
    const cartoes = [...html.matchAll(/<article class="pc-plano"[^>]*data-tier="(\w+)"[\s\S]*?<\/article>/g)]
    ok(cartoes.map(c => c[1]).join() === 'starter,basic,pro', 'um cartão por plano, do menor para o maior')
    for (const [cartao, tier] of cartoes) ok(cartao.indexOf('class="pc-preco"') > 0 && cartao.indexOf('class="pc-preco"') < cartao.indexOf('class="pc-botao"'), `${tier}: o preço vem antes do botão`)
    const note = notes(html), fim = cartoes.at(-1).index + cartoes.at(-1)[0].length
    ok(note.length === 1 && note[0].visible && html.indexOf('data-testid="pricing-currency-note"') > fim, 'o único aviso de moeda visível vem depois dos cartões')
  }
  ok(!/(?:^|[\s;{])order:/m.test(src('components/pricing/planosEmCartas.css').replace(/\/\*[\s\S]*?\*\//g, '').split('\n').filter(l => /pc-plano|pc-tres/.test(l)).join('\n')), 'cartas: nenhuma troca de ordem no celular')
  const legacy = render(false, false, false, { valueCards: false })
  ok(!stages(legacy) && notes(legacy).length === 1 && notes(legacy)[0].visible, 'palco antigo mantém seu único aviso visível')
}

all()
const real = passed
const s = p => read(p)
const currencyNotice = /^ {12}<p data-testid="pricing-currency-note"[^\n]*<\/p>\n/m
const mutants = [
  ['preço do topo some', { [STAGE]: s(STAGE).replace(/<span className="pv-toprice" data-kineo="preco-no-topo">[^\n]*\n/, '') }],
  ['topo mostra outro número', { [STAGE]: s(STAGE).replace('<span className="pv-toprice-n">{preco ? <><span className="pv-cur">{preco.simbolo}</span>{preco.valor}</> : props.amount}</span>', '<span className="pv-toprice-n">{props.was ?? props.amount}</span>') }],
  ['topo perde o riscado', { [STAGE]: s(STAGE).replace('<span className="pv-toprice" data-kineo="preco-no-topo">{props.was ? <span className="pv-was">{props.was}</span> : null}', '<span className="pv-toprice" data-kineo="preco-no-topo">') }],
  ['Creator volta a pular para o 1º lugar', { [FOLHA]: s(FOLHA).replace('@media (max-width:900px){.pv-grid{grid-template-columns:1fr;gap:20px}', '@media (max-width:900px){.pv-grid{grid-template-columns:1fr;gap:20px}.pv-card[data-popular=true]{order:-1}') }],
  ['computador também perde o preço', { [FOLHA]: s(FOLHA).replace('.pv-toprice{display:none;margin-left:auto', '.pv-head .pv-price{display:none}.pv-toprice{display:none;margin-left:auto') }],
  ['celular repete o preço', { [FOLHA]: s(FOLHA).replace('.pv-head .pv-price{display:none}', '') }],
  ['aviso de moeda volta para cima', { [PRICING]: s(PRICING).replace(currencyNotice, '').replace('<div id="plans" className="pc-tres"', match => {
    const note = s(PRICING).match(currencyNotice)?.[0]
    assert(note, 'encontrou o aviso usado de fato pela página')
    return '<>' + note.trim() + match
  }).replace('{cartoes}</div>', '{cartoes}</div></>') }],
  ['aviso de moeda some', { [PRICING]: s(PRICING).replace(currencyNotice, '') }],
  ['preço desce para baixo do botão', { [CARTAS]: s(CARTAS).replaceAll('className="pc-preco"', 'className="pc-valor"').replace('{props.save ?', '<div className="pc-preco" />{props.save ?') }],
]
let bitten = 0
for (const [name, o] of mutants) {
  if (Object.entries(o).some(([p, v]) => v === s(p))) throw new Error(`mutante não aplicou: ${name}`)
  passed = 0
  let died = false
  try { all(o) } catch (e) { died = true; if (process.env.VERBOSE) console.log(`  ${name} → ${String(e.message).split('\n')[0]}`) }
  assert(died, `MUTANTE SOBREVIVEU: ${name}`)
  bitten++
}
console.log(`test-preco-no-topo-1111: ${real} verificações verdes · ${bitten}/${mutants.length} mutantes mortos`)
