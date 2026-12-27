// Node 24 + Chrome do runner. Nenhum serviço da Kineo é necessário.
import { spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
const out = process.argv[2]
if (!out) throw Error('Indique a pasta para os PNG')
mkdirSync(out, { recursive: true })
const origin = 'http://127.0.0.1:3271', route = '/prova-redo-2712'
const clips = ['caneca', 'colar', 'manta'].map(n => readFileSync('public/ads-exemplos/' + n + '.mp4'))
const reports = []
async function capture(width, height, before, open) {
  const id = [width, before ? 'antes' : 'depois', open ? 'aberto' : 'fechado'].join('-')
  const log = { id, width, height, events: [], denied: 0, unexpectedPost: 0, filmGets: 0, ok: false }
  reports.push(log)
  const chrome = spawn('google-chrome', ['--headless=new', '--remote-debugging-pipe',
    '--user-data-dir=' + mkdtempSync(join(tmpdir(), 'redo-')), '--disable-background-networking',
    '--no-first-run', '--disable-sync', '--disable-extensions', '--disable-component-update',
    '--no-proxy-server', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1',
    '--mute-audio', '--lang=en-US', '--no-default-browser-check', 'about:blank'],
    { stdio: ['ignore','ignore','ignore','pipe','pipe'] })
  const pending = new Map()
  let seq = 0, buf = '', sessionId
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++seq
    const timeout = setTimeout(() => { pending.delete(id); reject(Error('Sem resposta ' + method)) }, 13000)
    pending.set(id, data => {
      clearTimeout(timeout)
      if (data.error) reject(Error(method + ' ' + data.error.message))
      else resolve(data.result)
    })
    chrome.stdio[3].write(JSON.stringify({ id, method, params, sessionId }) + '\0')
  })
  async function intercept({ requestId, request }) {
    const u = new URL(request.url)
    const fulfill = (data, type = 'application/json') => send('Fetch.fulfillRequest', {
      requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: type },
        { name: 'Cache-Control', value: 'no-store' }, { name: 'Access-Control-Allow-Origin', value: '*' }],
      body: (Buffer.isBuffer(data) ? data : Buffer.from(JSON.stringify(data))).toString('base64'),
    })
    const clip = /^\/redo-fixture-([012])\.mp4$/.exec(u.pathname)
    if (u.origin === 'https://127.0.0.1' && clip) return fulfill(clips[Number(clip[1])], 'video/mp4')
    if (u.origin !== origin) {
      log.denied++
      return send('Fetch.failRequest', { requestId, errorReason: 'BlockedByClient' })
    }
    if (u.pathname === '/api/free-redo/film' && request.method === 'GET' && u.searchParams.get('videoId')) {
      log.filmGets++
      const scenes = clips.map((_, index) => ({ index, number: index + 1, text: 'Scene ' + (index + 1),
        seconds: 5, clip_url: 'https://127.0.0.1/redo-fixture-' + index + '.mp4' }))
      return fulfill({ ok: true, estado: 'available', first_film: true, free_left: 2,
        ...(u.searchParams.has('lite') ? {} : { scenes }) })
    }
    if (u.pathname === '/api/events' && request.method === 'POST') {
      let data
      try { data = JSON.parse(request.postData || '{}') } catch {}
      if (data?.metadata?.surface === 'player_line' && ['scene_redo_offer_viewed','scene_redo_clicked'].includes(data.event_name))
        log.events.push(data.event_name)
      return fulfill({ stored: true })
    }
    if (request.method !== 'GET' || u.pathname.startsWith('/api/')) {
      if (request.method !== 'GET' && u.pathname.startsWith('/api/free-redo/')) log.unexpectedPost++
      return fulfill({})
    }
    return send('Fetch.continueRequest', { requestId })
  }
  chrome.stdio[4].setEncoding('utf8')
  chrome.stdio[4].on('data', data => {
    buf += data
    let end
    while ((end = buf.indexOf('\0')) !== -1) {
      const packet = JSON.parse(buf.slice(0, end))
      buf = buf.slice(end + 1)
      if (packet.id) { pending.get(packet.id)?.(packet); pending.delete(packet.id) }
      if (packet.method === 'Fetch.requestPaused') void intercept(packet.params).catch(() => { log.interceptError = true })
      if (packet.method === 'Runtime.exceptionThrown') log.jsError = true
    }
  })
  const evaluate = async expression => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
    if (r.exceptionDetails) throw Error('Tela: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text).slice(0,115))
    return r.result.value
  }
  const shot = async suffix => {
    const png = await send('Page.captureScreenshot', { format: 'png', fromSurface: true })
    writeFileSync(join(out, id + '-' + suffix + '.png'), Buffer.from(png.data, 'base64'))
  }
  const dom = String.raw`(() => {
    if (!document.documentElement || !document.body || document.readyState === 'loading') return {}
    const line = document.querySelector('[data-kineo="first-film-redo-line"]')
    const panel = document.querySelector('[data-kineo="scene-redo"]')
    const more = document.querySelector('details[data-ff-mais]')
    const player = [...document.querySelectorAll('video')].find(v => !v.closest('[data-kineo="scene-redo"]'))
    const button = line?.matches('button') ? line : line?.querySelector('button')
    const box = element => {
      if (!element) return null
      const { left, top, right, bottom, width, height } = element.getBoundingClientRect()
      const x = (left + right) / 2, y = (top + bottom) / 2
      return { x, y, top, bottom, width, height, visible: width > 0 && height > 0 &&
        element.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) &&
        left >= -1 && right <= innerWidth + 1 && top >= -1 && bottom <= innerHeight + 1 &&
        element.contains(document.elementFromPoint(x, y)) }
    }
    return { open: more?.open, line: box(line), player: box(player), click: box(button),
      panel: box(panel), first: box(panel?.querySelector('button[aria-pressed]')),
      buttons: panel?.querySelectorAll('button[aria-pressed]').length || 0,
      viewport: innerWidth, overflow: document.documentElement.scrollWidth - innerWidth }
  })()`
  const state = () => evaluate(dom)
  async function until(predicate, count = 45) {
    for (let k = 0; k < count; k++) {
      const current = await state()
      if (predicate(current)) return current
      await wait(130)
    }
    return state()
  }
  try {
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' })
    sessionId = (await send('Target.attachToTarget', { targetId, flatten: true })).sessionId
    await send('Page.enable')
    await send('Runtime.enable')
    await send('Network.enable')
    await send('Network.setBypassServiceWorker', { bypass: true })
    await send('Fetch.enable', { patterns: [{ urlPattern: '*' }] })
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 600 })
    if (width < 600) await send('Emulation.setTouchEmulationEnabled', { enabled: true })
    await send('Page.navigate', { url: origin + route + '?before=' + Number(before) })
    for (let i=0; i<80; i++) {
      if (await evaluate("document.readyState === 'complete' && location.pathname === '/prova-redo-2712'").catch(()=>false)) break
      await wait(125)
    }
    const ready = await until(s => s.player && s.open !== undefined && s.line, 65)
    if (!ready.player || ready.open === undefined) { await shot('sem-pagina'); throw Error('Página sem vídeo ou More') }
    await evaluate('document.fonts.ready.then(() => true)')
    if (ready.open !== open) {
      await evaluate("document.querySelector('details[data-ff-mais] > summary').click()")
      await until(s => s.open === open && (!open || s.buttons > 0))
    }
    await wait(350)
    log.loaded = await state()
    log.withConsent = await evaluate("!!document.querySelector('.kineo-consent')")
    await shot('1-sem-clique')
    // Se o controle antigo está abaixo da dobra, registrar também o ponto de partida do clique.
    // Nunca rolar o painel por conta do roteiro, nem alterar o atributo open.
    if (!log.loaded.click?.visible && log.loaded.click?.height > 0) {
      await evaluate("document.querySelector('[data-kineo=first-film-redo-line]').scrollIntoView({block:'center',behavior:'instant'})")
      await wait(300)
      await shot('2-linha')
    }
    log.start = await state()
    const b = log.start.click
    if (b?.visible) {
      if (width < 600) {
        await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: b.x, y: b.y }] })
        await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      } else for (const type of ['mousePressed', 'mouseReleased'])
        await send('Input.dispatchMouseEvent', { type, x: b.x, y: b.y, button: 'left', clickCount: 1 })
      await until(s => s.open && s.first?.visible, before ? 10 : 40)
      await wait(780)
      await shot('3-clique')
    }
    log.end = await state()
    if (!before && log.withConsent && await evaluate("!!document.querySelector('[data-consent=reject]')")) {
      await evaluate("document.querySelector('[data-consent=reject]').click()")
      await wait(460)
      log.afterReject = await state()
    }
    const a = log.start, z = log.end
    log.eventsOK = ['scene_redo_offer_viewed','scene_redo_clicked'].every(e => log.events.filter(x => x === e).length === 1)
    log.ok = a.open === open && a.viewport === width && !log.unexpectedPost && (before ||
      Boolean(log.eventsOK && a.line?.visible && b?.visible && a.player?.height > 0 && a.line.top >= a.player.bottom - 1 &&
        z.open && z.first?.visible && z.buttons === 3 && z.overflow <= 1 && (!log.afterReject || log.afterReject.first?.visible)))
  } catch (error) { log.error = String(error.message).slice(0,150) }
  finally {
    chrome.kill('SIGTERM')
    console.log(id, { ok: log.ok, eventsOK: log.eventsOK, error: log.error })
    writeFileSync(join(out,'relato.json'), JSON.stringify(reports,null,2))
  }
}
for (const [w,h] of [[1920,1080],[390,844]]) for (const before of [true,false]) for (const open of [false,true])
  await capture(w,h,before,open)
if (reports.some(row => !row.ok)) process.exitCode = 1
