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
const link = ({ children, ...props }) => React.createElement('a', props, children)
const { CHATGPT_SCRIPTS_LISTING_URL } = createOfflineLoader()('lib/mcp/chatgptInstallGuide0612.ts')
const mocks = {
  'react': React,
  'react/jsx-runtime': jsx,
  'next/link': { __esModule: true, default: link },
  '@/components/InterfaceLanguage': { UiLabel: ({ children }) => children },
  '@/lib/analytics': { trackEvent: () => undefined },
  '@/lib/mcp/chatgptInstallGuide0612': { CHATGPT_SCRIPTS_LISTING_URL },
  './home-plugin-entry.css': {},
}
const exports = {}
runInNewContext(ts.transpileModule(source, { fileName: file, compilerOptions: {
  module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true,
} }).outputText, { exports, require(name) { assert.ok(Object.hasOwn(mocks, name), name); return mocks[name] } })
const { default: HomePluginEntry, HOME_PLUGIN_PROMPTS } = exports
const html = renderToStaticMarkup(React.createElement(HomePluginEntry))

function checkPlacement(text) {
  const hero = text.indexOf('<HomeIdeaBox signedIn=')
  const plugin = text.indexOf('<HomePluginEntry />')
  assert.ok(hero !== -1 && plugin > hero, 'Plugin entry stays after the film box')
}

checkPlacement(home)
assert.throws(() => checkPlacement(home.replace('<HomeIdeaBox signedIn=', '<HomePluginEntry /><HomeIdeaBox signedIn=')), /stays after/)
assert.ok(html.includes(`href="${CHATGPT_SCRIPTS_LISTING_URL}"`))
assert.match(html, /href="\/chatgpt"/)
assert.match(html, /href="\/claude-connector"/)
assert.equal((html.match(/<button type="button"/g) ?? []).length, 3)
for (const prompt of HOME_PLUGIN_PROMPTS) assert.ok(html.includes(prompt))
assert.match(source, /trackEvent\('home_chatgpt_plugin_clicked', \{ surface: 'home', destination: 'plugin_listing' \}\)/)
console.log('PASS · entrada de roteiro na home, destinos e três prompts · 1/1 mutante')
