// Página de preços no celular: a barra que leva a cada plano usa os números do próprio cartão e some no computador.
// Rodar: node scripts/test-atalho-dos-planos-2312.mjs
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import ts from 'typescript'
const require = createRequire(import.meta.url)
const le = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8').replaceAll('\r\n', '\n')
const fontes = { barra: le('components/pricing/AtalhoDosPlanos.tsx'), pagina: le('app/pricing/PricingClient.tsx'), css: le('components/pricing/planosEmCartas.css') }

function monta(fonte, eventos) {
  const js = ts.transpileModule(fonte, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 } }).outputText
  const m = { exports: {} }
  const trocas = { '@/lib/analytics': { trackEvent: (n, d) => { eventos.push([n, d]) } }, '@/components/NaLingua': { useNaLingua: () => x => x }, '@/lib/home/homeZeroTexto': { useTextoZero: () => x => x } }
  new Function('require', 'module', 'exports', js)(id => trocas[id] ?? require(id), m, m.exports)
  return m.exports.default
}
const planos = [['starter', 'Starter', 'X1', 'Y1'], ['basic', 'Creator', 'X2', undefined], ['pro', 'Studio', 'X3', 'Y3']].map(([tier, name, amount, was]) => ({ id: `pricing-plan-${tier}`, tier, name, amount, was }))

function confere({ barra, pagina, css }) {
  const html = renderToStaticMarkup(React.createElement(monta(barra, []), { planos, billing: 'monthly' }))
  assert.equal((html.match(/<a /g) ?? []).length, 3)
  for (const p of planos) assert.ok(html.includes(`href="#${p.id}"`) && html.includes(`<span>${p.name}</span><b>${p.amount}${p.was ? ` <s>${p.was}</s>` : ''}</b>`), p.name)
  assert.doesNotMatch(barra.replace(/`#\$\{/g, ''), /[$€£]\s?\d|R\$|checkout|Price\(|handleBuy/, 'a barra não calcula preço nem compra')
  // O toque leva ao cartão inteiro quando ele cabe e, em tela baixa, ao botão de compra.
  for (const [alto, alvo] of [[844, 'cartao'], [560, 'botao']]) {
    const eventos = [], idas = []
    const botao = { getBoundingClientRect: () => ({ bottom: 690 }), scrollIntoView: () => idas.push('botao') }
    const cartao = { getBoundingClientRect: () => ({ top: 0 }), scrollIntoView: () => idas.push('cartao'), querySelector: () => botao }
    const guarda = { window: globalThis.window, document: globalThis.document }
    let arvore
    const Barra = monta(barra, eventos)
    const Espia = () => { arvore = Barra({ planos, billing: 'monthly' }); return arvore }
    renderToStaticMarkup(React.createElement(Espia))
    globalThis.window = { innerHeight: alto, matchMedia: () => ({ matches: true }) }
    globalThis.document = { getElementById: id => id === 'pricing-plan-basic' ? cartao : null }
    try { arvore.props.children[1].props.onClick({ preventDefault() {}, currentTarget: { closest: () => ({ offsetHeight: 64 }) } }) } finally { Object.assign(globalThis, guarda) }
    assert.deepEqual(idas, [alvo], `tela de ${alto}`)
    assert.deepEqual(eventos, [['pricing_plan_jump_clicked', { tier: 'basic', billing: 'monthly' }]])
  }
  assert.match(pagina, /<AtalhoDosPlanos billing=\{billing\} planos=\{cartoes\.map\(\(\{ props: c \}\) => \(\{ id: c\.cardId, tier: c\.tier, name: c\.name, amount: c\.amount, was: c\.was \}\)\)\} \/>/, 'os números saem do cartão')
  const [computador, celular] = [css.slice(0, css.indexOf('@media (max-width:860px)')), css.slice(css.indexOf('@media (max-width:860px)'))]
  assert.match(computador, /\.pc-atalho \{ display:none; \}/)
  assert.match(celular, /\.pc-atalho \{ position:sticky;[^}]*safe-area-inset-bottom[^}]*display:grid/)
  assert.match(celular, /\.pc-atalho a \{[^}]*min-height:54px/)
  assert.match(celular, /\.pc-preco \{ flex:none; \}/, 'o preço não divide lugar com o texto ao lado')
  assert.doesNotMatch(css, /\.pc-quem p \{ white-space:nowrap/)
}
confere(fontes)
for (const [arquivo, de, para] of [
  ['pagina', 'amount: c.amount', "amount: '9'"],
  ['css', '.pc-atalho { display:none; }', ''],
  ['barra', 'if (cabe) cartao', 'if (!cabe) cartao'],
  ['css', '.pc-preco { flex:none; }', ''],
]) {
  assert.ok(fontes[arquivo].includes(de), de)
  assert.throws(() => confere({ ...fontes, [arquivo]: fontes[arquivo].replace(de, () => para) }), undefined, `a volta do defeito passa: ${de}`)
}
console.log('ok: a barra dos planos leva a cada um com os números do cartão')
