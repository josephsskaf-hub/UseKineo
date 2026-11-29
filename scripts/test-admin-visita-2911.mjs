import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const account = '01234567-890a-4bcd-8def-0123456789ab'
const load = createOfflineLoader()
const { visitJourney, finalPaths } = load('lib/admin/visitJourney.ts')
const { visitPage } = load('lib/visitPage.ts')
const doc = '01234567-890a-4bcd-8def-000000000001'
const duplicate = '01234567-890a-4bcd-8def-000000000002'
const event = (second, name, path, extra = {}) => ({
  user_id: account, session_id: 'tab-1', created_at: new Date(1780000000000 + second * 1000).toISOString(),
  name, path, is_bot: 'false', ...extra, metadata: { visit_document: doc, ...extra.metadata },
})
const rows = [
  event(1, 'visit_page_seen', '/create/image?prompt=private'),
  event(2, 'image_result_seen', '/create/image', { metadata: { model: 'schnell', prompt: 'private' } }),
  event(3, 'image_result_seen', '/create/image', { metadata: { model: 'schnell' } }),
  event(4, 'visit_active_heartbeat', '/create/image'),
  event(5, 'visit_page_seen', '/pricing'),
  event(6, 'pricing_view', '/pricing'),
  event(7, 'visit_tab_hidden', '/pricing'),
  event(8, 'payment_success', '/api/stripe', { session_id: 'server', is_bot: null }),
  event(9, 'visit_page_seen', '/library', { user_id: 'someone-else' }),
  event(10, 'visit_page_seen', '/admin/clients'),
  event(11, 'visit_page_seen', '/create/cartoon', { is_bot: 'true' }),
].reverse()
const journey = visitJourney(rows, account)
assert.equal(journey.page, '/pricing')
assert.equal(journey.hidden, true)
assert.equal(journey.steps.length, 6)
const copied = [
  event(16, 'visit_tab_hidden', '/library', {metadata:{visit_document:duplicate}}),
  event(15, 'visit_page_seen', '/create/image'),
  event(14, 'visit_page_seen', '/library', {metadata:{visit_document:duplicate}}),
  ...rows,
]
const isolated = visitJourney(copied, account)
assert.equal(isolated.page, '/create/image')
assert.equal(isolated.hidden, false)
assert.ok(isolated.steps.every(step => step.page !== '/library'))
assert.equal(visitJourney([{...rows.at(-1),metadata:{}}], account),null)
assert.equal(journey.steps.filter(x => x.action.includes('FLUX Schnell')).length, 2)
assert.ok(journey.steps.every((x,i,a) => i === 0 || x.at >= a[i-1].at))
assert.ok(!JSON.stringify(journey).includes('private'))
assert.equal(visitJourney([event(12, 'visit_page_seen', '/pricing'), ...rows], account).hidden, false)
assert.equal(visitJourney([event(12, 'visit_page_seen', '/library', {session_id:'tab-2'}), ...rows], account).steps.length, 1)
assert.equal(visitJourney([event(12, 'visit_page_seen', '/library', {user_id:null})], account), null)
assert.equal(visitPage('/v/private-id?access=secret'), '/v/…')
assert.equal(visitPage('/private@email.example'), '/…')
assert.equal(visitPage('//external.test'), null)
assert.equal(visitPage('/auth/callback'), null)
assert.equal(finalPaths([{journey},{journey},{journey:null}])[0].join('|'), '/create/image → /pricing|2')
let admin = false, touched = false
const chain = new Proxy({}, {get: () => () => chain})
const api = createOfflineLoader({globals:{ Response }, mocks:{
  'next/server':{ NextResponse:Response },
  '@/lib/supabase/server':{createClient:()=>({auth:{getUser:async()=>({data:{user:{email:'local'}}})}})},
  '../../_shared/db':{isAdminEmail:()=>admin,serviceClient:()=>{touched=true;return {from:()=>chain}}},
  '@/lib/supabase/readAll':{readAll:async build=>{build();return {data:rows.map(row=>({...row,visit_document:row.metadata.visit_document,model:row.metadata.model})),error:null}}},
}})('app/api/admin/live/visit/route.ts')
const request = uid => ({url:'https://example.test/admin?account='+uid})
assert.equal((await api.GET(request(account))).status,403)
assert.equal(touched,false)
admin=true
assert.equal((await api.GET(request('unexpected'))).status,400)
assert.equal(touched,false)
const response=await api.GET(request(account))
assert.equal(response.status,200)
assert.equal(response.headers.get('cache-control'),'private, no-store')
assert.equal((await response.json()).journey.page,'/pricing')
console.log('PASS · ordem, duas imagens, retorno da aba, isolamento de sessão e titular, privacidade, contagem e acesso admin.')

// Exercise the actual client effect without a browser identity or network.
const documentStub = new EventTarget()
documentStub.visibilityState = 'visible'
const sent = []
let actor = null, pathname = '/pricing', clock = 0
const cleanups = []
const signal = createOfflineLoader({
  globals: { document: documentStub, Date: { now: () => clock } },
  mocks: {
    react: { useState: () => [actor, () => {}], useEffect: cb => cleanups.push(cb()) },
    'next/navigation': { usePathname: () => pathname },
    '@/lib/supabase/client': { createClient: () => ({auth: { onAuthStateChange: () => ({ data: {subscription: {unsubscribe() {}}} }) }}) },
    '@/lib/analytics': { observeVisitDocument: () => {}, trackClosedEvent: (name, metadata, path) => sent.push({name,metadata,path}) },
  },
})('components/VisitPageSignal.tsx').default
const unmount = () => cleanups.splice(0).forEach(clean => clean?.())
signal(); unmount()
assert.equal(sent.length,0)
actor = account; pathname='/admin/clients'; signal(); unmount()
assert.equal(sent.length,0)
pathname='/create/image?idea=private'; signal()
assert.equal(sent.at(-1).path,'/create/image')
clock = 59_999; documentStub.dispatchEvent(new Event('pointerdown'))
assert.equal(sent.length,1)
clock=60_000; documentStub.dispatchEvent(new Event('pointerdown'))
documentStub.dispatchEvent(new Event('keydown'))
assert.equal(sent.length,2)
documentStub.visibilityState='hidden'; documentStub.dispatchEvent(new Event('visibilitychange'))
clock=150_000; documentStub.dispatchEvent(new Event('keydown'))
documentStub.visibilityState='visible'; documentStub.dispatchEvent(new Event('visibilitychange'))
unmount(); documentStub.dispatchEvent(new Event('keydown'))
assert.equal(sent.map(x => x.name).join(','), 'visit_page_seen,visit_active_heartbeat,visit_tab_hidden,visit_page_seen')
assert.ok(sent.every(x=>Object.keys(x.metadata).length===0))
console.log('PASS · navegação autenticada, visibilidade, limite de atividade e remoção dos ouvintes.')
