import assert from 'node:assert/strict'

// Back in the conversation, the person is answered about the film first. Discovery stays as approved.
export async function testFilmInHand({ profile, outside, token, w, tool, result, changes, route, film, flags, mode }) {
  const stub = ["import { filmeNaoVisto } from '@/lib/create/filmeNaoVisto3112'",
    'const filmeNaoVisto = async (_: unknown, user: string) => globalThis.world.unseen?.[user] ?? null']
  const file = 'lib/mcp/pluginLatest0101.ts'
  changes.set('encontra', { [flags]: [mode('all')], [file]: [stub] })
  const open = await route(film, 'encontra')
  const kept = { profile: { ...profile }, events: w.tables.events.splice(0), videos: w.tables.videos.splice(0) }
  const at = ms => new Date(Date.now() - ms).toISOString()
  // An order, and the film that came out of that same order.
  const order = (gen, ms, status = 'settled', user = outside) => w.tables.events.push({ id: 'o-' + gen, user_id: user,
    name: 'cinematic_submission_claim', session_id: gen, created_at: at(ms), metadata: { status } })
  const delivered = (gen, ms, user = outside) => {
    w.tables.events.push({ id: 'c-' + gen, user_id: user, name: 'compose_submission_claim', session_id: gen, created_at: at(ms + 40_000), metadata: { render_id: 'r-' + gen } })
    w.tables.videos.push({ id: 'v-' + gen, user_id: user, render_id: 'r-' + gen, status: 'completed', created_at: at(ms) })
  }
  const clear = () => { w.tables.events.length = 0; w.tables.videos.length = 0; w.unseen = {} }
  const call = (endpoint, name = 'kineo_account', args = {}) => result(endpoint, tool(name, args), token)
  const motive = () => w.events.findLast(e => e.name === 'chatgpt_plugin_called').metadata.motivo
  const plain = /^Available balance: 0 credits\./
  Object.assign(profile, { video_credits: 0, credit_rule: 'segundo' })

  async function making(endpoint) {
    clear(); order('one', 70_000)
    const r = await call(endpoint)
    assert.equal(r.structuredContent.latest_film.status, 'in_progress')
    assert.match(r.content[0].text, /^Your film is being made on Kineo now\. It started about a minute ago, usually takes 2 to 4 minutes and needs no more credits\..*\/library Ask again in a minute\. Available balance: 0 credits\./)
    assert.equal(motive(), 'film_in_progress')
  }
  async function ready(endpoint) {
    clear(); order('one', 200_000); delivered('one', 20_000); w.unseen[outside] = { id: 'v-one', title: 'The lost kite' }
    const r = await call(endpoint)
    assert.deepEqual(r.structuredContent.latest_film, { status: 'ready', title: 'The lost kite', library_url: 'https://www.usekineo.com/library?v=v-one' })
    assert.match(r.content[0].text, /^Your film “The lost kite” is ready to watch: https:\/\/www\.usekineo\.com\/library\?v=v-one Available balance: 0 credits\./)
    assert.equal(motive(), 'film_ready')
  }
  // An older film that ends after a newer one began never hides the newer one.
  async function two(endpoint) {
    clear(); order('old', 300_000); order('new', 60_000); delivered('old', 10_000); w.unseen[outside] = { id: 'v-old', title: 'Older' }
    assert.equal((await call(endpoint)).structuredContent.latest_film.status, 'in_progress')
  }
  // Nothing is promised before the debit, after a return, past the window or about somebody else.
  async function quiet(endpoint) {
    for (const set of [() => {}, () => order('one', 11 * 60_000), () => order('one', 60_000, 'pending'), () => order('one', 60_000, 'released'),
      () => order('one', 60_000, 'settled', 'somebody-else'), () => { order('one', 200_000); delivered('one', 20_000) },
      () => { w.unseen['somebody-else'] = { id: 'x', title: 'Not theirs' } }]) {
      clear(); set()
      const r = await call(endpoint)
      assert.ok(!r.structuredContent.latest_film)
      assert.match(r.content[0].text, plain)
    }
  }
  for (const test of [making, ready, two, quiet]) await test(open)
  // Without credits, asking for another film still says where the first one is, and keeps the way out.
  clear(); order('one', 200_000); delivered('one', 20_000); w.unseen[outside] = { id: 'v-one', title: 'The lost kite' }
  const more = await call(open, 'kineo_create_video', { idea: 'A second hidden kite' })
  assert.equal(more.structuredContent.status, 'open_in_kineo')
  assert.match(more.content[0].text, /^Your film “The lost kite” is ready to watch: .* This film uses 15 credits and this account has 0\./)
  assert.ok(more.structuredContent.editor_url && more.structuredContent.latest_film)
  assert.equal(motive(), 'no_balance')
  const list = await call(open, 'kineo_list_videos')
  assert.equal(list.structuredContent.latest_film.status, 'ready')
  assert.equal(list.structuredContent.count, 1)
  // A failed or slow read never costs the answer.
  const from = w.db.from
  w.db.from = table => { if (table === 'videos') throw Error('offline'); return from(table) }
  assert.match((await call(open)).content[0].text, plain)
  w.db.from = table => {
    const q = from(table), eq = q.eq
    if (table === 'events') q.eq = function (column, value) { if (value === 'cinematic_submission_claim') this.then = () => {}; return eq.call(this, column, value) }
    return q
  }
  const began = Date.now()
  assert.match((await call(open)).content[0].text, plain)
  assert.ok(Date.now() - began < 4_000)
  w.db.from = from
  for (const [before, after, test] of [
    ["if (!films?.data?.length)", 'if (true)', ready],
    ["eq('metadata->>status', 'settled')", "in('metadata->>status', ['settled', 'pending'])", quiet],
    [".eq('user_id', userId).eq('name', 'cinematic_submission_claim')", ".eq('name', 'cinematic_submission_claim')", quiet],
    [".eq('session_id', order.session_id)", '', two],
    ['const WINDOW_MS = 10 * 60_000', 'const WINDOW_MS = 30 * 60_000', quiet],
    ['await filmeNaoVisto(db, userId)', 'null as { id: string; title: string | null } | null', ready],
  ]) {
    const key = 'encontra-' + changes.size
    changes.set(key, { [flags]: [mode('all')], [file]: [stub, [before, after]] })
    const mutant = await route(film, key)
    await assert.rejects(() => test(mutant), { code: 'ERR_ASSERTION' }, before)
  }
  clear()
  delete w.unseen
  w.tables.events.push(...kept.events); w.tables.videos.push(...kept.videos)
  Object.assign(profile, kept.profile)
  console.log('PASS · film in hand answered first, by its own order, owner only, silent on failure, six mutants')
}
