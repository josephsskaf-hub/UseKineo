// Offline companion to test-porta-do-filme-2912.mjs. Real route, authorization, intent, prompts and reservations.
const assert = require('node:assert/strict')
const { posix } = require('node:path')

module.exports = async function fotosDaPorta() {
  const { world, read: sourceOf, ts, USER, VIDEO, OTHER } = await import('./test-support/upsell-filme15-harness-2610.mjs')
  const ctx = world(), { db, tables } = ctx
  const root = 'https://www.usekineo.com'
  const route = 'app/api/film-complete/photos/route.ts'
  const photos = 'lib/filmComplete/fotosDaPorta2912.ts'
  const gate = 'lib/growth/portaDoFilme2912.ts'
  const { uuidFrom, utcDay } = ctx.load('lib/freeRedo/core.ts')
  const { INTERNAL_EXACT_EMAILS } = ctx.load('lib/internalAccounts.ts')
  const owner = { id: USER, email: INTERNAL_EXACT_EMAILS.at(-1) }
  const jobs = [], files = new Set(), checks = []
  let isPublic = false, worker = null, rejectInput = false, rejectOutput = false
  db.storage = {
    getBucket: async () => ({ data: { public: isPublic } }),
    from(bucket) {
      assert.equal(bucket, 'quarantine')
      return {
        async upload(path, bytes, opts) {
          assert.equal(opts.upsert, false)
          assert.equal(opts.contentType, 'image/jpeg')
          assert.ok(!files.has(path))
          files.add(path)
          return { error: null }
        },
        async list(folder) {
          return { data: [...files].filter(p => p.startsWith(folder + '/')).map(p => ({ name: p.split('/').at(-1) })) }
        },
        async createSignedUrls(paths, ttl) {
          assert.ok(ttl > 0 && ttl <= 3600)
          return { data: paths.reverse().map(path => ({ path, signedUrl: 'https://storage.test/' + path + '?signed' })) }
        },
      }
    },
  }
  const stub = {
    'next/server': { NextResponse: Response },
    '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: ctx.user } }) } }) },
    '@/lib/filmComplete/server': { ...ctx.service, filmCompleteAdmin: () => db },
    '@/lib/posResposta': { depoisDaResposta: (_, run) => worker ? (worker.run = run, true) : false },
    '@/lib/safety/contentModeration': {
      moderateContent: async a => {
        checks.push(a.stage)
        return { ok: a.stage === 'input' ? !rejectInput : !rejectOutput }
      },
    },
    '@/lib/falQueue': {
      submitFalQueueOnce: async (model, input) => {
        jobs.push({ model, input })
        if (input.prompt.includes('broken bridge')) throw Error('lost response')
        return String(jobs.length)
      },
    },
    '@fal-ai/client': { fal: { config() {}, queue: {
      subscribeToStatus: async (_, { requestId }) => ({ request_id: requestId, status: 'COMPLETED' }),
      result: async (_, { requestId }) => ({ data: { images: [{ url: 'https://v3.fal.media/files/' + requestId }] } }),
    } } },
  }
  const download = async (url, opts) => {
    assert.equal(opts.redirect, 'error')
    assert.match(url, /^https:\/\/v3\.fal\.media\/files\//)
    return new Response(Uint8Array.of(255, 216, 255, ...Array(20).fill(0)))
  }
  // Keep the common harness's closed boundaries, adding only the image provider and private storage.
  const modules = new Map()
  function load(file) {
    if (modules.has(file)) return modules.get(file)
    const out = {}
    modules.set(file, out)
    const source = ts.transpileModule(sourceOf(file), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
    function resolve(key) {
      if (Object.hasOwn(stub, key)) return stub[key]
      const rel = (key.startsWith('@/') ? key.slice(2) : posix.join(posix.dirname(file), key)) + '.ts'
      return [photos, gate, 'lib/filmComplete/fotoDeCena2912.ts', 'lib/free15StillFlux0311.ts', 'lib/hollywood/anchors.ts'].includes(rel)
        ? load(rel) : ctx.load(rel)
    }
    const Clock = class extends Date { static now() { return ctx.now } }
    new Function('require', 'exports', 'process', 'fetch', 'Date', source)(resolve, out, { env: { FAL_KEY: 'local-stub' } }, download, Clock)
    return out
  }
  const { POST } = load(route)
  const post = async (videoId, extra, headers = {}, status = 200) => {
    const res = await POST(ctx.request(root + '/api/film-complete/photos', { videoId, ...extra }, headers))
    assert.equal(res.status, status)
    assert.equal(res.headers.get('cache-control'), 'private, no-store')
    return res.json()
  }
  const none = { photos: [null, null, null], pending: false }
  const scenes = ['Mara boards a sailboat.', 'A bridge breaks.', 'Mara lights the tower.']
  const cues = ['Mara boards a copper sailboat', 'the broken bridge in the fog', 'Mara lights the brass lantern']
  const script = '[Pexels: opening image] Earlier.\n[Pexels: second image] Still earlier.\n' +
    scenes.map((s, i) => '[Pexels: ' + cues[i] + '] ' + s).join('\n\n')
  const prepare = async id => {
    if (id !== VIDEO) tables.videos.push({ ...tables.videos[0], id })
    const intent = await ctx.service.createFilmCompleteIntent(db, USER, id, 'film_ready')
    const meta = tables.events.find(row => row.id === intent.id).metadata
    return Object.assign(meta, {
      preview_version: ctx.load('lib/filmComplete/continuacao2412.ts').CONTINUACAO_VERSION,
      preview_scenes: scenes, dispatch_prompt: script, source_aspect: '16:9', source_generation_id: 'birth',
      source_quality: {
        version: 'film_quality_2910_v1', sourceGenerationId: 'birth',
        style: { look: 'illustration', lookPhrase: 'ink and watercolor', suffix: 'blue monochrome wash' },
        characters: [{ nome: 'Mara', canonica: 'Mara in a green raincoat', tipo: 'humano' }],
      },
    })
  }
  tables.videos[0].duration = 29
  const prepared = await prepare(VIDEO)
  ctx.user = null
  assert.deepEqual(await post(VIDEO, {}, {}, 401), none)
  ctx.user = { ...owner, email: 'test-stranger@fixture.invalid' }
  load(gate).PORTA_DO_FILME_2912 = 'casa'
  assert.deepEqual(await post(VIDEO, { casa: true }), none, 'broad internal patterns cannot open casa')
  load(gate).PORTA_DO_FILME_2912 = 'all'
  ctx.user = { ...owner, id: OTHER }
  assert.deepEqual(await post(VIDEO, { userId: USER }), none)
  ctx.user = owner
  assert.deepEqual(await post(VIDEO, {}, { origin: 'https://another.test' }, 403), none)
  assert.deepEqual(await post(VIDEO, { readOnly: true }), none)
  load(gate).PORTA_DO_FILME_2912 = 'off'
  assert.deepEqual(await post(VIDEO), none)
  load(gate).PORTA_DO_FILME_2912 = 'casa'
  load(photos).FOTOS_DA_PORTA_2912 = 'off'
  assert.deepEqual(await post(VIDEO), none)
  load(photos).FOTOS_DA_PORTA_2912 = 'on'
  isPublic = true
  assert.deepEqual(await post(VIDEO), none)
  isPublic = false
  prepared.paid_session_id = 'already-paid'
  assert.deepEqual(await post(VIDEO), none)
  prepared.paid_session_id = null
  prepared.preview_scenes = [...scenes].reverse()
  assert.deepEqual(await post(VIDEO), none, 'mismatched shots are never drawn')
  prepared.preview_scenes = scenes
  const from = db.from
  db.from = name => {
    const q = from(name)
    if (name === 'events') q.insert = () => ({ select: async () => ({ error: { code: 'unavailable' } }) })
    return q
  }
  assert.deepEqual(await post(VIDEO), none)
  db.from = from
  assert.equal(jobs.length, 0)
  assert.equal(tables.events.filter(row => row.name.startsWith('film15_door_photo')).length, 0)

  worker = {}
  const race = await Promise.all([post(VIDEO, { prompt: 'forged' }), post(VIDEO)])
  assert.ok(race.every(r => r.pending))
  assert.equal(tables.events.filter(row => row.name === 'film15_door_photo_slot').length, 1)
  assert.equal((await post(VIDEO, { readOnly: true })).pending, true)
  await worker.run()
  worker = null
  const read = await post(VIDEO, { readOnly: true })
  assert.equal(read.pending, false)
  assert.match(read.photos[0], /\/0\.jpg\?signed$/)
  assert.equal(read.photos[1], null, 'provider failure leaves narration only in that frame')
  assert.match(read.photos[2], /\/2\.jpg\?signed$/)
  assert.deepEqual(await post(VIDEO), read)
  for (const [duration, expected] of [[34.4, read], [34.6, none], [29, read]]) {
    tables.videos[0].duration = duration
    assert.deepEqual(await post(VIDEO), expected, 'the whole second decides, as on the page')
  }
  load(gate).PORTA_DO_FILME_2912 = 'all'
  ctx.user = { ...owner, email: 'customer@fixture.invalid' }
  assert.deepEqual(await post(VIDEO), read, 'a customer sees the scenes of their own film')
  ctx.user = { id: OTHER, email: 'customer@fixture.invalid' }
  assert.deepEqual(await post(VIDEO), none, 'another customer never sees them')
  ctx.user = owner
  load(gate).PORTA_DO_FILME_2912 = 'casa'
  assert.equal(jobs.length, 3)
  assert.equal(new Set(jobs.map(j => j.input.seed)).size, 1)
  jobs.forEach(({ model, input }, i) => {
    assert.equal(model, 'fal-ai/flux/schnell')
    assert.equal(input.image_size, 'landscape_16_9')
    assert.equal(input.num_images, 1)
    assert.equal(input.enable_safety_checker, true)
    assert.ok(input.prompt.includes(cues[i]) && input.prompt.includes('ink and watercolor') && input.prompt.includes('blue monochrome wash'))
    assert.doesNotMatch(input.prompt, /forged|opening image/)
  })
  assert.match(jobs[0].input.prompt, /green raincoat/)
  assert.equal(checks.filter(c => c === 'output').length, 2)
  assert.equal(JSON.stringify(tables.events).includes('?signed'), false)
  tables.videos[0].user_id = OTHER
  assert.deepEqual(await post(VIDEO), none, 'a saved intent cannot serve an unowned film')
  tables.videos[0].user_id = USER

  const ids = Array.from({ length: 42 }, (_, i) => uuidFrom('new-film-' + i))
  for (const id of ids) await prepare(id)
  rejectInput = true
  assert.deepEqual(await post(ids[0]), none)
  assert.equal(jobs.length, 3)
  rejectInput = false
  rejectOutput = true
  assert.deepEqual(await post(ids[1]), none)
  assert.equal(jobs.length, 6)
  assert.equal(files.size, 2)
  rejectOutput = false
  const competing = ids.slice(2)
  const result = await Promise.all(competing.map(id => post(id)))
  const slots = day => tables.events.filter(row => row.name === 'film15_door_photo_slot' && row.metadata.day === day)
  assert.equal(slots(utcDay(ctx.now)).length, 40, 'simultaneous requests respect 40 films, including failed sets')
  assert.equal(result.filter(r => r.photos[0]).length, 37)
  assert.equal(jobs.length, 6 + 37 * 3)
  const stopped = competing[result.findIndex(r => !r.photos[0])]
  ctx.now += 86_400_000
  assert.deepEqual(await post(VIDEO), read, 'another day cannot repeat a paid submission')
  assert.ok((await post(stopped)).photos[0], 'a film that did not reserve yesterday can reserve today')
  assert.equal(slots(utcDay(ctx.now)).length, 1)
  assert.equal(jobs.length, 6 + 38 * 3)
  console.log('OK · porta · fotos privadas, dono, chaves, estilo, falhas, uma vez e teto UTC concorrente')
}
