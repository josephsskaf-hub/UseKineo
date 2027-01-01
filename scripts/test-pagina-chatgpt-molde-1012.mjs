import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { renderToString } from 'react-dom/server'
import { offlineModules, React, source } from './gpt24h-offline-support.mjs'

const route = 'app/chatgpt/page.tsx'
const guide = 'lib/mcp/chatgptInstallGuide0612.ts'
const baseline = '7cd89f5879dbdc302f0093e1180516dba8f5cb20'
const envKey = 'NEXT_PUBLIC_KINEO_CHATGPT_INSTALL_GUIDE_0612'
const oldPage = execFileSync('git', ['show', baseline + ':' + route], { encoding: 'utf8' })
const stub = { __esModule: true, default: () => null }
const mocks = Object.fromEntries(['Footer','homeZero/TopoZero','SiteSettingsMenu','NavUgcAdsLink','home/HomeThreeCards','seo/BuyerRelatedLinks'].map(name => ['components/'+name+'.tsx',stub]))
mocks['components/InterfaceLanguage.tsx'] = {UiLabel: ({children}) => children}
mocks['lib/analytics.ts'] = { trackEvent() {}, trackClosedEvent() {} }
mocks['app/claude-connector/ConnectPanel.tsx'] = { ChatgptConnectSteps: () => React.createElement('div', {'data-studio-connect':true}) }
const handoff = source('lib/gptHandoff.ts')
const crypto = "import { createHash } from 'node:crypto'"
assert.ok(handoff.includes(crypto))
const common = {'lib/gptHandoff.ts':handoff.replace(crypto,"const createHash = () => { throw Error('unexpected hash') }")}

export function renderPluginPage(state = 'default') {
  const globals = { process: { env: {NODE_ENV:'production',...(state==='off' ? {[envKey]:'false'} : {})} } }
  const load=offlineModules({mocks,globals,replacements:{...common,...(state==='baseline'?{[route]:oldPage}:{})}})
  return {html:renderToString(React.createElement(load(route).default)),load}
}

const {html: before, load: beforeLoad} = renderPluginPage('baseline')
const {html, load} = renderPluginPage()
const {html: off} = renderPluginPage('off')
const config = load(guide)
const guideHtml = html.match(/<section class="kcg"[\s\S]+?<\/section>/)?.[0] ?? ''
assert.match(guideHtml, /<h1 id="chatgpt-plugin-title">AI Video Generator by Kineo<\/h1>/)
assert.ok(guideHtml.includes(`href="${config.CHATGPT_SCRIPTS_LISTING_URL}"`))
assert.equal((guideHtml.match(/aria-label="Copy prompt:/g) ?? []).length, 3)
for (const {prompt} of config.CHATGPT_PLUGIN_PROMPTS) assert.ok(guideHtml.includes(prompt))
assert.match(guideHtml, /No credits are spent until you confirm/)
assert.doesNotMatch(guideHtml, /youtube|<iframe|publish.*in ChatGPT|guaranteed|\$\d/i)
assert.ok(guideHtml.indexOf('Get Kineo in ChatGPT') < guideHtml.indexOf('Paste my script'))
assert.match(html, /Kineo Studio connector with OAuth/)
for (const bit of before.matchAll(/<(textarea|select|option|input)\b[^>]*>/g)) assert.ok(html.includes(bit[0]), bit[0])
assert.equal(load(route).metadata.alternates.canonical, beforeLoad(route).metadata.alternates.canonical)
assert.doesNotMatch(off, /chatgpt-plugin-title/)
assert.match(off, /<h1[^>]*>You write the script with ChatGPT\./)
assert.match(source('app/sitemap.ts'), /'\/chatgpt'[^\n]+includes\(r.path\)\s*\? new Date\('2027-01-01'\)/)
console.log('PASS listing, prompts, confirmation, paste fields, canonical, opt-out and lastmod')
