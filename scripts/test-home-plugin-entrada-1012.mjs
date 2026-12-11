import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { runInNewContext } from 'node:vm'
import ts from 'typescript'
import * as jsx from 'react/jsx-runtime'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const home = readFileSync('app/KineoLanding.tsx', 'utf8')
const file = 'components/home/HomePluginEntry.tsx'
const source = readFileSync(file, 'utf8')
const css = readFileSync('components/home/home-plugin-entry.css', 'utf8')
const opening = readFileSync('components/siteNovo/SalviaOpening.tsx', 'utf8')
const heroCss = readFileSync('components/siteNovo/homeStyle.ts', 'utf8')
const load = createOfflineLoader()
const { CHATGPT_SCRIPTS_LISTING_URL } = load('lib/mcp/chatgptInstallGuide0612.ts')
const { MWK_EXTRA_FILMS } = load('lib/ui/mwkExtraFilms.ts')
const film = MWK_EXTRA_FILMS.find(item => item.id === 'b00c9ae8-0741-4726-aa44-763689a23c9f')

function render(input = source, component = 'default', calls = []) {
  const mocks = {
    react: React, 'react/jsx-runtime': jsx,
    '@/components/InterfaceLanguage': { UiLabel: ({ children }) => children },
    '@/lib/analytics': { trackEvent: (...args) => calls.push(args) },
    '@/lib/mcp/chatgptInstallGuide0612': { CHATGPT_SCRIPTS_LISTING_URL },
    '@/lib/ui/mwkExtraFilms': { MWK_EXTRA_FILMS },
    './home-plugin-entry.css': {},
  }
  const exports = {}
  const code = ts.transpileModule(input, { fileName: file, compilerOptions: {
    module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true,
  }}).outputText
  runInNewContext(code,{exports,require(name) { assert.ok(Object.hasOwn(mocks,name),name); return mocks[name] }})
  return renderToStaticMarkup(React.createElement(exports[component], { scene: 'The empty ship in the storm' }))
}
function checkPlacement(text) {
  const hero = text.indexOf('<HomeIdeaBox signedIn=')
  const plugin = text.indexOf('<HomePluginEntry />')
  assert.ok(hero !== -1 && plugin > hero, 'Plugin entry stays after the film box')
}
function checkCabin(markup) {
  assert.match(markup, /class="flight-window"/, 'the selected cabin is the public block')
  assert.doesNotMatch(markup, /Kineo inside ChatGPT|Get Kineo in ChatGPT/, 'the film example does not repeat the opening action')
  assert.ok(markup.includes(film.posterUrl), 'poster belongs to the curated Porto film')
  assert.equal(film.publicSource, 'founder_owned_engine_example')
  assert.doesNotMatch(markup, /<video[^>]+(?:src=|autoplay)/i, 'no video download before Play')
  assert.match(markup, /<video[^>]+muted=""[^>]+loop=""[^>]+playsinline=""/i)
  assert.match(markup, /The fisherman of Porto[^]*Made with Kineo/)
}
function checkMotion(text) {
  assert.match(text, /prefers-reduced-motion:reduce[^}]+animation:none/, 'reduced motion stops all effects')
  assert.match(text, /\.home-plugin-flight \.play\{[^}]*width:44px;height:44px/)
}
function checkHero(markup, placement, styles, component) {
  assert.equal(markup.split('href="' + CHATGPT_SCRIPTS_LISTING_URL + '"').length, 2)
  assert.match(markup, /Kineo inside ChatGPT[^]*Example in ChatGPT[^]*You: A film about a ship in a storm\.[^]*Kineo: Script ready · Open in Kineo\.[^]*Get Kineo in ChatGPT/, 'example describes a script handoff')
  assert.doesNotMatch(markup, /Scene on screen|Film ready/i, 'the example makes no claim about the current frame or a completed render')
  assert.ok(placement.indexOf('<HomePluginOpening />') > placement.indexOf('data-home-idea-box'), 'hero action follows the film box')
  assert.doesNotMatch(placement, /<OpeningDetail/, 'no zoom overlays in the home')
  assert.match(styles, /\.edition-plugin-card\{[^}]*color:var\(--set-night-text\);background:color-mix\(in srgb,var\(--film-base\) 80%/, 'hero card remains legible over the film')
  assert.match(styles, /\.edition-plugin-link\{[^}]*min-height:44px[^}]*background:transparent/, 'hero link stays secondary with a touch target')
  assert.match(component, /trackEvent\('home_chatgpt_plugin_clicked', \{ surface: 'home', destination: 'plugin_listing', posicao: 'hero' \}\)/)
}
const html = render()
checkPlacement(home)
checkCabin(html)
checkMotion(css)
const hero = render(source, 'HomePluginOpening')
checkHero(hero, opening, heroCss, source)
const { publicStatsBadgeLine } = load('lib/publicStats.ts')
const stats = { films: 700, films7d: 130, accounts: 500 }
assert.match(publicStatsBadgeLine(stats), /130 this week/)
assert.equal(publicStatsBadgeLine(stats, { hideWeekly: true }), '700 Shorts created · 500 accounts joined')
assert.match(source, /video.src = film.previewUrl/)
assert.doesNotMatch(source, /HOME_PLUGIN_FLIGHT_1112|Portal|Hologram|internal/i)
assert.throws(() => checkPlacement(home.replace('<HomeIdeaBox signedIn=', '<HomePluginEntry /><HomeIdeaBox signedIn=')), /stays after/)
assert.throws(() => checkCabin(html.replace('flight-window','other-stage')), /selected cabin/)
assert.throws(() => checkCabin(html.replace(film.posterUrl,'/other.webp')), /curated Porto film/)
assert.throws(() => checkCabin(render(source.replace('hidden={!playing} muted', 'src={film.previewUrl} muted'))), /before Play/)
assert.throws(() => checkMotion(css.replace('prefers-reduced-motion:reduce','prefers-reduced-motion:no-preference')), /stops all effects/)
assert.throws(() => checkHero(hero, opening, heroCss.replace('var(--film-base) 80%', 'var(--film-base) 20%'), source), /legible over the film/)
assert.throws(() => checkHero(hero, opening, heroCss, source.replace(", posicao: 'hero'", '')), /trackEvent/)
assert.throws(() => checkHero(hero, opening.replaceAll('<HomePluginOpening />', '<OpeningDetail />'), heroCss, source), /follows the film box/)
assert.throws(() => checkHero(hero.replace('Example in ChatGPT', 'Scene on screen'), opening, heroCss, source), /script handoff/)
assert.throws(() => checkHero(hero.replace('Script ready', 'Film ready'), opening, heroCss, source), /script handoff/)
console.log('PASS · script handoff, hero entry, listing and attribution, count formatting, Porto demo and reduced motion · 10/10 mutants')
