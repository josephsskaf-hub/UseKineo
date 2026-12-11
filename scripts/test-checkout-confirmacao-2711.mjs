import assert from 'node:assert/strict'
import fs from 'node:fs'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const gateFile = 'lib/growth/checkoutRobotGate.ts'
const formFile = 'lib/growth/checkoutConfirmation.ts'
const routeFile = 'app/api/stripe/checkout/route.ts'
const target = 'https://shop.test/api/stripe/checkout?tier=basic&billing=annual&intent_campaign=x%2By&ref=AB12CD34&kc=0&tag=a&tag=b'
const origin = new URL(target).origin
const field = 'checkout_confirm=1'
const formType = 'application/x-www-form-urlencoded'

function routeAdapter(source, handler, get) {
  const file = ts.createSourceFile(routeFile, source, ts.ScriptTarget.Latest)
  const post = file.statements.find(s => ts.isFunctionDeclaration(s) && s.name?.text === 'POST')
  assert.ok(post, 'POST da rota presente')
  const js = ts.transpile(post.getText(file).replace(/^export /, ''), { target: ts.ScriptTarget.ES2022 })
  return Function('continueCheckoutFromForm', 'GET', 'CHECKOUT_POST_IGUAL_1012', js + '\nreturn POST')(handler, get, false)
}

async function suite(transform = (_,s) => s) {
  const load = createOfflineLoader({source:transform, globals:{Response,Request,Headers}})
  const gate = load(gateFile)
  const { continueCheckoutFromForm } = load(formFile)
  let calls = 0
  const next = async req => {
    calls++
    assert.equal(req.url, target, 'consulta intacta')
    assert.match(req.headers.get('cookie'), /kineo_event_session_id=fixture123/)
    const res = new Response(null, { status:307, headers:{location:'https://payment.test/simulated','cache-control':'no-store'} })
    res.headers.append('set-cookie','a=1; Path=/; HttpOnly')
    res.headers.append('set-cookie','b=2; Path=/; Secure')
    return res
  }
  const post = routeAdapter(transform(routeFile,fs.readFileSync(routeFile,'utf8')), continueCheckoutFromForm, next)
  async function submit(h, body=field) {
    return post(new Request(target, {method:'POST',headers:{'content-type':formType,cookie:'kineo_event_session_id=fixture123',...h},body}))
  }
  for (const ua of ['Chrome/fixture', 'Googlebot/2.1', '']) {
    for (const h of [{origin},{referer:origin+'/pricing'}]) {
      const headers = {...h,...(ua ? {'user-agent':ua} : {})}
      const count = calls
      const url = new URL(target)
      const decision = gate.decideCheckoutGate({method:'GET',pathname:url.pathname,searchParams:url.searchParams,
        cookieNames:[],headers:new Headers(headers)})
      assert.equal(decision.action,'gate','leitura sem ativação recebe confirmação')
      const page = gate.checkoutGateHtml(gate.checkoutGatePageReason(decision))
      const form = page.match(/<form id="kineo-checkout-form" method="post">([\s\S]*?)<\/form>/)
      assert.ok(form,'POST no endereço atual')
      assert.match(form[1],/<button[^>]+type="submit"/,'botão nativo de confirmação')
      const hidden = form[1].match(/<input type="hidden" name="(checkout_confirm)" value="([^"]+)">/)
      assert.ok(hidden,'confirmação funciona sem JS')
      const res = await submit(headers,new URLSearchParams([[hidden[1], hidden[2]]]).toString())
      assert.equal(calls,count+1,'um formulário válido chega ao handler')
      assert.equal(res.status,303,'destino recebe GET')
      assert.equal(res.headers.get('location'),'https://payment.test/simulated')
      assert.equal(res.headers.getSetCookie().length,2,'cookies preservados')
    }
  }
  for (const [headers,body,status] of [
    [{origin:'https://unrelated.test',referer:origin+'/pricing'},field,403],
    [{origin:'null',referer:origin+'/pricing'},field,403],
    [{referer:'https://unrelated.test'},field,403], [{},field,403],
    [{origin},'checkout_confirm=0',400], [{origin},field+'&tier=changed',400],
    [{origin,'content-type':'application/json'},field,405],
    [{origin,purpose:'prefetch'},field,204],
  ]) {
    const count = calls
    const res = await submit(headers,body)
    assert.equal(res.status,status,'rejeição ' + status)
    assert.equal(calls,count,'recusa antes da sessão')
  }
  const html = gate.checkoutGateHtml('no_click_proof')
  assert.match(html,/<form id="kineo-checkout-form" method="post">/,'POST no endereço atual')
  assert.match(html,/<input type="hidden" name="checkout_confirm" value="1">/,'confirmação funciona sem JS')
}
await suite()
const changes = [
  [formFile, 'return origin === expected', 'return true','rejeição 403'],
  [formFile, "if (!await confirmedBody(request))", 'if (false)','rejeição 400'],
  [formFile, 'if (isDeclaredPrefetch(request.headers))', 'if (false)','rejeição 204'],
  [formFile, 'status: 303, headers: response.headers', 'status: 307, headers: response.headers','destino recebe GET'],
  [formFile, 'headers: response.headers', "headers: {location: response.headers.get('location')}","cookies preservados"],
  [formFile, "return new URL(request.headers.get('referer') ?? '').origin === expected", 'return false','um formulário válido'],
  [gateFile, 'method="post"', 'method="get"','POST no endereço atual'],
  [gateFile, 'type="hidden" name="checkout_confirm"', 'type="hidden" name="unused"','confirmação funciona sem JS'],
  [routeFile, 'return continueCheckoutFromForm(req, GET)', 'return GET(req)','destino recebe GET'],
]
for (const [file,needle,replacement,failure] of changes) {
  let changed = false
  await assert.rejects(suite((p,s) => {
    if (p !== file) return s
    assert.ok(s.includes(needle),'mutante aplicável')
    changed = true
    return s.replace(needle,replacement)
  }), e => changed && e.code === 'ERR_ASSERTION' && e.message.includes(failure),failure)
}
console.log('POST nativo: 6 percursos válidos, 8 negativos, 9 mutantes específicos')
