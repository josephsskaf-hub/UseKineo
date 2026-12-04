import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const file = 'lib/admin/compraPorDia.ts'
const code = readFileSync(file,'utf8')
const cutoff = Date.parse('2026-12-04T01:00:00-03:00')
const at = '2026-12-04T03:00:00Z'
const sid = 'navegador-ficticio'
function verify(source) {
  const {purchaseDays} = createOfflineLoader({source:(f,s)=> f === file ? source : s})(file)
  const landing = {session_id:sid,user_id:null,created_at:'2026-12-03T23:00:00-03:00',country:'BR',is_bot:'false',path:'/'}
  const event = (name,patch={}) => ({name,created_at:at,path:'/',session_id:sid,user_id:null,is_bot:'false',variant:'home_plans',...patch})
  const checkout = (stripe,patch={}) => event('checkout_started',{stripe,path:'/api/stripe/checkout',taps:'1',tap_origin:'pricing',surface:'home',...patch})
  const answer = event('checkout_exit_reason',{path:'/pricing',question_surface:'/pricing',origin:'retorno',reason:'preco',receipt:'cccccccc-cccc-4ccc-8ccc-cccccccccccc'})
  const events = [event('home_plans_button_shown'),event('home_plans_button_clicked'),event('home_plans_button_clicked'),
    event('home_plans_button_clicked',{session_id:'only-click',country:'BR'}),event('home_plans_button_clicked',{session_id:'unknown',country:'XX'}),
    event('home_plans_button_clicked',{session_id:'foreign',country:'IN'}),event('home_plans_button_clicked',{path:'/library'}),
    checkout('test-1'),checkout('test-1'),checkout('test-2',{surface:'pricing',taps:'4'}),
    checkout('test-3',{surface:'bad',taps:'3',tap_origin:'cancelled'}),checkout('test-4',{taps:'0',session_id:null}),
    checkout('test-5',{tap_origin:'cancelled'}),checkout('test-bot',{ua_class:'bot'}),checkout('test-prefetch',{prefetch:'true'}),
    checkout('test-house',{user_id:'house'}),checkout('test-house-tab',{session_id:'house-tab'}),checkout(null),
    checkout('test-twin',{name:'checkout_guest_started'}),checkout('test-wrong-path',{path:'/checkout'}),
    event('checkout_cancelled',{session_id:'second',path:'/checkout/cancelled'}),answer,answer,
    {...answer,session_id:'choice-only',name:'checkout_exit_option_selected'}, {...answer,session_id:'legacy',receipt:null},
    {...answer,session_id:'wrong-surface',question_surface:'/studio'}, {...answer,session_id:'wrong-origin',origin:'volta'},
    event('checkout_exit_question_shown',{session_id:'third',path:'/checkout/cancelled',question_surface:'checkout_cancelled'}),
    event('home_plans_button_clicked',{session_id:'before',country:'BR',created_at:'2026-12-03T15:59:59-03:00'}),
    checkout('future',{created_at:'2026-12-04T03:01:00-03:00'})]
  const days = purchaseDays(cutoff,[{...landing,country:'IN',created_at:'2026-12-04T02:30:00Z'},landing],new Set(['house']),new Set(['house-tab']),events)
  const today = days[0]
  assert.equal(days.length,21)
  assert.equal(today.day,'2026-12-04')
  assert.equal(days[1].partial,true)
  assert.equal(days[1].unknown.clicked,1)
  assert.equal(days[2].countryUnavailable,true)
  assert.equal(today.all.shown,1)
  assert.equal(today.all.clicked,4)
  assert.equal(today.buyer.clicked,2)
  assert.equal(today.unknown.clicked,1)
  assert.equal(today.all.checkouts,5,'sessões Stripe distintas, só evento da rota')
  assert.equal(today.buyer.checkouts,4)
  assert.equal(today.unknown.checkouts,1)
  assert.equal(today.all.measured,3,'somente toques válidos da origem registrada')
  assert.equal(today.all.median,1)
  assert.deepEqual({...today.all.surfaces},{Home:3,'Preços':1,Desconhecida:1})
  assert.equal(today.all.returned,3,'retornos observados ou com resposta gravada')
  assert.equal(today.all.answered,1,'apenas resposta gravada')
  assert.deepEqual({...today.all.reasons},{'Preço':1})
  assert.ok(!JSON.stringify(days).includes(sid))
}
verify(code)
for (const [from,to,reason] of [
  [' || seenCheckout.has(e.stripe)','','sessões Stripe distintas'],
  ["e.tap_origin === 'cancelled' && taps === 1","e.tap_origin === 'cancelled'",'somente toques válidos'],
  ['(e.user_id && house.has(e.user_id)) ||','','sessões Stripe distintas'],
  ["e.receipt && /^[\\da-f]{8}-[\\da-f]{4}-4[\\da-f]{3}-[89ab][\\da-f]{3}-[\\da-f]{12}$/i.test(e.receipt) &&",'','retornos observados ou com resposta gravada'],
]) {
  const mutant = code.replace(from,to)
  assert.notEqual(mutant,code,'alvo do mutante')
  assert.throws(()=>verify(mutant),e=>e instanceof assert.AssertionError && e.message.includes(reason))
}
console.log('OK · quatro recortes, dias BRT, cobertura, atribuição e quatro mutantes específicos.')
