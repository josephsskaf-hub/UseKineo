// Offline. Real /me handler, ledger, pagination and rate policy. No DB or provider calls.
import fs from 'node:fs'
import ts from 'typescript'
import assert from 'node:assert/strict'

function load(file, mocks = {}) {
  const result = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  })
  const exports = {}
  Function('require', 'exports', 'process', 'console', result.outputText)(id => {
    assert.ok(Object.hasOwn(mocks, id), id)
    return mocks[id]
  }, exports, { env: { NEXT_PUBLIC_SUPABASE_URL: 'mock', SUPABASE_SERVICE_ROLE_KEY: 'mock' } }, { error() {}, warn() {} })
  return exports
}

const ledger = load('lib/partnerStatement.ts')
const classes = path => new Set(fs.readFileSync(path, 'utf8').match(/\.[a-zA-Z][\w-]*/g))
const originals = classes('components/originals/originals.css')
const partner = classes('components/affiliate/partner-overview.css')
assert.ok(partner.has('.kpartner-caption'))
assert.deepEqual([...partner].filter(name => originals.has(name)), [], 'Affiliate CSS cannot style Originals on client navigation')
const now = Date.parse('2026-12-15T21:00:00Z')
const entry = (commission_amount, status = 'paid', currency = 'usd', created_at = '2026-12-15T10:20:00Z') =>
  ({ commission_amount, status, currency, created_at })
const source = [
  entry(100, 'pending', 'USD', '2026-11-16T00:00:00Z'),
  entry(300, 'approved', 'BRL', '2026-11-15T23:59:59Z'),
  entry(16, 'paid', 'brl'), entry(16, 'paid', 'brl'),
  entry(2900, 'void'), entry(2300, 'clawed_back'),
  entry(45, 'approved', 'usd', '2026-12-14T23:20:00-03:00'),
]
const statement = ledger.partnerStatement(source, 5, now)
assert.deepEqual(statement.earnings, { pending: 100, approved: 105, paid: 6, total: 211 })
assert.equal(statement.days.length, 30)
assert.deepEqual(statement.days[0], { date:'2026-11-16', cents:100 })
assert.deepEqual(statement.days.at(-1), { date:'2026-12-15', cents:51 })
assert.equal(statement.days.slice(-7).reduce((a,d) => a+d.cents, 0), 51)
assert.equal(ledger.partnerStatement([], 5, now).earnings.total, 0)
const at = t => [entry(200, 'pending', 'usd', new Date(t).toISOString())]
assert.equal(ledger.partnerStatement(at(now + 1), 5, now).earnings.total, 200)
assert.equal(ledger.partnerStatement(at(now + 5000), 5, now).days.at(-1).cents, 200)
assert.equal(ledger.partnerStatement(at(now + 5001), 5, now), null)
const midnight = Date.parse('2026-12-16T00:00:00.000Z')
assert.equal(ledger.partnerStatement(at(midnight), 5, midnight - 1), null)
assert.equal(ledger.partnerStatement(at(midnight), 5, midnight).days.at(-1).cents, 200)
for (const corrupted of [entry(null), entry(2, 'other'), entry(5, 'pending', 'EUR'), entry(7, 'approved', 'brl', 'bad')]) {
  assert.equal(ledger.partnerStatement([entry(5000), corrupted], 5, now), null)
}

const read = load('lib/supabase/readAll.ts', { '../serverEvents': {} })
const run = async (mode = 'active') => {
  const pages = []
  const fixture = { id: 'test-partner', code: 'DEMA7777', status: 'active', commission_rate: .30, created_at: mode==='new' ? '2026-10-14T03:00:00Z' : '2026-10-10T00:00:00Z' }
  const db = { from(table) {
    const filters = {}
    return {
      select() { return this },
      eq(key,value) { filters[key]=value; return this },
      order(key) { assert.equal(key,'id'); return this },
      async range(start,end) {
        assert.equal(table, 'affiliate_commissions')
        assert.deepEqual(filters,{affiliate_id:fixture.id})
        pages.push(start)
        if (start && mode === 'partial') return {data:null, error:{message:'offline'}}
        return { data:Array.from({length: start ? 1 : end-start+1}, (_,i) => ({
          ...entry(10,'paid','usd','2026-01-01T00:00:00Z'),id:i+start,private_data:'forbidden'
        })) }
      },
      async maybeSingle() {
        if (table === 'affiliates') {
          assert.deepEqual(filters,{user_id:'owner'})
          return mode === 'unavailable' ? {error:{}} : {data:fixture}
        }
        return {error:{}}
      },
      then(resolve) { resolve(mode==='nocount' ? {error:{}} : {count:0}) },
    }
  }}
  const { GET } = load('app/api/affiliate/me/route.ts', {
    '@/lib/affiliatePaidViews': { readPaidViews: async () => [] },
    'next/server': { NextResponse:{json:(body,res)=>({body,status:res?.status??200})} },
    '@/lib/supabase/server': { createClient:()=>({auth:{getUser:async()=>({data:{user:mode==='anon'?null:{id:'owner'}}})}}) },
    '@supabase/supabase-js':{createClient:()=>db},
    '@/lib/affiliateCoupon':{mintCouponIfMissing:async()=>null},
    '@/lib/settlementCurrency':{BRL_PER_USD_HOUSE:5},
    '@/lib/affiliateCommission':load('lib/affiliateCommission.ts'),
    '@/lib/partnerPack':{}, '@/lib/affiliatePostStats':{readAffiliateLinkStats:async()=>({available:false})},
    '@/lib/supabase/readAll':read, '@/lib/partnerStatement':ledger,
  })
  return { ...await GET(), pages }
}
const ok = await run()
assert.deepEqual(ok.pages,[0,1000])
assert.equal(ok.status,200)
assert.equal(ok.body.earnings.total,10010)
assert.equal(ok.body.recent.length,20)
assert.equal(ok.body.commission_days.length,30)
assert.equal(ok.body.affiliate.commission_rate,.4)
assert.doesNotMatch(JSON.stringify(ok.body),/forbidden|test-partner|owner/)
assert.equal((await run('new')).body.affiliate.commission_rate,.3)
// Both the header and the terms must display the owner's rate, including
// legacy agreements. The Business exception uses the two published rates.
const page = fs.readFileSync('app/(dashboard)/affiliate/page.tsx','utf8')
const terms = page.match(/<p data-testid="affiliate-payout-terms"[^>]*>([\s\S]*?)<\/p>/)?.[1]
assert.ok(terms)
assert.match(page, /<PartnerOverview rate=\{ratePct\}/)
assert.match(terms, /\{ratePct\}/)
assert.match(terms, /\{BUSINESS_AFFILIATE_COMMISSION_PCT\}/)
assert.match(terms, /\{AGENCY_BUSINESS_COMMISSION_PCT\}/)
assert.doesNotMatch(terms, /AFFILIATE_BUSINESS_TERMS|\{AFFILIATE_COMMISSION_PCT\}|\d+%/)
const rules = load('lib/affiliateCommission.ts')
for (const partner of ['creator','agency']) {
  const displayed = partner === 'agency' ? rules.AGENCY_BUSINESS_COMMISSION_PCT : rules.BUSINESS_AFFILIATE_COMMISSION_PCT
  assert.equal(displayed, Math.round(100 * rules.affiliateCommissionRateForPlan(.45,'business','2026-09-10',partner))+'%')
}
assert.equal((await run('partial')).body.earnings,undefined)
assert.equal((await run('nocount')).body.stats,undefined)
assert.equal((await run('anon')).status,401)
assert.equal((await run('unavailable')).status,503)
console.log('PASS /me owner, 1001 commissions, failed page, rate, USD, BRL, UTC, reversals, unknown data')
