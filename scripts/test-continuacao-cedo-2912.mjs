// Offline. Real code, local tables, writer and clock controlled by the test.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { world, USER, VIDEO, OTHER, read, ts } from './test-support/upsell-filme15-harness-2610.mjs'
const SRV = 'lib/filmComplete/continuacaoServer2412.ts', LOCK = 'lib/filmComplete/reservaContinuacao2912.ts'
const RELEASE = 'lib/growth/continuacaoRelease2412.ts', GEN = 'original-generation'
const BASE = '1e80432c6'
const base = file => execFileSync('git', ['show', BASE + ':' + file], { encoding: 'utf8' })
const FILME = 'Mira finds a paper crane on her window and it asks her to follow. She climbs on its back and they rise above the city lights.'
const abre = [{ shot: 'a girl in a yellow coat finds a glowing paper crane on a window sill', say: 'Mira finds a paper crane on her window, and it asks her to follow.' }, { shot: 'the girl in a yellow coat rides the paper crane above city lights', say: 'She climbs on its back, and they rise above the city lights together.' }]
const linhas = ['The crane drops through the clouds and lands on a lighthouse where nobody has lived for years. Its lamp is warm.', 'Behind the door sits her grandfather, folding one more bird out of an old map, with hundreds of others hanging over his head.', 'He puts the new one in her hands, opens the window, and every paper bird in the room flies out into the morning at once.']
const boa = (extra = '') => JSON.stringify({ opening: abre, next: linhas.map((say, i) => ({ shot: `the girl in a yellow coat inside a lighthouse, moment ${i + 1}`, say: say + (i === 2 ? extra : '') })) })

// Stateless modules can be shared within a variant. Every case still has fresh tables and IO.
const variants = new WeakMap()
function modulesFor(over) {
  if (!over) return world()
  if (!variants.has(over)) variants.set(over, world(over))
  return variants.get(over)
}
function film(over, gen = GEN) {
  const ctx = world(), modules = modulesFor(over), srv = modules.load(SRV), claim = ctx.load('lib/cinematic/claim.ts')
  const video = ctx.tables.videos[0], profile = ctx.tables.profiles[0]
  Object.assign(video, { topic: 'a girl and a paper crane', script: FILME })
  const response = { prompt: video.topic, voiceover_script: FILME, language: 'en', duration: 15, quality: 'cinematic_ai', generationId: gen, fal_request_ids: ['local'] }
  const birth = { name: claim.CINEMATIC_CLAIM_EVENT, user_id: USER, id: claim.cinematicClaimId(USER, gen), metadata: { response, status: 'settled' } }
  ctx.tables.events.push(birth)
  ctx.tables.events[0].session_id = gen
  const calls = [], allowed = [], receipts = []
  const io = {
    now: () => ctx.now, cedo: modules.load(RELEASE).continuacaoCedoAtiva(true),
    write: async messages => {
      calls.push(structuredClone(messages))
      if (io.before) await io.before()
      ctx.now += 29000
      return io.answer?.() ?? boa()
    },
    allowed: async s => { allowed.push(s); return !io.refuse },
    record: async r => { receipts.push(r) },
  }
  const early = () => srv.anteciparContinuacao(ctx.db, USER, gen, response, video.topic, io)
  const preview = (user = USER, id = VIDEO) => srv.continuacaoDoFilme(ctx.db, user, id, io)
  const draft = () => ctx.tables.events.find(e => e.name === 'film15_continuation_draft')?.metadata
  const intent = () => ctx.tables.events.find(e => e.name === 'film15_full_intent' && e.user_id === USER)?.metadata
  return { ctx, profile, video, response, birth, io, early, preview, calls, allowed, receipts, draft, intent }
}

async function normal(o) {
  const t = film(o)
  t.response.duration = t.video.duration = 29
  await Promise.all([t.early(), t.early()])
  assert.equal(t.calls.length, 1)
  assert.equal(t.draft().state, 'ready')
  assert.equal(t.intent(), undefined)
  assert.equal(t.receipts.length, 0)
  const tabs = await Promise.all([t.preview(), t.preview()])
  assert.ok(tabs.some(x => x.state === 'ready'))
  assert.deepEqual((await t.preview()).scenes, linhas)
  await t.early()
  assert.equal(t.calls.length, 1)
  assert.equal(t.allowed.length, 1)
  assert.equal(t.receipts.length, 1)
  const [r] = t.receipts
  assert.equal(r.early, true)
  assert.equal(r.wait_seconds, 0)
  assert.equal(r.ms, 29000)
  assert.equal(r.letters, t.calls[0].reduce((n, m) => n + Array.from(m.content).length, 0))
  const old = film(o)
  old.video.duration = t.video.duration
  old.io.cedo = false
  assert.deepEqual(await old.preview(), await t.preview())
  assert.deepEqual(t.calls, old.calls)
  assert.deepEqual(t.allowed, old.allowed)
  assert.equal(t.intent().dispatch_prompt, old.intent().dispatch_prompt)
  assert.equal(t.intent().dispatch_script_mode, 'verbatim')
  if (!o) console.log('one call, input/output characters:', r.letters, r.output, 'moderated:', Array.from(t.allowed[0]).length)
}
async function changed(o) {
  for (const mutate of [
    t => { t.video.script = FILME.replace('crane', 'Crane') },
    t => { t.video.topic += '.' },
    t => { t.response.prompt += '.' },
    t => { t.video.duration = 16 },
    t => { t.response.environment_sheet = 'neon graphic novel' },
    t => { t.draft().narration_hash = 'wrong' },
  ]) {
    const t = film(o)
    await t.early()
    mutate(t)
    t.io.answer = () => boa().replace('morning','evening')
    assert.equal((await t.preview()).state, 'ready', String(mutate) + JSON.stringify(t.receipts))
    assert.equal(t.calls.length, 2, String(mutate))
    assert.equal(t.receipts[0].early, false)
    assert.equal(t.receipts[0].wait_seconds, 29)
    assert.ok(t.intent().dispatch_prompt.includes('evening'))
  }
}
async function races(o) {
  const t = film(o)
  let release, started
  const waiting = new Promise(r => { started = r })
  t.io.before = () => { t.io.before = null; started(); return new Promise(r => { release = r }) }
  const work = t.early()
  await waiting
  const tabs = await Promise.all([t.preview(), t.preview()])
  release()
  await work
  assert.deepEqual(tabs.map(t => t.state), ['writing','writing'])
  t.io.esperaAnterior = 30000
  assert.equal((await t.preview()).state, 'ready')
  assert.equal(t.receipts[0].wait_seconds, 30)
  assert.equal(t.calls.length, 1)

  const late = film(o)
  late.io.before = async () => { late.io.before = null; await late.early() }
  assert.equal((await late.preview()).state, 'ready')
  assert.equal(late.calls.length, 1, 'screen won before waitUntil')

  const stale = film(o)
  await stale.early()
  stale.draft().state = 'writing'
  stale.ctx.now += 71000
  assert.equal((await stale.preview()).state, 'ready')
  assert.equal(stale.calls.length, 2)
}
async function refusal(o) {
  for (const refuse of [false, true]) {
    const t = film(o)
    t.io.refuse = refuse
    if (!refuse) t.io.answer = () => { throw Error('timeout') }
    await t.early()
    assert.equal(t.draft().state, 'failed')
    assert.ok(!JSON.stringify(t.draft()).includes(linhas[0]))
    t.io.answer = undefined
    t.io.refuse = false
    assert.equal((await t.preview()).state, 'ready')
    assert.equal(t.receipts[0].early, false)
    assert.equal(t.calls.length, 2)
  }
  const failed = film(o)
  failed.io.answer = () => { throw Error('timeout') }
  await failed.early()
  await failed.preview()
  failed.ctx.now += 71000
  await failed.preview()
  assert.equal(failed.calls.length, 2, 'two writing rounds in total')
  const t = film(o)
  t.io.answer = () => t.calls.length < 3 ? '{}' : boa()
  await t.early()
  assert.equal((await t.preview()).state, 'ready')
  assert.equal(t.calls.length, 3)
  assert.equal(t.receipts[0].early, true)
  if (!o) console.log('three calls, input/output characters:', t.receipts[0].letters, t.receipts[0].output)
}
async function access(o) {
  for (const state of ['blocked','region_paid_only','on_request','card_required','paid']) {
    const t = film(o)
    if (state === 'paid') t.profile.has_paid = true
    else t.profile.trial_status = state
    await t.early()
    assert.equal(t.calls.length, 0, 'never ahead')
    // Only a paying account loses the card. The others keep what they had.
    assert.equal((await t.preview()).state, state === 'paid' ? 'none' : 'ready', state)
    assert.equal(t.calls.length, state === 'paid' ? 0 : 1)
    assert.equal(t.draft(), undefined)
  }
  for (const patch of [{ duration: 35 }, { fal_request_ids: [null] }, { motivo: 'conteudo' }, { quality: 'cinematic_omni' }]) {
    const t = film(o)
    Object.assign(t.response, patch)
    await t.early()
    assert.equal(t.calls.length, 0)
  }
  const bot = film(o,'parked-generation')
  await bot.early()
  assert.equal(bot.calls.length, 0)
  assert.equal((await bot.preview()).state, 'ready', 'a film resumed later keeps its scenes')
  assert.equal(bot.draft(), undefined)
  const t = film(o)
  await t.early()
  assert.equal((await t.preview(OTHER)).state, 'none')
  t.ctx.tables.videos.push({ ...t.video, id: OTHER, user_id: OTHER })
  t.ctx.tables.profiles.push({ ...t.profile, id: OTHER })
  assert.equal((await t.preview(OTHER, OTHER)).state, 'ready')
  assert.equal(t.receipts[0].early, false)
  await t.ctx.service.createFilmCompleteIntent(t.ctx.db, USER, VIDEO, 'film_ready')
  t.ctx.pay()
  assert.equal((await t.preview()).state, 'none', 'paid with existing intent')
  assert.equal(t.intent().preview_attempts, undefined)
  const paid = film(o)
  await paid.early()
  paid.ctx.beforeUpdate = () => { paid.intent().paid_session_id = 'paid' }
  assert.notEqual((await paid.preview()).state, 'ready')
  assert.equal((await paid.preview()).state, 'none')
  assert.equal(paid.intent().dispatch_prompt, undefined)
  for (const state of ['failed','cancelled','refused']) {
    const f = film(o)
    f.io.before = async () => { f.birth.metadata.status = 'released' }
    await f.early()
    assert.equal(f.draft().state, 'discarded')
    f.video.status = state
    assert.equal((await f.preview()).state, 'none')
    assert.ok(!JSON.stringify(f.draft()).includes(linhas[0]))
  }
  const f = film(o)
  await f.early()
  f.birth.metadata.status = 'released'
  // The text written ahead belonged to an order that was closed: a new one is written, as before.
  assert.equal((await f.preview()).state, 'ready')
  assert.equal(f.receipts[0].early, false)
  assert.equal(f.calls.length, 2)
}
async function cap(o) {
  const t = film(o)
  const mod = modulesFor(o).load(LOCK)
  const reserve = gen => mod.reservarCedo(t.ctx.db, USER, gen, t.io.now, mod.impressao('a', {}))
  for (let k = 1; k < mod.CEDO_POR_DIA; k++) assert.ok(await reserve('film-' + k))
  assert.equal((await Promise.all([reserve('a'), reserve('b')])).filter(Boolean).length, 1)
  await t.early()
  assert.equal(t.calls.length, 0)
  assert.equal((await t.preview()).state, 'ready')
  assert.equal(t.calls.length, 1)
  t.ctx.now += 86400000
  assert.ok(await reserve('tomorrow'))
}
async function disabled() {
  const gate = world().load(RELEASE)
  assert.equal(gate.continuacaoCedoAtiva(false), true)
  assert.equal(gate.continuacaoCedoAtiva(false, 'casa'), false)
  assert.equal(gate.continuacaoCedoAtiva(false, 'off'), false)
  assert.equal(gate.continuacaoCedoAtiva(true), true)
  assert.equal(gate.continuacaoCedoAtiva(false, 'public'), true)
  const old = { [SRV]: base(SRV), 'lib/filmComplete/server.ts': base('lib/filmComplete/server.ts') }
  const off = { [RELEASE]: read(RELEASE).replace("'public' as LiberacaoCedo", "'off' as LiberacaoCedo") }
  for (const kind of ['normal','failure','refused','paid','tabs']) {
    const actual = film(off), before = film(old)
    await actual.early()
    assert.equal(actual.draft(), undefined)
    const run = async t => {
      if (kind === 'failure') t.io.answer = () => { throw Error() }
      if (kind === 'refused') t.io.refuse = true
      if (kind === 'paid') t.ctx.pay()
      return JSON.stringify(kind === 'tabs' ? await Promise.all([t.preview(),t.preview()]) : await t.preview())
    }
    assert.equal(await run(actual), await run(before))
    assert.deepEqual(actual.calls, before.calls)
  }
}

function dispatch() {
  const file = read('app/api/generate-video-cinematic/route.ts')
  const start = file.indexOf('// The accepted film is already settled.')
  assert.ok(start > file.indexOf('if (!settled.ok)'))
  const end = file.indexOf('return NextResponse.json(', start)
  const code = ts.transpile(file.slice(start, end), { target: ts.ScriptTarget.ES2022 })
  const ctx = world()
  const scheduled = []
  const args = {
    isPaidUser: false, profile: { has_paid:false }, body: {}, claimQuality: 'cinematic_ai', user: {id:USER},
    continuacaoCedoAtiva: ctx.load(RELEASE).continuacaoCedoAtiva, contaDaCasaExata2511: () => true,
    isLikelyBot: ua => ua === 'bot', req:{headers:{get:()=> 'human'}}, isServiceJob:false,
    kling4TetoEhRobo: ctx.load('lib/kling4GratisTeto.ts').kling4TetoEhRobo, generationId: GEN,
    depoisDaResposta: (name, fn) => { scheduled.push(name); return false },
  }
  const run = new Function(...Object.keys(args),code)
  for (const patch of [{ isPaidUser:true }, { profile:{has_paid:true} }, { body:{dry_run:true} },
    { contaDaCasaExata2511:()=>false, continuacaoCedoAtiva: casa => args.continuacaoCedoAtiva(casa, "casa") }, { isServiceJob:true }, { req:{headers:{get:()=> 'bot'}} }]) {
    run(...Object.values({...args,...patch}))
    assert.equal(scheduled.length,0)
  }
  // Every free account gets it now, not only ours.
  run(...Object.values({...args, contaDaCasaExata2511:()=>false}))
  assert.deepEqual(scheduled.splice(0),['continuacao-cedo'])
  run(...Object.values(args))
  assert.deepEqual(scheduled,['continuacao-cedo'])
  assert.ok(!/debitVideoCredits|generate-video|checkout\?/.test(read(SRV)+read(LOCK)+read('lib/filmComplete/continuacaoIo2912.ts')))
  for (const name of ['film15_continuation_draft','film15_continuation_slot']) assert.ok(read('app/api/events/route.ts').includes(name))
}
const generator = 'app/(dashboard)/generate/GenerateClient.tsx'
async function offer(o) {
  const g = o?.[generator] ?? read(generator)
  const part = g.slice(g.indexOf('  const finalVideoTiming ='), g.indexOf('  const showPostVideoExportChoice ='))
  const component = read('components/premiere/FilmDeliveryPlanOffer.tsx')
  const fn = component.slice(component.indexOf('export function decideFilmDeliveryOffer'), component.indexOf('// Preserve')).replace('export ', '')
  const decide = new Function('RELEASE','FILM_COMPLETE_TARGET_SECONDS',ts.transpile(fn)+';return decideFilmDeliveryOffer')('on',35)
  const c = world()
  const args = { film60UpsellEligible: c.load('lib/growth/filmReady60s.ts').film60UpsellEligible, decideFilmDeliveryOffer: decide,
    recovered: null, offerOwner: true, publicVideoId: VIDEO, commercialPlan: 'free', hasPaid: false, falUsedRef: {current:true}, falQualityRef: {current:'cinematic_ai'},
    finalVideoUrl: 'film', duration: 15, phase: 'done', activationAccountStatus: 'free',
    notPaidProven: true, isStarter:false, isCreator:false, isStudio:false, planTier:'free',
    playerTiming:{url:'film',seconds:15}, engine_used:'kling4' }
  const check = new Function(...Object.keys(args), part+';return deliveryOfferSlot')
  const slot = changes => check(...Object.values({...args,...changes}))
  const kling = c.load('lib/kling4TrialClaim.ts').kling4TrialEngineFromClaim({
    duration:15,quality:'cinematic_ai',aspect:'9:16',kling4_trial:{version:'kling4_trial_2810',engine_used:'kling4'}
  })
  assert.equal(kling, 'kling4')
  assert.equal(c.load('lib/growth/ofertaDaRevelacao0912.ts').ofertaDaRevelacao({plan:'free',hasPaid:false,quality:'cinematic_ai',seconds:15,delivered:true}), 'full_version')
  assert.equal(slot({}), 'full_version')
  assert.equal(slot({engine_used:'seedance'}), 'full_version')
  assert.equal(slot({falUsedRef:{current:false}}), 'next_film')
  assert.equal(slot({playerTiming:null}), 'full_version')
  assert.equal(slot({playerTiming:{url:'old',seconds:60}}), 'full_version')
  for (const seconds of [21,29,30,34]) assert.equal(slot({playerTiming:{url:'film',seconds}}), 'full_version')
  const recovered = {seconds:15,quality:'cinematic_ai'}
  assert.equal(slot({recovered,duration:60,playerTiming:null}), 'full_version')
  assert.equal(slot({recovered,playerTiming:{url:'film',seconds:35}}), 'next_film')
  assert.equal(slot({playerTiming:{url:'film',seconds:35}}), 'next_film')
  assert.equal(slot({duration:60,playerTiming:null}), 'next_film')
  assert.equal(slot({publicVideoId:null}), 'next_film')
  assert.equal(slot({hasPaid:true}), 'no_new_offer')
}
for (const test of [normal, changed, races, refusal, access, cap, disabled, dispatch, offer]) {
  await test()
  console.log('ok',test.name)
}
const mutants = [
  [offer, generator, 'finishedSeconds: finalVideoSeconds ?? duration', 'finishedSeconds: finalVideoSeconds'],
  [normal, SRV, 'duration < FILM_COMPLETE_TARGET_SECONDS', 'duration <= 20'],
  [normal, LOCK, "const idDoFilme = (user: string, gen: string) => chave(JSON.stringify([user, gen]))", "let serial = 0; const idDoFilme = () => chave(String(++serial))"],
  [changed, SRV, 'draft.request_hash === fingerprint.request_hash', 'true'],
  [changed, SRV, 'draft.narration_hash === fingerprint.narration_hash', 'true'],
  [races, LOCK, "if (m.state === 'writing' && now()", "if (false && now()"],
  [refusal, SRV, 'tentativas = Math.max(tentativas, 1)', 'tentativas = 0'],
  [refusal, SRV, '!await io.allowed(roteiro, language)', 'false'],
  [access, LOCK, "['blocked',", "['other',"],
  [access, SRV, "if (conta === 'paga') return NADA", ""],
  [access, SRV, "if (conta === 'paga')", "if (io.cedo && conta !== 'livre')"],
  [access, SRV, "nascimentoAtivo(db, userId, gen)) cedo = false", "nascimentoAtivo(db, userId, gen)) return NADA"],
  [cap, LOCK, 'length: CEDO_POR_DIA', 'length: CEDO_POR_DIA + 1'],
]
for (const [test,file,from,to] of mutants) {
  const code = read(file)
  assert.equal(code.split(from).length,2)
  await assert.rejects(() => test({[file]:code.replace(from,to)}), {code:'ERR_ASSERTION'}, from)
}
console.log('caught',mutants.length,'mutants')
