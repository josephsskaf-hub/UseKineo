// Languages of the site, 23/12: en, es, de, fr, it, ru, he, nl, pl in the menu, no Portuguese, Hebrew from right to left
// and never as a language of films, voices or addresses.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const { loader } = require('../docs/recreate-0911/test-recreate.cjs')
const read = f => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const MENU = ['en', 'es', 'de', 'fr', 'it', 'ru', 'he', 'nl', 'pl']
const F = {
  menu: 'lib/ui/interfaceLanguage.ts', loaders: 'lib/ui/interfaceDictionaries.ts', context: 'components/InterfaceLanguage.tsx',
  text: 'lib/home/homeZeroTexto.ts', he: 'lib/ui/interface/he.ts', ru: 'lib/ui/interface/mais/ru.ts',
  effects: 'app/effects/EffectPageClient.tsx', footer: 'components/Footer.tsx', css: 'components/homeZero/homeZero.css',
}
const fields = s => (s.match(/\{\w+\}/g) || []).sort()
const numbers = s => (s.match(/\d+(?:[.,]\d+)?/g) || []).sort()
// The number is written in words in Hebrew.
const IN_WORDS = /^(#1-ranked|3D figurine|You become a collectible 3D|Editable 3D cartoon|1 film$|Yes — Kineo includes)/

async function check(overrides = {}) {
  const load = loader({ 'next/navigation': { usePathname: () => '/' } }, overrides)
  const src = k => overrides[F[k]] ?? read(F[k])
  const L = load(F.menu)

  // The menu.
  assert.deepEqual(Array.from(L.menuLanguages(), o => o.code), MENU, 'menu')
  assert.equal(L.menuLanguages().find(o => o.code === 'he').native, 'עברית')
  assert.equal(L.preferredInterface('pt'), 'en', 'a saved Portuguese falls back to English')
  assert.equal(L.preferredInterface(null), 'en', 'English until somebody chooses')
  for (const code of MENU) assert.equal(L.interfaceLanguageIsRtl(code), code === 'he', 'direction of ' + code)
  assert.doesNotMatch(src('context'), /navigator\.language/, 'only the person changes the language')

  // Hebrew translates the interface and nothing else.
  assert.equal(L.INTERFACE_LANGUAGE_OPTIONS.length, 16, 'catalogue of films and addresses')
  assert.equal(L.parseInterfaceLanguage('he'), 'en', 'Hebrew is not a film language')
  const { EFFECT_PAGE_LANGUAGES } = load('lib/clips/clipEffectPages')
  assert.ok(!Array.from(EFFECT_PAGE_LANGUAGES, x => x.code ?? x).includes('he'), 'no Hebrew address')
  assert.match(src('effects'), /\{choices\.map\(option =>/, 'the effect page only offers addresses that exist')
  const language = code => {
    const React2 = { ...React, useContext: c => { const v = React.useContext(c); return v && 'choose' in v ? { ...v, language: code } : v } }
    const C = loader({ react: React2, 'next/navigation': { usePathname: () => '/' } }, overrides)(F.context)
    let seen
    renderToStaticMarkup(React.createElement(() => { seen = C.useInterfaceLanguage(); return null }))
    return { seen, select: renderToStaticMarkup(React.createElement(C.InterfaceLanguageSelect)) }
  }
  assert.equal(language('he').seen, 'en', 'tables without Hebrew get English')
  assert.equal(language('ru').seen, 'ru')
  assert.match(language('he').select, /<option value="he" lang="he" dir="rtl" selected="">עברית/, 'the menu keeps showing Hebrew')
  assert.doesNotMatch(language('en').select, /Português/)

  // The dictionaries.
  const { loadInterfaceDictionary } = load(F.loaders)
  const { INTERFACE_BOTOES_0411 } = load('lib/ui/interfaceBotoes0411')
  const series = JSON.parse(read('lib/ui/seriesCopy.json')), refined = JSON.parse(read('lib/ui/refinementCopy.json'))
  const { TEXTO_ZERO } = load(F.text)
  const german = await loadInterfaceDictionary('de'), text = {}
  for (const code of ['ru', 'he', 'nl', 'pl']) {
    const dict = await loadInterfaceDictionary(code)
    text[code] = en => dict[en] ?? refined[code]?.[en]
    assert.ok(INTERFACE_BOTOES_0411[code]?.['Get started'], 'button of ' + code)
    for (const en of Object.keys(TEXTO_ZERO)) assert.ok(text[code](en)?.trim(), `home in ${code}: ${en}`)
    const missing = Object.keys(series.de).filter(en => !text[code](en))
    assert.ok(missing.length < 60, `series in ${code}: ${missing.length} missing`)
    for (const [en, t] of Object.entries(dict)) {
      assert.ok(t.trim(), `${code} empty: ${en}`)
      assert.deepEqual(fields(t), fields(en), `${code} fields: ${en}`)
      if (/Kineo/.test(en)) assert.match(t, /Kineo/, `${code} name: ${en}`)
      for (const plan of ['Starter', 'Kling', 'ChatGPT', 'MP4']) if (en.includes(plan)) assert.ok(t.includes(plan), `${code} ${plan}: ${en}`)
    }
  }
  const he = load(F.he).DICT
  for (const [en, t] of Object.entries(he)) {
    if (!IN_WORDS.test(en)) assert.deepEqual(numbers(t), numbers(en), 'he numbers: ' + en)
    if (/[a-z]{4}/.test(en) && !/^[A-Z][\w.]*(?: [A-Z\d][\w.]*)*$/.test(en)) assert.ok(/[\u0590-\u05ff]/.test(t), 'not in Hebrew: ' + en)
  }
  assert.ok(Object.keys(german).filter(en => !text.he(en)).length <= 60, 'Hebrew follows the German one')
  for (const code of ['ru', 'nl', 'pl']) for (const [en, t] of Object.entries(load(`lib/ui/interface/mais/${code}`).DICT)) assert.deepEqual(numbers(t), numbers(en), `${code} numbers: ${en}`)

  // No Portuguese on the new home and in the footer.
  for (const others of Object.values(TEXTO_ZERO)) assert.equal(others.length, 4, 'es, de, fr, it')
  assert.doesNotMatch(src('text'), /\bpt\b|vídeo|você|ções/, 'Portuguese on the home')
  assert.doesNotMatch(src('footer'), /gerador-de-shorts|\(PT\)/, 'Portuguese in the footer')
  assert.ok(fs.existsSync('app/gerador-de-shorts-gratis/page.tsx'), 'the page stays')

  // The home mirrors: no text hangs from a fixed side.
  const css = src('css')
  assert.doesNotMatch(css, /text-align:(?:left|right)|margin-(?:left|right):auto|padding-(?:left|right):/, 'fixed side')
  for (const part of ['.hz-sombra', '.hz-vai svg', '.hz-fitas i', '.hz-navio', '.hz-fundos::after']) assert.ok(css.includes('[dir=rtl] .hz ' + part), 'mirror of ' + part)
}
await check()

const broken = [
  [F.menu, "'ru', 'he', 'nl', 'pl']", "'ru', 'nl', 'pl']", /menu/],
  [F.menu, "['en', 'es', 'de'", "['en', 'pt', 'es', 'de'", /menu/],
  [F.menu, "native: 'עברית', rtl: true", "native: 'עברית'", /direction of he/],
  [F.menu, "  { code: 'vi', native: 'Tiếng Việt' },", "  { code: 'vi', native: 'Tiếng Việt' }, { code: 'he' as never, native: 'עברית', rtl: true },", /catalogue|menu/],
  [F.context, "language === 'he' ? 'en' : language", 'language as InterfaceLanguage', /tables without Hebrew/],
  [F.he, "'Generate video': ", "'Generate  video': ", /home in he: Generate video/],
  [F.ru, "'{n} credits every month.': '{n}", "'{n} credits every month.': 'n", /ru fields/],
  [F.effects, '{choices.map(option =>', '{menuLanguages().map(option =>', /addresses that exist/],
  [F.footer, "{ href: '/generador-de-shorts-gratis'", "{ href: '/gerador-de-shorts-gratis', label: 'PT' }, { href: '/generador-de-shorts-gratis'", /Portuguese in the footer/],
  [F.css, '.hz .hz-ver { margin-inline-start:auto;', '.hz .hz-ver { margin-left:auto;', /fixed side/],
]
for (const [file, from, to, reason] of broken) {
  const source = read(file)
  assert.ok(source.includes(from), 'mutation lost its place: ' + from)
  await assert.rejects(check({ [file]: source.replace(from, () => to) }), reason, from)
}
console.log(`Languages · ${MENU.length} in the menu, home, dictionaries, direction · ${broken.length} mutations detected.`)
