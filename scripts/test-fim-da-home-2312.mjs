// O fim da home, 23/12: última cena, rodapé curto e os guias num bloco só. Trava o que o Google Ads e o ChatGPT precisam achar:
// linha legal inteira à vista, e todo link do rodapé das outras páginas ainda no HTML. Cada regra tem a contraprova que a deixa vermelha.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { arquivoDaHome, frasesDaHome } from './test-support/frases-da-home.mjs'
import { createRequire } from 'node:module'
import { offlineModules, React, renderToStaticMarkup } from './gpt24h-offline-support.mjs'
const { loader } = createRequire(import.meta.url)('../docs/recreate-0911/test-recreate.cjs')
const read = f => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const F = { rodape: 'components/Footer.tsx', cor: 'lib/ui/footerPresentation.ts', fim: 'components/homeZero/Fim.tsx', folha: 'components/homeZero/homeZero.css', home: 'app/KineoLanding.tsx', texto: arquivoDaHome('es') }

const ancora = ({ children, href, style }) => React.createElement('a', { href, style }, children)
const mocks = {
  'components/FooterBusinessLink.tsx': { __esModule: true, default: ancora },
  'components/CostCalculatorLink.tsx': { __esModule: true, default: ({ children }) => React.createElement('a', { href: '/cheapest-ai-shorts-maker' }, children) },
  'components/ConsentManager.tsx': { __esModule: true, PrivacyChoicesLink: ({ children }) => React.createElement('button', null, children) },
  'components/LiveStatsBadge.tsx': { __esModule: true, default: () => null },
  'components/homeZero/Rotulo.tsx': { __esModule: true, default: ({ children }) => children },
  'components/InterfaceLanguage.tsx': { __esModule: true, InterfaceLanguageSelect: () => React.createElement('select'), UiLabel: ({ children }) => children, useInterfaceLanguage: () => 'en', useUiCopy: () => en => en },
}
const links = html => [...html.matchAll(/href="([^"]*)"/g)].map(m => m[1])
const LEGAL = ['/terms', '/privacy', '/trust', '/support', '/refund', 'mailto:support@usekineo.com']
const VELHA = 'From one idea to a faceless YouTube Short'

function confere(troca = {}) {
  const src = Object.fromEntries(Object.entries(F).map(([k, p]) => [k, troca[k] ?? read(p)]))
  const Footer = offlineModules({ mocks, replacements: { [F.rodape]: src.rodape } })(F.rodape).default
  const pinta = props => renderToStaticMarkup(React.createElement(Footer, { showStats: false, ...props }))
  const outras = pinta({}), casa = pinta({ homeCompact: true })

  // 1. Um bloco só, fechado, com tudo o que as outras páginas ligam: mesmos endereços e mesmos nomes.
  const blocos = [...casa.matchAll(/<details([^>]*)>[\s\S]*?<\/details>/g)]
  assert.equal(blocos.length, 1, 'mais de um bloco')
  assert.ok(!/\bopen\b/.test(blocos[0][1]), 'o bloco nasce aberto')
  const guias = blocos[0][0], fora = casa.replace(guias, '').replace(/<style[\s\S]*?<\/style>/g, '')
  const grupos = [...outras.matchAll(/<details[\s\S]*?<\/details>/g)].map(m => m[0])
  assert.equal(grupos.length, 4, 'as outras páginas mudaram')
  for (const g of grupos) {
    for (const [, href, nome] of g.matchAll(/<a[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g)) assert.ok(guias.includes(`href="${href}"`) && guias.includes(nome), 'link perdido: ' + href)
    assert.ok(guias.includes(g.match(/<h2[^>]*>(.*?)<\/h2>/)[1]), 'grupo perdido')
  }
  for (const nome of ['Free tools', 'Shorts money', 'Compare', VELHA]) assert.ok(!fora.includes(nome), 'velho à vista: ' + nome)
  // 2. A linha legal inteira fica fora do bloco.
  for (const href of LEGAL) assert.ok(links(fora).includes(href), 'linha legal perdeu: ' + href)
  for (const t of ['Your privacy choices', 'data-advertiser-identity', '© 2026 Kineo']) assert.ok(fora.includes(t), 'linha legal perdeu: ' + t)
  // 3. Marca, seis caminhos, idioma e o selo de verificação.
  assert.deepEqual(links(fora.match(/<nav[\s\S]*?<\/nav>/)[0]), ['/create/film?intent_campaign=studio_simple', '/create/cartoon', '/made-with-kineo', '/claude-connector', '/pricing', '/partners'])
  assert.ok(fora.includes('<select') && fora.includes('theresanaiforthat.com/ai/kineo/') && fora.includes('fazier.com'), 'idioma ou selos')
  // 4. Cor própria: nenhum valor vem do tema guardado no navegador.
  const cor = src.cor.slice(src.cor.indexOf('[data-home]{'))
  for (const v of ['--sp-base', '--sp-paper', '--sp-text', '--sp-muted', '--sp-rule', '--sp-action', '--card', '--text', '--muted', '--border']) assert.match(cor.slice(0, 700), new RegExp(v + ':(#|rgba)'), 'cor do tema no rodapé: ' + v)
  assert.match(cor.slice(0, 700), /color-scheme:dark/)
  const claro = src.folha.match(/html\[data-theme=light\] \.klp\.edition-home \.hz-sobre \{([^}]*)\}/)?.[1] ?? ''
  for (const v of ['--card', '--text', '--txt', '--muted', '--line', '--sp-text', '--sp-paper']) assert.match(claro, new RegExp(v + ':'), 'About Kineo no tema claro: ' + v)
  // 5. A última cena: depois do bloco About, com o Create de sempre, filme de 1920 e nada tocando com menos movimento.
  assert.ok(src.home.indexOf('<Fim criar={criarNoFim} />') > src.home.indexOf('sobre={homeZero'), 'a cena saiu do fim')
  const criar = src.home.slice(src.home.indexOf('const criarNoFim'), src.home.indexOf('const planosZero'))
  for (const t of ["createEntryHref('film', '/studio', isSignedIn)", 'href={desktopStart}', 'enableHandoff={handoffToFilm}', "'/signup?') ? 'signup'"]) assert.ok(criar.includes(t), 'o Create do fim perdeu: ' + t)
  for (const t of ['fonte && movimento && <video', 'muted playsInline', 'naTela && movimento', "t('The next film is yours.')"]) assert.ok(src.fim.includes(t), 'a cena perdeu: ' + t)
  const { cenaZero, videoZero } = loader()('lib/home/homeZeroCenas')
  const cena = src.fim.match(/cenaZero\('(\w+)'\)/)[1]
  assert.ok(cenaZero(cena)?.pronto, 'cena fora da lista')
  const b = fs.readFileSync('public' + videoZero(cena))
  const pontos = b.indexOf('avc1', b.indexOf('stsd')) // largura gravada no filme, em pontos
  assert.ok(b.readUInt16BE(pontos + 28) >= 1920, 'cena com menos de 1920')
  // 6. Oito idiomas. A tela é a mesma para todo mundo: nada olha navegador, robô ou anúncio.
  const TEXTO_ZERO = frasesDaHome(loader({}, { [F.texto]: src.texto }))
  for (const en of ['The next film is yours.', 'Guides and comparisons', 'Affiliates']) {
    assert.ok(TEXTO_ZERO[en]?.length === 4 && TEXTO_ZERO[en].every(t => t.trim()), 'es, de, fr, it: ' + en)
    for (const f of ['he', 'mais/ru', 'mais/nl', 'mais/pl']) assert.ok(read(`lib/ui/interface/${f}.ts`).includes(`'${en}': '`), f + ': ' + en)
  }
  for (const k of ['fim', 'rodape']) assert.doesNotMatch(src[k], /userAgent|gclid|utm_|searchParams|headers\(/, 'a tela muda conforme quem olha')
}
confere()
const contra = [
  ['rodape', '<details className="kf-guias">', '<details open className="kf-guias">'],
  ['rodape', '{navGroups.map((group) => <section', '{navGroups.slice(1).map((group) => <section'],
  ['rodape', '<div className="kf-legal">', '<p>From one idea to a faceless YouTube Short.</p><div className="kf-legal">'],
  ['rodape', '<Link href="/refund" style={linkStyle}>', '<Link href="/pricing" style={linkStyle}>'],
  ['rodape', '<AdvertiserIdentity footer', '<span'],
  ['rodape', '<Link href="/partners"><RotuloZero>', '<Link href="/pricing"><RotuloZero>'],
  ['rodape', 'https://theresanaiforthat.com/ai/kineo/', 'https://example.com/'],
  ['cor', '--sp-text:#eef1f3', '--sp-text:var(--set-day-text)'],
  ['cor', '--card:#050607', '--card:var(--sp-paper)'],
  ['folha', 'html[data-theme=light] .klp.edition-home .hz-sobre {', 'html .nada {'],
  ['home', '<Fim criar={criarNoFim} />', ''],
  ['fim', 'fonte && movimento && <video', 'fonte && <video'],
  ['fim', "cenaZero('estacao')", "cenaZero('navio')"],
  ['texto', "'Guides and comparisons': 'Guías y comparaciones'", "'Guides and comparisons': ''"],
]
for (const [qual, de, para] of contra) {
  const fonte = read(F[qual])
  assert.ok(fonte.includes(de), 'contraprova sem alvo: ' + de)
  const novo = fonte.replaceAll(de, para)
  assert.throws(() => confere({ [qual]: novo }), undefined, 'a contraprova passou: ' + de)
}
console.log(`fim da home: ok, ${contra.length} contraprovas detectadas`)
