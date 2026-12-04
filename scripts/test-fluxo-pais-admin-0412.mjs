import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const policy = 'lib/admin/fluxoPaisComprador.ts'
const source = readFileSync(policy, 'utf8')
const at = '2026-12-03T16:11:00-03:00'
const cutoff = Date.parse('2026-12-04T01:00:00-03:00')
function verify(code) {
  const { countryFunnel } = createOfflineLoader({source:(f,orig)=>f === policy ? code : orig})(policy)
  const accounts = [{id:'A',created_at:at,signup_country:'BR'}, {id:'B',created_at:at,signup_country:'IN'}]
  const landing = (session_id, created_at = at, country = 'BR') => ({session_id,created_at,country,is_bot:'false',user_id:null,path:'/'})
  const landings = [landing('old','2026-12-02T23:59:59-03:00'), landing('midnight','2026-12-03T00:00:00-03:00'),
    landing('after'), landing('after','2026-12-04T00:20:00-03:00'), landing('unknown',at,'XX'), landing('house'),
    {...landing('bot'),is_bot:'true'},landing('future','2026-12-04T02:00:00-03:00')]
  const film = {id:'f',user_id:'A',created_at:at}
  const event = (name,metadata,user_id='A',created_at=at)=>({name,metadata,user_id,created_at})
  const subscription = {stripe_livemode:true,source:'stripe_webhook',checkout_mode:'subscription',stripe_payment_status:'paid',stripe_subscription_id:'sub_x',stripe_session_id:'cs_live',amount_total:900}
  const events = [event('video_downloaded',{video_id:'f'}),event('video_downloaded',{video_id:'f'}), event('checkout_started',{stripe_session_id:'cs_1'}),
    event('payment_success',subscription),event('payment_success',subscription),event('payment_success',{...subscription,card_trial:true},'B')]
  const run = (actions,files=[film,film]) => countryFunnel(cutoff,accounts,landings,new Set(['house']),files,actions)
  const result = run(events)
  assert.equal(result.length,21)
  assert.equal(result[0].day,'2026-12-04')
  assert.deepEqual({...result[1]}, {day:'2026-12-03',visits:3,listedVisits:1,observed:1,accounts:2,cohort:1,films:1,downloads:1,checkouts:1,subscriptions:1,rate:200/3})
  assert.equal(result[2].listedVisits,null)
  assert.equal(result[0].rate,null)
  for(const extra of [{stripe_livemode:undefined},{card_trial:true},{checkout_mode:'payment'},{stripe_livemode:false},{amount_total:0},{source:'client'}])
    assert.equal(run([event('payment_success',{...subscription,...extra})])[1].subscriptions,0)
  assert.equal(run([event('subscription_invoice_paid',{stripe_livemode:true,source:'stripe_webhook',stripe_invoice_id:'in_x',stripe_subscription_id:'sub_x',trial_conversion:true,amount_paid:900})])[1].subscriptions,1)
  const receipt = {source:'stripe_webhook',stripe_invoice_id:'in_x',stripe_subscription_id:'sub_x',trial_conversion:true,amount_paid:900}
  const bill = event('subscription_invoice_paid',receipt)
  const trial = event('payment_success',{...subscription,card_trial:true})
  assert.equal(run([bill,trial])[1].subscriptions,1)
  for (const other of [{...trial,user_id:'B'},{...trial,created_at:'2026-12-03T19:00:00-03:00'},
      {...trial,metadata:{...trial.metadata,stripe_livemode:false}},
      {...trial,metadata:{...trial.metadata,stripe_subscription_id:'sub_other'}}]) assert.equal(run([bill,other])[1].subscriptions,0)
  assert.equal(run([trial,event('subscription_invoice_paid',{...receipt,stripe_livemode:false})])[1].subscriptions,0)
  for (const stripe_livemode of [undefined,false]) assert.equal(run([event('subscription_invoice_paid',{stripe_livemode,source:'stripe_webhook',stripe_invoice_id:'in_x',stripe_subscription_id:'sub_x',trial_conversion:true,amount_paid:900})])[1].subscriptions,0)
  assert.equal(run([event('video_downloaded',{video_id:'outro'})])[1].downloads,0)
  assert.equal(run([event('checkout_started',{stripe_session_id:'cs_old'},'A','2026-12-03T08:00:00-03:00')])[1].checkouts,0)
  assert.equal(run([event('payment_success',subscription,'B')])[1].subscriptions,0)
}
verify(source)
for (const [from,to] of [['at < COUNTRY_START || ', ''],["m.card_trial !== true && ",""],['blockedSessions.has(id) || ',''],[' || delivered.has(f.id)','']]) {
  const mutant = source.replace(from,to)
  assert.notEqual(mutant,source)
  assert.throws(()=>verify(mutant),assert.AssertionError)
}
const route=readFileSync('app/api/admin/fluxo-pais/route.ts','utf8')
assert.ok(route.indexOf('!isAdminEmail(user.email)') < route.indexOf('const db = serviceClient()'))
console.log('OK · 21 dias, meia-noite e corte BRT, cobertura parcial, sessão e titular, coorte, estágio e pagamento; quatro mutantes.')

const {buyerTrafficGoal, BASELINE_END} = createOfflineLoader()(policy)
const week = Array.from({length:8},(_,i)=>({day:'2026-12-'+String(11-i).padStart(2,'0'),listedVisits:i===0?999:10}))
assert.equal(buyerTrafficGoal(week,BASELINE_END-1).baseline,null)
assert.equal(buyerTrafficGoal(week,BASELINE_END).target,50)
assert.equal(buyerTrafficGoal(week,Date.parse('2026-12-11T12:00Z')).average,10)
assert.equal(buyerTrafficGoal(week.slice(0,6),BASELINE_END).average,null)
assert.equal(buyerTrafficGoal(week.map(r=>({...r,listedVisits:null})),BASELINE_END).average,null)
assert.equal(buyerTrafficGoal([],BASELINE_END,8).target,40)
