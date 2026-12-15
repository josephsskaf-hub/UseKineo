// Home 12/12. Test the current screen, both directions to the editor and the guest actor.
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
const scene = 'components/home/StoryStage.tsx'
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
  const {stageCover} = load('lib/home/stageLocale')
  const {covers} = load(catalog)
  assert.equal(Object.keys(covers).length, 10)
  for(const id of Object.keys(covers)){
    assert.equal(stageCover(id,'en'),covers[id])
    assert.equal(stageCover(id,'ar'),covers[id])
    for (const language of ['pt','es','de','fr','it']) {
      const translated = stageCover(id,language)
      assert.equal(translated.length,4)
      assert(translated.every(part => part.trim().length > 0))
      assert.notEqual(translated[3],covers[id][3])
    }
  }
  const actorIds = ['lumi', 'fynn', 'nori', 'tico', 'pipa']
  const ideas = CARTOON_WORLDS.flatMap(w => w.paths.map(p => p.idea))
  assert.equal(ideas.length, 15)
  assert.equal(new Set(ideas).size, 15)
  for (const signedIn of [false, true]) {
    const html = renderToStaticMarkup(React.createElement(Showcase, { signedIn }))
    assert.equal((html.match(/id="samples"/g) || []).length, 1)
    const stage = html.split('<section class="edition-opening ks-stage"')[1].split('</section>')[0]
    assert.match(stage, /data-kind="film" data-id="ff52f3d4-0786-40bc-82f9-9eba4ab996f9"/)
    const { featuredFilms } = load(scene)
    const idsOnScreen = [...stage.matchAll(/class="ks-thumb"[^>]*data-id="([^"]+)"/g)].map(m => m[1])
    assert.deepEqual(idsOnScreen, [featuredFilms[0].id,
      'ed95d4a6-79f9-444e-8b29-0d6b9c1c05eb',
      'f3de57b0-3486-4400-ba72-c9390774d426',
      '7ffd064e-cb37-4a97-a207-70a202bc72b6',
      '9aacaf46-49d9-46fb-8b7e-ef7d01d77592',
    ], 'new film shelf')
    assert.equal(new Set(featuredFilms.map(f => f.idea)).size, 5)
    for (const item of featuredFilms.slice(1)) {
      assert.ok(item.idea && item.src.endsWith(item.id + '-h.mp4'))
      assert.ok(item.poster.endsWith(item.id + '-h.webp') && stage.includes(item.poster))
      for (const file of [item.src, item.poster]) assert.ok(fs.statSync('public' + file).size > 0)
    }
    assert.match(html.split('</details>').find(part => part.includes('ks-directory')) ?? '', /6b9b363c-3185-4db7-a877-46b77e334f06-h\.webp/)
    assert.doesNotMatch(html, /Nazaré|dc7dc8a9-48f8-4fd1-aacc-4346566cb2fa/i)
    assert.match(SHOWCASE_ROTATION.film[0].idea, /geologist on a volcano/)
    assert.equal((stage.match(/class="ks-thumb"/g) || []).length, 5)
    assert.equal((stage.match(/<video/g) || []).length, 1)
    assert.match(stage, /preload="none"/)
    assert.match(stage, /navio-tempestade-ff52f3d4/)
    assert.equal((stage.match(/id="edition-idea"/g) || []).length, 1)
    const { openingShip } = load('components/siteNovo/SalviaOpening')
    assert.ok(stage.includes(showcaseEditorHref('film', signedIn, openingShip).replaceAll('&', '&amp;')), 'film arrival')
    for (const film of [...featuredFilms, ...SHOWCASE_ROTATION.film]) {
      const params = new URL(showcaseEditorHref('film', signedIn, film), 'https://test.invalid').searchParams
      assert.equal(params.get('ideia'), film.idea)
      assert.equal(params.get('intent_campaign'), 'home_card')
    }
    asCartoon = true
    const gallery = renderToStaticMarkup(React.createElement(Showcase, { signedIn }))
    asCartoon = false
    assert.match(gallery, /Make my cartoon/)
    assert.match(gallery, /data-kind="cartoon" data-id="raposa-lanterna"/)
    const ids = Array.from(gallery.matchAll(/class="ks-thumb"[^>]*data-id="([^"]+)"/g), m => m[1])
    assert.deepEqual(ids, ['raposa-lanterna', 'dragaozinho', 'wolf', 'pumpkin', 'boneco-de-neve'], 'five films')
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
assert.throws(() => check({ [scene]: read(scene).replace("'dragaozinho', 'wolf', 'pumpkin'", "'dragaozinho', 'pumpkin'") }), /five films/)
assert.throws(() => check({ [catalog]: read(catalog).replaceAll('ed95d4a6-79f9-444e-8b29-0d6b9c1c05eb', 'missing-film') }), /Missing home preview/)
console.log('Home · 5 films, 5 cartoons, 15 paths, guest / account, 3 mutations detected.')
