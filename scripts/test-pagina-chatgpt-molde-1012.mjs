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
assert.match(guideHtml, /<h1 id="chatgpt-plugin-title">Kineo AI in ChatGPT<\/h1>/)
assert.ok(guideHtml.includes(`href="${config.CHATGPT_SCRIPTS_LISTING_URL}"`))
assert.equal((guideHtml.match(/aria-label="Copy prompt:/g) ?? []).length, 3)
for (const {prompt} of config.CHATGPT_PLUGIN_PROMPTS) assert.ok(guideHtml.includes(prompt))
assert.match(guideHtml, /approve the script before saving it/i)
assert.match(guideHtml, /youtube-nocookie\.com\/embed\/sgI8QS0Oiec/)
assert.doesNotMatch(guideHtml, /render.*in ChatGPT|publish.*in ChatGPT|guaranteed|\$\d/i)
assert.match(html, /Custom Studio connection for workspaces/)
assert.match(html, /separate from the public Kineo AI plugin/)
for(const bit of before.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)) assert.ok(html.includes(bit[0]),bit[1].slice(0,100))
assert.equal(JSON.stringify(load(route).metadata), JSON.stringify(beforeLoad(route).metadata))
assert.doesNotMatch(off, /chatgpt-plugin-title/)
assert.match(off, /<h1[^>]*>You write the script with ChatGPT\./)
assert.match(source('app/sitemap.ts'), /r\.path === '\/chatgpt' \? new Date\('2026-12-10T22:05:00-03:00'\)/)
console.log('PASS official listing, three prompts, explicit approval, demo, retained paragraphs, canonical metadata, opt-out and lastmod')
