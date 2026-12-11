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
const link = ({ children, ...props }) => React.createElement('a', props, children)
const load = createOfflineLoader()
const { CHATGPT_SCRIPTS_LISTING_URL } = load('lib/mcp/chatgptInstallGuide0612.ts')
const { SHOWCASE_FILMS } = load('lib/home/twoDoorsShowcase.ts')
const { MWK_EXTRA_FILMS } = load('lib/ui/mwkExtraFilms.ts')
const mocks = {
  'react': React,
  'react/jsx-runtime': jsx,
  'next/link': { __esModule: true, default: link },
  '@/components/InterfaceLanguage': { UiLabel: ({ children }) => children },
  '@/components/KineoBolt': { KineoBrandIcon: () => null },
  '@/lib/analytics': { trackEvent: () => undefined },
  '@/lib/mcp/chatgptInstallGuide0612': { CHATGPT_SCRIPTS_LISTING_URL },
  '@/lib/home/twoDoorsShowcase': { SHOWCASE_FILMS },
  '@/lib/ui/mwkExtraFilms': { MWK_EXTRA_FILMS },
  '@/lib/home/homePluginFlightRelease1112': load('lib/home/homePluginFlightRelease1112.ts'),
  './HomePluginFlight': { HomePluginFlight: () => { throw new Error('The default home must keep the published block') } },
  './home-plugin-entry.css': {},
}
const exports = {}
runInNewContext(ts.transpileModule(source, { fileName: file, compilerOptions: {
  module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true,
} }).outputText, { exports, URLSearchParams, require(name) { assert.ok(Object.hasOwn(mocks, name), name); return mocks[name] } })
const { default: HomePluginEntry } = exports
const html = renderToStaticMarkup(React.createElement(HomePluginEntry))

function checkPlacement(text) {
  const hero = text.indexOf('<HomeIdeaBox signedIn=')
  const plugin = text.indexOf('<HomePluginEntry />')
  assert.ok(hero !== -1 && plugin > hero, 'Plugin entry stays after the film box')
}

checkPlacement(home)
assert.throws(() => checkPlacement(home.replace('<HomeIdeaBox signedIn=', '<HomePluginEntry /><HomeIdeaBox signedIn=')), /stays after/)
assert.equal(html.split(`href="${CHATGPT_SCRIPTS_LISTING_URL}"`).length, 2)
assert.match(source, /trackEvent\('home_chatgpt_plugin_clicked', \{ surface: 'home', destination: 'plugin_listing' \}\)/)
assert.match(html, /New · v1\.2/)
const porto = MWK_EXTRA_FILMS.find(film => film.id === 'b00c9ae8-0741-4726-aa44-763689a23c9f')
const story = SHOWCASE_FILMS.find(film => film.id === 'pescador')
function checkPair(markup) {
  assert.equal(porto.publicSource, 'founder_owned_engine_example')
  assert.ok(markup.includes(`src="${porto.previewUrl}"`), 'preview must be the curated Porto film')
  assert.ok(markup.includes(`poster="${porto.posterUrl}"`))
  assert.ok(markup.includes(story.poster))
  assert.match(markup, /<video[^>]*muted=""[^>]*loop=""[^>]*playsinline=""[^>]*preload="none"/i)
  assert.match(markup, /Made with Kineo/)
  const card = markup.match(/class="home-plugin-glass"[^]*$/)?.[0]
  assert.match(card ?? '', /Example conversation[^]*fisherman in Porto[^]*Kineo AI[^]*The fisherman of Porto/)
  const link = card.match(/href="([^"]+)"[^>]*>Open in Kineo Studio/)?.[1]
  const url = new URL((link ?? '').replaceAll('&amp;', '&'), 'https://kineo.example')
  assert.equal(url.pathname, '/create/film', 'example opens Film')
  assert.equal(url.searchParams.get('script_mode'), 'ai')
  assert.equal(url.searchParams.get('ideia'), story.idea, 'editor receives the curated Porto idea')
}
function checkMotion(text) {
  assert.match(text, /visible && \(manualPlay \?\? !preference\.matches\)/, 'no autoplay on reduced motion')
  assert.match(text, /else video\.pause\(\)/)
}
checkPair(html)
checkMotion(source)
assert.match(css, /@media \(max-width: 760px\) \{[^]*?grid-template: "title phone" auto "chat chat"/)
assert.throws(() => checkPair(html.replace(porto.previewUrl, '/unrelated.mp4')), /curated Porto film/)
assert.throws(() => checkPair(html.replace('/create/film?', '/pricing?')), /example opens Film/)
assert.throws(() => checkMotion(source.replace('!preference.matches', 'true')), /reduced motion/)
console.log('PASS · bloco ChatGPT, filme Porto da vitrine, ideia no Film e 4/4 mutantes')
