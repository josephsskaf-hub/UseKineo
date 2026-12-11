import assert from 'node:assert/strict'

export async function testPostCheckout(harness) {
  const release = 'lib/growth/checkoutPostRelease1012.ts'
  assert.equal(harness.makeEnv({ checkoutPostMode: 'release' }).world.load(release).CHECKOUT_POST_IGUAL_1012, true)
  const legacy = harness.makeEnv({ checkoutPostMode: 'off' })
  assert.equal(legacy.world.load(release).CHECKOUT_POST_IGUAL_1012, false)
  const req = harness.fakeReq(harness.ORIGIN + '/api/stripe/checkout?tier=basic&billing=monthly')
  const direct = await legacy.checkout.GET(req)
  assert.equal(harness.creates(legacy).length, 1)
  assert.match(direct.headers.get('location'), /^https:\/\/checkout\.stripe\.com\//)
  await exercise(harness, {})
  await assert.rejects(exercise(harness, { 'app/api/stripe/checkout/route.ts': [{
    label: 'fresh guest nonce on every submission',
    apply: s => s.replace('readGuestNonce(req.cookies.get(GUEST_CHECKOUT_NONCE_COOKIE)?.value) ?? mintGuestNonce()', 'mintGuestNonce()'),
  }] }), e => e.code === 'ERR_ASSERTION' && e.message.includes('same provider key'))
  console.log('Different buyer key on repeat submission detected.')
}

async function exercise({ makeEnv, newBrowser, creates, fakeReq, requestBrowser, ORIGIN }, changes) {
  const env = makeEnv({ checkoutPostMode: 'release', transforms: changes })
  const browser = newBrowser()
  const url = ORIGIN + '/api/stripe/checkout?tier=basic&billing=monthly&intent_campaign=organic&kc=1&tag=a&tag=b'
  function request(method, extra = {}) {
    const headers = {origin: ORIGIN, referer: ORIGIN + '/pricing', 'content-type': 'application/x-www-form-urlencoded', 'x-vercel-ip-country':'US', ...extra}
    const req = new Request(url, {method, headers, body: method === 'POST' ? 'checkout_confirm=1' : undefined})
    return Object.assign(req, { nextUrl: new URL(url), cookies: fakeReq(url, {cookies:browser.cookies}).cookies })
  }
  let expectedHtml
  for (const props of [{}, {'sec-fetch-user':'?1'}, {purpose:'prefetch'}, {'user-agent':'Synthetic preview'}]) {
    const result = await env.checkout.GET(request('GET', props))
    assert.equal(result.status, 200)
    const html = await result.text()
    assert.match(html, /method="post"/)
    expectedHtml ??= html
    assert.equal(html, expectedHtml)
  }
  const head = await env.checkout.GET(request('HEAD'))
  assert.equal(await head.text(), '')
  assert.equal(creates(env).length, 0)
  const post = (headers) => requestBrowser.run(browser, () => env.checkout.POST(request('POST', headers)))
  assert.equal((await post()).status, 200)
  browser.cookies.kineo_guest_checkout = head.headers.get('set-cookie').match(/kineo_guest_checkout=([^;]+)/)[1]
  browser.cookies.sf_aff = 'ABCDEFGH'
  assert.equal((await post({origin: 'https://other.test'})).status, 403)
  assert.equal((await post({purpose: 'preview'})).status, 204)
  assert.equal(creates(env).length, 0)
  const results = await Promise.all([post(),post()])
  const calls = creates(env)
  assert.equal(calls.length, 2, 'both POSTs reach simulated provider: '+JSON.stringify([env.logs.slice(-2), results.map(r=>[r.status,r.headers.get('location')])]))
  assert.ok(calls[0].idempotencyKey)
  assert.equal(calls[0].idempotencyKey, calls[1].idempotencyKey, 'same provider key')
  assert.deepEqual(calls[0].params, calls[1].params)
  assert.equal(env.stripe.sessionStore.size, 1)
  assert.equal(calls[0].params.metadata.aff_code, 'ABCDEFGH')
  assert.match(JSON.stringify(calls[0].params), /organic/)
  const destinations = results.map(r => { assert.equal(r.status, 303);return r.headers.get('location') })
  assert.ok(destinations[0])
  assert.equal(destinations[0], destinations[1])
  console.log('GET/HEAD uniform, native POST, invalid origin and preview, simultaneous guest POSTs with one Stripe session, attribution and 303 destination passed.')
}
