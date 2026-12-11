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
const load = createOfflineLoader()
const { CHATGPT_SCRIPTS_LISTING_URL } = load('lib/mcp/chatgptInstallGuide0612.ts')
const { MWK_EXTRA_FILMS } = load('lib/ui/mwkExtraFilms.ts')
const film = MWK_EXTRA_FILMS.find(item => item.id === 'b00c9ae8-0741-4726-aa44-763689a23c9f')

function render(input = source) {
  const mocks = {
    react: React, 'react/jsx-runtime': jsx,
    '@/components/InterfaceLanguage': { UiLabel: ({ children }) => children },
    '@/lib/analytics': { trackEvent: () => undefined },
    '@/lib/mcp/chatgptInstallGuide0612': { CHATGPT_SCRIPTS_LISTING_URL },
    '@/lib/ui/mwkExtraFilms': { MWK_EXTRA_FILMS },
    './home-plugin-entry.css': {},
  }
  const exports = {}
  const code = ts.transpileModule(input, { fileName: file, compilerOptions: {
    module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true,
  }}).outputText
  runInNewContext(code,{exports,require(name) { assert.ok(Object.hasOwn(mocks,name),name); return mocks[name] }})
  return renderToStaticMarkup(React.createElement(exports.default))
}
function checkPlacement(text) {
  const hero = text.indexOf('<HomeIdeaBox signedIn=')
  const plugin = text.indexOf('<HomePluginEntry />')
  assert.ok(hero !== -1 && plugin > hero, 'Plugin entry stays after the film box')
}
function checkCabin(markup) {
  assert.match(markup, /class="flight-window"/, 'the selected cabin is the public block')
  assert.match(markup, /Kineo inside ChatGPT/)
  assert.equal(markup.split('href="' + CHATGPT_SCRIPTS_LISTING_URL + '"').length, 2)
  assert.match(markup, /Get Kineo in ChatGPT/)
  assert.ok(markup.includes(film.posterUrl), 'poster belongs to the curated Porto film')
  assert.equal(film.publicSource, 'founder_owned_engine_example')
  assert.doesNotMatch(markup, /<video[^>]+(?:src=|autoplay)/i, 'no video download before Play')
  assert.match(markup, /<video[^>]+muted=""[^>]+loop=""[^>]+playsinline=""/i)
  assert.match(markup, /The fisherman of Porto[^]*Made with Kineo/)
}
function checkMotion(text) {
  assert.match(text, /prefers-reduced-motion:reduce[^}]+animation:none/, 'reduced motion stops all effects')
  assert.match(text, /min-height:44px/)
}
function checkSignature(text) {
  assert.match(text, /\.home-plugin-flight #home-plugin-flight-title\{[^}]*font:400 12px\/1\.5 Arial[^}]*color:#f5e8d7/, 'cabin title must override the home theme and stay light on graphite')
}
const html = render()
checkPlacement(home)
checkCabin(html)
checkMotion(css)
checkSignature(css)
assert.match(source, /trackEvent\('home_chatgpt_plugin_clicked', \{ surface: 'home', destination: 'plugin_listing' \}\)/)
assert.match(source, /video.src = film.previewUrl/)
assert.doesNotMatch(source, /HOME_PLUGIN_FLIGHT_1112|Portal|Hologram|internal/i)
assert.throws(() => checkPlacement(home.replace('<HomeIdeaBox signedIn=', '<HomePluginEntry /><HomeIdeaBox signedIn=')), /stays after/)
assert.throws(() => checkCabin(html.replace('flight-window','other-stage')), /selected cabin/)
assert.throws(() => checkCabin(html.replace(film.posterUrl,'/other.webp')), /curated Porto film/)
assert.throws(() => checkCabin(render(source.replace('hidden={!playing} muted', 'src={film.previewUrl} muted'))), /before Play/)
assert.throws(() => checkMotion(css.replace('prefers-reduced-motion:reduce','prefers-reduced-motion:no-preference')), /stops all effects/)
assert.throws(() => checkSignature(css.replaceAll('#home-plugin-flight-title', '.intro h2')), /override the home theme/)
console.log('PASS · public cabin, placement, curated Porto film, listing, click-to-play, reduced motion and title contrast · 6/6 mutants')
