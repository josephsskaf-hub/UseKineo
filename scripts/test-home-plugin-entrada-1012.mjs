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
const { CHATGPT_SCRIPTS_LISTING_URL } = createOfflineLoader()('lib/mcp/chatgptInstallGuide0612.ts')
const mocks = {
  'react': React,
  'react/jsx-runtime': jsx,
  'next/link': { __esModule: true, default: link },
  '@/components/InterfaceLanguage': { UiLabel: ({ children }) => children },
  '@/components/KineoBolt': { KineoBrandIcon: () => null },
  '@/lib/analytics': { trackEvent: () => undefined },
  '@/lib/mcp/chatgptInstallGuide0612': { CHATGPT_SCRIPTS_LISTING_URL },
  './home-plugin-entry.css': {},
}
const exports = {}
runInNewContext(ts.transpileModule(source, { fileName: file, compilerOptions: {
  module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true,
} }).outputText, { exports, URLSearchParams, require(name) { assert.ok(Object.hasOwn(mocks, name), name); return mocks[name] } })
const { default: HomePluginEntry, HOME_PLUGIN_PROMPTS } = exports
const html = renderToStaticMarkup(React.createElement(HomePluginEntry))

function checkPlacement(text) {
  const hero = text.indexOf('<HomeIdeaBox signedIn=')
  const plugin = text.indexOf('<HomePluginEntry />')
  assert.ok(hero !== -1 && plugin > hero, 'Plugin entry stays after the film box')
}

checkPlacement(home)
assert.throws(() => checkPlacement(home.replace('<HomeIdeaBox signedIn=', '<HomePluginEntry /><HomeIdeaBox signedIn=')), /stays after/)
assert.equal(html.split(`href="${CHATGPT_SCRIPTS_LISTING_URL}"`).length, 2)
assert.match(html, /href="\/chatgpt"/)
assert.match(html, /href="\/claude-connector"/)
assert.equal((html.match(/<button type="button"/g) ?? []).length, 3)
for (const prompt of HOME_PLUGIN_PROMPTS) assert.ok(html.includes(prompt))
assert.match(source, /trackEvent\('home_chatgpt_plugin_clicked', \{ surface: 'home', destination: 'plugin_listing' \}\)/)
assert.match(html, /New in ChatGPT · v1\.2/)
function checkExample(markup) {
  const card = markup.match(/class="home-plugin-conversation"[^]*$/)?.[0]
  assert.match(card ?? '', /Example in ChatGPT[^]*Kineo AI[^]*The sea stood still[^]*≈30 s/)
  assert.doesNotMatch(card, /<img\b|<iframe\b/)
  const link = card.match(/href="([^"]+)"[^>]*>Open in Kineo Studio/)?.[1]
  const url = new URL((link ?? '').replaceAll('&amp;', '&'), 'https://kineo.example')
  assert.equal(url.pathname, '/create/film', 'example opens Film')
  assert.equal(url.searchParams.get('script_mode'), 'verbatim')
  const script = url.searchParams.get('ideia')?.split('\n\n') ?? []
  assert.equal(script.length, 3)
  for (const line of script) assert.ok(card.includes(line), 'editor receives the line shown in the card')
}
function checkCopy(text) {
  assert.match(text, /navigator\.clipboard\.writeText\(prompt\)/)
  assert.match(text, /setTimeout\(\(\) => setStatus\(null\), 2000\)/, 'copy feedback lasts two seconds')
  assert.match(text, /clearTimeout\(timer\)/)
}
checkExample(html)
checkCopy(source)
assert.match(css, /\.home-plugin-prompts button \{[^}]*min-height: 44px;[^}]*text-decoration: none;/)
assert.match(css, /@media \(max-width: 760px\) \{[^]*?\.home-plugin-panel \{ grid-template-columns: minmax\(0, 1fr\);/)
assert.throws(() => checkExample(html.replace('/create/film?', '/pricing?')), /example opens Film/)
assert.throws(() => checkCopy(source.replace('null), 2000', 'null), 8000')), /copy feedback lasts two seconds/)
console.log('PASS · bloco ChatGPT, três chips, demo com roteiro no Film e 3/3 mutantes')
