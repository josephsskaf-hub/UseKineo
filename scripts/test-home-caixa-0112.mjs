// KINEO-HOME-CAIXA-0112 — guardião da caixa de pedido no topo da home. Roda: node scripts/test-home-caixa-0112.mjs
import { readFileSync } from 'node:fs'

const B = readFileSync('components/home/HomeIdeaBox.tsx', 'utf8').replace(/\r\n/g, '\n')
const H = readFileSync('components/home/HomeTwoFormatShowcase.tsx', 'utf8').replace(/\r\n/g, '\n')

function confere(b, h) {
  const e = []
  if (!/import HomeIdeaBox from '@\/components\/home\/HomeIdeaBox'/.test(h) || !/<HomeIdeaBox signedIn=\{signedIn\} \/>/.test(h)) e.push('a home não mostra a caixa')
  const intro = h.slice(h.indexOf('<div className="hfc-intro">'), h.indexOf('<div className="hfc-lanes">'))
  if (!intro.includes('<HomeIdeaBox')) e.push('a caixa não está no topo (dentro do hfc-intro, antes dos cartões)')
  if (!/showcaseEditorHref\('film', signedIn, \{[^}]*idea: limpo \}\)/.test(b)) e.push('a caixa não usa o mesmo link do editor dos cartões')
  if (!/HOME_IDEA_MAX_CHARS = 500\b/.test(b) || !/\.slice\(0, HOME_IDEA_MAX_CHARS\)/.test(b)) e.push('a ideia não tem teto de 500 caracteres')
  if (!/if \(!limpo\) return/.test(b)) e.push('a caixa vazia leva ao editor')
  if (!/!signedIn && SHOWCASE_FREE_FILM_LINE \?/.test(b)) e.push('o selo do grátis não é a frase aprovada só para visitante')
  if (/\$\d|USD|\d+ ?credits/.test(b.replace(/\/\/.*$/gm, ''))) e.push('preço ou crédito escrito na mão')
  if (/document\.referrer|navigator\.(language|userAgent)|country|geo/i.test(b.replace(/\/\/.*$/gm, ''))) e.push('a caixa lê referrer, navegador ou país (regra da faxina de cloaking)')
  if (!/get\('utm_source'\)/.test(b)) e.push('a faixa do ChatGPT não vem do utm_source do link')
  if (!/HOME_IDEA_EVENT = 'home_idea_box'/.test(b) || !/trackEvent\(HOME_IDEA_EVENT/.test(b)) e.push('a caixa não mede o uso')
  if (!/SHOWCASE_FILMS\.filter\(\(f\) => Boolean\(f\.idea\)\)\.slice\(0, 3\)/.test(b)) e.push('as ideias prontas não são 3 filmes da casa')
  return e
}

let falhas = 0
const r = confere(B, H)
if (r.length) { falhas++; console.error('FALHOU no código real:', r.join('; ')) } else console.log('ok  código real')
const mut = [
  ['caixa some', B, H.replace('        <HomeIdeaBox signedIn={signedIn} />\n', '')],
  ['caixa embaixo', B, H.replace('        <HomeIdeaBox signedIn={signedIn} />\n', '').replace('    </section>\n', '    <HomeIdeaBox signedIn={signedIn} />\n    </section>\n')],
  ['link próprio', B.replace("showcaseEditorHref('film', signedIn, { id: 'home-caixa', kind: 'film', title: '', src: '', poster: '', idea: limpo })", "'/studio?ideia=' + limpo"), H],
  ['sem teto', B.replace('.slice(0, HOME_IDEA_MAX_CHARS)', ''), H],
  ['vazio passa', B.replace('if (!limpo) return', ''), H],
  ['selo para logado', B.replace('!signedIn && SHOWCASE_FREE_FILM_LINE ?', 'SHOWCASE_FREE_FILM_LINE ?'), H],
  ['preço na mão', B.replace('<UiLabel>Make my film</UiLabel>', '<UiLabel>Make my film from $9</UiLabel>'), H],
  ['lê referrer', B.replace("new URLSearchParams(search).get('utm_source') ?? ''", "document.referrer"), H],
  ['sem medida', B.replace('void trackEvent(HOME_IDEA_EVENT,', 'void (() => {})(HOME_IDEA_EVENT,'), H],
  ['ideias inventadas', B.replace('SHOWCASE_FILMS.filter((f) => Boolean(f.idea)).slice(0, 3)', '[]'), H],
]
for (const [nome, b, h] of mut) {
  if (b === B && h === H) { falhas++; console.error('mutante sem alvo:', nome); continue }
  if (confere(b, h).length) console.log('ok  mutante pego:', nome)
  else { falhas++; console.error('FALHOU: mutante passou:', nome) }
}
if (falhas) { console.error(`${falhas} falha(s)`); process.exit(1) }
console.log(`PASS test-home-caixa-0112 · ${mut.length} mutantes pegos`)
