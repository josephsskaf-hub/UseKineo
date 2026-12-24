// Páginas de busca no desenho da home: a moldura, a de desenho e a de quanto pagam os Shorts.
// Sem rede e sem navegador: monta as páginas como o servidor e lê o HTML.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { offlineModules, React, renderToStaticMarkup, source } from './gpt24h-offline-support.mjs'

const CARTOON = 'app/free-ai-shorts/[niche]/page.tsx'
const PAY = 'app/how-much-do-youtube-shorts-pay/page.tsx'
const TRECHOS = 'components/seo/TrechosDaCasa.tsx'
const plain = ({ children }) => React.createElement('div', null, children)
const mocks = {
  'components/Footer.tsx': { __esModule: true, default: plain },
  'components/OrganicCtaLink.tsx': { __esModule: true, default: ({ children, ...rest }) => React.createElement('a', rest, children) },
  'app/shorts-money-calculator/CalculatorClient.tsx': { __esModule: true, default: () => React.createElement('div', null, 'calc') },
  'components/homeZero/TopoZero.tsx': { __esModule: true, default: ({ acao }) => React.createElement('nav', null, acao ? React.createElement('a', { href: acao.href }, acao.label) : 'Create') },
  'lib/scriptLibrary.ts': { SCRIPT_VERTICAL_SLUGS: ['horror'] },
  'components/home/HomePortasCelular.tsx': { __esModule: true, default: () => null },
  'lib/analytics.ts': { trackEvent() {}, trackClosedEvent() {}, rememberSignupCampaign() {} },
  'lib/supabase/client.ts': { createClient() { throw new Error('SSR must not request auth') } },
}
const load = offlineModules({
  mocks,
  replacements: { 'lib/gptHandoff.ts': source('lib/gptHandoff.ts').replace("import { createHash } from 'node:crypto'", "const createHash = () => { throw new Error('Hash outside SSR') }") },
})
const mount = (file, props) => renderToStaticMarkup(React.createElement(load(file).default, props))
const cartoon = mount(CARTOON, { params: { niche: 'cartoon' } })
const pay = mount(PAY)

for (const [name, html] of [['cartoon', cartoon], ['pay', pay]]) {
  assert.equal((html.match(/<h1\b/g) || []).length, 1, `${name}: um H1`)
  assert.ok(html.includes('data-pagina-clara="topo"'), `${name}: barra da home`)
  assert.ok(html.includes('class="cena-filme"'), `${name}: filme em tela cheia`)
  assert.ok(html.includes('class="cena-fim"'), `${name}: cena de fecho`)
  // A pergunta fecha na tela, nunca no HTML: buscador e leitor de tela recebem o texto inteiro.
  assert.ok((html.match(/<details class="cena-dobra"><summary>/g) || []).length >= 8, `${name}: perguntas em details`)
  for (const faq of [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1])).filter(x => x['@type'] === 'FAQPage')) {
    const text = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<[^>]+>/g, '').replaceAll('&#x27;', "'").replaceAll('&quot;', '"').replaceAll('&amp;', '&').replaceAll('’', "'")
    for (const q of faq.mainEntity) assert.ok(text.includes(q.acceptedAnswer.text.replaceAll('’', "'")), `${name}: resposta visível ${q.name}`)
  }
  // Todo arquivo de mídia da casa citado pela página existe.
  for (const [, file] of html.matchAll(/(?:src|poster|srcSet)="(\/home-zero\/[^"]+)"/g)) assert.ok(fs.existsSync('public' + file), `${name}: falta ${file}`)
}
for (const id of ['cartoon-idea', 'cartoon-plans', 'why-cartoon-shorts', 'lumi-series']) assert.equal(cartoon.split(`id="${id}"`).length, 2, `âncora única #${id}`)
assert.ok(cartoon.includes('href="#cartoon-idea"') && pay.includes('href="#payout-start-a-short"') && pay.includes('id="payout-start-a-short"'))

// Cor: o mesmo seletor pega a cor do servidor (hex) e a do navegador (rgb).
const { CENA_STYLE_CSS: css } = load('components/seo/cenaStyle.ts')
for (const value of ['color:#0E1116', 'color: rgb(14, 17, 22)', 'background: rgb(10, 92, 255)']) assert.ok(css.includes(value), `cor ${value}`)
assert.equal((css.match(/\{/g) || []).length, (css.match(/\}/g) || []).length, 'chaves do CSS')
assert.doesNotMatch(css, /Georgia|--font-cinema|undefined|NaN/)

// Gancho do React atrás de `&&` muda de ordem quando a fileira entra na tela e derruba a página inteira.
const hookAfterAnd = file => /&&\s*use[A-Z]/.test(source(file))
for (const file of [TRECHOS, 'components/seo/FilmeDaCena.tsx', 'components/seo/MenuDaCena.tsx']) assert.equal(hookAfterAnd(file), false, `gancho condicional em ${file}`)

console.log('PASS páginas no desenho da home: moldura, H1, filme, perguntas no HTML, âncoras, mídia, cores e ganchos')
