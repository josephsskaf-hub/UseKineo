// Local browser receipt. Pass the installed playwright-core directory and browser executable.
import assert from 'node:assert/strict'
import http from 'node:http'
import { createRequire } from 'node:module'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const [driver, executablePath] = process.argv.slice(2)
const { chromium } = createRequire(import.meta.url)(driver || 'playwright-core')
const load = createOfflineLoader({ globals:{ Request, Response, Headers } })
const { decideCheckoutGate, checkoutGateHtml, checkoutGatePageReason, CHECKOUT_GATE_HEADERS } = load('lib/growth/checkoutRobotGate.ts')
const { continueCheckoutFromForm } = load('lib/growth/checkoutConfirmation.ts')
let legacy = false, sessions = []
const server = http.createServer(async (incoming, outgoing) => {
  try {
    const url = new URL(incoming.url, origin)
    if (url.pathname === '/done') {
      outgoing.setHeader('content-type','text/html')
      return outgoing.end(incoming.method + ' completed')
    }
    if (url.pathname === '/api/events') { outgoing.writeHead(204); return outgoing.end() }
    if (url.pathname !== '/api/stripe/checkout') { outgoing.writeHead(404); return outgoing.end() }
    const headers = new Headers(incoming.headers)
    if (legacy) for (const key of [...headers.keys()]) if (key.startsWith('sec-fetch-')) headers.delete(key)
    if (incoming.method === 'GET') {
      const gate = decideCheckoutGate({method:'GET',pathname:url.pathname,searchParams:url.searchParams,headers,cookieNames:[]})
      if (gate.action === 'gate') { outgoing.writeHead(200,CHECKOUT_GATE_HEADERS); return outgoing.end(checkoutGateHtml(checkoutGatePageReason(gate))) }
      sessions.push(incoming.url)
      outgoing.writeHead(303,{ location:'/done' }); return outgoing.end()
    }
    const chunks = []
    for await (const chunk of incoming) chunks.push(chunk)
    const response = await continueCheckoutFromForm(new Request(url, {method:'POST',headers,body:Buffer.concat(chunks)}), req => {
      sessions.push(new URL(req.url).pathname + new URL(req.url).search)
      return Promise.resolve(new Response(null,{status:307,headers:{location:origin+'/done','set-cookie':'receipt=fixture; Path=/; HttpOnly'}}))
    })
    outgoing.writeHead(response.status,Object.fromEntries(response.headers))
    outgoing.end(await response.text())
  } catch (e) { outgoing.writeHead(500); outgoing.end(String(e)) }
})
await new Promise(resolve => server.listen(0,'127.0.0.1',resolve))
const origin = 'http://127.0.0.1:' + server.address().port
let browser
try {
  browser = await chromium.launch({executablePath,headless:true,args:['--disable-background-networking']})
  for (const js of [true,false]) for (const ua of ['Mozilla/5.0 fixture','AdsBot-Google']) {
    legacy = !js
    sessions = []
    const context = await browser.newContext({javaScriptEnabled:js,userAgent:ua,serviceWorkers:'block'})
    await context.route('**/*', r => new URL(r.request().url()).origin === origin ? r.continue() : r.abort())
    const page = await context.newPage()
    const target = '/api/stripe/checkout?tier=basic&billing=annual&intent_campaign=a%2Bb&tag=x&tag=y' + (legacy ? '&kc=1' : '')
    await page.goto(origin+target)
    assert.deepEqual(sessions,[])
    await Promise.all([page.waitForURL(origin+'/done'),page.getByRole('button',{name:'Continue to secure checkout'}).click()])
    assert.equal((await page.locator('body').textContent()).trim(),'GET completed')
    assert.deepEqual(sessions,[target])
    assert.ok((await context.cookies()).some(c => c.name === 'receipt'))
    await context.close()
  }
  console.log('Chromium loopback: 4/4 navegações com uma sessão simulada e GET no destino')
} finally {
  await browser?.close()
  await new Promise(resolve => server.close(resolve))
}
