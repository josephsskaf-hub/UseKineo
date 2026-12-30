// Página de preços: o aviso de cookies tem lugar próprio depois dos planos em qualquer largura e nunca flutua sobre eles.
// Telas de entrar no celular: ele mora depois da tela e não cobre nem empurra os botões.
// Rodar: node scripts/test-aviso-fora-dos-planos-2312.mjs
import assert from 'node:assert/strict'
import fs from 'node:fs'
const le = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8').replaceAll('\r\n', '\n')
const fontes = { aviso: le('components/ConsentManager.tsx'), css: le('components/pricing/planosEmCartas.css'), pagina: le('app/pricing/PricingClient.tsx'),
  entrada: le('app/(auth)/layout.tsx'), folha: le('components/auth/entry.css') }

function confere({ aviso, css, pagina, entrada, folha }) {
  // Executa a escolha do lugar com telas de mentira: larga e estreita.
  const corpo = aviso.match(/const sync = \(\) => \{\n([\s\S]*?)\n {4}\}\n/)?.[1]
  assert.ok(corpo, 'a escolha do lugar existe')
  const cadastro = new Function('return ' + aviso.match(/const CADASTRO = (\[[^\]]*\])/)[1])()
  const lugar = (pathname, estreita, ids) => {
    let achado
    new Function('noEditor', 'noCadastro', 'pathname', 'document', 'mobile', 'authMobile', 'setNoticeSlot', corpo)(
      p => p === '/create/film', p => cadastro.includes(p), pathname, { getElementById: id => ids.includes(id) ? id : null }, { matches: estreita }, { matches: estreita }, v => { achado = v })
    return achado
  }
  const todos = ['pricing-cookie-slot', 'film-cookie-slot', 'watch-cookie-slot', 'auth-cookie-slot']
  for (const tela of ['/signup', '/login', '/forgot-password', '/reset-password']) {
    assert.equal(lugar(tela, true, todos), 'auth-cookie-slot', tela + ' no celular')
    assert.equal(lugar(tela, false, todos), null, tela + ' no computador não muda')
  }
  assert.match(aviso, /const authMobile = window\.matchMedia\('\(max-width: 860px\)'\)/, 'a mesma largura em que a tela vira coluna')
  assert.match(folha, /@media\(max-width:860px\)\{\n {2}\.ap\{flex-direction:column/, 'a tela vira coluna em 860')
  assert.match(entrada, /\{children\}<div id="auth-cookie-slot" className="ap-cookies" \/>/, 'o lugar vem depois da tela inteira')
  assert.match(folha, /\.ap-cookies:empty\{display:none\}/, 'sem aviso não sobra espaço')
  assert.match(aviso, /pricingInline \|\| authInline \? \{ position: 'static' as const \}/, 'no lugar próprio ele não flutua')
  assert.match(aviso, /useAntesDaPintura\(\(\) => \{\n {4}if \(!bannerVisible \|\| panelOpen\)/, 'o lugar é escolhido antes da pintura')
  assert.match(aviso, /const useAntesDaPintura = typeof window === 'undefined' \? useEffect : useLayoutEffect/, 'no servidor o efeito não reclama')
  assert.match(aviso, /\[bannerVisible, panelOpen, inlineSlot, pathname\]/, 'a reserva é medida de novo em cada página')
  assert.match(aviso, /if \(!element \|\| !bannerVisible \|\| panelOpen \|\| inlineSlot\) return/, 'fora do rodapé nada é reservado')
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
  ['aviso', 'pathname) && authMobile.matches ? document', 'pathname) && !authMobile.matches ? document'],
  ['aviso', "'/reset-password']", ']'],
  ['aviso', 'pricingInline || authInline ?', 'pricingInline ?'],
  ['aviso', '  useAntesDaPintura(() => {\n    if (!bannerVisible', '  useEffect(() => {\n    if (!bannerVisible'],
  ['aviso', 'panelOpen, inlineSlot, pathname]', 'panelOpen, inlineSlot]'],
  ['aviso', "matchMedia('(max-width: 860px)')", "matchMedia('(max-width: 760px)')"],
  ['entrada', '{children}<div id="auth-cookie-slot" className="ap-cookies" />', '<div id="auth-cookie-slot" className="ap-cookies" />{children}'],
  ['folha', '.ap-cookies:empty{display:none}', ''],
  ['css', '#pricing-cookie-slot .kineo-consent { margin-top', '.kineo-consent { top:39vh!important; margin-top'],
]) {
  assert.ok(fontes[arquivo].includes(de), de)
  assert.throws(() => confere({ ...fontes, [arquivo]: fontes[arquivo].replace(de, () => para) }), undefined, `a volta do defeito passa: ${de}`)
}
console.log('ok: o aviso fica fora dos planos em qualquer largura e fora dos botões de entrar no celular')
