// Local, real browser. Typed entry and the client buy button use the product
// modules with the release enabled in memory. All navigation stays on loopback.
import assert from 'node:assert/strict'
import http from 'node:http'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import { homedir } from 'node:os'
import path from 'node:path'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const require = createRequire(import.meta.url)
const bundled = path.join(homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core')
const {chromium} = require(process.env.KINEO_PLAYWRIGHT_CORE_PATH || (fs.existsSync(bundled) ? bundled : 'playwright-core'))
const executablePath = process.env.KINEO_CHROMIUM_PATH || path.join(process.env['ProgramFiles(x86)'] || '', 'Microsoft/Edge/Application/msedge.exe')
const load = createOfflineLoader({globals:{ Request, Response, Headers, crypto:globalThis.crypto, btoa }})
const { checkoutReadResponse, hasCheckoutNonce } = load('lib/growth/checkoutRead1012.ts')
const { continueCheckoutFromForm } = load('lib/growth/checkoutConfirmation.ts')
const client = ts.transpileModule(fs.readFileSync('lib/growth/checkoutSubmit1012.ts','utf8'), {compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText
const target = '/api/stripe/checkout?tier=basic&billing=annual&intent_campaign=x%2By&tag=a&tag=b'
const calls = []
const server = http.createServer(async (incoming, outgoing) => {
  try {
    const url = new URL(incoming.url, origin)
    if(url.pathname === '/done') return outgoing.end(incoming.method + ' done')
    if(url.pathname === '/api/events') { outgoing.writeHead(204); return outgoing.end() }
    if(url.pathname === '/pricing') {
      outgoing.writeHead(200,{'content-type':'text/html','set-cookie':'sf_aff=ABCDEFGH; Path=/; HttpOnly'})
      return outgoing.end('<a href="'+target+'">Buy</a><button id="launch">Choose</button><script>const exports={},require=()=>({CHECKOUT_POST_IGUAL_1012:true});'+client+';exports.attachCheckoutLinks1012();document.getElementById("launch").onclick=()=>exports.submitCheckout1012(document.querySelector("a").href)</script>')
    }
    assert.equal(url.pathname,'/api/stripe/checkout')
    const headers = new Headers(incoming.headers)
    const chunks=[]
    for await (const c of incoming) chunks.push(c)
    const req=Object.assign(new Request(url,{method:incoming.method,headers,body:incoming.method==='POST'?Buffer.concat(chunks):undefined}),{cookies:{
      get(name){const value=(headers.get('cookie')||'').split('; ').find(c=>c.startsWith(name+'='));return value ? {value:value.slice(name.length+1)} : undefined},
    }})
    const res=incoming.method!=='POST'?checkoutReadResponse(req):await continueCheckoutFromForm(req,async r=>{
      if(!hasCheckoutNonce(r)) return checkoutReadResponse(r)
      calls.push({url:incoming.url,method:incoming.method,affiliate:req.cookies.get('sf_aff')?.value})
      return new Response(null,{status:307,headers:{location:origin+'/done'}})
    })
    outgoing.writeHead(res.status,Object.fromEntries(res.headers))
    outgoing.end(await res.text())
  } catch(e) { outgoing.writeHead(500);outgoing.end(String(e)) }
})
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
const origin='http://127.0.0.1:'+server.address().port
let browser
try {
  browser=await chromium.launch({executablePath,headless:true,args:['--disable-background-networking']})
  for (const entry of ['native', 'anchor','legacy']) {
    const context=await browser.newContext({javaScriptEnabled:entry!=='legacy', serviceWorkers:'block'})
    try {
      await context.route('**/*',r=>new URL(r.request().url()).origin===origin ? r.continue() : r.abort())
      const page=await context.newPage()
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      await page.goto(origin+'/pricing')
      if(entry==='legacy') await page.goto(origin+target)
      const before=calls.length
      const button=entry==='legacy'?page.getByRole('button',{name:'Continue to Stripe'}):entry==='anchor'?page.getByRole('link',{name:'Buy'}):page.locator('#launch')
      await Promise.all([page.waitForURL(origin+'/done',{timeout:8000}),button.click({timeout:7000})]).catch(async e=>{throw new Error(entry+' '+page.url()+' '+(await page.locator('body').innerText()).slice(0,250)+' '+errors+' '+e.message)})
      assert.equal((await page.locator('body').innerText()).trim(),'GET done')
      assert.deepEqual(calls.slice(before),[{url:target,method:'POST',affiliate:'ABCDEFGH'}])
      assert.deepEqual(errors,[])
      console.log(entry+' passed, one click, POST and exact repeated query, affiliate cookie, final GET, pageerror 0')
    } finally { await context.close() }
  }
} finally {await browser?.close();await new Promise(resolve=>server.close(resolve))}
