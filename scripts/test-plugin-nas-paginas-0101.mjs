import assert from 'node:assert/strict'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { loader } from '../docs/recreate-0911/test-recreate.cjs'

const empty = { __esModule: true, default: () => null }
const forTab = tab => loader({
  react: { ...React, useState: v => [v === 'claude' ? tab : typeof v === 'function' ? v() : v, () => {}] },
  'next/link': { __esModule: true, default: ({ prefetch, ...p }) => React.createElement('a', p) },
  'next/navigation': { usePathname: () => '/', useSearchParams: () => new URLSearchParams(), useRouter: () => ({}) },
  '@/lib/analytics': { trackEvent() {} },
  '@/components/Footer': empty,
  '@/components/conector/Topo': empty,
  '@/components/seo/PaginaClara': { PaginaClaraTopo: () => null, PaginaClaraCards: () => null },
  '@/components/seo/HouseVideoSchema': empty,
})
const load = forTab('chatgpt')
const render = component => renderToStaticMarkup(React.createElement(component))
const listing = 'https://chatgpt.com/plugins/plugin_asdk_app_6aecf36fb8148191a9588909d082662b'
const name = 'AI Video Generator by Kineo'
const pages = ['chatgpt', 'kineo-in-claude', 'claude-connector', 'how-to-make-ai-videos-in-claude', 'chatgpt-to-youtube-shorts', 'facts']
const guide = load('lib/mcp/chatgptInstallGuide0612')
const old = /Developer mode|write actions|Business, Enterprise or Edu|Kineo AI\b(?! (Video Index|Shorts))|prepares the script|Script ready · Open in Kineo|does not play inside the chat|need the film to play inside the chat|start the film in Kineo|Add custom MCP server|sgI8QS0Oiec/i
function check(route, html) {
  assert.ok(!old.test(html), route + ' ' + html.match(old)?.[0])
  assert.ok(html.includes(route === 'llms.txt' ? `](${listing})` : `href="${listing}"`), route + ' listing')
  if (route === 'home') return assert.ok(html.includes('confirm and watch in ChatGPT'))
  assert.ok(html.includes(name), route + ' name')
  if (['chatgpt', 'kineo-in-claude', 'claude-connector', 'llms.txt'].includes(route)) {
    assert.ok(/Install plugin[^]*15, 30, 35 or 60 seconds[^]*Review the script, length and credits[^]*Create film[^]*Kineo Library/.test(html), route + ' steps')
    assert.ok(html.includes(guide.CHATGPT_STUDIO_ACCESS_EN), route + ' access')
  }
  if (route === 'kineo-in-claude') assert.ok(!/connector URL|api\/mcp\/studio|npx skills add|Using Kineo Studio|90 s|90 seconds/.test(html))
  if (route === 'chatgpt') {
    assert.ok(/Get Kineo in ChatGPT[^]*Paste my script[^]*id="chatgpt-paste-script"/.test(html))
    for (const { prompt } of guide.CHATGPT_PLUGIN_PROMPTS) assert.ok(html.includes(prompt))
  }
}
assert.deepEqual(guide.CHATGPT_FILM_SECONDS, [15, 30, 35, 60])
assert.equal(guide.CHATGPT_STUDIO_STEPS_EN.length, 3)
assert.deepEqual(guide.CHATGPT_PLUGIN_PROMPTS.map(p => p.prompt), [
  'Make a 15-second vertical film about a paper boat in a rainstorm. Show me the review first.',
  'What lengths and frame shapes can I use for a narration?',
  'Show my three most recent Kineo films.',
])
const claude = render(forTab('claude')('app/kineo-in-claude/page').default)
assert.ok(claude.includes('npx skills add josephsskaf-hub/kineo-skills') && claude.includes('https://github.com/josephsskaf-hub/kineo-skills'))
for (const route of pages) {
  const html = render(load('app/' + route + '/page').default)
  check(route, html)
  assert.throws(() => check(route, html + 'Developer mode'), /Developer mode/)
  if (route === 'kineo-in-claude') assert.throws(() => check(route, html + '90 seconds'), assert.AssertionError)
  if (route === 'chatgpt') for (const word of [listing, name, 'Install plugin', 'Create film']) {
    assert.throws(() => check(route, html.replaceAll(word, '')), assert.AssertionError)
  }
}
check('home', render(load('components/home/HomePluginEntry').HomePluginOpening))
check('llms.txt', await load('app/llms.txt/route').GET().text())
const map = load('app/sitemap').default()
for (const route of ['', ...pages]) {
  const entry = map.find(row => row.url === 'https://www.usekineo.com/' + route || (!route && row.url === 'https://www.usekineo.com'))
  assert.ok(new Date(entry?.lastModified) >= new Date('2027-01-01'), route + ' lastmod')
}
console.log('PASS plugin pages, listing, steps, paste, sitemap and counterexamples')
