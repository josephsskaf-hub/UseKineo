import assert from 'node:assert/strict'
import { runInNewContext } from 'node:vm'

// Run the actual HTML shipped by resources/read. A fake parent supplies the
// RPC responses manually. No browser, storage, network, credentials or timers.
const flush = () => new Promise(resolve => setImmediate(resolve))
const bridgeOrigin = 'https://bridge.example.test'
const capabilities = { serverTools: {}, openLinks: {}, message: { text: {} }, updateModelContext: { text: {} } }

function element() {
  const handlers = new Map()
  return {
    textContent: '', style: {}, children: [],
    set innerHTML(_) { assert.fail('The widget must not use tool data as HTML') },
    append(child) { this.children.push(child) },
    replaceChildren(...children) { this.children = children },
    addEventListener(type, callback, opts) { handlers.set(type, { callback, once: opts?.once }) },
    emit(type, event) {
      const h = handlers.get(type)
      if (h?.once) handlers.delete(type)
      h?.callback(event)
    },
  }
}

async function frame(resource, caps = capabilities) {
  const html = resource.text
  const script = html.match(/<script>([\s\S]+?)<\/script>/)?.[1]
  assert.ok(script, 'missing MCP Apps bridge script')
  const nodes = Object.fromEntries(Array.from(html.matchAll(/ id="([\w-]+)"/g), m => [m[1], element()]))
  const footer = element()
  const document = {
    getElementById: id => nodes[id],
    querySelector: selector => selector === 'footer' ? footer : null,
    createElement: element, documentElement: element(),
  }
  const posted = []
  const window = element()
  window.parent = {
    postMessage(payload, origin) {
      assert.equal(origin, posted.length === 0 ? '*' : bridgeOrigin)
      posted.push(JSON.parse(JSON.stringify(payload)))
    },
  }
  const send = (message, overrides) => window.emit('message', {
    data: { jsonrpc: '2.0', ...message }, source: window.parent, origin: bridgeOrigin, ...overrides,
  })
  async function reply(id, result) {
    send({ id, result })
    await flush()
  }
  runInNewContext(script, { document, window, setTimeout: () => 1, clearTimeout() {} }, { timeout: 2000 })
  assert.equal(posted[0]?.method, 'ui/initialize')
  await reply(posted[0].id, { hostCapabilities: caps, hostContext: { theme: 'dark' } })
  assert.equal(posted[1]?.method, 'ui/notifications/initialized')
  return {
    nodes, posted, reply,
    result: (params, overrides) => send({ method: 'ui/notifications/tool-result', params }, overrides),
    actions: () => footer.children,
    labels: () => footer.children.map(child => child.textContent),
    calls: () => posted.filter(p => p.method === 'tools/call'),
  }
}

export async function testPluginPlayer(player, path = '/api/mcp/chatgpt') {
  const review = player.pluginConfirmContent()
  const film = player.pluginPlayerContent()
  const [origin] = film._meta.ui.csp.resourceDomains
  assert.match(origin, /^https:\/\/[a-z0-9-]+\.supabase\.co$/)
  for (const [resource, tool] of [[review, player.PLUGIN_CONFIRM_TOOL_META], [film, player.PLUGIN_PLAYER_TOOL_META]]) {
    assert.equal(resource.mimeType, 'text/html;profile=mcp-app')
    assert.equal(resource.uri, tool.ui.resourceUri)
    assert.equal(resource._meta.ui.domain, 'https://www.usekineo.com')
    assert.deepEqual(JSON.parse(JSON.stringify(resource._meta.ui.csp)), { resourceDomains: [origin], connectDomains: [] })
    assert.doesNotMatch(resource.text, /<iframe|<script[^>]+src|<video[^>]*autoplay|localStorage|\bfetch\(/i)
  }
  assert.doesNotMatch(film.text, /kineo_create_video/)
  const args = { script: 'A night train. <b>Not HTML</b>', duration: 15, engine: 'seedance', language: 'en', aspect: '9:16' }
  const q = { args, duration_seconds: 15, engine: 'Standard', credits: 10, reference: 'aa11bb22', confirmation: 'private-receipt' }
  const confirm_url = 'https://www.usekineo.com' + path + '/confirm?quote=demo.ab12'
  const quote = { structuredContent: { status: 'confirmation_required', confirm_url }, _meta: { kineoConfirm: q } }
  const click = (el, isTrusted = true) => el.emit('click', { isTrusted, preventDefault() {} })
  if (path.endsWith('/film')) {
    const editor = await frame(review)
    const editor_url = 'https://www.usekineo.com/create/film?ideia=Blue+bicycle'
    editor.result({ structuredContent: { status: 'opening_soon', editor_url } })
    assert.equal(editor.nodes.heading.textContent, 'Filming inside ChatGPT is opening soon.')
    assert.equal(editor.nodes.note.textContent, 'You can make the film on Kineo now.')
    assert.deepEqual(editor.labels(), ['Open in Kineo'])
    assert.equal(editor.actions()[0].href, editor_url)
    assert.equal(editor.calls().length, 0)
    const long = await frame(review)
    const base = editor_url.split('?')[0]
    long.result({ structuredContent: { status: 'open_in_kineo', editor_url: base },
      content: [{ text: 'Credits were returned. Open the idea in Kineo: ' + base + ' Paste your text in the editor.' }] })
    assert.equal(long.nodes.note.textContent, 'Credits were returned. Open the idea in Kineo. Paste your text in the editor.')
    assert.deepEqual(long.labels(), ['Open in Kineo'])
    assert.equal(long.actions()[0].href, base)
    assert.equal(long.calls().length, 0)
  }
  const cancelled = await frame(review)
  cancelled.result(quote)
  const [stale, cancel] = cancelled.actions()
  click(cancel)
  click(stale)
  assert.equal(cancelled.calls().length, 0, 'cancelled requests do not reach the renderer')

  const card = await frame(review)
  card.result(quote, { source: {} })
  card.result(quote, { origin: 'https://other.example.test' })
  assert.equal(card.actions().length, 0, 'ignore events outside the initialized parent')
  card.result(quote)
  assert.match(card.nodes.detail.textContent, /15 seconds · 10 credits/)
  assert.equal(card.nodes.reference.textContent, 'Film aa11bb22')
  assert.equal(card.nodes.quote.textContent, args.script)
  assert.ok(!Object.values(card.nodes).some(node => node.textContent.includes(q.confirmation)))
  assert.deepEqual(card.labels(), ['Create film · 10 credits', 'Cancel'])
  const [confirm] = card.actions()
  click(confirm, false)
  assert.equal(card.calls().length, 0, 'the quote and a synthetic click spend nothing')
  click(confirm)
  click(confirm)
  assert.equal(card.calls().length, 1, 'ignore a double click')
  assert.deepEqual(card.calls()[0].params, {
    name: 'kineo_create_video', arguments: { ...args, confirmation: q.confirmation, confirmed: true },
  })
  const job_id = 'demo-job-2912'
  await card.reply(card.calls()[0].id, { structuredContent: { job_id, status: 'processing' } })
  const context = card.posted.find(p => p.method === 'ui/update-model-context')
  assert.ok(context?.params.content[0].text.includes(job_id))
  assert.ok(!JSON.stringify(context).includes(q.confirmation))
  assert.equal(card.calls().length, 1, 'no automatic render or status loop')
  click(card.actions()[0])
  assert.deepEqual(card.calls()[1].params, { name: 'kineo_video_status', arguments: { job_id } })

  const owner = 'account-2912'
  const video_id = 'video-2912'
  const video_url = origin + '/storage/v1/object/public/renders/' + owner + '/film.mp4'
  const data = { status: 'completed', video_url, job_id, video_id, title: 'The night train' }
  const _meta = player.pluginPlayerMeta(data, owner, 'played-receipt')
  const ready = { structuredContent: { status: 'completed', job_id, library_url: player.pluginLibraryUrl(video_id) }, _meta }
  assert.equal(player.pluginVideoUrl(video_url, 'other-owner'), null)
  assert.ok(!player.pluginPlayerMeta({ ...data, status: 'processing' }, owner).kineoPlayer)
  for (const url of [video_url + '?x', video_url + '#bad', video_url.replace(owner, owner + '/..'), video_url.replace(origin, origin + '.invalid')]) {
    assert.equal(player.pluginVideoUrl(url, owner), null)
  }
  await card.reply(card.calls()[1].id, ready)
  assert.equal(card.nodes.film.src, video_url)
  assert.equal(card.calls().length, 2)

  const viewer = await frame(film)
  viewer.result(ready)
  assert.equal(viewer.nodes.film.src, video_url)
  assert.equal(viewer.actions()[0].href, 'https://www.usekineo.com/library?v=' + video_id)
  assert.deepEqual(viewer.labels(), ['Open in Kineo', 'Make the next episode'])
  viewer.nodes.film.emit('loadedmetadata', { isTrusted: true })
  viewer.nodes.film.emit('play', { isTrusted: true })
  assert.equal(viewer.calls().length, 0, 'preloading and play requests are not views')
  viewer.nodes.film.emit('playing', { isTrusted: true })
  viewer.nodes.film.emit('playing', { isTrusted: true })
  assert.equal(viewer.calls().length, 1)
  assert.deepEqual(viewer.calls()[0].params, {
    name: 'kineo_video_status', arguments: { job_id }, _meta: { 'usekineo.com/played': 'played-receipt' },
  })
  await viewer.reply(viewer.calls()[0].id, ready)
  assert.equal(viewer.calls().length, 1, 'telemetry replies never reload the player')
  click(viewer.actions()[1])
  assert.match(viewer.posted.find(m => m.method === 'ui/message').params.content[0].text, /confirmation/)
  assert.equal(viewer.calls().length, 1, 'the next episode only asks for a draft')
  viewer.nodes.film.emit('error', {})
  assert.equal(viewer.nodes.film.hidden, true)
  assert.match(viewer.nodes.note.textContent, /Open your film in Kineo/)

  const unsafe = await frame(film)
  unsafe.result({ ...ready, _meta: { kineoPlayer: { ..._meta.kineoPlayer, video_url: 'https://bad.invalid/film.mp4' } } })
  assert.equal(unsafe.nodes.film.src, undefined)
  assert.deepEqual(unsafe.labels(), ['Open in Kineo'])
  const fallback = await frame(review, {})
  fallback.result(quote)
  assert.equal(fallback.actions()[0].href, confirm_url)
  assert.equal(fallback.calls().length, 0)
  const noMetadata = await frame(review)
  noMetadata.result({ structuredContent: quote.structuredContent })
  assert.deepEqual(noMetadata.labels(), ['Review in Kineo'])
  assert.equal(noMetadata.actions()[0].href, confirm_url)
  const badLink = await frame(review, {})
  badLink.result({ ...quote, structuredContent: { confirm_url: confirm_url.replace('.com/', '.com.invalid/') } })
  assert.equal(badLink.actions().length, 0)
  const insufficient = await frame(review)
  insufficient.result({ isError: true, structuredContent: { error: 'Insufficient', information_url: 'https://www.usekineo.com' + path + '/credits' } })
  assert.deepEqual(insufficient.labels(), ['Credit information'])
  assert.equal(insufficient.actions()[0].href, 'https://www.usekineo.com' + path + '/credits')
}
