// ADMIN-PESSOAS-AO-VIVO-1212. Execute the real GET, reader, cache and reviewer joins without credentials.
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const now = Date.parse('2026-12-12T14:30:00Z')
const when = seconds => new Date(now - seconds * 1000).toISOString()
const doc = '42a7941b-c38b-4350-8f9c-78faff0a6a0e'
const signal = (user_id, seconds, path, more = {}) => ({
  name: 'visit_page_seen', user_id, session_id: 's', path, created_at: when(seconds),
  metadata: { is_bot: false, visit_document: doc }, ...more,
})
const job = (user_id, name, session_id, seconds, meta) => ({
  user_id, name, session_id, created_at: when(seconds),
  path: meta.path || (name === 'compose_submission_claim' ? '/api/compose' : '/api/generate-video-cinematic'),
  metadata: { generation_id: session_id, ...meta },
})
const movie = (user_id, id, age, more = {}) => ({
  id, user_id, render_id: 'r-' + id, status: 'completed', created_at: when(age),
  title: 'Movie ' + id, duration: 15, video_url: 'https://media.invalid/' + id, final_video_url: null, ...more,
})
const note = (id, nota, fonte = 'gemini') => ({ link: 'https://media.invalid/' + id, nota, fonte, produto: 'filme', updated_at: when(1) })
function fixture() {
  const users = ['ana', 'leo', 'nia', 'rui', 'team', 'bot', 'old', 'api', 'future', 'dry', 'hold']
  return {
    profiles: users.map(id => ({ id, email: id + '@example.invalid', signup_country: 'CA' })),
    events: [
      signal('ana', 10, '/create/film?token=secret'), signal('ana', 19, '/'),
      signal('ana', 4, '/pricing', { name: 'visit_tab_hidden', metadata: { is_bot: false, visit_document: doc.replace('4', '6') } }),
      signal('ana', 1, '/api/cinematic-clip-status', { name: 'cinematic_client_poll' }),
      signal('leo', 40, '/create/cartoon'), signal('leo', 20, '/create/cartoon', { name: 'visit_tab_hidden' }),
      signal('nia', 30, '/v/private-token'), signal('rui', 25, '/history', { name: 'visit_active_heartbeat' }),
      signal('team', 1, '/'), signal('old', 301, '/'), signal('future', -15, '/'),
      signal('bot', 1, '/pricing', { metadata: { is_bot: true, visit_document: doc } }), signal('api', 1, '/api/secret'),
      signal('dry', 2, '/'), signal('hold', 4, '/pricing'),
      job('ana', 'generation_attempt_opened', 'attempt-g', 61, { topic_hint: 'HOOK: First title', duration: 15 }),
      job('ana', 'cinematic_submission_claim', 'attempt-g', 60, { status: 'settled' }),
      job('ana', 'generation_stage_error', 'other-session', 8, { generation_id: null, path: '/api/generate-script' }),
      job('leo', 'generation_attempt_opened', 'attempt-g', 51, { topic_hint: 'Wrong person' }),
      job('leo', 'cinematic_submission_claim', 'attempt-g', 50, { status: 'settled' }),
      job('leo', 'compose_submission_claim', 'attempt-g', 42, { status: 'done', topic: 'Fox', duration: 30 }),
      job('nia', 'compose_submission_claim', 'attempt-r', 36, { status: 'pending' }),
      job('nia', 'generation_stage_error', 'attempt-r', 30, {}),
      job('rui', 'compose_submission_claim', 'attempt-r', 90, { status: 'done', render_id: 'r-new' }),
      job('dry', 'generation_attempt_opened', 'attempt-d', 51, { dry_run: true }),
      job('dry', 'cinematic_submission_claim', 'attempt-d', 50, { status: 'settled' }),
      job('hold', 'compose_submission_claim', 'attempt-h', 50, { status: 'pending', quality_rejection: {} }),
    ],
    videos: [
      movie('ana', 'old', 600000, { video_url: null, final_video_url: 'https://media.invalid/alternate' }),
      movie('ana', 'bad', 2, { status: 'failed' }),
      movie('ni2', 'copy', 1000, { final_video_url: 'https://media.invalid/shared' }),
      movie('nia', 'shared', 100), movie('leo', 'zero', 500),
      movie('rui', 'previous', 601), movie('rui', 'new', 33),
    ],
    film_review_notes: [note('previous', 10), note('zero', 0, 'revisor'), note('shared', 8), note('alternate', 8.5),
      note('new', 7, 'auto'), note('new', 11)],
  }
}

function world(tables, mutant) {
  let login = 'admin', queries = 0, fail = false, clients = 0
  const get = (row, key) => {
    const [k, field] = key.split(/->>?/)
    if (!field) return row[k]
    const value = row[k]?.[field]
    return value == null || !key.includes('->>') ? value : String(value)
  }
  const db = { from(table) {
    assert.ok(Object.hasOwn(tables, table))
    let rows = [...tables[table]], fields, orders = []
    const where = fn => { rows = rows.filter(fn); return q }
    const result = (start, end) => {
      queries++
      if (fail === true || fail === table) return { error: { message: 'secret' }, data: null }
      for (const [key, dir] of orders.reverse()) rows.sort((a,b) => String(a[key]).localeCompare(String(b[key])) * dir)
      return { error: null, data: rows.slice(start, end + 1).map(row => Object.fromEntries(fields.split(',').map(s => {
        const [name, key = name] = s.trim().split(':')
        return [name, get(row, key)]
      }))) }
    }
    const q = {
      select(s) { fields = s; return q },
      order(k, { ascending }) { orders.push([k, ascending ? 1 : -1]); return q },
      in: (k, values) => where(r => values.includes(get(r, k))),
      eq: (k, v) => where(r => get(r, k) === v),
      not: k => where(r => get(r, k) != null),
      gte: (k, v) => where(r => get(r, k) >= v),
      lte: (k, v) => where(r => get(r, k) <= v),
      or: () => table === 'videos' ? where(r => r.video_url || r.final_video_url) : q,
      range: result, limit: n => result(0, n - 1),
    }
    return q
  } }
  const load = createOfflineLoader({
    globals: { Date: class extends Date { static now() { return now } } },
    source(file, src) {
      if (!mutant || file !== 'lib/admin/livePeople.ts') return src
      assert.ok(src.includes(mutant[0]))
      return src.replace(mutant[0], mutant[1])
    },
    mocks: {
      'next/server': { NextResponse: { json: (body, opts) => ({ ...opts, body }) } },
      '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: () => ({ data: { user: login ? { email: login } : null } }) } }) },
      '@/app/api/admin/_shared/db': { isAdminEmail: email => email === 'admin', serviceClient: () => { clients++; return db } },
      '@/lib/internalAccounts': { isInternalEmail: email => email.startsWith('team@') },
      '../serverEvents': { writeServerEvent: () => assert.fail('write') },
    },
  })
  const { GET } = load('app/api/admin/ao-vivo/route.ts')
  return { GET, login: value => { login = value }, fail: value => { fail = value },
    queries: () => queries, clients: () => clients }
}

async function run(mutant) {
  const test = world(fixture(), mutant)
  test.login(null)
  assert.equal((await test.GET()).status, 403)
  assert.equal(test.clients(), 0)
  test.login('admin')
  const result = await test.GET()
  assert.equal(result.status, 200)
  assert.equal(result.headers['Cache-Control'], 'private, no-store')
  const people = result.body.people
  const find = id => people.find(p => p.id === id)
  assert.equal(people.length, 6, 'only external browser accounts')
  assert.equal(find('ana').page, '/create/film')
  assert.equal(find('ana').hidden, false, 'second tab cannot mask active tab')
  assert.equal(find('ana').work.length, 1, 'unrelated error preserves work')
  assert.equal(find('ana').work[0].title, 'First title')
  assert.equal(find('ana').last.grade.score, 8.5)
  assert.equal(find('leo').hidden, true)
  assert.equal(find('leo').work.length, 1)
  assert.equal(find('leo').work[0].stage, 'Montagem')
  assert.equal(find('leo').work[0].title, 'Fox')
  assert.equal(find('leo').last.grade.score, 0)
  assert.equal(find('nia').page, '/v/…')
  assert.equal(find('nia').last.ambiguous, true, 'ambiguous link suppressed')
  assert.equal(find('nia').last.grade, null)
  for (const id of ['dry','hold','rui','nia']) assert.equal(find(id).work.length, 0)
  assert.equal(find('rui').last.title, 'Movie new', 'last delivery before lookup')
  assert.equal(find('rui').last.grade, null)
  assert.doesNotMatch(JSON.stringify(result.body), /secret|private-token|https:|Wrong person|session_id|visit_document/)
  const n = test.queries()
  await test.GET()
  assert.equal(test.queries(), n)
  test.login('client')
  assert.equal((await test.GET()).status, 403)
  assert.equal(test.queries(), n)
}
await run()
const broken = world(fixture())
broken.fail(true)
assert.equal((await broken.GET()).status, 503)
broken.fail(false)
assert.equal((await broken.GET()).status, 200)
const many = fixture()
many.videos.push(...Array.from({ length: 60 }, (_, i) => movie('leo', 'repeat-' + i, i + 1)))
assert.equal((await world(many).GET()).body.people.find(x => x.id === 'ana').last.grade.score, 8.5)
const partial = world(fixture())
partial.fail('film_review_notes')
const noGrade = (await partial.GET()).body
assert.equal(noGrade.unavailable.grades, true)
assert.equal(noGrade.people.find(x => x.id === 'ana').last.title, 'Movie old')
const dual = fixture()
dual.events.push(job('rui', 'cinematic_submission_claim', 'attempt-later', 42, { status: 'settled' }),
  job('rui', 'generation_stage_error', 'attempt-unknown', 18, { generation_id: null }))
const both = (await world(dual).GET()).body.people.find(x => x.id === 'rui')
assert.equal(both.work.length, 1)
assert.equal(both.work[0].stage, 'Cenas')
const cutFailure = fixture()
cutFailure.events.push(job('leo', 'generation_stage_error', 'other-tab', 5, { generation_id: null, render_id: 'claimed' }))
cutFailure.events.find(e => e.user_id === 'leo' && e.name === 'compose_submission_claim').metadata.render_id = 'claimed'
assert.equal((await world(cutFailure).GET()).body.people.find(x => x.id === 'leo').work.length, 0)
const empty = world({ events: [] })
assert.equal((await empty.GET()).body.people.length, 0)
assert.equal(empty.queries(), 1)
for (const [before, after, message] of [
  ['generation_id: j.generation || (j.render', "generation_id: j.generation || scenes[0]?.session_id || (j.render", /unrelated error preserves work/],
  ['!isInternalEmail(x.email)', 'true', /only external browser accounts/],
  ['ids?.size !== 1', 'false', /ambiguous link suppressed/],
  ['!found.has(row.user_id) && links(row).length', 'links(row).length', /last delivery before lookup/],
]) await assert.rejects(run([before, after]), message)
console.log('PASS · GET, admin, cache, tabs, stages, owner, notes, mixed histories, errors, 4 mutants')
