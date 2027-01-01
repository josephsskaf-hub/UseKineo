// Offline orders, concurrent previews, confirmed payments and refusal paths.
import assert from 'node:assert/strict'
import { world, read, USER, OTHER, CAMPAIGN } from './test-support/upsell-filme15-harness-2610.mjs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const flags = 'lib/growth/segundoFilme0101.ts'
const writer = 'lib/filmComplete/secondFilm0101.ts'
const service = 'lib/filmComplete/server.ts'
const route = 'app/api/film-complete/second/route.ts'
const photos = 'lib/filmComplete/fotosDaPorta2912.ts'
const box = 'components/growth/SecondFilm0101.tsx'
const editor = 'app/(dashboard)/generate/GenerateClient.tsx'
const device = 'lib/kling4GratisTravaServer.ts'
const door = 'components/growth/PortaDoFilme2912.tsx'
const idea = 'A sailor finds a lantern on the rocks'
const load = createOfflineLoader()

function contracts(path, original, replacement) {
  const get = f => f === path ? read(f).replace(original, replacement) : read(f)
  if (path) assert.notEqual(read(path), get(path))
  const { secondEligible, secondEnabled, FOTO_SEGUNDO_FILME_0101, deviceCopy } =
    createOfflineLoader({ source: (f, text) => f === flags ? get(flags) : text })(flags)
  assert.equal(secondEnabled(false), true)
  assert.equal(secondEnabled(true, 'off'), false)
  assert.equal(secondEnabled(false, FOTO_SEGUNDO_FILME_0101), false)
  assert.equal(secondEnabled(true, FOTO_SEGUNDO_FILME_0101), true)
  assert.ok(deviceCopy('made').startsWith('You already made your free film on this device.'))
  assert.ok(!deviceCopy('claimed').includes('already made'))
  for (const rule of ['segundo', 'filme']) {
    const cost = load('lib/credits/filmeNaCompra2612').menorFilme(rule)
    for (const [plan, paid, credits, delivered, used, expected] of [
      ['free', false, 0, true, false, true], ['free', false, cost, true, false, false],
      ['free', false, cost, false, true, true], ['free', false, 0, false, false, false],
      ['starter', true, 0, true, false, false], ['basic', true, cost, true, false, false],
      ['pro', false, 0, true, false, false], ['free', true, 0, true, false, false],
      [null, null, 0, false, false, false], ['free', null, 0, true, false, false],
    ]) assert.equal(secondEligible(plan, paid, credits, delivered, used, rule), expected)
  }
  assert.match(get(editor), /suggestedFilm\.text[\s\S]*filmIdeas\?\.\[0\]\?\.prompt[\s\S]*episodiosDoPronto\?\.\[0\]\?\.seed/)
  assert.match(get(editor), /freeFilmRefused\(res.status, data\) && \(device === 'made' \|\| device === 'claimed'\)/)
  assert.match(get(box), /!props.actor \|\| nativeFilmApp\(\)/)
  for (const t of ['close', 'timeupdate', 'click']) assert.ok(get(box).includes("main.addEventListener('" + t + "'"))
  assert.match(get(box), /sessionStorage\.getItem\(key\)/)
  assert.match(get(box), /submit\(pending, true\)/)
  assert.match(get(box), /second_film_box_submitted', \{ placement, suggested: !!video && idea === suggestion \}/)
  assert.doesNotMatch(get(box), /trackEvent\([^\n]*(?:text:|idea:|prompt:|script:)/)
  assert.match(get(door), /second \? 'Film it' : t\.pay/)
  assert.match(get(door), /second \? portaPlansHref\(second\.id\)/)
  assert.match(get(photos), /uuidFrom\('second:photo:' \+ userId\)/)
  assert.match(get(photos), /await reservar\(db, userId, id, key\)/)
  assert.match(get(photos), /produzir\(db, userId, folder, \[shot\], null\)/)
  assert.match(get(route), /body\?\.actor !== user\.id/)
  assert.match(get(route), /if \(!photo\) return reply\(\{\}, 403\)/)
  assert.match(get(route), /filmeGratisPermitido\(paisDoRequest\(req.headers\)\)/)
  assert.match(get('app/film-complete/page.tsx'), /currentStatus\.second\.idea[\s\S]*<FilmPlanComparison/)
  assert.match(get(service), /metadata\?\.surface === 'second_film' \? \{ origin: 'second_film'/)
  assert.ok(get('app/api/stripe/checkout/route.ts').includes('Object.assign(checkoutMetadata, filmMetadata)'))
  assert.match(get(device), /eq\('outcome', 'activated'\)\.neq\('user_id', userId\)\.lt/)
  assert.match(get('lib/growth/filmeGratisNaCaixa.ts'), /if \(d.deviceFilm\) return false/)
  assert.match(get('components/fluxoA/FilmeNoFluxo.tsx'), /const custo = c.deviceFilm \|\|/)
  assert.match(get('components/create/CaixaNovaDoFilme.tsx'), /custo: c.deviceFilm \|\|/)
}
contracts()
const changes = [
  [flags, "plan === 'free'", 'true'], [flags, 'paid === false', 'true'], [flags, 'balance <', 'balance <='],
  [flags, "Release = 'internal'", "Release = 'public'"], [box, 'submit(pending, true)', 'submit(suggestion)'],
  [box, 'suggested: !!video', 'text: idea, suggested: !!video'], [box, 'nativeFilmApp()', 'false'],
  [door, "'Film it'", "'Other'"], [photos, 'folder, [shot]', 'folder, [shot, shot]'],
  [photos, "'second:photo:' + userId", "'second:photo:' + id"], [photos, 'await reservar(db, userId, id, key)', 'true'],
  [route, 'body?.actor !== user.id', 'false'], [route, 'if (!photo)', 'if (false)'],
  [editor, "device === 'made'", 'true'], [device, ".eq('outcome', 'activated').neq", '.neq'],
  ['app/film-complete/page.tsx', 'currentStatus.second.idea', 'currentStatus.sourceTitle'],
  [service, "origin: 'second_film'", "origin: 'other'"],
]
for (const mutation of changes) assert.throws(() => contracts(...mutation), { code: 'ERR_ASSERTION' }, mutation[1])
console.log('Audience, editor, device, photo, return, privacy:', changes.length, 'mutations rejected')

{
  let type = 'reload'
  const location = { pathname: '/generate' }
  const saved = new Map()
  const { editorRequestKey, restoreSecondEditor } = createOfflineLoader({ globals: {
    location, performance: { getEntriesByType: () => [{ type }] },
    sessionStorage: { getItem: k => saved.get(k) },
  } })(flags)
  saved.set(editorRequestKey(USER), JSON.stringify({ idea, time: Date.now(), path: location.pathname }))
  assert.equal(restoreSecondEditor(USER)?.idea, idea)
  assert.equal(restoreSecondEditor(OTHER), null)
  type = 'navigate'
  assert.equal(restoreSecondEditor(USER), null)
  type = 'reload'
  location.pathname = '/create/film'
  assert.equal(restoreSecondEditor(USER), null)
}

async function audience(raw) {
  const w = world()
  let delivered = false, writes = 0, shots = 0
  const files = new Set()
  w.db.storage = {
    getBucket: async () => ({ data: { public: false } }),
    from: () => ({
      upload: async path => { files.add(path); return {} },
      list: async folder => ({ data: [...files].filter(p => p.startsWith(folder+'/')).map(p => ({ name: p.split('/').at(-1) })) }),
      createSignedUrls: async paths => ({ data: paths.map(path => ({ path, signedUrl: 'https://local.invalid/' + path })) }),
    }),
  }
  const local = createOfflineLoader({ mocks: {
    'next/server': { NextResponse: Response },
    '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: w.user } }) } }) },
    '@/lib/filmComplete/server': { ...w.service, filmCompleteAdmin: () => w.db },
    './server': w.service,
    '@/lib/serverEvents': {}, '@/lib/posResposta': {},
    '@/lib/freeWeeklyFilmGrant': { hasMatureFreeDelivery: async (_, owner) => owner === OTHER && delivered },
    './fotoDeCena2912': { fotoDeCena: async (_, shot) => { shots++; assert.equal(shot.query, 'lantern'); return { ext: 'jpg' } } },
    '@/lib/filmComplete/continuacaoIo2912': { ioDaContinuacao: () => ({
      now: Date.now, allowed: async () => true, write: async () => { writes++; return raw },
    }) },
  } })
  const { POST } = local(route)
  const origin = 'https://local.invalid'
  const call = (payload = {}, country = 'US') => POST(w.request(origin+'/api/film-complete/second',
    { actor: USER, idea, language: 'en', ...payload }, { origin, 'content-type': 'application/json', 'x-vercel-ip-country': country }))
  const profile = w.tables.profiles[0]
  Object.assign(profile, { credit_rule: 'segundo', video_credits: 0 })
  w.user = null
  assert.equal((await call()).status, 401)
  w.user = { id: USER, email: profile.email }
  assert.equal((await call({ actor: OTHER })).status, 403)
  for (const credits of [0, 100]) {
    Object.assign(profile, { plan: 'starter', has_paid: true, video_credits: credits })
    assert.equal((await call()).status, 403)
  }
  Object.assign(profile, { plan: 'free', has_paid: false })
  assert.equal((await call()).status, 409)
  w.tables.videos = []
  profile.video_credits = 0
  assert.equal((await call()).status, 409)
  const fingerprint = { fingerprint_hash: 'local', outcome: 'activated' }
  const prior = { ...fingerprint, user_id: OTHER, created_at: new Date(Date.now()-10000).toISOString() }
  w.tables.trial_signup_fingerprints = [prior, { ...fingerprint, user_id: USER, created_at: new Date().toISOString() }]
  assert.equal((await call({}, 'IN')).status, 409)
  assert.equal(writes, 0)
  const hint = () => local(device).deviceFilmSignal(w.db, USER, profile.email)
  assert.equal(await hint(), 'claimed')
  delivered = true
  prior.outcome = 'denied'
  assert.equal(await hint(), undefined)
  prior.outcome = 'activated'
  assert.equal(await hint(), 'made')
  const preview = await (await call()).json()
  assert.equal(preview.order?.device, 'made')
  assert.equal(preview.photo, false)
  assert.equal(writes, 1)
  const photo = { photo: preview.order.id }
  assert.equal((await call(photo)).status, 403)
  assert.equal(shots, 0)
  w.user.email = local('lib/internalAccounts.ts').INTERNAL_EXACT_EMAILS.at(-1)
  assert.equal(await local(device).deviceFilmSignal(w.db, USER, w.user.email), undefined)
  const getPhoto = async () => (await (await call(photo)).json()).url
  await Promise.all([getPhoto(), getPhoto()])
  assert.ok((await getPhoto())?.endsWith('/0.jpg'))
  assert.equal(shots, 1)
  assert.equal(w.tables.events.filter(row => row.name === 'film15_door_photo_slot').length, 1)
  assert.equal(files.size, 1)
  assert.equal(w.requests.length, 0)
  console.log('POST: owner, visitor, paying, balance, country, device, internal photo and concurrent reservation passed')
}

async function flow(overrides = {}, tier = 'starter', rail = 'stripe') {
  const w = world(overrides)
  const { prepareSecond, secondSummary, parseSecond } = w.load(writer)
  const { min, max } = w.load('lib/filmComplete/faixaDoEstudio2412.ts').faixaDoEstudio(idea, 'en')
  const words = 'The sailor climbs the stone steps as the wind carries a sound from the empty tower and the light begins to move above him'.split(' ')
  const answer = n => JSON.stringify({ title: 'The Lantern', next: ['lantern', 'sailor', 'lighthouse'].map((shot, i) =>
    ({ shot, say: Array.from({length: Math.floor((n+i)/3)}, (_, j) => words[(i*4+j)%words.length]).join(' ') + '.' })) })
  let raw
  for (let n = min - 4; n <= max + 5; n++) if (parseSecond(answer(n), idea, 'en')) { raw = answer(n); break }
  assert.ok(raw, 'fixture fits the actual writer range')
  if (!Object.keys(overrides).length && rail === 'stripe') await audience(raw)
  assert.equal(parseSecond('{"next":[]}', idea, 'en'), null)
  let calls = 0
  const io = { now: () => w.now, allowed: async () => true, write: async () => { calls++; return raw } }
  const submit = () => prepareSecond(w.db, USER, idea, 'en', undefined, io)
  const both = await Promise.all([submit(), submit()])
  assert.equal(calls, 1)
  const order = await submit()
  assert.equal(calls, 1, 'reload reuses order')
  assert.equal(both.find(r => r !== 'writing').id, order.id)
  assert.equal(await w.service.loadFilmCompleteIntent(w.db, OTHER, order.id), null)
  const summary = secondSummary(order)
  assert.equal(summary.idea, idea)
  assert.equal(summary.scenes.length, 3)
  assert.equal(order.metadata.dispatch_script_mode, 'verbatim')
  assert.ok(summary.scenes.every(line => order.metadata.dispatch_prompt.includes(line)))
  assert.equal(w.requests.length, 0)
  const status = w.load('app/api/film-complete/status/route.ts')
  const get = async () => (await status.GET(w.request('https://local.invalid/film-complete?intent=' + order.id))).json()
  assert.equal((await get()).second?.idea, idea)
  w.pay()
  const pay = (plan, billing) => w.service.settleFilmComplete(w.db, {
    id: rail + ':fixture', payment_status: 'paid', mode: 'subscription', amount_total: 1,
    metadata: { ...w.service.filmCompleteCheckoutMetadata(order), supabase_user_id: USER, tier: plan, billing, intent_campaign: CAMPAIGN },
  }, 'https://local.invalid', w.now, w.io)
  await pay('pro', 'monthly')
  await pay('basic', 'annual')
  assert.equal(w.requests.length, 0)
  await pay(tier, 'monthly')
  await pay(tier, 'monthly')
  assert.equal(w.requests.length, 1)
  assert.equal(w.requests[0].body.prompt, order.metadata.dispatch_prompt)
  assert.equal(w.requests[0].body.film_complete_id, undefined)
  assert.equal(w.tables.events.filter(e => e.name === 'second_film_started').length, 1)
  if (!Object.keys(overrides).length && rail === 'stripe') {
    const { pedirFilme } = await import('./test-support/rota-do-filme-2412.mjs')
    const paid = await w.service.loadFilmCompleteIntent(w.db, USER, order.id)
    const reserved = w.service.filmCompleteReserveCredits(paid)
    const receipt = { user_id: USER, render_id: w.service.filmCompleteBillingReference(USER, paid.generationId),
      amount: reserved, cost: reserved, kind: 'video', refunded_at: null, created_at: new Date().toISOString() }
    const attempt = await pedirFilme({
      email: 'owner@example.test', perfil: { plan: 'starter', has_paid: true, trial_status: null, credit_rule: 'segundo' },
      tabelas: { events: w.tables.events.filter(e => e.id === order.id), credit_debits: [receipt] },
      script: order.script, idea, corpo: { ...w.requests[0].body, voice_mode: 'narrator', dialogue_or_ask: undefined, dialogue_idea: undefined },
      iaAntes: t => t.includes('descriptions') ? JSON.stringify({ descriptions: summary.scenes }) : null,
    })
    assert.equal(attempt.status, 200, JSON.stringify(attempt.json).slice(0, 230))
    assert.deepEqual(attempt.credito, [])
    assert.equal(attempt.tabelas.events.find(e => e.name === 'cinematic_submission_claim').metadata.credit_cost, reserved)
    assert.ok(summary.scenes.every(line => attempt.json.voiceover_script.includes(line)))
    console.log('Cinematic route accepted the saved narration and kept the reserved cost')
  }
}
await flow()
await flow({}, 'basic', 'paypal')
for (const [file, from, to] of [
  [writer, "dispatch_script_mode: 'verbatim'", "dispatch_script_mode: 'ai'"],
  [writer, 'dispatch_prompt: draft.prompt', 'dispatch_prompt: idea'],
  [service, 'second ? {} : { film_complete_id', 'false ? {} : { film_complete_id'],
  [service, "name: 'second_film_started'", "name: 'another_event'"],
]) {
  assert.ok(read(file).includes(from))
  await assert.rejects(flow({ [file]: read(file).replace(from, to) }), { code: 'ERR_ASSERTION' })
}
console.log('Two tabs, reload, owner check, settlement, saved script and launch: 4 mutations rejected')
