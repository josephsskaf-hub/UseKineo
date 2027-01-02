// Offline component tests. Hooks, browser storage, router and analytics are in memory.
import assert from 'node:assert/strict'
import React from 'react'
import { abrir } from './test-support/tela-viva-2312.mjs'

const { menuLanguages, INTERFACE_LANGUAGE_KEY } = abrir().m('lib/ui/interfaceLanguage')
const session = 'sb-example-auth-token.0=fixture'
const verifier = 'sb-example-auth-token-code-verifier=fixture'
const byTag = tag => (_, type) => type === tag
const en = 'This page couldn’t load.'
for (const global of [false, true]) {
  const titles = new Set()
  for (const { code } of [...menuLanguages(), { code: 'pt' }, { code: 'unknown' }]) {
    for (const account of [true, false]) {
      const tab = abrir({ conta: () => account ? 'actor' : null, local: new Map([[INTERFACE_LANGUAGE_KEY, code]]) })
      const language = tab.m('lib/ui/interfaceLanguage').preferredInterface(code)
      if (!global) tab.m('components/InterfaceLanguage').useInterfaceLanguage = () => language
      document.cookie = global && account ? session : verifier
      let clicks = 0, observed = 0
      const crashes = []
      tab.m('lib/quebra2912').contarQuebra2912 = (key, error) => crashes.push([key, error])
      tab.m('lib/alarmeTelasAntigas2912').observarTelasAntigas = () => { observed++ }
      const View = tab.m(global ? 'app/global-error' : 'app/error').default
      const error = Object.assign(new Error('private text'), { digest: '2345' })
      const logError = console.error
      try {
        console.error = () => {}
        await tab.montar(React.createElement(View, { error, reset: () => clicks++ }))
      } finally { console.error = logError }
      const main = tab.um(byTag('main'), 'recovery')
      assert.equal(main.props.lang, language)
      assert.equal(main.props.dir, language === 'he' ? 'rtl' : 'ltr')
      if (global) assert.equal(tab.um(byTag('html'), 'document').props.lang, language)
      assert.doesNotMatch(tab.texto(main), /private text|Cut!|#2997ff/)
      assert.match(tab.texto(main), /2345/)
      const title = tab.texto(tab.um(byTag('h1'), 'title'))
      titles.add(title)
      if (language === 'en') {
        assert.equal(title, en)
        assert.equal(tab.texto(tab.um(byTag('p'), 'safe')), 'Your film and credits are safe.')
      }
      assert.equal(tab.um(byTag('a'), 'exit').props.href, account ? '/library' : '/create/film')
      await tab.clicar(byTag('button'), 'reset')
      assert.equal(clicks, 1)
      assert.equal(observed, Number(global))
      assert.deepEqual(crashes, [[global ? 'geral' : 'pagina', error]])
      await tab.desmontar()
    }
  }
  assert.equal(titles.size, menuLanguages().length)
}

// A broken layout must not require a working storage API, cookie access or a provider.
{
  const tab = abrir()
  Object.defineProperty(document, 'cookie', { get() { throw new Error('blocked') } })
  localStorage.getItem = () => { throw new Error('blocked') }
  await tab.montar(React.createElement(tab.m('app/global-error').default, { error: new Error(), reset() {} }))
  assert.equal(tab.texto(tab.um(byTag('h1'), 'fallback')), en)
  assert.equal(tab.um(byTag('a'), 'exit').props.href, '/create/film')
  assert.equal(tab.achar(byTag('small')).length, 0)
  await tab.desmontar()
}

for (const caminho of ['/generate', '/studio/create', '/ads', '/ads/v2', '/account']) {
  const tab = abrir({ caminho })
  let reads = 0
  globalThis.fetch = async () => { reads++; return { ok: false } }
  await tab.montar(React.createElement(tab.m('components/ActiveRenderPill').default))
  assert.equal(reads, 0, caminho)
  assert.equal(tab.achar(p => p.role === 'status').length, 0)
  assert.deepEqual(tab.log.events, [])
  await tab.desmontar()
}

const id = '22222222-2222-4333-8444-555555555555'
const completed = { state: 'completed', video_id: id, owner_id:'conta-de-teste', nao_visto:true, video_url:'https://local.invalid/a.mp4', completed_at:new Date().toISOString() }
const series = { ...completed, title: 'The last orbit' }
const live = { state: 'rendering', started_at: new Date().toISOString(), render_id: 'r1' }
for (const [probe, button, action, destination, queue] of [
  [live, /Open$/, 'resume', '/studio/create'],
  [completed, /Watch your film$/, 'watch'],
  [series, /Watch your film$/, 'watch'],
  [series, /^Next episode/, 'series', '/studio'],
  [series, /^Series$/, 'series', '/studio', true],
  [completed, /^Make it now/, 'queue', '/studio/create', true],
  [series, /^Make it now/, 'queue', '/studio/create', true],
  [series, /^×$/, 'dismiss'],
  [completed, /^×$/, 'dismiss'],
  [{ state: 'failed' }, /Try again$/, 'retry', '/studio/create'],
]) {
  const local = new Map()
  if (queue) local.set('kineo_proxima_ideia_v1', JSON.stringify({ seed: 'A second story', savedAt: Date.now() }))
  const tab = abrir({ caminho: '/viral-now', local, comoNoNavegador: true })
  tab.m('components/video/Entrega3112').useEntrega3112 = () => completed.owner_id
  tab.m('@/lib/analytics').trackClosedEvent = (name, meta) => tab.log.events.push([name,meta])
  const handlers = new Map()
  window.addEventListener = (key,cb) => handlers.set(key,cb)
  window.dispatchEvent = e => handlers.get(e.type)?.(e)
  const ready = probe.state === 'completed'
  const reads = []
  globalThis.fetch = async url => { reads.push(url); return { ok: true, json: async () => probe } }
  try {
    await tab.montar(React.createElement(tab.m('components/ActiveRenderPill').default))
    const notice = tab.um(p => p.role === 'status', 'film notice')
    assert.equal(notice.props['aria-live'], 'polite')
    assert.equal(notice.props['data-legacy-block'], undefined)
    if (ready) tab.um(p => p.className === 'waiting-film','único cartão')
    else assert.match(notice.props.className, /render-film/)
    await tab.clicar((p, type) => type === 'button' && button.test(tab.texto(p.children).trim()), String(button))
    assert.deepEqual(reads, ['/api/compose/active?nao_visto=1'])
    const { events, pushes } = tab.log
    assert.equal(events.filter(([e]) => e === (ready ? 'film_waiting_card_shown' : 'active_render_pill_shown')).length, 1)
    const event = action === 'series' ? 'series_continue_clicked' : action === 'queue' ? 'next_idea_started' : ready ? action === 'watch' ? 'film_waiting_card_opened' : 'film_waiting_card_closed' : 'active_render_pill_clicked'
    const hits = events.filter(([e]) => e === event)
    assert.equal(hits.length, 1)
    const meta = hits[0][1]
    assert.equal(meta.path ?? meta.onde, '/viral-now')
    if (action === 'series' || action === 'queue') {
      assert.equal(meta.source, 'render_pill')
      const url = new URL(pushes[0], 'https://example.invalid')
      assert.equal(url.pathname, destination)
      assert.equal(url.searchParams.get(action === 'series' ? 'continuation_source' : 'idea_source'), action === 'series' ? 'render_pill' : 'wait_queue_pill')
    } else {
      if (!ready) assert.equal(meta.action, action)
      if (action === 'watch') tab.um(p => p.className === 'film-ready-notice','player sem navegação')
      assert.deepEqual(pushes, destination ? [destination] : [])
      if (action === 'dismiss') assert.equal(tab.achar(p => p.role === 'status').length, 0)
    }
  } finally { await tab.desmontar() }
}
console.log('Recovery, languages, navigation, render actions and telemetry OK')
