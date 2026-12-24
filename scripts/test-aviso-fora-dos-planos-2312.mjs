// Página de preços: o aviso de cookies tem lugar próprio depois dos planos em qualquer largura e nunca flutua sobre eles.
// Rodar: node scripts/test-aviso-fora-dos-planos-2312.mjs
import assert from 'node:assert/strict'
import fs from 'node:fs'
const le = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8').replaceAll('\r\n', '\n')
const fontes = { aviso: le('components/ConsentManager.tsx'), css: le('components/pricing/planosEmCartas.css'), pagina: le('app/pricing/PricingClient.tsx') }

function confere({ aviso, css, pagina }) {
  // Executa a escolha do lugar com telas de mentira: larga e estreita.
  const corpo = aviso.match(/const sync = \(\) => \{\n([\s\S]*?)\n {4}\}\n/)?.[1]
  assert.ok(corpo, 'a escolha do lugar existe')
  const lugar = (pathname, estreita, ids) => {
    let achado
    new Function('noEditor', 'pathname', 'document', 'mobile', 'setNoticeSlot', corpo)(
      p => p === '/create/film', pathname, { getElementById: id => ids.includes(id) ? id : null }, { matches: estreita }, v => { achado = v })
    return achado
  }
  const todos = ['pricing-cookie-slot', 'film-cookie-slot', 'watch-cookie-slot']
  for (const estreita of [true, false]) {
    assert.equal(lugar('/pricing', estreita, todos), 'pricing-cookie-slot', `preços, estreita=${estreita}`)
    assert.equal(lugar('/create/film', estreita, todos), 'film-cookie-slot')
  }
  assert.equal(lugar('/', false, todos), null, 'as outras páginas não mudam')
  assert.equal(lugar('/', true, todos), 'watch-cookie-slot', 'as outras páginas não mudam')
  assert.doesNotMatch(css, /\.kineo-consent \{(?:[^}]*[\s;])?(?:top|bottom|position):/, 'nenhuma regra prende o aviso sobre os planos')
  const nova = pagina.slice(pagina.indexOf('<div className="pc"'))
  assert.ok(nova.indexOf('{gradeDePlanos}') > 0 && nova.indexOf('id="pricing-cookie-slot"') > nova.indexOf('{gradeDePlanos}'), 'o lugar fica depois dos planos')
  // Aceitar e recusar continuam com o mesmo peso.
  assert.equal((aviso.match(/style=\{CONSENT_BUTTON_STYLE\}/g) ?? []).length, 2)
}
confere(fontes)
for (const [arquivo, de, para] of [
  ['aviso', "pathname === '/pricing' ? document", "mobile.matches && pathname === '/pricing' ? document"],
  ['css', '#pricing-cookie-slot .kineo-consent { margin-top', '.kineo-consent { top:39vh!important; margin-top'],
]) {
  assert.ok(fontes[arquivo].includes(de), de)
  assert.throws(() => confere({ ...fontes, [arquivo]: fontes[arquivo].replace(de, () => para) }), undefined, `a volta do defeito passa: ${de}`)
}
console.log('ok: o aviso fica fora dos planos em qualquer largura')
