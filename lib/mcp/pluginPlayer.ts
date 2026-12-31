// MCP Apps resources are cacheable. Keep the HTML independent of the account,
// quote and film. Only the authenticated tool result supplies those via _meta.
// https://developers.openai.com/plugins/build/chatgpt-ui
import { inPluginFilm, pluginPath } from '@/lib/mcp/pluginFilma'

export const PLUGIN_PLAYER_URI = 'ui://kineo/film-2912.html'
export const PLUGIN_CONFIRM_URI = 'ui://kineo/confirm-2912.html'
const MIME = 'text/html;profile=mcp-app'
const LIBRARY = 'https://www.usekineo.com/library'
const bucket = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'https://cqqukkvjjrguayiyjvhh.supabase.co').replace(/\/+$/, '')
const origin = /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(bucket) ? bucket : ''
const renders = origin + '/storage/v1/object/public/renders/'

const resourceMeta = {
  ui: {
    domain: 'https://www.usekineo.com',
    prefersBorder: true,
    // Neither telemetry nor rendering requires an HTTP API in the iframe.
    csp: { connectDomains: [], resourceDomains: origin ? [origin] : [] },
  },
}

function toolMeta(resourceUri: string) {
  return {
    ui: { resourceUri, visibility: ['model', 'app'] },
    'openai/outputTemplate': resourceUri,
    'openai/widgetAccessible': true,
  }
}

export const PLUGIN_PLAYER_TOOL_META = toolMeta(PLUGIN_PLAYER_URI)
export const PLUGIN_CONFIRM_TOOL_META = toolMeta(PLUGIN_CONFIRM_URI)
export const PLUGIN_PLAYER_RESOURCE = { uri: PLUGIN_PLAYER_URI, name: 'Kineo film', mimeType: MIME, _meta: resourceMeta }
export const PLUGIN_CONFIRM_RESOURCE = { uri: PLUGIN_CONFIRM_URI, name: 'Review a Kineo film', mimeType: MIME, _meta: resourceMeta }

// lib/renderAssets.ts stores the MP4 at renders/<userId>/<renderId>.mp4.
// Match the literal path, without URL normalization, percent escapes or query.
// A temporary vendor URL must fall back to the authenticated library.
const renderPath = /^([A-Za-z0-9_-]{1,100})\/[A-Za-z0-9_-]{1,128}\.mp4$/
export function pluginVideoUrl(value: unknown, userId: string): string | null {
  if (!origin || typeof value !== 'string' || !value.startsWith(renders)) return null
  const path = renderPath.exec(value.slice(renders.length))
  return path && path[1] === userId ? value : null
}

export function pluginLibraryUrl(videoId: unknown): string {
  return typeof videoId === 'string' && /^[A-Za-z0-9_-]{1,100}$/.test(videoId) ? LIBRARY + '?v=' + videoId : LIBRARY
}

export function pluginPlayerMeta(data: Record<string, unknown>, userId: string, receipt?: string) {
  const video_url = pluginVideoUrl(data.video_url, userId)
  const { job_id } = data
  const video_id = typeof data.video_id === 'string' && /^[A-Za-z0-9_-]{1,100}$/.test(data.video_id) ? data.video_id : null
  const title = typeof data.title === 'string' ? data.title.slice(0, 120) : ''
  if (data.status !== 'completed' || !video_url || typeof job_id !== 'string' || !/^[A-Za-z0-9_-]{8,100}$/.test(job_id)) return {}
  return { kineoPlayer: { video_url, job_id, video_id, title, ...(receipt ? { receipt } : {}) } }
}

export function pluginPlayerContent() {
  return { uri: PLUGIN_PLAYER_URI, mimeType: MIME, _meta: resourceMeta, text: widget(false) }
}

export function pluginConfirmContent() {
  return { uri: PLUGIN_CONFIRM_URI, mimeType: MIME, _meta: resourceMeta, text: widget(true) }
}

// No remote scripts, app cookies, local storage or automatic playback. The
// confirmation card can show the finished film returned by a manual check.
function widget(canConfirm: boolean) {
  return String.raw`<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="media-src ${origin ? renders : "'none'"}; connect-src 'none'; frame-src 'none'; form-action 'none'; base-uri 'none'">
<title>${canConfirm ? 'Review a Kineo film' : 'Kineo film'}</title>
<style>
*{box-sizing:border-box}
[hidden]{display:none!important}
:root{color-scheme:light dark;font:15px/1.45 system-ui,sans-serif;color:CanvasText}
body{margin:0}
main{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;padding:16px;overflow-wrap:anywhere}
h1,p{margin:0}
h1{font-size:1.08rem;font-weight:625;letter-spacing:-.015em}
#detail,#note{font-size:14px;color:color-mix(in srgb,CanvasText 74%,Canvas)}
#quote,#full{border-inline-start:3px solid color-mix(in srgb,CanvasText 22%,Canvas);padding-inline-start:12px;white-space:pre-wrap;unicode-bidi:plaintext}
summary{cursor:pointer;font-weight:560}
#full{margin-top:8px}
#job,#reference{font:13px/1.5 ui-monospace,monospace;user-select:all}
#reference{color:color-mix(in srgb,CanvasText 72%,Canvas)}
video{display:block;width:100%;max-height:396px;min-height:160px;object-fit:contain;border-radius:12px;background:#101012}
footer{display:flex;gap:8px;flex-wrap:wrap}
footer:empty{display:none}
button,a{flex:1 0 auto;max-width:100%;font:inherit;font-size:14px;font-weight:560;text-align:center;text-decoration:none;background:Canvas;color:CanvasText;cursor:pointer;border:1px solid color-mix(in srgb,CanvasText 24%,Canvas);border-radius:24px;padding:10px 16px;min-height:44px}
footer>:first-child{color:Canvas;background:CanvasText}
:disabled{cursor:default;opacity:.6}
:focus-visible{outline:3px solid Highlight;outline-offset:2px}
@media(max-width:365px){main{padding:12px}button,a{width:100%}video{max-height:352px}}
</style></head>
<body><main>
<h1 id="heading" dir="auto">Checking your film…</h1>
<p id="detail" hidden></p>
<p id="quote" hidden dir="auto"></p>
<details hidden id="long"><summary id="summary"></summary><p id="full" dir="auto"></p></details>
<p id="reference" hidden></p>
<video id="film" controls playsinline preload="metadata" aria-label="Your film" hidden></video>
<p id="job" hidden></p>
<p id="note" role="status" aria-live="polite" hidden></p>
<footer></footer>
</main>
<script>
(() => {
  'use strict'
  const library = '${LIBRARY}'
  const prefix = '${origin ? renders : ''}'
  const byId = id => document.getElementById(id)
  const film = byId('film')
  const actions = document.querySelector('footer')
  const jobId = value => typeof value === 'string' && /^[A-Za-z0-9_-]{8,100}$/.test(value)
  const text = (id, value) => {
    const el = byId(id)
    el.hidden = !value
    el.textContent = value || ''
  }
  const note = value => text('note', value)
  const button = (label, run) => {
    const el = document.createElement('button')
    el.textContent = label
    el.addEventListener('click', event => {
      if (event.isTrusted && !el.disabled) run(el)
    })
    actions.append(el)
  }

  // MCP Apps bridge. Only the parent may initialize this frame. Pin its
  // origin after the handshake (opaque sandbox origins require "*").
  let parentOrigin = null, capabilities = {}, seq = 0
  const pending = new Map()
  function post(payload) {
    const target = parentOrigin && parentOrigin !== 'null' ? parentOrigin : '*'
    window.parent.postMessage({ jsonrpc: '2.0', ...payload }, target)
  }
  function request(method, params) {
    return new Promise((resolve, reject) => {
      const id = ++seq
      const timer = setTimeout(() => { pending.delete(id); reject() }, method === 'tools/call' ? (params.arguments?.confirmed === true ? 240000 : 60000) : 6000)
      pending.set(id, response => {
        clearTimeout(timer)
        if (response.error) reject()
        else resolve(response.result)
      })
      post({ id, method, params })
    })
  }
  function call(name, args) {
    if (capabilities.serverTools) return request('tools/call', { name, arguments: args })
    return window.openai.callTool(name, args)
  }
  function link(label, url) {
    const el = document.createElement('a')
    el.href = url
    el.target = '_blank'
    el.rel = 'noopener noreferrer'
    el.textContent = label
    el.addEventListener('click', async event => {
      if (!capabilities.openLinks && !window.openai?.openExternal) return
      event.preventDefault()
      try {
        if (capabilities.openLinks) {
          const result = await request('ui/open-link', { url })
          if (result?.isError) throw new Error()
        } else await window.openai.openExternal({ href: url, redirectUrl: false })
      } catch { note('Please use the link in the conversation.') }
    })
    actions.append(el)
  }
  const canCall = () => !!(capabilities.serverTools || window.openai?.callTool)
  let currentJob = '', submitted = false, received = false
  async function check(el) {
    el.disabled = true
    note('Checking your film…')
    try { show(await call('kineo_video_status', { job_id: currentJob })) }
    catch { el.disabled = false; note('Could not check this job. Try again in a minute.') }
  }
  ${canConfirm ? String.raw`function context(id) {
    if (!capabilities.updateModelContext) return
    request('ui/update-model-context', {
      content: [{ type: 'text', text: 'Kineo film job_id ' + id }]
    }).catch(() => {})
  }
  function review(q, fallback) {
    const args = q?.args
    const onSite = typeof fallback === 'string' && /^https:\/\/www\.usekineo\.com${pluginPath().replace(/\//g, '\\/')}\/confirm\?quote=[A-Za-z0-9_.~-]+$/.test(fallback)
    if (!args || typeof q.confirmation !== 'string' || !q.confirmation ||
        !Number.isInteger(q.duration_seconds) || q.duration_seconds <= 0 ||
        !Number.isInteger(q.credits) || q.credits < 0 || !(args.script || args.idea)) {
      if (!onSite) return false
      text('heading', 'Review your film on Kineo')
      link('Review in Kineo', fallback)
      return true
    }
    text('heading', 'Review your film')
    if (typeof q.reference === 'string' && /^[A-Za-z0-9_-]{8}$/.test(q.reference)) text('reference', 'Film ' + q.reference)
    const cost = q.credits + (q.credits === 1 ? ' credit' : ' credits')
    text('detail', [q.duration_seconds + ' seconds', cost, q.engine, args.aspect, args.language].filter(Boolean).join(' · '))
    const script = args.script || args.idea
    if (script.length > 350) {
      text('quote', args.title || script.slice(0, 120) + '…')
      text('summary', args.script ? 'Read full narration' : 'Read full idea')
      text('full', script)
      byId('long').hidden = false
    } else text('quote', [args.title, script].filter(Boolean).join('\n'))
    if (!canCall()) {
      if (onSite) link('Review in Kineo', fallback)
      else note('Use the confirmation link in the conversation.')
      return true
    }
    button('Create film · ' + cost, async () => {
      if (submitted) return
      submitted = true
      actions.replaceChildren()
      note('Sending your request…')
      try {
        const result = await call('kineo_create_video', { ...args, confirmation: q.confirmation, confirmed: true })
        show(result)
        if (currentJob) context(currentJob)
      } catch {
        note('Could not verify the result. Ask for the identical film again without confirmation to check for an existing job.')
        link('Open in Kineo', library)
      }
    })
    button('Cancel', () => {
      submitted = true
      actions.replaceChildren()
      text('heading', 'Request cancelled')
      note('No render was requested from this card.')
    })
    return true
  }` : ''}
  async function next(el) {
    const prompt = 'Draft the next episode of the Kineo film with job_id ' + currentJob + '. Show me the script, duration and credit cost before asking for my confirmation. Do not start rendering yet.'
    el.disabled = true
    try {
      if (capabilities.message) {
        const result = await request('ui/message', { role: 'user', content: [{ type: 'text', text: prompt }] })
        if (result?.isError) throw new Error()
      } else await window.openai.sendFollowUpMessage({ prompt })
    } catch { note('Ask for the next episode in the conversation.'); el.disabled = false }
  }
  function ready(data, player) {
    const id = data.video_id || player?.video_id
    const url = typeof data.library_url === 'string' && /^https:\/\/www\.usekineo\.com\/library\?v=[A-Za-z0-9_-]{1,100}$/.test(data.library_url) ? data.library_url : library
    link('Open in Kineo', typeof id === 'string' && /^[A-Za-z0-9_-]{1,100}$/.test(id) ? library + '?v=' + id : url)
    const src = player?.video_url
    if (!prefix || typeof src !== 'string' || !src.startsWith(prefix) ||
        !${renderPath}.test(src.slice(prefix.length)) || !jobId(player.job_id) || player.job_id !== currentJob) {
      text('heading', 'Your film is ready in Kineo')
      return
    }
    text('heading', player.title || 'Your film is ready')
    film.hidden = false
    film.addEventListener('error', () => {
      film.hidden = true
      note('Playback is unavailable here. Open your film in Kineo.')
    }, { once: true })
    // First actual playback only. Never infer a view from a status lookup,
    // metadata preload, a click, or a restored chat. Ignore the telemetry reply.
    film.addEventListener('playing', event => {
      if (!event.isTrusted || !capabilities.serverTools || typeof player.receipt !== 'string' || !player.receipt) return
      request('tools/call', {
        name: 'kineo_video_status',
        arguments: { job_id: player.job_id },
        _meta: { 'usekineo.com/played': player.receipt }
      }).catch(() => {})
    }, { once: true })
    film.src = src
    if (capabilities.message || window.openai?.sendFollowUpMessage) button('Make the next episode', next)
  }
  function show(result) {
    const data = result?.structuredContent || {}
    const meta = result?._meta || {}
    const id = data.job_id || meta.kineoPlayer?.job_id
    if (jobId(id)) currentJob = id
    actions.replaceChildren()
    byId('long').hidden = true
    for (const key of ['detail', 'quote', 'job', 'note', 'full', 'reference']) text(key, '')
    ${canConfirm && inPluginFilm() ? `if (data.status === 'opening_soon' || data.status === 'open_in_kineo') {
      const soon = data.status === 'opening_soon'
      text('heading', soon ? 'Filming inside ChatGPT is opening soon.' : 'Open this film in Kineo')
      const editor = 'https://www.usekineo.com/create/film'
      const href = typeof data.editor_url === 'string' && data.editor_url.startsWith(editor + '?') ? data.editor_url : editor
      const message = result.content?.[0]?.text?.split(href)[0].trim().replace(/:$/, '.')
      note(soon ? 'You can make the film on Kineo now.' : (message || '') + (href === editor ? ' Paste your text in the editor.' : ''))
      link('Open in Kineo', href)
      return
    }` : ''}
    if (result?.isError || data.error) {
      if (data.information_url === 'https://www.usekineo.com${pluginPath()}/credits') {
        text('heading', 'Not enough credits for this film')
        note('Nothing was charged.')
        link('Credit information', data.information_url)
        return
      }
      text('heading', 'Check the request in the conversation')
      note(typeof data.error === 'string' ? data.error : 'The request could not be completed.')
      if (!currentJob) return
      text('job', 'Job ' + currentJob)
      if (canCall()) button('Check status', check)
    } else if (typeof review === 'function' && !submitted && review(meta.kineoConfirm, data.confirm_url)) {
      return
    } else if (data.status === 'completed') {
      ready(data, meta.kineoPlayer)
      return
    } else if (data.status === 'failed' || data.status === 'refunded') {
      text('heading', 'Film unavailable')
      note(data.refund_pending ? 'Credit return pending.' :
        data.status === 'refunded' || data.refund_confirmed ? 'Credits returned.' : 'Check the details in the conversation.')
    } else if (currentJob) {
      text('heading', data.parked ? 'Film queued' : data.status === 'stalled' ? 'Film delayed' : 'Film in progress')
      text('job', 'Job ' + currentJob)
      const seconds = Number.isInteger(data.poll_after_seconds) ? data.poll_after_seconds : 60
      note('Check again in ' + seconds + ' seconds.')
      if (canCall()) button('Check status', check)
    } else {
      text('heading', 'See the details in the conversation')
    }
    link('Open in Kineo', library)
  }
  function receive(result) {
    if (received) return
    received = true
    show(result)
  }
  function theme(context) {
    const value = context?.theme
    if (value === 'light' || value === 'dark') document.documentElement.style.colorScheme = value
  }
  window.addEventListener('message', event => {
    const msg = event.data
    if (event.source !== window.parent || msg?.jsonrpc !== '2.0' || (parentOrigin !== null && event.origin !== parentOrigin)) return
    if (pending.has(msg.id) && !msg.method) {
      if (parentOrigin === null) parentOrigin = event.origin
      pending.get(msg.id)(msg)
      pending.delete(msg.id)
      return
    }
    if (parentOrigin === null) return
    if (msg.method === 'ui/notifications/tool-result') receive(msg.params)
    if (msg.method === 'ui/notifications/host-context-changed') theme(msg.params)
    if (msg.method === 'ui/resource-teardown') {
      film.pause()
      post({ id: msg.id, result: {} })
    }
  })
  function legacy() {
    const meta = window.openai?.toolResponseMetadata
    const result = meta?.call_tool_result || meta?.mcp_tool_result
    if (result) receive(result)
    else if (window.openai?.toolOutput) receive({ structuredContent: window.openai.toolOutput, _meta: meta })
  }
  request('ui/initialize', {
    protocolVersion: '2026-01-26',
    appInfo: { name: 'Kineo', version: '1.0.0' },
    appCapabilities: { availableDisplayModes: ['inline'] }
  }).then(result => {
    capabilities = result.hostCapabilities || {}
    theme(result.hostContext)
    post({ method: 'ui/notifications/initialized', params: {} })
    if (window.ResizeObserver) new ResizeObserver(() => {
      post({ method: 'ui/notifications/size-changed', params: { height: Math.ceil(document.body.getBoundingClientRect().height) } })
    }).observe(document.body)
  }).catch(() => {
    window.addEventListener('openai:set_globals', legacy)
    legacy()
    if (!received) text('heading', 'Use the link in the conversation')
  })
})()
</script></body></html>`
}
