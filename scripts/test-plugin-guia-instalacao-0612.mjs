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
    assert.match(off[surface], /Plus or higher/)
    // KINEO-PLUGIN-NO-DIRETORIO-0912 [dono 09/12 "A 1 + 2"]: com a chave OFF a listagem real do Kineo AI (no ar desde 07/12) pode
    // aparecer, mas só na frase honesta "escreve e salva o roteiro"; o guia do Studio (Business/Enterprise/Edu) segue atrás da chave.
    assert.ok(!off[surface].includes(scriptsListing) || off[surface].includes('Kineo AI is in the ChatGPT app directory</a>: it writes and saves a narration script you open in Kineo.'), surface)
    assert.doesNotMatch(on[surface], /Plus or higher|Plus ou superior|still in review|is in review/)
    assert.match(on[surface], /Business, Enterprise or Edu/)
    assert.match(on[surface], /An administrator or owner can manage access in workspace settings/)
    assert.match(on[surface], /select OAuth/)
    assert.ok(on[surface].includes(studioUrl), surface)
    assert.ok(on[surface].includes(`href="${scriptsListing}"`), surface)
  }
  // 23/12: a parte em português fica guardada e não vai para a página.
  assert.doesNotMatch(on.bilingual, /Em português|Enterprise ou Edu|permissão para/)
  assert.match(on.secondary, /href="\/chatgpt"/)
  assert.doesNotMatch(on.paste, /href="\/chatgpt"/)
  assert.equal(markup(true, 'claude').menu, markup(false, 'claude').menu)
  console.log('PASS: three entries and the English Studio section distinguish the public scripts listing from the OAuth film connector; Claude unaffected')
} finally {
  if (original === undefined) delete process.env[flag]
  else process.env[flag] = original
}
