// Home 12/12, on the screen of 23/12. Test the current screen, both directions to the editor and the guest actor.
// The classic rotating shelves keep their own regression guard in the classic mode.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const React = require('react')
const { loader } = require('../docs/recreate-0911/test-recreate.cjs')
const { renderToStaticMarkup } = require('react-dom/server')
const data = 'lib/home/twoDoorsShowcase.ts'
const catalog = 'lib/home/stageFilms.ts'
const scene = 'lib/home/homeZeroCenas.ts'
const read = f => fs.readFileSync(f, 'utf8')

function check(overrides = {}) {
  let asCartoon = false
  const load = loader({
    react: { ...React, useState(x) { return React.useState(asCartoon && x === 'film' ? 'cartoon' : x) } },
    '@/components/LiveStatsBadge': { __esModule: true, default: () => null },
    'next/link': { __esModule: true, default: ({ prefetch, ...p }) => React.createElement('a', p) },
    '@/components/InterfaceLanguage': { UiLabel: ({ children }) => children, useUiCopy: () => en => en, useInterfaceLanguage: () => 'en' },
    '@/lib/siteNovoContext': { useSiteNovoActive: () => true },
    '@/lib/analytics': { trackEvent: () => { throw Error('tracked during render') } },
  }, overrides)
  const { default: Showcase } = load('components/home/HomeTwoFormatShowcase')
  const { watchExampleIdea } = load('lib/home/watchEntry')
  const { CARTOON_WORLDS, cartoonArrival } = load('lib/create/cartoonWorld')
  const { showcaseEditorHref, SHOWCASE_ROTATION } = load(data)
  // The five films of the previous opening still feed the film reference and the light opening.
  const { covers, featuredFilms } = load(catalog)
  assert.equal(Object.keys(covers).length, 10)
  assert.equal(new Set(featuredFilms.map(f => f.idea)).size, 5)
  for (const item of featuredFilms.slice(1)) {
    assert.ok(item.idea && item.src.endsWith(item.id + '-h.mp4') && item.poster.endsWith(item.id + '-h.webp'))
    for (const file of [item.src, item.poster]) assert.ok(fs.statSync('public' + file).size > 0)
  }
  const { CENAS_ZERO, CURIOSIDADE_NA_HOME_2712, exemploDaCena } = load(scene)
  // CURIOSIDADE-NA-HOME-2712: the film scenes of the home, in the order of each position of the switch
  const daHome = { off: ['rancho', 'capitao', 'carro', 'cao'], meio: ['rancho', 'baleia', 'capitao', 'astronauta'], abre: ['baleia', 'rancho', 'astronauta', 'capitao'] }[CURIOSIDADE_NA_HOME_2712]
  const { PAREDE_ZERO } = load('lib/home/homeZeroParede')
  const actorIds = ['lumi', 'fynn', 'nori', 'tico', 'pipa']
  const ideas = CARTOON_WORLDS.flatMap(w => w.paths.map(p => p.idea))
  assert.equal(ideas.length, 15)
  assert.equal(new Set(ideas).size, 15)
  for (const signedIn of [false, true]) {
    const html = renderToStaticMarkup(React.createElement(Showcase, { signedIn }))
    assert.equal((html.match(/id="samples"/g) || []).length, 1)
    const opening = html.split('<section class="hz-abre"')[1].split('</section>')[0]
    const thumbs = part => [...part.split('class="hz-fitas"')[1].matchAll(/<button[^>]*data-id="([^"]+)"/g)].map(m => m[1])
    assert.ok(opening.startsWith(` data-kind="film" data-id="${daHome[0]}"`))
    assert.deepEqual(thumbs(opening), daHome, 'film scenes')
    assert.equal((html.match(/id="edition-idea"/g) || []).length, 1)
    assert.ok(opening.includes('id="edition-idea"'), 'the idea box is in the opening')
    assert.doesNotMatch(html, /<video/, 'no video before the page loads')
    assert.match(html.split('</details>').find(part => part.includes('ks-directory')) ?? '', /6b9b363c-3185-4db7-a877-46b77e334f06-h\.webp/)
    assert.doesNotMatch(html, /Nazaré|dc7dc8a9-48f8-4fd1-aacc-4346566cb2fa/i)
    assert.match(SHOWCASE_ROTATION.film[0].idea, /geologist on a volcano/)
    const films = [...featuredFilms, ...SHOWCASE_ROTATION.film, ...Object.values(PAREDE_ZERO).filter(f => f.kind === 'film' && f.idea), ...CENAS_ZERO.filter(c => c.tipo === 'film').map(c => exemploDaCena(c))]
    assert.ok(films.length > 20)
    for (const film of films) {
      const params = new URL(showcaseEditorHref('film', signedIn, film), 'https://test.invalid').searchParams
      assert.equal(params.get('ideia'), film.idea)
      assert.equal(params.get('intent_campaign'), 'home_card')
    }
    asCartoon = true
    const gallery = renderToStaticMarkup(React.createElement(Showcase, { signedIn }))
    asCartoon = false
    const cartoons = gallery.split('<section class="hz-abre"')[1].split('</section>')[0]
    assert.match(cartoons, /^ data-kind="cartoon" data-id="raposinha"/)
    assert.match(cartoons, /Your cartoon idea/)
    assert.deepEqual(thumbs(cartoons), ['raposinha', 'robo', 'menina', 'fynn'], 'cartoon scenes')
    // The cartoon on screen opens with its own character.
    for (const [name, character] of [['raposinha', 'lumi'], ['robo', 'otto'], ['menina', 'tilly'], ['fynn', 'fynn']]) {
      const url = new URL(showcaseEditorHref('cartoon', signedIn, exemploDaCena(CENAS_ZERO.find(c => c.nome === name))), 'https://test.invalid')
      assert.equal(url.pathname, '/create/cartoon')
      assert.equal(url.searchParams.get('character'), character, 'scene ' + name)
    }
    const ids = ['raposa-lanterna', 'dragaozinho', 'wolf', 'pumpkin', 'boneco-de-neve']
    assert.deepEqual(CARTOON_WORLDS.map(w => w.example).sort(), [...ids].sort(), 'five worlds')
    for (const id of ids) {
      const item = SHOWCASE_ROTATION.cartoon.find(c => c.id === id) ?? { kind: 'cartoon', id }
      const url = new URL(showcaseEditorHref('cartoon', signedIn, item), 'https://test.invalid')
      assert.equal(url.pathname, '/create/cartoon')
      const params = url.searchParams
      assert.equal(params.get('utm_source'), 'home_card')
      const arrival = cartoonArrival(params.get('character') ?? undefined, watchExampleIdea(params.get('example'), 'cartoon') ?? '')
      const world = CARTOON_WORLDS.find(w => w.example === id)
      assert.equal(arrival.personagemInicial, world.id, 'actor ' + id)
      assert.equal(arrival.ideiaInicial, world.paths[0].idea)
      assert.ok(actorIds.includes(world.paths[2].friend) && world.paths[2].friend !== world.id)
      assert.equal(cartoonArrival(world.id, 'Keep my words').ideiaInicial, 'Keep my words')
    }
  }
}
check()
assert.throws(() => check({ [data]: read(data).replace("'pipa' : item?.id", "'tico' : item?.id") }), /actor pumpkin/)
assert.throws(() => check({ [scene]: read(scene).replace("personagem: 'otto'", "personagem: 'lumi'") }), /scene robo/)
assert.throws(() => check({ [scene]: read(scene).replace("nome: 'capitao', tipo: 'film'", "nome: 'capitao', tipo: 'cartoon'") }), /film scenes/)
assert.throws(() => check({ [data]: read(data).replace("query.set('ideia', item.idea)", '') }), /strictly equal/)
assert.throws(() => check({ [catalog]: read(catalog).replaceAll('ed95d4a6-79f9-444e-8b29-0d6b9c1c05eb', 'missing-film') }), /Missing home preview/)
console.log('Home · 4 film scenes, 4 cartoon scenes, wall, 15 paths, guest / account, 5 mutations detected.')
