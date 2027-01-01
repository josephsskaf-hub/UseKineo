import assert from 'node:assert/strict'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { loader } from '../docs/recreate-0911/test-recreate.cjs'

const flag = 'NEXT_PUBLIC_KINEO_CHATGPT_INSTALL_GUIDE_0612'
const scriptsListing = 'https://chatgpt.com/plugins/plugin_asdk_app_6aecf36fb8148191a9588909d082662b'
const studioUrl = 'https://www.usekineo.com/api/mcp/studio'

function markup(enabled, tab) {
  if (enabled) process.env[flag] = 'true'
  else process.env[flag] = 'false'
  const load = loader({
    react: { ...React, useState: value => [value === 'claude' ? tab : value, () => {}] },
    'next/link': { __esModule: true, default: props => React.createElement('a', props) },
    '@/lib/analytics': { trackEvent: () => {} },
  })
  const { default: MainGuide } = load('app/kineo-in-claude/GenerateInClaude')
  const { ChatgptConnectSteps } = load('app/claude-connector/ConnectPanel')
  const { default: StudioSection } = load('app/claude-connector/StudioSection')
  const render = (component, props) => renderToStaticMarkup(React.createElement(component, props))
  return {
    menu: render(MainGuide, { serverUrl: studioUrl, scriptsOnlyHref: '/claude-connector', cards: [], credits: [], tools: [] }),
    secondary: render(ChatgptConnectSteps),
    paste: render(ChatgptConnectSteps, { pasteNote: false }),
    bilingual: render(StudioSection),
  }
}

const original = process.env[flag]
try {
  const off = markup(false, 'chatgpt')
  const on = markup(true, 'chatgpt')
  for (const surface of Object.keys(off)) {
    assert.equal(on[surface], off[surface], surface)
    assert.doesNotMatch(on[surface], /Plus or higher|Developer mode|Business, Enterprise or Edu|Kineo AI\b/)
    assert.match(on[surface], /AI Video Generator by Kineo/)
    assert.match(on[surface], /Install plugin[^]*Review the script, length and credits[^]*Create film[^]*Kineo Library/)
    assert.match(on[surface], /ChatGPT plan and region/)
    assert.equal(on[surface].includes(studioUrl), surface === 'bilingual')
    assert.ok(on[surface].includes(`href="${scriptsListing}"`), surface)
  }
  // 23/12: a parte em português fica guardada e não vai para a página.
  assert.doesNotMatch(on.bilingual, /Em português|Enterprise ou Edu|permissão para/)
  assert.match(on.secondary, /href="\/chatgpt"/)
  assert.doesNotMatch(on.paste, /href="\/chatgpt"/)
  assert.equal(markup(true, 'claude').menu, markup(false, 'claude').menu)
  console.log('PASS: plugin steps, optional Studio connector and Claude tab')
} finally {
  if (original === undefined) delete process.env[flag]
  else process.env[flag] = original
}
