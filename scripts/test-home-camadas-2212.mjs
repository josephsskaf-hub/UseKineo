// Home 22/12: the light opening, the finished film beside it and the film opened in layers.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const React = require('react')
const { loader } = require('../docs/recreate-0911/test-recreate.cjs')
const { renderToStaticMarkup } = require('react-dom/server')
const read = f => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const layers = 'components/home/FilmLayers.tsx'

function check(overrides = {}) {
  const render = language => {
    const load = loader({
      '@/components/InterfaceLanguage': { UiLabel: ({ children }) => children, useUiCopy: () => en => en, useInterfaceLanguage: () => language },
    }, overrides)
    return { load, html: renderToStaticMarkup(React.createElement(load(layers).default, { action: 'GO' })) }
  }
  const { html, load } = render('en')
  // The three steps, their address (Google Ads sitelink) and the button are all there without JavaScript.
  assert.equal((html.match(/id="how-it-works"/g) || []).length, 1)
  assert.equal((html.match(/id="how"/g) || []).length, 1)
  for (const text of ['From idea to posted Short in 3 steps.', 'Type a topic', 'Kineo builds it', 'Download &amp; post', 'GO']) assert(html.includes(text), text)
  assert.equal((html.match(/<li/g) || []).length, 3)
  // Nothing heavy before the person gets there.
  assert.equal((html.match(/<video/g) || []).length, 1)
  assert.match(html, /<video[^>]*preload="none"/)
  assert.doesNotMatch(html, /autoplay/i)
  const images = [...html.matchAll(/<img[^>]*>/g)].map(m => m[0])
  assert.equal(images.length, 6)
  assert(images.every(tag => /loading="lazy"/.test(tag) && /alt=""/.test(tag)))
  for (const url of [...html.matchAll(/(?:src|poster)="([^"]+)"/g)].map(m => m[1])) assert(fs.existsSync('public' + url), url)
  assert.deepEqual([...html.matchAll(/data-layer="(\w+)"/g)].map(m => m[1]), ['film', 'scenes', 'voice', 'captions', 'idea'])
  assert.doesNotMatch(html, /[$€£]\s?\d/)
  assert.match(render('pt').html, /Legendas[^]*Ideia|Legendas/)

  // The film in the frame is the film on the screen; a cartoon has none.
  const { finishedFilm, featuredFilms } = load('lib/home/stageFilms')
  for (const film of featuredFilms) {
    const src = finishedFilm(film)
    assert(src && fs.existsSync('public' + src), film.id)
    assert(src.includes(film.id.slice(0, 8)), film.id)
    assert.notEqual(src, film.src)
  }
  assert.equal(finishedFilm({ id: 'raposa-lanterna', kind: 'cartoon' }), null)
  const { default: FinishedFilm } = load('components/siteNovo/FinishedFilm.tsx')
  assert.equal(renderToStaticMarkup(React.createElement(FinishedFilm, { item: featuredFilms[0] })), '', 'the server sends no second film')
}
check()

const landing = read('app/KineoLanding.tsx'), showcase = read('components/home/HomeTwoFormatShowcase.tsx')
const light = read('components/siteNovo/useFilmLight.ts'), source = read(layers), opening = read('components/siteNovo/SalviaOpening.tsx')
// One "how it works" per page: the old block leaves exactly where the new one enters.
assert.match(landing, /\{!\(editionHome && useFilmCartoonShowcase\) && <section id="how">/)
assert.match(showcase, /\{siteNovoActive && <FilmLayers /)
// Below 768 px the body scrolls: the listener has to hear it, and has to be removed the same way.
assert.match(source, /addEventListener\('scroll', ask, \{ passive: true, capture: true \}\)/)
assert.equal((source.match(/removeEventListener\('scroll', ask, true\)/g) || []).length, 2)
// The example sentence is only ever a placeholder: it cannot be submitted or overwrite what the person wrote.
assert.match(opening, /placeholder=\{typed \|\| uiText\(/)
assert.doesNotMatch(light, /changeIdea|setIdea|\.value\s*=[^=]/)
assert.match(light, /prefers-reduced-motion/)
assert.match(light, /saveData/)
assert.match(light, /await import\('\.\/filmLight'\)/)
assert.doesNotMatch(light + source, /\(\?<[=!]/, 'no lookbehind: older Safari refuses the whole file')
assert.doesNotMatch(read('components/home/StoryStage.tsx'), /\(\?<[=!]/)

// The three steps are always there for a screen reader: only their opacity follows the scroll.
assert.doesNotMatch(read('components/home/film-layers.css').match(/\.fl-steps li[^{]*\{[^}]*\}/g).join(''), /visibility|display:none/)

// Counter-proofs.
assert.throws(() => check({ [layers]: read(layers).replace('id="how-it-works"', 'id="how-it"') }))
assert.throws(() => check({ [layers]: read(layers).replace('preload="none"', 'preload="auto"') }))
assert.throws(() => check({ 'lib/home/stageFilms.ts': read('lib/home/stageFilms.ts').replace("if (item.kind !== 'film') return null", '') .replace('?.videoPath ?? null', "?.videoPath ?? ''") }))
console.log('home em camadas: ok')
