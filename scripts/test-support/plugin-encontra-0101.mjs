import assert from 'node:assert/strict'

// Back in the conversation, the person is answered about the film first. Discovery stays as approved.
export async function testFilmInHand({ profile, outside, token, w, tool, result, rpc, post, digest, changes, route, film, flags, mode }) {
  const stub = ["import { filmeNaoVisto } from '@/lib/create/filmeNaoVisto3112'",
    'const filmeNaoVisto = async (_: unknown, user: string) => globalThis.world.unseen?.[user] ?? null']
  const file = 'lib/mcp/pluginLatest0101.ts'
  changes.set('encontra', { [flags]: [mode('all')], [file]: [stub] })
  const open = await route(film, 'encontra')
  const kept = { profile: { ...profile }, events: w.tables.events.splice(0), videos: w.tables.videos.splice(0) }
  const at = ms => new Date(Date.now() - ms).toISOString()
  const order = (ms, status = 'settled', user = outside) => w.tables.events.push({ id: 'o' + ms + status + user, user_id: user,
    name: 'cinematic_submission_claim', created_at: at(ms), metadata: { status } })
  const video = (ms, user = outside) => w.tables.videos.push({ id: 'v' + ms, user_id: user, status: 'completed', created_at: at(ms) })
  const clear = () => { w.tables.events.length = 0; w.tables.videos.length = 0; w.unseen = {} }
  const call = (endpoint, name = 'kineo_account', args = {}) => result(endpoint, tool(name, args), token)
  const plain = /^Available balance: 0 credits\./
  Object.assign(profile, { video_credits: 0, credit_rule: 'segundo' })

  async function making(endpoint) {
    clear(); order(70_000)
    const r = await call(endpoint)
    assert.equal(r.structuredContent.latest_film.status, 'in_progress')
    assert.match(r.content[0].text, /^Your film is being made on Kineo now\. It started about a minute ago, usually takes 2 to 4 minutes and is already paid for\..*\/library Ask again in a minute\. Available balance: 0 credits\./)
    assert.equal(w.events.findLast(e => e.name === 'chatgpt_plugin_called').metadata.motivo, 'film_in_progress')
  }
  async function ready(endpoint) {
    clear(); order(200_000); video(20_000); w.unseen[outside] = { id: 'v20000', title: 'The lost kite' }
    const r = await call(endpoint)
    assert.deepEqual(r.structuredContent.latest_film, { status: 'ready', title: 'The lost kite', library_url: 'https://www.usekineo.com/library?v=v20000' })
    assert.match(r.content[0].text, /^Your film “The lost kite” is ready to watch: https:\/\/www\.usekineo\.com\/library\?v=v20000 Available balance: 0 credits\./)
    assert.equal(w.events.findLast(e => e.name === 'chatgpt_plugin_called').metadata.motivo, 'film_ready')
  }
  async function quiet(endpoint) {
    for (const set of [() => {}, () => order(16 * 60_000), () => order(60_000, 'released'), () => order(60_000, 'settled', 'somebody-else'),
      () => { order(200_000); video(20_000) }, () => { w.unseen['somebody-else'] = { id: 'x', title: 'Not theirs' } }]) {
      clear(); set()
      const r = await call(endpoint)
      assert.ok(!r.structuredContent.latest_film)
      assert.match(r.content[0].text, plain)
    }
  }
  await making(open)
  await ready(open)
  await quiet(open)
  // A second film in the making wins over an older one, and a new order waits for its own film.
  clear(); video(400_000); order(60_000); w.unseen[outside] = { id: 'v400000', title: 'Older' }
  assert.equal((await call(open)).structuredContent.latest_film.status, 'in_progress')
  // Without credits, asking for another film still says where the first one is, and keeps the way out.
  clear(); order(200_000); video(20_000); w.unseen[outside] = { id: 'v20000', title: 'The lost kite' }
  const more = await call(open, 'kineo_create_video', { idea: 'A second hidden kite' })
  assert.equal(more.structuredContent.status, 'open_in_kineo')
  assert.match(more.content[0].text, /^Your film “The lost kite” is ready to watch: .* This film uses 15 credits and this account has 0\./)
  assert.ok(more.structuredContent.editor_url && more.structuredContent.latest_film)
  const list = await call(open, 'kineo_list_videos')
  assert.equal(list.structuredContent.latest_film.status, 'ready')
  assert.equal(list.structuredContent.count, 1)
  // A failed read never costs the answer.
  const from = w.db.from
  w.db.from = table => { if (table === 'videos') throw Error('offline'); return from(table) }
  assert.match((await call(open)).content[0].text, plain)
  w.db.from = from
  for (const [before, after, test] of [
    ['&& !(finished >= started)', '', ready],
    ["['pending', 'settled']", "['pending', 'settled', 'released']", quiet],
    ["db.from('events').select('created_at').eq('user_id', userId)", "db.from('events').select('created_at')", quiet],
    ["const WINDOW_MS = 15 * 60_000", 'const WINDOW_MS = 30 * 60_000', quiet],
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
  console.log('PASS · film in hand answered first, owner only, silent on failure, five mutants')
}
