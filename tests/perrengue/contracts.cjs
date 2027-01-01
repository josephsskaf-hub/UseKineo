// Banco descartável na memória, sem ambiente da aplicação, HTTP ou fornecedores.
const assert = require('node:assert/strict')
const {randomUUID} = require('node:crypto')
const {loader}=require('./load.cjs')
const db=require('./store.cjs')()
const fake=randomUUID()
Object.assign(process.env,{CRON_SECRET:fake,DODO_MODE:'live',DODO_API_KEY:fake,DODO_WEBHOOK_SECRET:Buffer.from(fake).toString('base64'),
  NEXT_PUBLIC_SUPABASE_URL:'https://example.invalid',SUPABASE_SERVICE_ROLE_KEY:fake})
const load=loader(undefined,{'@supabase/supabase-js':{createClient:()=>db},'@/lib/posResposta':{depoisDaResposta:()=>false}})
const offer = load('lib/perrengue/offer.ts')
const {event,eid,token,verify} = load('lib/perrengue/db.ts')
const {submit,entries,choose,score} = load('lib/perrengue/entries.ts')
const {receive,validPayment} = load('lib/perrengue/money.ts')
const {progress,recover} = load('lib/perrengue/fulfillment.ts')
const {checkoutBody,exactQuote} = load('lib/perrengue/checkout.ts')
const {PERRENGUE_BRL_MINOR:amount} = load('lib/checkoutPricing.ts')
const user = randomUUID(), order = randomUUID(), actor = randomUUID(), product = 'test-br-product'
const metadata = {session:'checkout', amount, product, text:'Na virada eu caí na piscina.', internal:false}
const opened = {id:order, user_id:user, metadata}
const cart = [{quantity:1,product_id:product,is_subscription:false}]
const receipt = {payment_id:'pay_one',status:'succeeded',checkout_session_id:'checkout',total_amount:amount,
  currency:'BRL',billing:{country:'BR'},payment_method_type:'pix',product_cart:cart,
  metadata:{sku:offer.SKU,order,mode:'live',supabase_user_id:user}}
const refund = {payment_id:'pay_one',status:'succeeded',amount,currency:'BRL'}

const calls=[]
const events=name=>db.events.filter(r=>r.name===name)
const balance=()=>db.profiles[0].video_credits
async function reset(rule=null) {
  for(const rows of Object.values(db)) if(Array.isArray(rows)) rows.length=0
  calls.length=0
  db.profiles.push({id:user,credit_rule:rule,video_credits:22})
  await event(db,'open',order,metadata,actor,user)
}
async function tests(){
  assert.equal(verify('choose',token('choose','day')),'day')
  assert.equal(verify('choose',token('browser','day')),'')
  assert.equal(verify('choose',token('choose','day')+'1'),'')
  assert.equal(offer.available('US',true),false)
  assert.equal(offer.available('BR',false),false)
  assert.equal(offer.available('BR',true,'off'),false)
  assert.equal(offer.available('BR',true),true)
  assert.equal(offer.day(new Date('2027-01-02T02:59:00Z')),'2027-01-01')
  assert.equal(offer.validate('🎇'.repeat(300),'@ana',true),'')
  assert.ok(offer.validate('a'.repeat(301),'a',true))
  assert.ok(offer.validate('a','a',false))
  assert.ok(offer.validate('a',' ',true))
  assert.equal(amount,1990)
  const body=checkoutBody(order,user,'test@example.invalid',product)
  assert.deepEqual(body.allowed_payment_method_types,['pix'])
  assert.equal(body.billing_currency,'BRL')
  assert.equal(body.feature_flags.allow_currency_selection,false)
  assert.ok(!JSON.stringify(body).includes(metadata.text))
  const quote={currency:'BRL',billing_country:'BR',current_breakup:{total_amount:amount},product_cart:cart}
  assert.ok(exactQuote(quote,product))
  for(const bad of [{currency:'USD'},{current_breakup:{total_amount:amount+1}},{recurring_breakup:{}},{product_cart:[]}])
    assert.ok(!exactQuote({...quote,...bad},product))
  const invalid=[{status:'failed'},{total_amount:amount-1},{currency:'USD'},{billing:{country:'US'}},
    {refund_status:'full'},{subscription_ids:['other']},{subscription_id:'abc'},{payment_method_type:'credit'},{checkout_session_id:'other'},
    {product_cart:[...cart,...cart]},{product_cart:[{quantity:2,product_id:product}]},{product_cart:[{quantity:1,product_id:'other'}]},
    ...Object.keys(receipt.metadata).map(k=>({metadata:{...receipt.metadata,[k]:'other'}}))]
  assert.ok(validPayment(receipt,opened))
  for(const bad of invalid) assert.ok(!validPayment({...receipt,...bad},opened),JSON.stringify(bad))

  const hook=load('app/api/dodo/webhook/route.ts')
  const {signDodoWebhook}=load('lib/dodo.ts')
  async function deliver(data,valid=true,id=randomUUID(),type="payment.succeeded") {
    const body=JSON.stringify({type,data})
    const stamp=String(Math.floor(Date.now()/1000))
    const sig=signDodoWebhook(process.env.DODO_WEBHOOK_SECRET,id,stamp,body)
    const req=new Request('https://example.invalid/api/dodo/webhook',{method:'POST',body,headers:{
      'webhook-id':id,'webhook-timestamp':stamp,'webhook-signature':valid?'v1,'+sig:'invalid'}})
    return (await hook.POST(req)).status
  }

  global.fetch=async(url,opts)=>{
    assert.ok(url.endsWith('/api/generate-video-cinematic'))
    assert.equal(opts.headers['x-kineo-service-user'],user)
    assert.equal(opts.headers.authorization,'Bearer '+fake)
    calls.push(JSON.parse(opts.body))
    return Response.json({pending:true})
  }
  await reset()
  assert.equal(await deliver(receipt,false),401)
  assert.equal(await deliver({...receipt,total_amount:1}),500)
  assert.equal(balance(),22)
  assert.equal(events('payment_success').length,0)
  const races=await Promise.all([deliver(receipt),deliver(receipt)])
  assert.ok(races.includes(200))
  assert.equal(await deliver(receipt),200)
  assert.equal(balance(),32)
  assert.equal(calls.length,1)
  // Perda da confirmação local depois de creditar: o recibo canônico precisa impedir um segundo grant.
  db.events.splice(db.events.indexOf(events('prg_paid')[0]),1)
  assert.equal(await deliver(receipt),500)
  assert.equal(balance(),32)
  assert.equal(events('payment_success').length,1)
  assert.equal(calls.length,1)
  for(const [rule,cost] of [[null,10],['filme',10],['segundo',15]]){
    await reset(rule)
    await event(db,'price',eid('price:'+actor),{internal:false},actor)
    const hookId=randomUUID()
    for (const id of [hookId,hookId,randomUUID()]){
      assert.equal(await deliver(receipt,true,id),200)
      assert.equal(balance(),22+cost)
      assert.equal(calls.length,1)
      assert.equal(events('payment_success').length,1)
    }
    const second=randomUUID()
    await event(db,'open',second,{...metadata,session:'second'},actor,user)
    assert.equal(await deliver({...receipt,metadata:{...receipt.metadata,order:second},payment_id:'pay_two',checkout_session_id:'second'}),200)
    assert.equal(balance(),22+2*cost)
    assert.equal(events('payment_success').length,2)
    assert.equal(events('prg_paid').length,2)
    assert.equal(calls.length,2)
    assert.notEqual(calls[0].generationId,calls[1].generationId)
    assert.equal(calls[0].prompt,metadata.text)
    assert.equal(calls[0].voice_mode,'narrator')
    assert.equal(calls[0].duration,15)
    assert.equal(db.credit_debits.length,0)
    assert.deepEqual(await score(db,[]),{views:1,buyers:1})
  }
  console.log('OK dois avisos iguais, outro webhook-id, duas compras, regras nula/filme/segundo')
  const [film,other]=events('prg_paid')
  const state=(retry)=>progress(db,structuredClone(film),metadata.text,retry)
  assert.equal((await state()).state,'paid')
  assert.equal(calls.length,2)
  film.created_at=new Date(Date.now()-181000).toISOString()
  await Promise.all([recover(db),state()])
  await recover(db)
  assert.equal(calls.length,3)
  const gen=calls[0].generationId
  assert.equal(calls[2].generationId,gen)
  const {cinematicClaimId}=load('lib/cinematic/claim.ts')
  const debit={user_id:user,render_id:'cinematic-'+cinematicClaimId(user,gen),refunded_at:null}
  db.credit_debits.push(debit)
  assert.equal((await state(gen)).state,'filming')
  debit.refunded_at=new Date().toISOString()
  assert.equal((await state()).state,'failed')
  await Promise.all([state(gen),state(gen)])
  await state(gen)
  assert.equal(calls.length,4)
  assert.notEqual(calls[3].generationId,gen)
  assert.equal(calls[3].prompt,metadata.text)
  assert.equal(balance(),52)
  db.events.push({name:'stranded_composed',session_id:calls[3].generationId,user_id:user,metadata:{render_id:'r'}})
  db.videos.push({id:'movie',render_id:'r',user_id:user,status:'completed',video_url:'local'})
  assert.equal((await state()).state,'ready')
  assert.equal(await deliver(refund,true,randomUUID(),'refund.succeeded'),200)
  assert.equal((await state()).state,'reversed')
  assert.equal(balance(),52)
  assert.equal(events('prg_refund').length,1)
  other.created_at=film.created_at
  await recover(db)
  assert.equal(calls[4].generationId,calls[1].generationId)
  await reset()
  await deliver(refund,true,randomUUID(),'refund.succeeded')
  await deliver(receipt)
  assert.equal(balance(),22)
  assert.equal(calls.length,0)
  assert.equal((await progress(db,events('prg_paid')[0],metadata.text)).state,'reversed')
  await reset()
  await deliver(receipt)
  const parked=events('prg_paid')[0]
  db.events.push({name:'render_parked_closed',session_id:calls[0].generationId,user_id:user,metadata:{outcome:'resumed',resume_generation_id:'replacement'}})
  db.events.push({name:'stranded_composed',session_id:'replacement',user_id:user,metadata:{render_id:'resume'}})
  db.videos.push({id:'v',user_id:user,render_id:'resume',status:'completed',video_url:'file'})
  assert.equal((await progress(db,parked,metadata.text)).state,'ready')
  console.log('OK resgate pela página e cron, devolução registrada pelo motor, nova tentativa única, entrega, estorno sem débito')
  const {renderToStaticMarkup}=require('react-dom/server')
  const page='app/perrengue/page.tsx'
  const oldPage=require('node:child_process').execFileSync('git',['show','origin/main:'+page],{encoding:'utf8'})
  const prior=loader((name,src)=>name===page?oldPage:src)(page)
  const options={searchParams:{utm_campaign:'test',utm_source:'br',utm_medium:'social'}}
  const before=renderToStaticMarkup(prior.default(options))
  // A página é síncrona e funciona sem uma requisição. Só o layout decide a visibilidade.
  const standalone=loader(undefined,{'next/headers':{headers(){throw Error('unexpected headers')}}})
  assert.equal(renderToStaticMarkup(standalone(page).default(options)),before)
  async function view(country,founder,mode='internal',closed=false,resume=false){
    const config={...offer,PERRENGUE_OFERTA_0101:mode,day:()=>closed?'2027-01-11':'2027-01-01'}
    const loadView=loader(undefined,{
      'next/headers':{headers(){assert.notEqual(mode,'off');return new Headers({'x-vercel-ip-country':country})}},
      '@/lib/supabase/server':{createClient(){
        assert.equal(country,'BR')
        return {auth:{getUser:async()=>({data:{user:founder?{id:user}:null}})}}
      }},
      '@/lib/internalAccounts':{isConfirmedFounder:u=>!!u,isInternalEmail:()=>founder},
      '@/lib/perrengue/offer':config,'lib/perrengue/offer.ts':config,
    })
    const children=loadView(page).default(resume?{searchParams:{pedido:order}}:options)
    return renderToStaticMarkup(await loadView('app/perrengue/layout.tsx').default({children}))
  }
  assert.equal(await view('BR',true,'off'),before)
  assert.equal(await view('BR',false),before)
  assert.equal(await view('AR',true),before)
  assert.match(await view('BR',true),/Mandar de graça/)
  assert.equal(await view('BR',true,'internal',true),before)
  assert.match(await view('BR',true,'internal',true,true),/Mandar de graça/)
  console.log('OK: assinatura do webhook, aviso repetido com outro ID e HTML anterior byte a byte')
  await reset()
  let visitor={user:null,internal:false}, approved=false
  const api=loader(undefined,{
    '@/lib/perrengue/access':{access:async()=>visitor},
    '@/app/api/admin/_shared/db':{serviceClient:()=>db},
    '@/lib/perrengue/offer':offer,'@/lib/perrengue/checkout':load('lib/perrengue/checkout.ts'),
    '@/lib/perrengue/db':load('lib/perrengue/db.ts'),
    '@/lib/safety/topicModeration':{moderateTopic: async()=>approved?{ok:true,wouldBlock:[]}:{ok:false,message:'Recusado'}},
    '@/lib/safety/contentModeration':{moderateContent:async()=>({ok:true})},
  })('app/api/perrengue/route.ts')
  const {NextRequest}=require('next/server')
  const origin='https://example.invalid'
  const cookie='prg_device='+token('browser',actor+':'+(Date.now()-3000))
  const post=(action,fields={},country='BR')=>api.POST(new NextRequest(origin+'/api/perrengue',{method:'POST',headers:{origin,cookie,"x-vercel-ip-country":country,'content-type':'application/json'},body:JSON.stringify({action,...fields})}))
  const free={name:'@ana',permission:true,text:'Que virada'}
  assert.equal((await post('send',free,'US')).status,403)
  assert.equal((await post('pix',free)).status,403)
  assert.equal((await post('price')).status,403)
  offer.DODO_PRODUCT_BR=product
  assert.equal((await post('send',{...free,permission:false})).status,400)
  assert.equal((await post('send',{...free,website:'trap'})).status,403)
  assert.equal((await (await post('send',free)).json()).error,'Recusado')
  assert.equal((await entries(db,offer.day())).length,0)
  approved=true
  assert.equal((await post('send',free)).status,200)
  assert.equal((await post('send',free)).status,400)
  assert.equal((await post('list',{invite:'not-an-invite'})).status,403)
  const invite=token('choose',offer.day())
  const {stories}=await (await post('list',{invite})).json()
  assert.equal(stories.length,1)
  assert.equal((await post('choose',{invite,id:stories[0].id})).status,200)
  assert.equal(db.credit_debits.length,0)
  assert.equal((await (await post('pix',free)).json()).login,true)
  visitor={user:{id:randomUUID(),email:'test@example.invalid'},internal:false}
  assert.equal((await post('status',{order})).status,403)
  assert.equal((await post('pix',{...free,owner:user})).status,400)
  visitor={user:{id:user,email:'demo@example.invalid'},internal:false}
  const checked=[], filmService=global.fetch
  global.fetch=async(url,opts)=>{
    const params=JSON.parse(opts.body)
    assert.deepEqual(params.allowed_payment_method_types,['pix'])
    assert.equal(params.billing_currency,'BRL')
    assert.equal(params.metadata.supabase_user_id,user)
    assert.ok(!opts.body.includes(free.text))
    checked.push(url)
    return Response.json(url.endsWith('/preview')?quote:{session_id:'paid-session',checkout_url:'https://example.invalid/pix'})
  }
  db.events.splice(0,db.events.length,...db.events.filter(r=>r.name!=='prg_attempt'))
  const started=await (await post('pix',{...free,owner:user})).json()
  assert.equal(checked.length,2)
  assert.equal(started.url,'https://example.invalid/pix')
  assert.equal((await (await post('status',{order:started.order})).json()).text,free.text)
  global.fetch=filmService
  visitor=null
  assert.equal((await post('start')).status,403)
  console.log('OK: rotas de envio, moderação simulada, seleção assinada, login e troca de conta')

  assert.deepEqual(Object.keys(stories[0]).sort(),['chosen','day','id','name','text'])
  for(const name of ['Bia','Caio','Dani']) await submit(db,randomUUID(),'Outro',name)
  const list=await entries(db,offer.day())
  for(const row of list.filter(x=>!x.chosen).slice(0,2)) await choose(db,row.id)
  assert.equal((await entries(db,null)).length,3)
  await assert.rejects(choose(db,(await entries(db,offer.day())).find(x=>!x.chosen).id),/limite/)
  offer.rules.daily=4
  await assert.rejects(submit(db,randomUUID(),'Outro','Teste'),/limite/)
  const source='lib/perrengue/money.ts'
  const changes=['data.status === \'succeeded\'','data.currency === \'BRL\'','data.total_amount === PERRENGUE_BRL_MINOR',
    'cart[0].product_id === order.metadata.product','md.supabase_user_id === order.user_id','data.checkout_session_id === order.metadata.session',
    "data.billing?.country === 'BR'",'cart[0]?.quantity === 1',"md.mode === 'live'",'!data.subscription_id',
    "(data.payment_method_type ?? data.payment_method) === 'pix'"]
  let killed=0
  const deps=['@/lib/checkoutPricing','@/lib/credits/filmeNaCompra2612','@/lib/credits/regraDaConta2701','@/lib/credits/regraDoCredito2701',
    '@/lib/payments/grant','@/lib/cronLease','@/lib/cinematic/claim']
  const mocks=Object.fromEntries(deps.map(d=>[d,load(d.slice(2)+'.ts')]))
  mocks['./fulfillment']=load('lib/perrengue/fulfillment.ts');mocks['./db']=load('lib/perrengue/db.ts');mocks['./offer']=offer
  const mutate=(a,b)=>loader((f,s)=>{assert.ok(s.includes(a));return s.replace(a,b)},mocks)(source)
  for(const change of changes){
    const mutant=mutate(change,'true')
    assert.ok(invalid.some(bad=>mutant.validPayment({...receipt,...bad},opened)),change)
    killed++
  }

  for(const [a,b] of [["menorFilme(rule)","menorFilme('filme')"],['if (!await claim())','if (false)'],["await grantOneTimePackCredits(db,{ userId: user, credits })","void 0"]]){
    const mutant=mutate(a,b)
    await reset('segundo')
    await mutant.receive(db,receipt,user,async()=>true)
    db.events.splice(db.events.indexOf(events('prg_paid')[0]),1)
    await mutant.receive(db,receipt,user,async()=>false).catch(()=>{})
    assert.notEqual(balance(),37,a)
    killed++
  }
  const reversed=mutate('if (!reversed) await','if (true) await')
  await reset('segundo')
  await deliver(refund,true,randomUUID(),'refund.succeeded')
  await reversed.receive(db,receipt,user,async()=>true)
  assert.notEqual(balance(),22)
  killed++
  console.log('Mutantes detectados:',killed)
}
tests().catch(e=>{console.error(e);process.exitCode=1})
