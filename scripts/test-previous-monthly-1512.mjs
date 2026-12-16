// Offline. No browser accounts, Stripe, Supabase, generation or email.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import ts from 'typescript'
import vm from 'node:vm'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const load = createOfflineLoader({ globals: { AbortSignal } })
const { previousMonthlyOffer } = load('lib/billing/previousMonthlyOffer.ts')
const { monthlyFirstMonthDecision } = load('lib/billing/monthlyFirstMonthOffer.ts')
const H = 3600000
const createdAt = Date.parse('2026-01-01T00:00:00Z')
const now = createdAt + 10 * H
const decision = monthlyFirstMonthDecision({ live: true, tier:'starter', isAnnual:false, signedIn:true, accountCreatedAt: new Date(createdAt).toISOString(), hasPaid:false, nowMs:now })
const end = decision.endsAtMs
const input = {decision, now, userId:'u', tier:'starter', competingOffer:false, hasPaid:false, locale:'pt-BR'}
let queries = 0
const proof = {name:'checkout_started', path:'/api/stripe/checkout', user_id:'u', created_at:new Date(createdAt + H).toISOString(),
  metadata: {tier:'starter',billing:'monthly',monthly_first_month_3h_applied:true,monthly_first_month_3h_ends_at:new Date(end).toISOString()}}
function store(row = proof, error = null) {
  return () => {
    queries++
    let match = true
    return {
      from(table) {assert.equal(table,'events'); return this},
      select(field){assert.equal(field,'id'); return this},
      eq(k,v){match &&= row[k]===v;return this},
      gte(k,v){match &&= row[k]>=v;return this},
      lte(k,v){match &&= row[k]<=v;return this},
      contains(k,obj){match &&= Object.keys(obj).every(x=>row[k][x]===obj[x]);return this},
      limit(n){assert.equal(n,1);return this},
      abortSignal(signal){assert.ok(signal);return {data:match?[{id:'evt'}]:[],error}},
    }
  }
}
for (const x of [{hasPaid:true},{hasPaid:null},{competingOffer:true},{tier:'other'},{now:end-1},{now:end+H-1},
  {now:end+24*H},{decision:{...decision,reason:'switch_off'}},{decision:{...decision,apply:true}}]) {
  assert.equal(await previousMonthlyOffer({...input,...x},store()),null)
}
assert.equal(queries,0)
assert.match(await previousMonthlyOffer(input,store()),/Seu desconto de 30%/)
for (const locale of ['en-US','fr','de','it','es']) assert.match(await previousMonthlyOffer({...input,locale},store()),/30\s?%/)
for(const row of [{user_id:'other'},{path:'/other'},{name:'other'},{created_at:new Date(end+1).toISOString()},
  ...[{tier:'pro'},{billing:'annual'},{monthly_first_month_3h_applied:false},{monthly_first_month_3h_ends_at:'other'}].map(m=>({metadata:{...proof.metadata,...m}}))])
  assert.equal(await previousMonthlyOffer(input,store({...proof,...row})),null)
assert.equal(await previousMonthlyOffer(input,store(proof,{})),null)
assert.equal(await previousMonthlyOffer(input,()=>{throw new Error('timeout')}),null)
const source=fs.readFileSync('app/api/stripe/checkout/route.ts','utf8')
const notice=source.slice(source.indexOf('  const returnNotice ='),source.indexOf('  // A recovery banner displays'))
assert.ok(notice.includes('previousMonthlyOffer(') && source.includes('custom_text: sessionParams.custom_text'))
const block=ts.transpile('(async()=>{'+notice+'})()', {target:ts.ScriptTarget.ES2022})
for (const change of [{},{discountApplied:true},{checkoutRecovery:true},{rawPromo:'partner'},{affiliateOffer:{}},{wantsTrial:true},{isAnnual:true},{privatePackPromo:true},{promisedPublicPromo:true}]) {
  const sessionParams={custom_text:{submit:{message:'base'}},line_items:[{price:'regular'}]}
  const ctx={sessionParams, user:{id:'u'}, profile:{has_paid:false}, monthlyFirstMonth:decision, tier:'starter',
    isAnnual:false,wantsTrial:false,checkoutRecovery:false,discountApplied:false,rawPromo:'',affiliateOffer:null,promisedPublicPromo:null,privatePackPromo:false,
    req:{nextUrl:new URL('https://example.test/?ui_lang=pt')}, checkoutValueContext:{submitMessage:'base'},checkoutMetadata:{},
    previousMonthlyOffer:(params)=>previousMonthlyOffer({...params,now},store()),...change}
  await vm.runInNewContext(block,ctx)
  assert.equal(sessionParams.custom_text.submit.message.includes('Seu desconto'),Object.keys(change).length===0)
  assert.deepEqual(sessionParams.line_items,[{price:'regular'}])
  assert.equal(sessionParams.discounts,undefined)
}
console.log('OK · notice only after the same account, plan and expired monthly offer, unchanged amounts')
