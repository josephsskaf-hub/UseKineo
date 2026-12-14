// Local only. All accounts, dates and Stripe receipts here are synthetic.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createOfflineLoader} from './test-support/offline-ts-loader.mjs'
import ts from 'typescript'
const read = f=>readFileSync(f,'utf8')
const run = (change=(p,s)=>s) => {
  const load=createOfflineLoader({source:change})
  const funnel=load('lib/admin/fluxoPaisComprador.ts')
  const growth=load('lib/admin/growthDays0612.ts')
  const now=Date.parse('2026-12-16T14:00:00-03:00')
  const t='2026-12-15T15:00:00-03:00'
  const input={session_id:'a',country:'US',created_at:t,is_bot:'false',path:'/'}
  const rows=funnel.countryFunnel(now,[{id:'signup',created_at:t,signup_country:'US'}],[
    input,input,{...input,session_id:'staff'},{...input,session_id:'bot',is_bot:'true'},
    {...input,session_id:'unknown',is_bot:null},{...input,session_id:'internal',path:'/admin'},
    {...input,session_id:'today',created_at:new Date(now).toISOString()},
    {...input,session_id:'out',created_at:'2026-12-09T02:59:59Z'},
  ],new Set(['staff']),[],[])
  const days=growth.growthDays(now,rows)
  days[0].visits=9000
  const totals=growth.acquisitionTotals(days)
  assert.equal(totals.visits,1,'external sessions only')
  assert.equal(totals.accounts,1)
  assert.equal(totals.range,'09/12 a 15/12')
  assert.equal(totals.last24,null)
  assert.equal(growth.acquisitionTotals(days.slice(0,7)).visits,null)
  assert.equal(growth.acquisitionTotals([]).accounts,null)
  const targets=growth.weekProgress
  for(const d of days) d.newPayers=1
  assert.equal(targets(days).newPayers,3,'week starts Monday')
  assert.equal(targets(days.slice(3)).newPayers,0)
  assert.equal(targets(days.slice(3)).before,true)
  assert.equal(targets(days.filter(d=>d.day!=='2026-12-15')).newPayers,null)
  assert.equal(targets([{day:'2026-12-21'},...Array.from({length:7},(_,i)=>({day:'2026-12-'+(20-i),newPayers:2}))]).newPayers,14)
  assert.equal(targets([{day:'2026-12-28'}]),null)
  assert.equal(growth.goalWeek.newPayers,10)
  assert.equal(growth.goalWeek.active,25)

  const charge=(user_id,extra={},name='payment_success',created_at=t)=>({user_id,name,created_at,metadata:{
    source:'stripe_webhook',stripe_subscription_id:user_id+'-sub',stripe_livemode:true,
    stripe_payment_status:'paid',amount_total:900,checkout_mode:'subscription',stripe_session_id:user_id+'-checkout',...extra}})
  const invoice={stripe_livemode:null,trial_conversion:true,stripe_invoice_id:'invoice',amount_paid:900,billing_reason:'subscription_cycle'}
  const first=funnel.firstPaidSubscriptions([
    charge('old'),charge('old',{},'payment_success','2026-05-01T00:00:00Z'),
    charge('new'),charge('new'),charge('test',{stripe_livemode:false}),charge('pending',{stripe_payment_status:'unpaid'}),
    charge('pack',{pack:'extra'}),charge('zero',{amount_total:0}),charge('renew',{billing_reason:'subscription_cycle'}),
    charge('trial',{card_trial:true,amount_total:0}),charge('trial',invoice,'subscription_invoice_paid'),
    charge('other',invoice,'subscription_invoice_paid'),charge('wrong',{card_trial:true}),
    charge('wrong',{...invoice,stripe_subscription_id:'different'},'subscription_invoice_paid'),
  ])
  assert.equal(first.length,3,'verified first charges')
  assert.equal(first.find(e=>e.user_id==='old').created_at,'2026-05-01T00:00:00Z')
  assert.ok(first.some(e=>e.user_id==='trial'))
}
run()
for(const [from,to,reason] of [
  ['filteredVisits:row.visits','filteredVisits:row.accounts+100',/external sessions only/],
  ['14+i)).filter','15+i)).filter',/week starts Monday/],
  ['m.stripe_livemode !== true && !verifiedHistoricalInvoice','false',/verified first charges/],
]){
  let applied=false
  assert.throws(()=>run((p,s)=>{
    if(!s.includes(from))return s
    applied=true
    return s.replace(from,to)
  }),reason)
  assert.ok(applied)
}
const compute=read('app/api/admin/ceo/compute.ts')
const body=compute.slice(compute.indexOf('const currentSubscriber ='),compute.indexOf('for (const p of external)',compute.indexOf('const currentSubscriber =')))
const current=Function('now','isPayingPlan',ts.transpileModule(body,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText+';return currentSubscriber')(Date.parse('2026-12-14T00:00Z'),plan=>plan!=='free'&&!plan.endsWith('_trial'))
assert.equal(current({plan:'starter',plan_expires_at:'2026-12-14T00:00Z'}),false)
assert.equal(current({plan:'starter',plan_expires_at:'2026-12-15T00:00Z'}),true)
for(const plan of ['free','creator_trial','autopilot_pilot'])assert.equal(current({plan}),false)
assert.ok(!read('components/admin/FilmMonitor.tsx').includes('live?.visitors_'))
console.log('PASS · filtered sessions, closed dates, goal week, active plans, first payments and 3 mutants')
