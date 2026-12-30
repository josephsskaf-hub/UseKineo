// node scripts/test-preco-igual-3012.mjs [botoes|tabela|regras|fotos]
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import ts from 'typescript'

const read = f => readFileSync(f,'utf8').replace(/\r\n/g,'\n')
const source = read('lib/growth/checkoutSubmit1012.ts')
async function click(code, mode, hasLocks) {
  const visits = [], clock = new Map()
  const location = { href:'https://local.test/pricing', origin:'https://local.test', pathname:'/pricing', assign:url=>visits.push(['GET',url]) }
  const document = {
    documentElement:{dataset:{creditRule:'segundo'}}, body:{append(){}},
    createElement:()=>({append(field){this.field=field},remove(){},submit(){
      if (mode==='broken form') throw Error()
      visits.push([this.method,this.action,this.field.name,this.field.value])
    }}),
  }
  const window = {location, addEventListener(){}, removeEventListener(){}, setTimeout(f,ms){clock.set(ms,f);return ms},clearTimeout(ms){clock.delete(ms)}}
  const navigator = hasLocks ? {locks:{request:(_name,_options,prepare)=>prepare()}} : {}
  const fetch = async (_,o) => {
    assert.equal(o.method,'HEAD')
    if(mode==='offline') throw Error()
    if(mode==='slow') return new Promise(()=>{})
    return {ok:true}
  }
  const api = {}
  const js=ts.transpileModule(code,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText
  new Function('exports','require','document','window','navigator','fetch',js)(api,()=>({CHECKOUT_POST_IGUAL_1012:true}),document,window,navigator,fetch)
  const abort = new AbortController()
  const url='/api/stripe/checkout?tier=basic&billing=monthly&intro=1'
  assert.equal(api.submitCheckout1012(url,abort.signal),true)
  if(mode==='cancel') abort.abort()
  else api.submitCheckout1012(url)
  if(mode==='slow') clock.get(5000)()
  await new Promise(r=>setImmediate(r))
  const expected = location.origin+url+'&cr=segundo'
  assert.deepEqual(visits,mode==='cancel'?[]:mode==='broken form'?[['GET',expected]]:[['post',expected,'checkout_confirm','1']])
}

async function buttons() {
  for (const locks of [false,true]) for (const mode of ['normal','offline','slow','cancel','broken form']) await click(source,mode,locks)
  await assert.rejects(click(source.replace('form.method = \'post\'','form.method = \'get\''),'normal',true),{code:'ERR_ASSERTION'})
  await assert.rejects(click(source.replace('then(finish, finish)','then(finish, () => window.location.assign(url.href))'),'offline',false),{code:'ERR_ASSERTION'})
  const middleware=read('middleware.ts')
  const verify = s => {
    assert.match(s,/pricingDocument = request.method === 'GET' && request.nextUrl.pathname === '\/pricing'/)
    assert.match(s,/if \(pricingDocument\) prepareCheckoutCookie\(request, response.headers\)/)
    assert.match(s,/CHECKOUT_POST_IGUAL_1012 && request.method === 'GET'\) return NextResponse.next\(\)/)
  }
  verify(middleware)
  for(const word of ['prepareCheckoutCookie(request','NextResponse.next()']) assert.throws(()=>verify(middleware.replaceAll(word,'removed')),{code:'ERR_ASSERTION'})
  assert.match(read('components/pricing/PlanoEmCartas.tsx'),/method="post" action=\{props.envioNativo\}/)
  assert.match(read('app/pricing/PricingClient.tsx'),/planSwitch.subscribed \? undefined : acaoNativa\(tier\)/)
  assert.match(read('app/done-for-you/DoneForYouForm.tsx'),/submitCheckout1012\(data.checkout\)/)
  console.log('OK · POST, Web Locks, timeout, cancel, double tap, form fallback and middleware')
}

const parts=process.argv.slice(2)
for (const name of parts.length ? parts : ['botoes','regras','tabela']) {
  if(name==='botoes') { await buttons(); continue }
  assert.ok(['tabela','fotos','regras'].includes(name))
  const result=spawnSync(process.execPath,['scripts/test-janeiro-50-3012.mjs','preco-igual',name],{stdio:'inherit'})
  if(result.status!==0) process.exit(result.status??1)
}
