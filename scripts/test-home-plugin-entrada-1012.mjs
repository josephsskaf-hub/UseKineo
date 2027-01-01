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
const opening = readFileSync('components/siteNovo/SalviaOpening.tsx', 'utf8')
const heroCss = readFileSync('components/siteNovo/homeStyle.ts', 'utf8')
const load = createOfflineLoader()
const { CHATGPT_SCRIPTS_LISTING_URL } = load('lib/mcp/chatgptInstallGuide0612.ts')

function render(input = source) {
  const mocks = {
    react: React, 'react/jsx-runtime': jsx,
    '@/components/InterfaceLanguage': { UiLabel: ({ children }) => children },
    '@/lib/analytics': { trackEvent: () => {} },
    '@/lib/mcp/chatgptInstallGuide0612': { CHATGPT_SCRIPTS_LISTING_URL },
  }
  const exports = {}
  const code = ts.transpileModule(input, { fileName: file, compilerOptions: {
    module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true,
  }}).outputText
  runInNewContext(code,{exports,require(name) { assert.ok(Object.hasOwn(mocks,name),name); return mocks[name] }})
  return renderToStaticMarkup(React.createElement(exports.HomePluginOpening))
}
function checkPlacement(text) {
  const jsx = text.replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
  const stage = readFileSync('components/home/HomeTwoFormatShowcase.tsx', 'utf8')
  assert.equal(stage.split('<HomePluginOpening />').length, 2, 'one secondary link')
  assert.match(stage, /const ferramentas = <div className="ks-tools"><div className="ks-plugin"><HomePluginOpening \/>[^]*\{pagina\}\s*\{planos\}\s*<Sobre>[^]*\{ferramentas\}/, 'the secondary link follows the stage and the plans')
  assert.doesNotMatch(jsx, /<HomePluginEntry\b|home-plugin-flight/, 'the standalone Porto demo stays removed')
  assert.match(jsx, /\{editionHome && !useFilmCartoonShowcase && <HomeIdeaBox [^>]+\/>\}\s*\{useFilmCartoonShowcase \? <>\s*<HomeTwoFormatShowcase\b/, 'the showcase immediately follows the opening')
}
function checkHero(markup, placement, styles, component) {
  assert.equal(markup.split('href="' + CHATGPT_SCRIPTS_LISTING_URL + '"').length, 2)
  assert.match(markup, /Kineo inside ChatGPT[^]*Example in ChatGPT[^]*Make a 15-second film about a ship in a storm\.[^]*Review the script and credits, then confirm and watch in ChatGPT\.[^]*Get Kineo in ChatGPT/, 'example describes a film review')
  assert.doesNotMatch(markup, /Scene on screen|Film ready/i, 'the example makes no claim about the current frame or a completed render')
  assert.ok(placement.indexOf('<HomePluginOpening />') > placement.indexOf('data-home-idea-box'), 'hero action follows the film box')
  assert.doesNotMatch(placement, /<OpeningDetail/, 'no zoom overlays in the home')
  assert.match(styles, /\.edition-plugin-card\{[^}]*color:var\(--set-night-text\);background:color-mix\(in srgb,var\(--film-base\) 80%/, 'hero card remains legible over the film')
  assert.match(styles, /\.edition-plugin-link\{[^}]*min-height:44px[^}]*background:transparent/, 'hero link stays secondary with a touch target')
  assert.match(component, /trackEvent\('home_chatgpt_plugin_clicked', \{ surface: 'home', destination: 'plugin_listing', posicao: 'hero' \}\)/)
}
checkPlacement(home)
const hero = render()
checkHero(hero, opening, heroCss, source)
const { publicStatsBadgeLine } = load('lib/publicStats.ts')
const stats = { films: 700, films7d: 130, accounts: 500 }
assert.match(publicStatsBadgeLine(stats), /130 this week/)
assert.equal(publicStatsBadgeLine(stats, { hideWeekly: true }), '700 Shorts created · 500 accounts joined')
assert.doesNotMatch(source, /HOME_PLUGIN_FLIGHT_1112|Portal|Hologram|internal/i)
assert.throws(() => checkPlacement(home.replace('{useFilmCartoonShowcase ? <>', '<HomePluginEntry />{useFilmCartoonShowcase ? <>')), /standalone Porto demo stays removed/)
assert.throws(() => checkPlacement(home.replace('{useFilmCartoonShowcase ? <>', '<div style={{ height: 400 }} />{useFilmCartoonShowcase ? <>')), /immediately follows/)
assert.throws(() => checkHero(hero, opening, heroCss.replace('var(--film-base) 80%', 'var(--film-base) 20%'), source), /legible over the film/)
assert.throws(() => checkHero(hero, opening, heroCss, source.replace(", posicao: 'hero'", '')), /trackEvent/)
assert.throws(() => checkHero(hero, opening.replaceAll('<HomePluginOpening />', '<OpeningDetail />'), heroCss, source), /follows the film box/)
assert.throws(() => checkHero(hero.replace('Example in ChatGPT', 'Scene on screen'), opening, heroCss, source), /film review/)
assert.throws(() => checkHero(hero.replace('Review the script and credits', 'Script ready · Open in Kineo'), opening, heroCss, source), /film review/)
console.log('PASS · adjacent showcase, no standalone Porto demo, film review, hero placement, listing and attribution · 7/7 mutants')
