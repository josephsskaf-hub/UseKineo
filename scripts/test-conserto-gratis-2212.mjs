// KINEO-CONSERTO-GRATIS-2212 — the delivery gate can repair one shot of the 15 s trial film again.
// Runs the real modules with fake database and providers: no network, no environment files, no paid render.
// Usage: node scripts/test-conserto-gratis-2212.mjs   (cwd = repository root)
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const clone = x => JSON.parse(JSON.stringify(x))
const forbidden = () => { throw Error('External action forbidden') }
const CLIP = 'https://fixture.invalid/clip.mp4', NEW = 'https://fixture.invalid/repaired.mp4'
const OMNI = 'google/gemini-omni-flash/v1.2/image-to-video', K4 = 'kling/v4/image-to-video'
const K25_I2V = 'fal-ai/kling-video/v2.5-turbo/pro/image-to-video', K25_T2V = 'fal-ai/kling-video/v2.5-turbo/pro/text-to-video'
const seg = (time, duration, trim_start) => ({ type: 'video', track: 2, time, duration, trim_start, loop: false, source: CLIP })
const source = (over = 0) => ({ duration: 15 + over, elements: [seg(0, 15, 0), ...(over ? [seg(15, over, 15 - over)] : []),
  { type: 'text', track: 5, time: 0, duration: 15 + over, text: 'Canonical caption' }, { type: 'audio', track: 1, time: 0, duration: 15, source: 'https://fixture.invalid/voice.mp3' }] })
const plan = ({ durations = [4, 6, 5], stills = [true, true, true], size = 0 } = {}) => {
  let at = 0
  return durations.map((d, i) => { const p = { start_seconds: at, duration_seconds: d, prompt: `Shot ${i}: a red fox carries a lantern through a misty forest at night.` + ' The lantern glows softly on wet leaves.'.repeat(size), text: `line ${i}`, still_url: stills[i] ? `https://fixture.invalid/still-${i}.jpg` : null }; at += d; return p })
}
const claimOf = ({ model = OMNI, scenes = plan(), engine = 'kling4', status = 'settled', userId = 'owner-a' } = {}) => ({
  userId, engine: 'seedance', quality: 'cinematic_ai', generationId: 'generation-a', status, resolutionReference: 'cinematic-debit-a', falModels: [model], authorizedCompletedUrls: [CLIP],
  response: { duration: 15, quality: 'cinematic_ai', aspect: '9:16', kling4_trial: { version: 'kling4_trial_2810', engine_used: engine, scene_plan: scenes, country: 'US' },
    scene_fal_inputs: [{ prompt: 'whole film prompt', duration: 15, multi_prompt: model === K4 ? scenes.map(s => ({ prompt: s.prompt, duration: String(s.duration_seconds) })) : undefined }] },
})
const load = (mutate = {}, mocks = {}) => createOfflineLoader({ env: { FAL_KEY: 'offline-placeholder' }, mocks: {
  '@fal-ai/client': { fal: { config: forbidden, queue: { status: forbidden, result: forbidden } } }, '@/lib/falQueue': { submitFalQueueOnce: forbidden },
  '@/lib/compose': { pollCreatomateRender: forbidden, submitCreatomateRender: forbidden }, '@/lib/regua95/pixelScore': { scorePixel: forbidden },
  '@/lib/credits/refund': { refundRenderCredits: forbidden }, ...mocks }, source: (rel, text) => mutate[rel] ? mutate[rel](text.replace(/\r\n/g, '\n')) : text })
const swap = (from, to) => text => { assert.equal(text.split(from).length, 2, 'mutant target missing: ' + from.slice(0, 60)); return text.replace(from, () => to) }
const CORE = 'lib/freeRedo/core.ts', SCENE = 'lib/freeRedo/kling4Scene.ts', SERVER = 'lib/free15GateServer.ts'
let checks = 0
const check = async (name, fn) => { await fn(); checks++; console.log('PASS ' + name) }

const core = load()(CORE), scene = load()(SCENE)
await check('Gemini and Kling trial films expose the three signed shots on an engine in use', () => {
  for (const model of [OMNI, 'google/gemini-omni-flash/v1.2/reference-to-video', K4]) {
    const list = core.cenasDoPortao2212(claimOf({ model }), 'owner-a', source())
    assert.deepEqual(clone(list.map(s => [s.index, s.model, s.seconds, s.input.duration, s.input.image_url, s.interval.start, s.interval.duration])), [
      [0, K25_I2V, 5, '5', 'https://fixture.invalid/still-0.jpg', 0, 4], [1, K25_I2V, 10, '10', 'https://fixture.invalid/still-1.jpg', 4, 6], [2, K25_I2V, 5, '5', 'https://fixture.invalid/still-2.jpg', 10, 5]])
    assert.ok(list.every(s => !/minimax|hailuo|h3/.test(s.model) && !('aspect_ratio' in s.input)))
  }
})
await check('a shot with no still goes text-to-video in 9:16', () => {
  const s = core.cenasDoPortao2212(claimOf({ scenes: plan({ stills: [true, false, true] }) }), 'owner-a', source())[1]
  assert.deepEqual([s.model, s.input.aspect_ratio, 'image_url' in s.input], [K25_T2V, '9:16', false])
})
await check('other owner, open claim, unknown clip engine, broken plan or foreign media: nothing to repair', () => {
  assert.equal(core.cenasDoPortao2212(claimOf(), 'owner-b', source()).length, 0)
  assert.equal(core.cenasDoPortao2212(claimOf({ status: 'pending' }), 'owner-a', source()).length, 0)
  assert.equal(core.cenasDoPortao2212(claimOf({ model: 'minimax/h3-max-turbo/text-to-video' }), 'owner-a', source()).length, 0)
  assert.equal(core.cenasDoPortao2212(claimOf({ scenes: plan({ durations: [4, 6, 6] }) }), 'owner-a', source()).length, 0)
  const foreign = source(); foreign.elements[0].source = 'https://fixture.invalid/other.mp4'
  assert.equal(core.cenasDoPortao2212(claimOf(), 'owner-a', foreign).length, 0)
})
await check('the customer-facing scene redo list did not change', () => {
  assert.equal(core.cenasDoFilme(claimOf(), 'owner-a', source()).length, 0)
  assert.equal(core.cenasDoFilme(claimOf({ model: K4 }), 'owner-a', source()).length, 0)
})
const videos = src => src.elements.filter(e => e.type === 'video').map(e => [e.time, e.duration, e.trim_start, e.source === NEW ? 'new' : 'old'])
await check('only the chosen interval is replaced; voice, captions and the original object stay', () => {
  const src = source(), before = clone(src), s = core.cenasDoPortao2212(claimOf(), 'owner-a', src)[1], out = core.trocarCena(src, s, NEW)
  assert.equal(out.trocados, 1); assert.deepEqual(clone(src), before)
  assert.deepEqual(clone(videos(out.source)), [[0, 4, 0, 'old'], [4, 6, 0, 'new'], [10, 5, 10, 'old']])
  assert.deepEqual(clone(out.source.elements.filter(e => e.type !== 'video')), before.elements.filter(e => e.type !== 'video'))
  assert.equal(core.cenasDoPortao2212(claimOf(), 'owner-a', out.source).length, 3, 'the repaired film can still be read')
})
await check('a film a little over 15 s never flashes the old last shot', () => {
  const src = source(.4), s = core.cenasDoPortao2212(claimOf(), 'owner-a', src)[2], out = core.trocarCena(src, s, NEW)
  assert.deepEqual([s.seconds, s.input.duration], [10, '10'])
  assert.deepEqual(clone(videos(out.source)), [[0, 10, 0, 'old'], [10, 5.4, 0, 'new']])
  const middle = core.trocarCena(src, core.cenasDoPortao2212(claimOf(), 'owner-a', src)[0], NEW)
  assert.deepEqual(clone(videos(middle.source)), [[0, 4, 0, 'new'], [4, 11, 4, 'old'], [15, .4, 14.6, 'old']])
})
await check('long prompts end on a sentence inside the engine ceiling', () => {
  const text = 'One short sentence here. '.repeat(200), cut = scene.encurtarPrompt2212(text, 2400)
  assert.ok(cut.length <= 2400 && cut.length > 2300 && cut.endsWith('.')); assert.equal(scene.encurtarPrompt2212('Short.', 2400), 'Short.')
  assert.ok(scene.encurtarPrompt2212('word '.repeat(900), 2400).length <= 2400)
})

const good = { score: 95, cap_limit: 100, caps: [], evidence_status: 'complete', caption_language_ok: true, caption_legible: true, identity_consistent: true, frames: [] }
const badText = { ...good, score: 60, cap_limit: 85, caps: ['invented text'], frames: [{ i: 4, t: 7, issues: ['invented_text'] }] }
const slotId = (lib, n, day = new Date().toISOString().slice(0, 10)) => load()(CORE).uuidFrom(`kineo:free15-repair-slot:v1:${day}:${n}`)
// taken = places already used today; hidden = the same places, invisible to the first read (another request got them meanwhile)
function harness({ judgments, claim = claimOf(), taken = 0, hidden = 0, readError = null, insertError = null, repairedSeconds = 15, sceneStatus = 'COMPLETED', mutate = {}, photo = null } = {}) {
  let row = null; const calls = { fal: [], render: [], order: [], photo: [] }, queue = [...judgments]
  const slots = new Map(); for (let n = 0; n < Math.max(taken, hidden); n++) slots.set(slotId(null, n), { id: slotId(null, n), session_id: 'other-' + n })
  const db = { from() {
    let op = 'select', patch = null, ids = null; const filters = []
    const q = { select() { return q }, in(_k, v) { ids = v; return q }, eq(k, v) { filters.push([k, v]); return q }, gte(k, v) { filters.push([k, v]); return q }, not(...a) { filters.push(a); return q },
      update(v) { op = 'update'; patch = v; return q }, async insert(v) {
        if (v.name !== 'free15_scene_repair_slot') { row = clone(v); return { error: null } }
        calls.order.push('slot'); if (insertError) return { error: insertError }
        if (slots.has(v.id)) return { error: { code: '23505' } }
        slots.set(v.id, clone(v)); return { error: null }
      }, async upsert() { return { error: null } },
      then(ok, no) { return Promise.resolve(ids ? { data: readError ? null : hidden ? [] : [...slots.values()].filter(s => ids.includes(s.id)).map(clone), error: readError } : { data: null, error: null }).then(ok, no) },
      async maybeSingle() {
        const hit = row && filters.every(([k, v]) => (k === 'metadata->>authority' ? row.metadata.authority : row[k]) === v)
        if (op === 'update') { if (!hit) return { data: null, error: null }; row = { ...row, ...clone(patch) }; return { data: { id: row.id }, error: null } }
        return { data: hit ? clone(row) : null, error: null }
      } }
    return q
  } }
  const lib = load(mutate, {
    '@fal-ai/client': { fal: { config() {}, queue: { status: async (_m, { requestId }) => ({ status: sceneStatus, request_id: requestId }), result: async () => ({ data: { video: { url: NEW } } }) } } },
    '@/lib/falQueue': { submitFalQueueOnce: async (model, input) => { calls.order.push('buy'); calls.fal.push(clone({ model, input })); return 'request-a' } },
    '@/lib/compose': { submitCreatomateRender: async src => { calls.render.push(clone(src)); return 'render-b' }, pollCreatomateRender: async () => ({ status: 'succeeded', url: 'https://fixture.invalid/final-b.mp4', snapshotUrl: 'https://fixture.invalid/final-b.jpg', exactDurationSeconds: repairedSeconds }) },
    '@/lib/regua95/pixelScore': { scorePixel: async () => { const v = queue.shift(); if (v instanceof Error) throw v; return v === undefined ? good : v } },
    ...(photo ? { '@/lib/cinematic/personagemAjusteServer': { postarStillComFolha: async a => { calls.order.push('photo'); calls.photo.push(clone(a)); return photo.post }, lerStillComFolha: async () => photo.read } } : {}),
  })(SERVER)
  const context = { db, secret: 'offline-signing-key', userId: 'owner-a', renderId: 'render-a' }
  const media = { url: 'https://fixture.invalid/final.mp4', snapshotUrl: null, durationSeconds: 15 }
  return { calls, lib, slots, context, state: () => row.metadata.state, again: () => lib.runFree15Gate({ ...context, claim, media }), async run() {
    assert.equal(await lib.storeFree15Gate({ ...context, state: { version: 'free15-gate-v1', status: 'ready', source: source(), captionElements: [], captionEvidence: null, context: { asked: 'fox', narration: 'A fox.', language: 'en' }, attempted: false, reason: 'awaiting_assembly', updatedAt: Date.now() } }), true)
    let out; for (let i = 0; i < 12; i++) { out = await lib.runFree15Gate({ ...context, claim, media }); if (out.status !== 'pending') return out } return out
  } }
}

await check('defect in shot 1 → one repair, one new render, second reading passes', async () => {
  const h = harness({ judgments: [badText, good] }), out = await h.run()
  assert.equal(out.status, 'passed'); assert.equal(out.media.url, 'https://fixture.invalid/final-b.mp4')
  assert.equal(h.calls.fal.length, 1); assert.equal(h.calls.render.length, 1)
  assert.deepEqual([h.calls.fal[0].model, h.calls.fal[0].input.duration, h.calls.fal[0].input.image_url], [K25_I2V, '10', 'https://fixture.invalid/still-1.jpg'])
  assert.ok(h.calls.fal[0].input.prompt.startsWith('Repair this shot:') && h.calls.fal[0].input.prompt.includes('red fox'))
  assert.deepEqual(videos(h.calls.render[0]), [[0, 4, 0, 'old'], [4, 6, 0, 'new'], [10, 5, 10, 'old']])
})
const ORIGINAL = 'https://fixture.invalid/final.mp4'
await check('repair not approved, unread or broken → the ORIGINAL film and source go out, also on a new read, at no extra cost', async () => {
  for (const [second, reason, extra] of [[badText, 'pixel_scene_cap', {}], [null, 'scene_repair_unverified', {}], [Error('reader down'), 'scene_repair_unverified', {}], [good, 'duration_below_14', { repairedSeconds: 13 }]]) {
    const h = harness({ judgments: [badText, second], ...extra }), out = await h.run(), again = await h.again()
    for (const o of [out, again]) {
      assert.deepEqual([o.status, o.reason, o.media.url, o.media.snapshotUrl], ['failed', reason, ORIGINAL, null])
      assert.deepEqual(videos(o.source), [[0, 15, 0, 'old']])
    }
    assert.deepEqual([h.calls.fal.length, h.calls.render.length], [1, 1])
    assert.equal(h.state().pixel.cap_limit, 85, 'the stored reading is the one of the film delivered')
    assert.deepEqual(h.state().repairPixel, second instanceof Error ? null : clone(second))
  }
  const broken = harness({ judgments: [badText], sceneStatus: 'FAILED' }), out = await broken.run()
  assert.deepEqual([out.status, out.reason, out.media.url, broken.calls.render.length], ['failed', 'scene_repair_failed', ORIGINAL, 0])
})
await check('approved repair stores its own film and source', async () => {
  const h = harness({ judgments: [badText, good] }); await h.run(); const again = await h.again()
  assert.deepEqual([again.status, again.media.url, again.media.snapshotUrl], ['passed', 'https://fixture.invalid/final-b.mp4', 'https://fixture.invalid/final-b.jpg'])
  assert.equal(videos(again.source)[1][3], 'new')
})
await check('the prompt that reaches the engine never passes its ceiling', async () => {
  const h = harness({ judgments: [badText, good], claim: claimOf({ scenes: plan({ size: 90 }) }) }); await h.run()
  assert.ok(h.calls.fal[0].input.prompt.length <= 2500 && h.calls.fal[0].input.prompt.length > 1500)
})
const stopped = async h => { const out = await h.run(); assert.deepEqual([out.status, out.reason, h.calls.fal.length, h.calls.render.length, out.media.url], ['failed', 'scene_repair_daily_cap', 0, 0, ORIGINAL]); assert.equal(h.state().attempted, false) }
await check('the place of the day is held before anything is bought; full, unread or refused = nothing is bought', async () => {
  const first = harness({ judgments: [badText, good] }); await first.run(); assert.deepEqual(first.calls.order, ['slot', 'buy']); assert.equal(first.slots.size, 1)
  await stopped(harness({ judgments: [badText], taken: 10 })); await stopped(harness({ judgments: [badText], readError: { message: 'down' } })); await stopped(harness({ judgments: [badText], insertError: { code: '08006' } }))
  const last = harness({ judgments: [badText, good], taken: 9 }); assert.equal((await last.run()).status, 'passed'); assert.equal(last.slots.size, 10)
})
await check('two films reaching the last place: one gets it, the other spends nothing', async () => {
  const late = harness({ judgments: [badText, good], hidden: 9 }); assert.equal((await late.run()).status, 'passed'); assert.equal(late.slots.size, 10)
  await stopped(harness({ judgments: [badText], hidden: 10 }))
})
await check('the same film keeps one place, and another day opens new ones', async () => {
  const h = harness({ judgments: [badText, good], taken: 9 }), ask = now => h.lib.reservarConserto2212(h.context, now)
  assert.equal(await ask(), true); assert.equal(await ask(), true); assert.equal(h.slots.size, 10)
  assert.equal(await h.lib.reservarConserto2212({ ...h.context, renderId: 'render-z' }), false)
  assert.equal(await h.lib.reservarConserto2212({ ...h.context, renderId: 'render-z' }, Date.now() + 24 * 60 * 60_000), true)
})
await check('identity defect with a reference sheet: a full day buys no still either', async () => {
  const swapped = { ...good, score: 60, cap_limit: 70, caps: ['identity changed'], identity_consistent: false, identity_changes: [{ from: 2, to: 4 }], frames: [{ i: 4, t: 7, issues: [] }] }
  const claim = claimOf(); claim.response.elenco_trava = { v: 1 }
  const gate = load()('lib/free15Gate.ts'), bought = []; let state = { version: 'free15-gate-v1', status: 'ready', source: source(), captionElements: [], captionEvidence: null, attempted: false, reason: '', updatedAt: 0 }
  const deps = reserve => ({ now: () => 1, read: async () => state, move: async (_p, n) => { state = n; return true }, judge: async () => swapped, scenes: s => core.cenasDoPortao2212(claimOf(), 'owner-a', s),
    reserveRepair: reserve, submitStill: async () => { bought.push('still'); return 'still-a' }, submitStillSemFolha0311: async () => { bought.push('flux'); return 'flux-a' }, submitScene: async () => { bought.push('clip'); return 'clip-a' }, submitRender: forbidden })
  const fresh = clone(state), media = { url: ORIGINAL, snapshotUrl: null, durationSeconds: 15 }
  for (const reserve of [async () => false, async () => { throw Error('down') }]) { state = clone(fresh); assert.equal((await gate.advanceFree15Gate(deps(reserve), media)).reason, 'scene_repair_daily_cap'); assert.deepEqual(bought, []) }
  state = clone(fresh); assert.equal((await gate.advanceFree15Gate(deps(async () => true), media)).status, 'pending'); assert.deepEqual(bought, ['still'])
})
await check('a defect in the last half second belongs to the last shot; a longer tail is covered or left alone', () => {
  const gate = load()('lib/free15Gate.ts'), at = over => ({ i: 7, t: 15 + over - .1, issues: ['invented_text'] })
  const decide = over => gate.decideFree15Gate({ source: source(over), context: {}, attempted: false }, { durationSeconds: 15 + over }, { ...badText, frames: [at(over)] }, core.cenasDoPortao2212(claimOf(), 'owner-a', source(over)))
  assert.equal(decide(.4).sceneIndex, 2); assert.equal(decide(2).sceneIndex, 2)
  const src = source(2), out = core.trocarCena(src, core.cenasDoPortao2212(claimOf(), 'owner-a', src)[2], NEW)
  assert.deepEqual(clone(videos(out.source)), [[0, 10, 0, 'old'], [10, 7, 0, 'new']]); assert.equal(core.cenasDoPortao2212(claimOf(), 'owner-a', out.source).length, 3)
  assert.deepEqual(clone(core.cenasDoPortao2212(claimOf(), 'owner-a', source(6)).map(s => s.index)), [0, 1]); assert.equal(decide(6).reason, 'scene_defect_not_located')
})
await check('the repair asks for the same picture care as the usual Kling request', () => {
  for (const s of core.cenasDoPortao2212(claimOf(), 'owner-a', source())) { assert.equal(s.input.cfg_scale, .6); assert.match(s.input.negative_prompt, /on-screen text/); assert.doesNotMatch(s.input.negative_prompt, /cartoon|face|presenter/) }
})
// SO-A-FOTO-QUE-VAI-2712 — the engine got the character sheet, or the opening photo alone, so the shots never had a photo of their own.
const SHEET = 'https://fixture.invalid/sheet.png', TAKEN = 'https://fixture.invalid/taken.png', READY = { post: 'still-a', read: { status: 'done', url: TAKEN } }
const noPhoto = (referencia = 'so_folha', { stills = [false, false, false], ...x } = {}) => { const claim = claimOf({ scenes: plan({ stills }) }); claim.response.elenco_trava = { versao: 'v', cenas: [1, 2, 3].map(cena => ({ cena, nomes: ['Fox'], referencia, folhas: [SHEET], prompt_still: `A red fox carries a lantern, shot ${cena}, vertical photo.`, ...x })) }; return claim }
const repaired = async (claim, photo = READY, mutate = {}) => { const h = harness({ judgments: [badText, good], claim, photo, mutate }), out = await h.run(), { model, input } = h.calls.fal[0]; return { status: out.status, order: h.calls.order, photo: h.calls.photo, clip: [model, input.image_url ?? null, input.aspect_ratio ?? null] } }
await check('a shot that never had a photo gets one from the sheet first, and the clip starts from it', async () => {
  for (const label of ['so_folha', 'so_abertura']) {
    const r = await repaired(noPhoto(label))
    assert.deepEqual(clone(r), { status: 'passed', order: ['slot', 'photo', 'buy'], photo: [{ prompt: 'A red fox carries a lantern, shot 2, vertical photo.', imageUrls: [SHEET], aspect: '9:16' }], clip: [K25_I2V, TAKEN, null] })
  }
})
await check('the photo did not come: the shot goes by text, as a shot without one always did', async () => {
  for (const photo of [{ post: null }, { post: 'still-a', read: { status: 'failed' } }, { post: 'still-a', read: { status: 'done', url: null } }]) assert.deepEqual((await repaired(noPhoto(), photo)).clip, [K25_T2V, null, '9:16'])
})
await check('films made before, shots with their own photo and broken records keep the repair they had', async () => {
  const own = 'https://fixture.invalid/still-1.jpg'
  for (const claim of [noPhoto('ok'), noPhoto('texto_ficha'), noPhoto('so_folha', { folhas: [] }), noPhoto('so_folha', { folhas: ['http://x/a.png'] }), noPhoto('so_folha', { prompt_still: null }), noPhoto('so_folha', { cena: 9 })]) assert.deepEqual(clone(await repaired(claim)), { status: 'passed', order: ['slot', 'buy'], photo: [], clip: [K25_T2V, null, '9:16'] })
  assert.deepEqual(clone(await repaired(noPhoto('so_folha', { stills: [true, true, true] }))), { status: 'passed', order: ['slot', 'buy'], photo: [], clip: [K25_I2V, own, null] })
  for (const elenco_trava of [null, 7, 'x', { cenas: 'x' }, { cenas: [null, 7] }]) { const claim = claimOf({ scenes: plan({ stills: [true, false, true] }) }); claim.response.elenco_trava = elenco_trava; assert.deepEqual((await repaired(claim)).clip, [K25_T2V, null, '9:16']) }
})
await check('mutants: no photo asked, photo ignored, or taken for a film made before', async () => {
  assert.deepEqual((await repaired(noPhoto(), READY, { 'lib/free15Gate.ts': swap(" || scene.fotoComFolha) && d.submitStill)", ') && d.submitStill)') })).order, ['slot', 'buy'])
  assert.deepEqual((await repaired(noPhoto(), READY, { [SERVER]: swap('(CLASSIC_I2V.has(scene.model) || scene.fotoComFolha)', 'CLASSIC_I2V.has(scene.model)') })).order, ['slot', 'buy'])
  assert.deepEqual((await repaired(noPhoto(), READY, { [SERVER]: swap('const scene = comFotoNova2712(cena, imageUrl)', 'const scene = cena') })).clip, [K25_T2V, null, '9:16'])
  assert.deepEqual((await repaired(noPhoto('ok'), READY, { [SCENE]: swap("(c.referencia === 'so_folha' || c.referencia === 'so_abertura') && ", '') })).order, ['slot', 'photo', 'buy'])
})
await check('a clean film spends nothing', async () => { const h = harness({ judgments: [good] }); assert.equal((await h.run()).status, 'passed'); assert.equal(h.calls.fal.length, 0) })

await check('mutant: the old list leaves the defect with no shot to repair', async () => {
  const h = harness({ judgments: [badText], mutate: { [SERVER]: swap('scenes: source => cenasDoPortao2212(', 'scenes: source => cenasDoFilme(') , } }).lib
  assert.ok(h)
  const old = core.cenasDoFilme(claimOf(), 'owner-a', source()), gate = load()('lib/free15Gate.ts')
  const state = { source: source(), context: {}, attempted: false }
  assert.equal(gate.decideFree15Gate(state, { durationSeconds: 15 }, badText, old).reason, 'scene_defect_not_located')
  assert.equal(gate.decideFree15Gate(state, { durationSeconds: 15 }, badText, core.cenasDoPortao2212(claimOf(), 'owner-a', source())).sceneIndex, 1)
})
await check('mutant: without the daily place, the eleventh repair would be bought', async () => {
  const h = harness({ judgments: [badText, good], taken: 10, mutate: { [SERVER]: swap('reserveRepair: async scene => !scene.interval || reservarConserto2212(a)', 'reserveRepair: async () => true') } })
  await h.run(); assert.equal(h.calls.fal.length, 1)
})
await check('mutant: without the candidate rule, the rejected repair would go out', async () => {
  const h = harness({ judgments: [badText, badText], mutate: { 'lib/free15Gate.ts': swap("const candidate = state.status === 'render' && state.sceneIndex !== undefined && !!state.media", 'const candidate = false') } })
  assert.equal((await h.run()).media.url, 'https://fixture.invalid/final-b.mp4')
})
await check('mutant: without the tail, the old last shot flashes at the end', () => {
  const m = load({ [SCENE]: swap('+ (window.tail ?? 0)', '') })(CORE), src = source(.4)
  assert.equal(videos(m.trocarCena(src, m.cenasDoPortao2212(claimOf(), 'owner-a', src)[2], NEW).source).at(-1)[3], 'old')
})
console.log(`\n${checks} checks ok`)
