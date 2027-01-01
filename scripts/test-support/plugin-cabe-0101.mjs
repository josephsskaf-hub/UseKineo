import assert from 'node:assert/strict'

// Raw /film JSON-RPC response bodies on 2c1378ec8, in request order.
const approved = [
  '958817ec7824b03068541c8c4756d8643b8751bfcfae1edc6b4d03c335e9d719',
  'd0003fe3e6941df70f9728548cdcbdfa487cfd93f1ed7d5d2284955e3e0b82ad',
  '3f9cae9d4052e99f3255ad788e20bcdc5b5b4cbfe04ace822f938cdec21c0bc1',
  '52de0181adc83b9da17a5d97ad2fb17dfa5f9d1f4d136ada9407fda548c2ec64',
  'fb22b029c89c63f0fb29c0b73a08245f76eb47f78573a0cb39d99d667270482d',
]

export async function testShortOption({ open, profile, token, ask, w, player, rpc, post, digest, changes, route, film }) {
  const messages = [rpc('initialize'), rpc('tools/list'), rpc('resources/list'),
    ...[player.PLUGIN_CONFIRM_URI, player.PLUGIN_PLAYER_URI].map(uri => rpc('resources/read', { uri }))]
  async function definitions(endpoint) {
    for (const [i, message] of messages.entries()) {
      const res = await post(endpoint, message)
      assert.equal(res.status, 200)
      assert.equal(digest(Buffer.from(await res.arrayBuffer())), approved[i], message.method)
    }
  }
  await definitions(open)
  const original = { ...profile }
  Object.assign(profile, { video_credits: 15, credit_rule: 'segundo' })
  const idea = 'A hidden kite in the mountains'
  const args = { idea, language: 'de', title: 'The lost kite', duration: 35 }
  const script = 'A dragon follows its shadow over a quiet lake. '.repeat(10)
  const start = w.events.length
  const call = (input, endpoint = open) => ask(endpoint, token, input)
  function events(status, motivo, segundos) {
    for (const name of ['chatgpt_plugin_called', 'mcp_studio_tool_called']) {
      const m = w.events.findLast(e => e.name === name).metadata
      assert.deepEqual([m.status, m.motivo, m.segundos], [status, motivo, segundos])
    }
  }
  async function check(endpoint) {
    const offer = await call(args, endpoint)
    const d = offer.structuredContent
    assert.ok(!offer.isError && !offer._meta && !d.quote)
    assert.equal(d.status, 'fits_shorter')
    assert.equal(d.plans_url, 'https://www.usekineo.com/pricing')
    assert.ok(offer.content[0].text.startsWith('This length uses 35 credits and this account has 15. That is enough for a 15-second film now. Ask whether to make the 15-second version here, or open Kineo for plans.'))
    assert.deepEqual(d.shorter_args, { ...args, engine: 'seedance', duration: 15, aspect: '9:16' })
    events('fits_shorter', 'no_balance', 35)
    return d.shorter_args
  }
  const retry = await check(open)
  const review = await call(retry)
  assert.equal(review.structuredContent.status, 'confirmation_required')
  assert.match(review.content[0].text, /15 seconds.*15 credits.*https:.*confirm.*After web approval/)
  events('confirmation_required', 'confirmation_required', 15)
  for (const extra of [{ duration: 30 }, { duration: 60 }, { resolution: '1080p' }, { quality: '1080p' },
    { duration: 35, aspect: '16:9', confirmed: true, confirmation: 'obsolete' }]) {
    const r = await call({ idea, ...extra })
    assert.equal(r.structuredContent.status, 'fits_shorter')
    assert.deepEqual(r.structuredContent.shorter_args, { idea, duration: 15, engine: 'seedance', aspect: '9:16', language: 'en' })
    assert.doesNotMatch(JSON.stringify(r), /obsolete/)
  }
  const long = await call({ script, duration: 35 })
  assert.equal(long.structuredContent.shorter_args.idea, script.trim())
  assert.ok(!long.structuredContent.shorter_args.script)
  assert.match(long.content[0].text, /permission.*idea instead of script/)
  assert.equal((await call(long.structuredContent.shorter_args)).structuredContent.status, 'confirmation_required')
  const huge = await call({ script: script.repeat(6), duration: 60 })
  assert.ok(huge.structuredContent.needs_brief && !huge.structuredContent.shorter_args)
  assert.equal((await call({ script: idea, duration: 35 })).structuredContent.shorter_args.script, idea)
  for (const [fields, reason, hint] of [
    [{ duration: 19 }, 'invalid_duration', /15/], [{ aspect: '4:3' }, 'invalid_aspect', /9:16/],
    [{ language: 'Deutsch' }, 'invalid_language', /de for German/], [{ engine: 'other' }, 'invalid_engine', /seedance/],
    [{ idea: idea.repeat(80) }, 'idea_too_long', /2000/], [{ script, idea: '' }, 'script_too_long_for_short_film', /idea instead/],
    [{ script: script.repeat(15), idea: '' }, 'script_too_long', /6000/],
  ]) {
    const r = await call({ idea, ...fields })
    assert.equal(r.isError, true)
    assert.match(r.content[0].text, hint)
    events('error', reason, fields.duration ?? 15)
  }
  changes.set('paused0101', { 'app/api/mcp/chatgpt/route.ts': [['pausedEngines: UNAVAILABLE_ENGINE_KEYS', "pausedEngines: ['seedance']"]] })
  const paused = await route(film, 'paused0101')
  assert.match((await call(args, paused)).content[0].text, /kineo_account/)
  events('error', 'engine_paused', 35)
  profile.video_credits = 14
  assert.equal((await call(args)).structuredContent.status, 'open_in_kineo')
  events('open_in_kineo', 'no_balance', 35)
  const handoff = await call({ script: script.repeat(2), duration: 35 })
  assert.match(handoff.content[0].text, /ask permission.*create_video_handoff.*Anyone with the link/)
  assert.ok(!JSON.stringify(handoff).includes('dragon follows'))
  assert.doesNotMatch((await call({ script: script.repeat(12), duration: 35 })).content[0].text, /create_video_handoff/)
  profile.credit_rule = 'filme'
  assert.equal((await call(args)).structuredContent.shorter_credits, 10)
  Object.assign(profile, { video_credits: 15, credit_rule: 'segundo' })
  for (const [file, before, after, test] of [
    ['pluginShortOption', "status: 'fits_shorter'", "status: 'confirmation_required'", check],
    ['pluginShortOption', 'duration: 15, engine:', 'duration: 35, engine:', check],
    ['pluginMcp', 'segundos: typeof seconds', 'segundos: false && typeof seconds', check],
    ['pluginTools', "PLUGIN_VERSION = '1.3.0'", "PLUGIN_VERSION = '1.3.1'", definitions],
  ]) {
    const key = 'mutant0101-' + changes.size
    changes.set(key, { ['lib/mcp/' + file + '.ts']: [[before, after]] })
    const mutant = await route(film, key)
    await assert.rejects(() => test(mutant), { code: 'ERR_ASSERTION' })
  }
  assert.doesNotMatch(JSON.stringify(w.events.slice(start)), /hidden kite|lost kite|dragon follows|Deutsch|obsolete/)
  assert.equal(w.posts.length + w.rpcCalls.length + w.tables.mcp_studio_jobs.length, 0)
  Object.assign(profile, original)
  console.log('PASS · approved discovery and resources, shorter reviews, guidance, private telemetry and four mutants')
}
