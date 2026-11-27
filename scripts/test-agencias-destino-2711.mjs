import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { NextRequest, NextResponse } from 'next/server.js'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const origin = 'https://www.usekineo.com'
const path = '/ai-shorts-for-agencies'
const campaign = '?utm_source=google&gclid=demo&from=old&tag=a&tag=b'

function loadMiddleware(packsPublic) {
  const mocks = {
    'next/server': { NextResponse },
    '@/lib/seo/aiFetchLog': { registrarLeituraDeRoboIa() {} },
    '@/lib/supabase/middleware': { updateSession: async () => NextResponse.next() },
  }
  if (packsPublic) mocks['@/lib/bulkPacksPublic'] = { BULK_PACKS_PUBLIC: true, BULK_PACK_REPLACEMENT_PATH: '/business' }
  return createOfflineLoader({ mocks, globals: { Headers } })('@/middleware.ts').middleware
}

const middleware = loadMiddleware(false)
async function visit(run, href, method, ua, cookie = '') {
  const request = new NextRequest(href, { method, headers: { host: new URL(href).host, 'user-agent': ua, cookie } })
  return run(request, { waitUntil() {} })
}

for (const ua of ['Chrome', 'AdsBot-Google', 'AdsBot-Google-Mobile', 'Googlebot']) {
  for (const method of ['GET', 'HEAD']) {
    for (const cookie of ['', 'kineo_vid=test-visitor']) {
      const response = await visit(middleware, origin + path + campaign, method, ua, cookie)
      assert.equal(response.status, 307, 'redirect before rendering')
      const target = new URL(response.headers.get('location'))
      assert.equal(target.origin, origin)
      assert.equal(target.pathname, '/business')
      assert.equal(target.hash, '#plan')
      assert.deepEqual([...target.searchParams], [['utm_source','google'], ['gclid','demo'], ['from','agencies'], ['tag','a'], ['tag','b']])
      assert.equal((await visit(middleware, target.href, method, ua, cookie)).headers.get('location'), null, 'no middleware loop')
    }
  }
}
assert.equal((await visit(loadMiddleware(true), origin + path, 'GET', 'Chrome')).headers.get('location'), null)
assert.equal((await visit(middleware, origin + path + '/guide', 'GET', 'Chrome')).headers.get('location'), null)
assert.equal((await visit(middleware, origin + path, 'POST', 'Chrome')).headers.get('location'), null)
console.log('Agency redirect passed on GET/HEAD across four agents, cookies, attribution, flag and adjacent paths.')



const legacySource = readFileSync('app/KineoLanding.tsx', 'utf8')
assert.match(legacySource, /<section id="how">\s*<div id="how-it-works"/)
const legacy = createOfflineLoader()('@/app/entrada-dominio-antigo-2611/route.ts')
const html = legacy.htmlDaEntrada2611('?utm_source=google')
assert.match(html, /id="how-it-works">\s*<h2>What Kineo does/)
for (const destination of ['/create/film','/made-with-kineo','/my-videos','/pricing','/refund']) {
  assert.ok(html.includes('href="' + origin + destination + '?utm_source=google"'))
}
for (const ua of ['Chrome','AdsBot-Google','AdsBot-Google-Mobile','Googlebot']) {
  const response = await visit(middleware, origin + '/ai-shorts/2-clicks?gclid=test', 'GET', ua)
  assert.equal(response.status, 308)
  assert.equal(response.headers.get('location'), origin + '/create/film?gclid=test')
  for (const user of [null, { id: 'fixture' }]) {
    const auth = createOfflineLoader({
      globals: { setTimeout, clearTimeout },
      mocks: {
        'next/server': { NextResponse },
        '@supabase/ssr': { createServerClient: () => ({ auth: { getUser: async () => ({ data: { user } }) } }) },
      },
    })('@/lib/supabase/middleware.ts')
    const request = new NextRequest(origin + '/my-videos?utm_source=google', { headers: { 'user-agent': ua } })
    const result = await auth.updateSession(request)
    if (user) {
      assert.equal(result.headers.get('location'), null)
    } else {
      assert.equal(result.status, 307)
      const login = new URL(result.headers.get('location'))
      assert.equal(login.origin, origin)
      assert.equal(login.pathname, '/login')
      assert.equal(login.searchParams.get('redirect'), '/my-videos?utm_source=google')
      assert.equal(login.searchParams.get('utm_source'), 'google')
    }
  }
}
console.log('Legacy fragment, display path, library authentication and tagged destinations passed.')
