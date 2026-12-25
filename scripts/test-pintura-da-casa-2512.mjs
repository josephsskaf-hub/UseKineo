// A pintura da home nas páginas que já convertem: só cor, letra e forma. Se uma regra mudar tamanho, margem ou ordem, a caixa e o
// botão saem do lugar, e é isso que este guardião segura.
import assert from 'node:assert/strict'
import { offlineModules, source } from './gpt24h-offline-support.mjs'

const PAGES = ['app/faceless-video-generator/page.tsx', 'app/partners/page.tsx', 'app/business/page.tsx', 'components/kidsCartoon/KidsCartoonPages.tsx']
const MEDIDA = /(?:^|[;{])\s*(?:font-size|line-height|margin[\w-]*|padding(?!-inline)[\w-]*|width|height|min-[\w-]+|max-[\w-]+|display|position|order|gap|grid[\w-]*|flex[\w-]*)\s*:/
function prova(css, le = source) {
  assert.equal((css.match(/\{/g) ?? []).length, (css.match(/\}/g) ?? []).length, 'chaves')
  assert.doesNotMatch(css, /undefined|NaN|Georgia|#0956e5|#0A5CFF|url\(/i)
  // A barra do faceless flutua no respiro que já existia; ela é a única peça com posição.
  for (const regra of css.split('\n').filter(l => l.includes('{') && !l.includes('.kpl-topo') && !l.startsWith('.pinta-faceless{'))) assert.doesNotMatch(regra, MEDIDA, regra.slice(0, 90))
  assert.match(css, /\.kpl-topo\.klp\{position:absolute/)
  for (const page of PAGES) {
    const s = le(page)
    assert.equal(s.split('data-pintura="casa"').length, 2, `${page}: marca no main`)
    assert.ok(s.includes('PINTURA_DA_CASA_CSS') && s.split('PINTURA_DA_CASA_CSS').length >= 3, `${page}: a folha entra na página`)
  }
}
const css = offlineModules()('components/seo/pinturaDaCasa.ts').PINTURA_DA_CASA_CSS
prova(css)
const defeitos = [
  () => prova(css.replace('font-weight:600!important', 'font-weight:600!important;font-size:60px')),
  () => prova(css.replace('box-shadow:none!important}', 'box-shadow:none!important;margin-top:20px}')),
  () => prova(css.replace('position:absolute', 'position:relative')),
  () => prova(css, f => f.includes('partners') ? source(f).replace('data-pintura="casa"', '') : source(f)),
]
defeitos.forEach((d, i) => assert.throws(d, undefined, `defeito ${i + 1} passou`))
console.log(`PASS pintura da casa: ${PAGES.length} páginas, nenhuma medida mudada, ${defeitos.length}/${defeitos.length} defeitos pegos`)
