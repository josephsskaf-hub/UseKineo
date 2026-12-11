import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import React from 'react'
import * as jsx from 'react/jsx-runtime'
import { renderToStaticMarkup } from 'react-dom/server'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const load = createOfflineLoader()
const releaseFile = 'lib/home/homePluginFlightRelease1112.ts'
const flightFile = 'components/home/HomePluginFlight.tsx'
const currentFile = 'components/home/HomePluginEntry.tsx'
const { CHATGPT_SCRIPTS_LISTING_URL } = load('lib/mcp/chatgptInstallGuide0612.ts')
const { MWK_EXTRA_FILMS } = load('lib/ui/mwkExtraFilms.ts')
const { SHOWCASE_FILMS } = load('lib/home/twoDoorsShowcase.ts')
const film = MWK_EXTRA_FILMS.find(item => item.id === 'b00c9ae8-0741-4726-aa44-763689a23c9f')
const variants = { A: 'glass', B: 'orbit', C: 'plane' }
const mocks = {
  react: React, 'react/jsx-runtime': jsx,
  'next/link': { __esModule: true, default: ({ children, ...props }) => jsx.jsx('a', { ...props, children }) },
  '@/components/InterfaceLanguage': { UiLabel: ({ children }) => children },
  '@/components/KineoBolt': { KineoBrandIcon: () => null },
  '@/lib/analytics': { trackEvent: () => undefined },
  '@/lib/mcp/chatgptInstallGuide0612': { CHATGPT_SCRIPTS_LISTING_URL },
  '@/lib/home/twoDoorsShowcase': { SHOWCASE_FILMS },
  '@/lib/ui/mwkExtraFilms': { MWK_EXTRA_FILMS },
}

function component(file, modules, source = readFileSync(file, 'utf8')) {
  const exports = {}
  const output = ts.transpileModule(source, { fileName: file, compilerOptions: {
    jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.CommonJS, esModuleInterop: true,
  } }).outputText
  runInNewContext(output, { exports, URLSearchParams, require(name) {
    if (name.endsWith('.css')) return {}
    assert.ok(Object.hasOwn(modules, name), name)
    return modules[name]
  } })
  return exports
}

function html(direction, flightSource) {
  const flight = component(flightFile, mocks, flightSource)
  const entry = component(currentFile, {
    ...mocks, './HomePluginFlight': flight,
    '@/lib/home/homePluginFlightRelease1112': { HOME_PLUGIN_FLIGHT_1112: direction },
  })
  return renderToStaticMarkup(jsx.jsx(entry.default, {}))
}

function checkVariant(markup, direction) {
  assert.match(markup, new RegExp('class="flight-stage ' + direction + '"'))
  assert.match(markup, new RegExp('class="' + variants[direction] + '"'), 'selected direction renders its own stage')
  assert.equal(markup.split('href="' + CHATGPT_SCRIPTS_LISTING_URL + '"').length, 2)
  assert.ok(markup.includes(film.posterUrl), 'poster belongs to the curated film')
  assert.doesNotMatch(markup, /<video[^>]+(?:src=|autoplay)/i, 'no video request before deliberate play')
  assert.match(markup, /<video[^>]+muted=""[^>]+loop=""[^>]+playsinline=""/i)
  assert.match(markup, /Made with Kineo/)
}

const release = load(releaseFile).HOME_PLUGIN_FLIGHT_1112
assert.equal(release, null, 'home starts on its published design')
const legacy = html(release)
assert.match(legacy, /home-plugin-cinema/)
assert.doesNotMatch(legacy, /home-plugin-flight/)
for (const direction of Object.keys(variants)) checkVariant(html(direction), direction)
assert.match(html('C'), /Example prompt[^]*fisherman[^]*Kineo AI/)

const flight = readFileSync(flightFile, 'utf8')
const css = readFileSync('components/home/home-plugin-flight-1112.css', 'utf8')
function checkMotion(source) {
  assert.match(source, /prefers-reduced-motion:reduce[^}]+animation:none/, 'reduced motion stops every effect')
}
checkMotion(css)
assert.match(flight, /onClick=.*trackEvent\('home_chatgpt_plugin_clicked'/)
assert.throws(() => checkVariant(html('A', flight.replace('if (direction === \'A\')', 'if (direction === \'B\')')), 'A'), /own stage/)
assert.throws(() => checkVariant(html('A', flight.replace('hidden={!playing} muted', 'src={film.previewUrl} muted')), 'A'), /no video request/)
assert.throws(() => checkMotion(css.replace('prefers-reduced-motion:reduce', 'prefers-reduced-motion:no-preference')), /stops every effect/)
console.log('PASS · published fallback, independent A/B/C, Porto poster and deferred video · 3/3 mutants')
