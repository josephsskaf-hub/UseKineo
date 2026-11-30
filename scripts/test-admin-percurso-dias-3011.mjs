import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const load = createOfflineLoader()
const { visitHistory, visitDayWindow, visitJourney } = load('lib/admin/visitJourney.ts')
const account = '24fa6821-0bc8-4a5a-a131-d6dd1dafd11a'
const other = '744beae1-0e3f-44a1-b1be-5512c5e682be'
const first = '14051464-e9ba-4c77-a563-a355a9873fa9'
const second = 'de40ac7d-b44b-44f7-a58f-acde0d3ebf45'
const reload = '98acfdfb-b3d9-4bb2-89dc-08bce4f754ab'
const row = (created_at, name, path, session_id, visit_document, user_id = account) => ({
  created_at, name, path, session_id, user_id, is_bot: 'false', metadata: { visit_document },
})
const day1 = '2026-11-28'
const day2 = '2026-11-29'
const rows = [
  row('2026-11-29T02:50:00Z', 'visit_page_seen', '/create/image?private=secret', 'one', first),
  row('2026-11-29T02:52:00Z', 'image_downloaded', '/create/image', 'one', first),
  row('2026-11-29T03:00:00Z', 'visit_page_seen', '/library', 'two', second),
  row('2026-11-29T03:00:15Z', 'visit_tab_hidden', '/library', 'two', second),
  row('2026-11-29T03:02:00Z', 'visit_page_seen', '/library', 'two', second),
  row('2026-11-29T03:03:00Z', 'visit_credit_offer_visible', '/library', 'two', second),
  row('2026-11-29T03:04:00Z', 'video_downloaded', '/v/sensitive', 'two', second),
  row('2026-11-29T03:05:00Z', 'visit_page_seen', '/library', 'two', reload),
  row('2026-11-29T03:05:30Z', 'visit_credit_offer_visible', '/create/ads', 'two', reload, other),
  row('2026-11-29T03:06:00Z', 'video_downloaded', '/create/ads', 'two', second, other),
  row('2026-11-29T03:06:30Z', 'recarga_assinante_shown', '/pricing', 'two', null),
  row('2026-11-29T03:07:00Z', 'image_downloaded', '/admin/clients', 'two', reload),
].reverse()

const [initial] = visitHistory(rows, account, day1)
const [back, fresh] = visitHistory(rows, account, day2)
assert.equal(visitHistory(rows, account, day1).length, 1)
assert.equal(visitHistory(rows, account, day2).length, 2)
assert.equal(initial.entryPage, '/create/image')
assert.deepEqual(Array.from(initial.steps, s => s.action), ['Página observada', 'Pediu o download da imagem'])
assert.equal(back.first, '2026-11-29T03:00:00Z')
assert.equal(back.entryPage, '/library')
assert.deepEqual(Array.from(back.steps, s => s.action), ['Página observada','Aba ficou oculta','Voltou à aba','Oferta de créditos exibida','Página observada','Pediu o download do vídeo'])
assert.equal(back.steps.at(-1).page, '/v/…')
assert.equal(fresh.label, 'Outro trecho da mesma sessão')
assert.deepEqual(Array.from(fresh.steps, s => s.action), ['Página observada'])
assert.equal(visitJourney(rows, account).page, '/library')
assert.doesNotMatch(JSON.stringify([initial, back, fresh]), /private|sensitive|de40ac7d|create\/ads/)
assert.equal(new Date(visitDayWindow(day2).start).toISOString(), '2026-11-29T03:00:00.000Z')
assert.equal(new Date(visitDayWindow(day2).end).toISOString(), '2026-11-30T03:00:00.000Z')
for (const day of ['2026-02-30', '2026-1-01', '', 'garbage']) assert.equal(visitDayWindow(day), null)

let admin = true
const calls = []
const chain = new Proxy({}, { get: (_, name) => (...args) => { calls.push([name, ...args]); return chain } })
const route = createOfflineLoader({
  globals: { Response },
  mocks: {
    'next/server': { NextResponse: Response },
    '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: {email:'fixture'} } }) } }) },
    '../../_shared/db': { isAdminEmail: () => admin, serviceClient: () => ({ from: () => chain }) },
    '@/lib/supabase/readAll': { readAll: async build => { build(); return { data: rows.map(r => ({...r, visit_document:r.metadata.visit_document})), error:null } } },
  }
})('app/api/admin/live/visit/route.ts')
const request = suffix => new Request('https://local.invalid/api/admin/live/visit?account=' + account + suffix)
admin = false
assert.equal((await route.GET(request('&day='+day1))).status,403)
assert.equal(calls.length,0)
admin = true
assert.equal((await route.GET(request('&day=2026-02-30'))).status,400)
assert.equal((await route.GET(request('&day='+day1+'&day='+day2))).status,400)
const history = await route.GET(request('&day='+day2))
assert.equal(history.headers.get('cache-control'),'private, no-store')
assert.equal((await history.json()).entries.length,2)
assert.ok(calls.some(x => x.join() === 'eq,user_id,' + account))
assert.ok(calls.some(x => x.join() === 'gte,created_at,2026-11-29T03:00:00.000Z'))
assert.ok(calls.some(x => x.join() === 'lt,created_at,2026-11-30T03:00:00.000Z'))
calls.length = 0
assert.ok((await (await route.GET(request(''))).json()).journey)
assert.ok(!calls.some(x => x[0] === 'lt'))
console.log('PASS: two days in Brasília, the return to the same tab, reload, offer and downloads scoped to their documents, owner isolation, private response and bounded daily query.')

const current = '2026-11-30'
const now = Date.parse('2026-11-30T18:00:00Z')
class FixedDate extends Date {
  static now() { return now }
}
const fixture = Array.from({ length: 1001 }, (_, i) => ({
  ...row(new Date(now - 2000 - i).toISOString(), 'image_downloaded', '/create/image', 'one', first),
  visit_document: first,
}))
const upperBounds = []
const pageQuery = () => {
  let upper
  const page = {
    select() { return page }, eq() { return page }, gte() { return page }, not() { return page }, order() { return page },
    lt(_column, value) { upper = Date.parse(value); upperBounds.push(value); return page },
    async range(from, to) {
      const visible = fixture.filter(event => Date.parse(event.created_at) < upper)
      if (!from) fixture.unshift({
        ...row(new Date(now + 1).toISOString(), 'image_downloaded', '/create/image', 'one', first),
        visit_document: first,
      })
      return { data: visible.slice(from, to + 1), error: null }
    },
  }
  return page
}
const stable = createOfflineLoader({
  globals: { Response, Date: FixedDate },
  mocks: {
    'next/server': { NextResponse: Response },
    '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: {email:'fixture'} } }) } }) },
    '../../_shared/db': { isAdminEmail: () => true, serviceClient: () => ({ from: pageQuery }) },
    '../serverEvents': { writeServerEvent: () => assert.fail('read-only query must not emit events') },
  }
})('app/api/admin/live/visit/route.ts')
const pinned = await (await stable.GET(request('&day='+current))).json()
assert.deepEqual(upperBounds,[new Date(now).toISOString(),new Date(now).toISOString()])
assert.equal(pinned.entries[0].steps.filter(s => s.action === 'Pediu o download da imagem').length,1001)
const afterNavigation = visitHistory([
  row('2026-11-29T12:00:00Z', 'visit_page_seen','/library','two',second),
  row('2026-11-29T12:01:00Z', 'visit_tab_hidden','/library','two',second),
  row('2026-11-29T12:02:00Z', 'visit_page_seen','/images','two',second),
],account,day2)[0]
assert.deepEqual(Array.from(afterNavigation.steps, s => s.action),['Página observada','Aba ficou oculta','Voltou à aba'])
console.log('PASS: new events between pages do not change today’s cut or repeat downloads; a return following a route change is displayed once.')
