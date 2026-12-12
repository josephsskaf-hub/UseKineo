// Run with node scripts/test-compra-sem-login-2026-10-06.mjs --episodio-1212
// Both HTTP handlers run unmodified. Supabase, Stripe and every network call use the offline harness.
import assert from 'node:assert/strict'
import { createHash, randomUUID } from 'node:crypto'

export async function testEpisodeCheckout({ makeEnv, newBrowser, creates, fakeReq, requestBrowser, ORIGIN }) {
  const env = makeEnv({ checkoutPostMode: 'release' })
  const owner = env.db.seedUser({ email: 'episode-owner@example.invalid' })
  const other = env.db.seedUser({ email: 'other-owner@example.invalid' })
  const browser = newBrowser()
  browser.userId = owner.id
  env.state.browser = browser
  const act = fn => requestBrowser.run(browser, fn)
  const intent = 'library_episode2_upgrade'
  const campaign = env.world.load('lib/offers/mrrConversion.ts').MRR_CONVERSION_VERSION + '_pricing_basic_monthly'
  const query = 'tier=basic&billing=monthly&intro=1'
  const open = async (attempt = '') => {
    const origin = attempt ? intent + '&mrr_campaign=' + campaign + '&m1_attempt=' + attempt : campaign
    const url = ORIGIN + '/api/stripe/checkout?' + query + '&intent_campaign=' + origin
    const req = method => Object.assign(new Request(url, {
      method, body: method === 'POST' ? 'checkout_confirm=1' : undefined,
      headers: { origin: ORIGIN, referer: ORIGIN + '/pricing', 'x-vercel-ip-country': 'US',
        'content-type': 'application/x-www-form-urlencoded' },
    }), { nextUrl: new URL(url), cookies: fakeReq(url, {cookies:browser.cookies}).cookies })
    const n = creates(env).length
    const head = await act(() => env.checkout.GET(req('HEAD')))
    assert.equal(creates(env).length, n)
    const cookie = head.headers.get('set-cookie')
    if (cookie) browser.cookies.kineo_guest_checkout = cookie.match(/kineo_guest_checkout=([^;]+)/)[1]
    const response = await act(() => env.checkout.POST(req('POST')))
    assert.equal(response.status, 303)
    const sid = response.headers.get('location')?.match(/cs_test_[A-Za-z0-9]+/)?.[0]
    assert(sid, 'the signed-in POST should reach the mock checkout')
    return { sid, call: creates(env).at(-1), session: env.stripe.sessionStore.get(sid) }
  }
  const normal = await open()
  const idA = randomUUID(), idB = randomUUID()
  const a = await open(idA), again = await open(idA), b = await open(idB)
  assert.equal(again.sid, a.sid)
  assert.equal(again.call.idempotencyKey, a.call.idempotencyKey)
  assert.notEqual(a.sid, b.sid)
  assert.notEqual(a.call.idempotencyKey, b.call.idempotencyKey)
  assert.equal(env.stripe.sessionStore.size, 3)
  const rows = env.db.events('checkout_started')
  assert.equal(rows.length, 3, 'repeating a click must not count twice')
  assert(!normal.call.params.success_url.includes('m1_attempt'))
  assert(!normal.call.params.cancel_url.includes('m1_attempt'))
  for (const [record,id] of [[a,idA],[b,idB]]) {
    const p = record.call.params
    assert(p.success_url.includes('session_id={CHECKOUT_SESSION_ID}'))
    for (const field of ['success_url','cancel_url']) {
      assert.equal(new URL(p[field]).searchParams.get('m1_attempt'), id)
      assert(!p[field].includes(owner.id))
    }
    for (const field of ['line_items','discounts','currency','allow_promotion_codes','mode']) {
      assert.deepEqual(p[field], normal.call.params[field], field)
    }
    for (const meta of [p.metadata,p.subscription_data.metadata]) {
      assert.equal(meta.intent_campaign, intent)
      assert.equal(meta.mrr_campaign, campaign)
    }
    const receipt = rows.find(r => r.metadata.stripe_session_id === record.sid)
    assert.equal(receipt.user_id, owner.id)
    assert.equal(receipt.metadata.episode_attempt_hash,createHash('sha256').update(id).digest('hex'))
    assert(!JSON.stringify(receipt).includes(id))
  }

  const verify = env.world.load('app/api/checkout/episode-return/route.ts')
  const check = async (id, sid = '', expected = false, extra = '') => {
    const url = ORIGIN + '/api/checkout/episode-return?' + query + '&m1_attempt=' + id +
      (sid ? '&session_id=' + sid : '') + extra
    const res = await act(() => verify.GET(fakeReq(url)))
    const body = await res.json()
    assert.equal(body.ok, expected, 'receipt ' + (sid ? 'success' : 'cancel') + ', expected ' + expected)
    assert.deepEqual(Object.keys(body), ['ok'])
  }
  await check(idA,'',true)
  await check(idA,a.sid)
  Object.assign(a.session, {livemode:true,status:'complete',payment_status:'paid'})
  await check(idA,a.sid,true)
  await check(idB,a.sid)
  await check(idA,b.sid)
  await check(idA,a.sid,false,'&session_id='+a.sid)
  await check(idA,'',false,'&tier=pro')
  await check(idA,'',false,'&m1_attempt='+idB)
  for (const actor of [other.id,null]) {
    browser.userId=actor
    await check(idA,a.sid)
    await check(idA)
  }
  browser.userId=owner.id
  await check(idA,a.sid,true)
  assert.equal(creates(env).length,4,'verification never creates another checkout')
  console.log('M1 POST, session idempotency, two attempts, price parity, owner, receipt and paid-session verification passed offline')
}
