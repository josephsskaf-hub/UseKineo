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
