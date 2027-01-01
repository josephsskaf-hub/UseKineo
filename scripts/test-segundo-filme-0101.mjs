// Offline orders, concurrent previews, confirmed payments and refusal paths.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import React from 'react'
import { abrir } from './test-support/tela-viva-2312.mjs'
import { world, read, USER, OTHER, VIDEO, CAMPAIGN } from './test-support/upsell-filme15-harness-2610.mjs'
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
const styles = 'components/growth/portaDoFilme2912.css'
const reveal = 'app/(dashboard)/studio/film-ready/FilmReadyReveal.tsx'
const cinematic = 'app/api/generate-video-cinematic/route.ts'
const upsell = 'components/FilmReadyFullVersionUpsell.tsx'
const idea = 'A sailor finds a lantern on the rocks'
const load = createOfflineLoader()
const againstBase = process.argv.includes('--base')
const base = path => execFileSync('git', ['show', 'e6d9df30b:' + path], { encoding: 'utf8' })

function contracts(path, original, replacement) {
  const get = f => f === path ? read(f).replace(original, replacement) : read(f)
  if (path) assert.notEqual(read(path), get(path))
  const { secondEligible, secondEnabled, FOTO_SEGUNDO_FILME_0101, deviceCopy, deviceForFilm } =
    createOfflineLoader({ source: (f, text) => f === flags ? get(flags) : text })(flags)
  assert.equal(secondEnabled(false), true)
  assert.equal(secondEnabled(true, 'off'), false)
  assert.equal(secondEnabled(false, FOTO_SEGUNDO_FILME_0101), false)
  assert.equal(secondEnabled(true, FOTO_SEGUNDO_FILME_0101), true)
  assert.ok(deviceCopy('made').startsWith('You already made your free film on this device.'))
  assert.ok(!deviceCopy('claimed').includes('already made'))
  assert.equal(deviceForFilm('made', 'seedance', 15), 'made')
  assert.equal(deviceForFilm('made', 'seedance', 35), undefined)
  assert.equal(deviceForFilm('made', 'veo', 15), undefined)
  assert.match(get('components/studio/StudioSimples.tsx'), /deviceForFilm\(deviceSignal, motor, duracao\)/)
  assert.match(get(cinematic), /if \(!await paidDispatch\(\)\) return NextResponse.json/)
  assert.match(get(service), /headers: \{ \.\.\.cabecalhoDaCasa2912\(intent.userId, intent.generationId\)/)
  assert.match(get(cinematic), /resumePaidPreflight: pedido2412\?\.resolutionReason === 'paid_preflight_wait' && await paidDispatch\(\)/)
  assert.match(get(route), /order === 'daily'\) return reply\(\{ reason: 'daily_previews' \}, 429\)/)
  assert.match(get(box), /daily \? 'All scene previews for today are taken\. Please try again tomorrow\.'/)
  for (const rule of ['segundo', 'filme']) {
    const cost = load('lib/credits/filmeNaCompra2612').menorFilme(rule)
    for (const [plan, paid, credits, delivered, used, expected] of [
      ['free', false, 0, true, false, true], ['free', false, cost, true, false, false],
      ['free', false, cost, false, true, true], ['free', false, 0, false, false, false],
      ['free', false, cost, true, true, false], ['free', false, null, false, true, false],
      ['starter', true, 0, true, false, false], ['basic', true, cost, true, false, false],
      ['pro', false, 0, true, false, false], ['free', true, 0, true, false, false],
      [null, null, 0, false, false, false], ['free', null, 0, true, false, false],
    ]) assert.equal(secondEligible(plan, paid, credits, delivered, used, rule), expected)
  }
  assert.match(get(editor), /suggestedFilm\.text[\s\S]*filmIdeas\?\.\[0\]\?\.prompt[\s\S]*episodiosDoPronto\?\.\[0\]\?\.seed/)
  assert.match(get(editor), /freeFilmRefused\(res.status, data\) && \(device === 'made' \|\| device === 'claimed'\)/)
  assert.match(get(box), /!props.actor \|\| nativeFilmApp\(\)/)
  assert.doesNotMatch(get(box), /['"](?:ended|timeupdate)['"]|onEnded|onTimeUpdate/)
  assert.match(get(styles), /\.sf-offer \.sf-different,[^{]*\{[^}]*min-height:44px/)
  assert.match(get(styles), /\.kc-delivery > \.sf-box\[data-delivery\] \{ margin-bottom:var\(--sf-keyboard,0px\)!important/)
  assert.match(get(reveal), /setNative\(nativeFilmApp\(\)\)[\s\S]*!film\?\.second \|\| native !== null[\s\S]*const second = film\.second && native === false/)
  assert.match(get(reveal), /: second \? \([\s\S]*oferta === 'full_version' \? link =>[\s\S]*: oferta === 'next_film' \? \(\s*<FilmDeliveryPlanOffer/)
  for (const file of [editor, reveal]) assert.match(get(file), /<SecondFilm actor=[^>]+>[\s\S]*?differentFilm=\{link\} \/> : undefined/)
  assert.match(get(upsell), /<PortaDoFilme [^>]+differentFilm=\{differentFilm\}/)
  assert.match(get(door), /onClick=\{open\}>[^<]*<\/button>\s*\{!compact && differentFilm\}/)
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
  assert.match(get('components/fluxoA/FilmeNoFluxo.tsx'), /const custo = c\.checkingAccount \|\| c\.deviceFilm \|\|/)
  assert.match(get('components/create/CaixaNovaDoFilme.tsx'), /custo: c.deviceFilm \|\|/)
}
contracts()
const changes = [
  ['components/fluxoA/FilmeNoFluxo.tsx', 'c.checkingAccount || c.deviceFilm || gratis', 'c.checkingAccount || gratis'],
  [styles, 'min-height:44px', 'min-height:20px'],
  [styles, 'margin-bottom:var(--sf-keyboard,0px)!important', 'margin-bottom:0'],
  [reveal, ': second ? (', ": second && oferta !== 'none' ? ("],
  [reveal, 'film.second && native === false', 'film.second'],
  [reveal, '<FilmDeliveryPlanOffer ', '<SecondFilm '],
  [flags, 'seconds === 15', 'true'], [flags, "engine === 'seedance'", 'true'],
  [cinematic, 'if (!await paidDispatch())', 'if (!body.paid)'],
  [service, '...cabecalhoDaCasa2912(intent.userId, intent.generationId)', '...{}'],
  [cinematic, "=== 'paid_preflight_wait' && await paidDispatch()", "=== 'paid_preflight_wait'"],
  [box, 'All scene previews', 'Your previews'], [route, "'daily_previews'", "'other'"],
  [editor, 'differentFilm={link}', ''], [upsell, 'differentFilm={differentFilm}', ''],
  [door, '{!compact && differentFilm}', ''],
  [box, "delivery.addEventListener('click'", "delivery.addEventListener('timeupdate'"],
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

async function nativeOffer() {
  const t = abrir({ comoNoNavegador: true, fontes: {
    'components/Maestro2912.tsx': 'export const useMensagem=()=>true',
    'components/InterfaceLanguage.tsx': "export const useInterfaceLanguage=()=> 'en'",
    'lib/credits/regraNaTela2701.ts': "export const useRegraDaCompra=()=> 'filme'; export const useCreditosDosPlanos=()=>({})",
    'lib/growth/useMrrVisible.ts': 'export const useMrrVisible=()=>({})',
    'components/pricing/usePrimeiroMes.ts': 'export const useMetadeDeJaneiro=()=>false',
    'components/premiere/Premiere.tsx': 'export const PremiereResult=({children})=>children',
    'components/billing/QualityRefundNotice2712.tsx': 'export default ()=> null',
    'components/library/FilmDirections.tsx': 'export default ()=> null',
    'components/growth/ProximosEpisodios2512.tsx': 'export default ()=> null',
    'components/growth/SameFilmDownloadOffer.tsx': 'export const SameFilmDownloadOffer=()=>null',
    [upsell]: 'export default ()=> <button data-full />',
    [box]: 'export default ()=> <button data-second />',
  } })
  const Reveal = t.m(reveal).default
  for (const [native, oferta, expected] of [[true, 'next_film', 'plans'], [true, 'full_version', 'full'], [false, 'next_film', 'second']]) {
    window.Capacitor = { isNativePlatform: () => native, getPlatform: () => native ? 'ios' : 'web' }
    await t.montar(React.createElement(Reveal, { actor: USER, film: { id: VIDEO, second: true, seconds: 15 }, oferta }))
    const plans = p => p.href?.startsWith('/pricing?') && p.href.endsWith('#plans')
    assert.equal(t.achar(expected === 'plans' ? plans : p => p['data-' + expected]).length, 1)
    assert.equal(t.achar((p, tag) => tag === 'button' || plans(p)).length, 1)
    await t.desmontar()
  }
  console.log('Native iOS next_film plans and full_version preserved, web keeps the composer')
}
await nativeOffer()

async function deviceRoute() {
  const { pedirFilme } = await import('./test-support/rota-do-filme-2412.mjs')
  const trial = { fingerprint_hash: 'same-device', outcome: 'activated' }
  const run = (credits, prior) => pedirFilme({
    email: 'viewer@example.test', perfil: { video_credits: credits, credit_rule: 'segundo', trial_credits_granted: 15 },
    idea, script: 'A sailor finds a lantern on the rocks. A shadow crosses the water. When she raises the light, a tiny boat appears out of the fog.',
    corpo: { voice_mode: 'narrator', dialogue_or_ask: undefined, dialogue_idea: undefined, aspect: '9:16' },
    tabelas: {
      trial_signup_fingerprints: [
        { ...trial, user_id: USER, created_at: new Date().toISOString() },
        { ...trial, user_id: OTHER, created_at: new Date(Date.now() - 60000).toISOString() },
      ],
      credit_debits: prior ? [{ user_id: USER, render_id: 'cinematic-prior', refunded_at: null }] : [],
    },
  })
  for (const credits of [15, 55]) {
    const refused = await run(credits, false)
    assert.equal(refused.status, 422, JSON.stringify(refused.json).slice(0, 240))
    assert.equal(refused.json.deviceFilm, 'claimed')
    assert.deepEqual(refused.credito, [])
    assert.equal(refused.evento('cinematic_submission_claim')[0].resolution_reason, 'film_engine_unavailable')
  }
  const repeated = await run(55, true)
  assert.equal(repeated.status, 200, JSON.stringify(repeated.json).slice(0, 240))
  assert.equal(repeated.json.deviceFilm, undefined)
  assert.equal(repeated.credito.length, 1)
  console.log('Device: initial balance and top-up refused for first film, usable repeat credit accepted')
}
await deviceRoute()

async function audience(raw) {
  const w = world()
  let delivered = false, writes = 0, shots = 0, safe = true
  const files = new Set()
  w.db.storage = {
    getBucket: async () => ({ data: { public: false } }),
    from: () => ({
      upload: async path => { files.add(path); return {} },
      list: async folder => ({ data: [...files].filter(p => p.startsWith(folder+'/')).map(p => ({ name: p.split('/').at(-1) })) }),
      createSignedUrls: async paths => ({ data: paths.map(path => ({ path, signedUrl: 'https://local.invalid/' + path })) }),
    }),
  }
  const local = createOfflineLoader({ globals: { AbortController }, mocks: {
    'next/server': { NextResponse: Response },
    '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: w.user } }) } }) },
    '@/lib/filmComplete/server': { ...w.service, filmCompleteAdmin: () => w.db },
    './server': w.service,
    '@/lib/serverEvents': {}, '@/lib/posResposta': {},
    '@/lib/freeWeeklyFilmGrant': { hasMatureFreeDelivery: async (_, owner) => owner === OTHER && delivered },
    './fotoDeCena2912': { fotoDeCena: async (_, shot) => { shots++; assert.equal(shot.query, 'lantern'); return { ext: 'jpg' } } },
    '@/lib/filmComplete/continuacaoIo2912': { ioDaContinuacao: () => ({
      now: Date.now, allowed: async () => safe, write: async () => { writes++; return raw },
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
  profile.video_credits = 15
  assert.equal(await hint(), 'made')
  profile.video_credits += 40
  assert.equal(await hint(), 'made', 'a top-up alone does not bypass first-film admission')
  w.tables.credit_debits = [{ user_id: USER, render_id: 'cinematic-prior', refunded_at: null }]
  assert.equal(await hint(), undefined)
  assert.equal((await call()).status, 409)
  w.tables.credit_debits[0].refunded_at = new Date().toISOString()
  w.tables.videos = [{ user_id: USER, status: 'processing' }]
  assert.equal(await hint(), undefined)
  assert.equal((await call()).status, 409)
  w.tables.videos[0].status = 'failed'
  assert.equal(await hint(), 'made')
  const preview = await (await call()).json()
  assert.equal(preview.order?.device, 'made')
  assert.equal(preview.photo, false)
  assert.equal(writes, 2)
  const photo = { photo: preview.order.id }
  assert.equal((await call(photo)).status, 403)
  assert.equal(shots, 0)
  safe = false
  const refused = await call({ idea: 'Another story' })
  assert.equal(refused.status, 422)
  assert.equal((await refused.json()).reason, 'unsafe')
  assert.equal(writes, 2)
  safe = true
  const { utcDay, uuidFrom } = w.load('lib/freeRedo/core.ts')
  const day = utcDay(Date.now())
  const ids = new Set(w.tables.events.map(e => e.id))
  for (let n = 0; n < 300; n++) {
    const id = uuidFrom('second:daily:' + day + ':' + n)
    if (!ids.has(id)) w.tables.events.push({ id, user_id: OTHER, name: 'second_film_daily_slot', metadata: { day } })
  }
  const full = await call({ idea: 'A new story at sea' })
  assert.equal(full.status, 429)
  assert.equal((await full.json()).reason, 'daily_previews')
  assert.equal((await (await call()).json()).order.id, preview.order.id)
  assert.equal(writes, 2)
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

async function quota(raw, overrides = {}) {
  const w = world(overrides)
  const { utcDay, uuidFrom } = w.load('lib/freeRedo/core.ts')
  const day = utcDay(w.now)
  const { prepareSecond } = w.load(writer)
  let writes = 0
  const io = { now: () => w.now, allowed: async () => true, write: async () => { writes++; return raw } }
  for (let n = 0; n < 299; n++) w.tables.events.push({ id: uuidFrom('second:daily:' + day + ':' + n),
    user_id: VIDEO, name: 'second_film_daily_slot', metadata: { day } })
  const send = user => prepareSecond(w.db, user, idea, 'en', undefined, io)
  const race = await Promise.all([send(USER), send(OTHER)])
  assert.equal(writes, 2)
  assert.equal(race.filter(x => x === 'daily').length, 1)
  assert.equal(w.tables.events.filter(x => x.name === 'second_film_daily_slot').length, 300)
  assert.equal(w.tables.events.filter(x => x.name === 'second_film_script_slot').length, 1)
  const winner = race.find(x => x?.id)
  assert.equal((await send(winner.userId)).id, winner.id)
  assert.equal(writes, 2)
  w.now += 86400000
  assert.ok((await send(winner.userId === USER ? OTHER : USER)).id)
  assert.equal(writes, 4)
}

async function retryPayment(w, order, pay, status) {
  const origin = 'https://local.invalid'
  const launch = (db, intent) => w.service.startFilmComplete(db, intent, origin, w.io)
  const cron = () => w.service.retryPaidFilmCompleteIntents(w.db, origin, w.now, launch)
  const saved = () => w.tables.events.find(e => e.id === order.id)
  const receipts = [], releases = [], alerts = []
  w.io.reserve = async (_, { userId, billingReference, cost }) => {
    if (!receipts.some(r => r.render_id === billingReference)) receipts.push({
      user_id: userId, render_id: billingReference, amount: cost, cost, kind: 'video',
      refunded_at: null, created_at: new Date().toISOString(),
    })
    return 'reserved'
  }
  w.io.release = async ref => releases.push(ref)
  w.io.alert = async a => alerts.push(a)
  w.responseStatus = status
  await pay()
  assert.equal(saved().metadata.state, 'starting')
  assert.equal(saved().metadata.http_status, status)
  const due = Date.parse(saved().metadata.retry_after_at)
  assert.ok(due > w.now && due <= w.now + 15 * 60_000)
  const requests = () => w.requests.filter(r => r.url.endsWith('/generate-video-cinematic'))
  const first = requests()[0].body
  await pay()
  w.now = due - 1
  assert.equal((await cron()).scheduled, 0)
  assert.equal(requests().length, 1)
  w.now = due
  let started = 0, attempt
  w.io.fetch = async (url, init) => {
    const body = JSON.parse(init.body)
    w.requests.push({ url, body })
    if (order.metadata.surface === 'second_film') {
      const { pedirFilme, ENV_FALSO } = await import('./test-support/rota-do-filme-2412.mjs')
      const signed = createOfflineLoader({ env: ENV_FALSO })('lib/safety/pedidoDaCasa2912').cabecalhoDaCasa2912(USER, body.generationId)
      async function history(reason) {
        const past = world()
        const claims = past.load('lib/cinematic/claim.ts')
        for (const generationId of [OTHER, VIDEO]) {
          const input = { db: past.db, secret: ENV_FALSO.SUPABASE_SERVICE_ROLE_KEY, userId: USER, generationId,
            fingerprint: 'b'.repeat(64), quality: 'cinematic_ai', engine: 'seedance', creditCost: receipts[0].cost }
          assert.equal((await claims.acquireCinematicClaim(input)).kind, 'acquired')
          assert.ok((await claims.releaseCinematicClaim({ ...input, reason })).ok)
        }
        return past.tables.events.filter(r => r.name === claims.CINEMATIC_CLAIM_EVENT).map(row => ({ ...row, created_at: new Date().toISOString() }))
      }
      const render = (cabecalhos, paid, prior, source) => pedirFilme({
        source,
        email: 'owner@example.test', perfil: { plan: 'starter', has_paid: true, trial_status: null, credit_rule: 'segundo' },
        cabecalhos, tabelas: { events: [paid, ...structuredClone(prior)],
          credit_debits: structuredClone(receipts) },
        script: order.script, idea, corpo: { ...body, paid: true, paid_session_id: 'fake', voice_mode: 'narrator', dialogue_or_ask: undefined, dialogue_idea: undefined },
        iaAntes: t => t.includes('descriptions') ? JSON.stringify({ descriptions: order.metadata.preview_scenes }) : null,
      })
      if (!attempt) {
        const failures = await history('provider_rejected_refunded')
        const unsigned = await render({}, saved(), failures)
        const unpaid = await render(signed, { ...saved(), metadata: { ...saved().metadata, paid_session_id: null } }, failures)
        const deviceOnly = await render({}, saved(), await history('film_engine_unavailable'))
        const paused = await render(signed, saved(), failures, (file, src) => file === cinematic
          ? src.replace('await checkAiRenderDailyCap(cinematicAdmin)', '{ allowed: false }') : src)
        attempt = { unsigned, unpaid, deviceOnly, paused }
        w.tables.events.push(...paused.tabelas.events.filter(e => e.name === 'cinematic_submission_claim'))
        return Response.json(paused.json, { status: paused.status })
      }
      const prior = w.tables.events.filter(e => e.name === 'cinematic_submission_claim')
      const accepted = await render(signed, saved(), prior)
      attempt.accepted = accepted
      if (accepted.status !== 200) return Response.json(accepted.json, { status: accepted.status })
      const claim = accepted.tabelas.events.find(e => e.session_id === body.generationId && e.name === 'cinematic_submission_claim')
      Object.assign(w.tables.events.find(e => e.id === claim.id), claim)
    } else {
      w.tables.events.push({ id: w.load('lib/cinematic/claim.ts').cinematicClaimId(USER, body.generationId),
        name: 'cinematic_submission_claim', user_id: USER, metadata: { status: 'settled' } })
    }
    started++
    return Response.json({ ok: true })
  }
  await Promise.all([cron(), cron()])
  if (order.metadata.surface === 'second_film') {
    assert.ok(attempt, 'cron dispatched to the cinematic route')
    assert.equal(attempt.unsigned.status, 429)
    assert.equal(attempt.unpaid.status, 429)
    assert.equal(attempt.deviceOnly.status, 200, JSON.stringify(attempt.deviceOnly.json).slice(0, 230))
    assert.equal(attempt.paused.status, 503)
    assert.equal(attempt.paused.evento('cinematic_submission_claim').at(-1).resolution_reason, 'paid_preflight_wait')
    assert.deepEqual(attempt.paused.credito, [])
    assert.equal(saved().metadata.state, 'starting')
    assert.equal(saved().metadata.http_status, 503)
    assert.equal(started, 0)
    w.now = Date.parse(saved().metadata.retry_after_at)
    await Promise.all([cron(), cron()])
    const actual = attempt.accepted
    assert.ok(actual, 'the paused claim must be resumed by the next cron pass')
    assert.equal(actual.status, 200, JSON.stringify(actual.json).slice(0, 230))
    assert.deepEqual(actual.credito, [])
    assert.equal(actual.tabelas.events.find(e => e.session_id === order.generationId && e.name === 'cinematic_submission_claim').metadata.credit_cost, receipts[0].cost)
    assert.ok(order.metadata.preview_scenes.every(line => actual.json.voiceover_script.includes(line)))
  }
  w.now += 20 * 60_000
  await pay()
  await cron()
  assert.equal(started, 1)
  assert.equal(requests().length, attempt ? 3 : 2)
  for (const retry of requests().slice(1)) assert.deepEqual(retry.body, first)
  assert.equal(receipts.length, 1)
  assert.equal(receipts[0].render_id, w.service.filmCompleteBillingReference(USER, order.generationId))
  assert.equal(receipts[0].cost, w.service.filmCompleteReserveCredits(order))
  assert.deepEqual([releases, alerts], [[], []])
  assert.equal(saved().metadata.state, 'processing')
  console.log(order.metadata.surface ?? 'full', 'payment →', status, attempt ? '→ cron → 503' : '', '→ concurrent cron → one start and one debit')
}

async function fullRetry(status, overrides = {}) {
  const w = world(overrides)
  const order = await w.service.createFilmCompleteIntent(w.db, USER, VIDEO, 'film_ready')
  w.pay()
  return retryPayment(w, order, () => w.service.settleFilmComplete(w.db, {
    id: 'cs_live_fixture', payment_status: 'paid', mode: 'subscription', amount_total: 1,
    metadata: { ...w.service.filmCompleteCheckoutMetadata(order), supabase_user_id: USER, tier: 'basic', billing: 'monthly', intent_campaign: CAMPAIGN },
  }, 'https://local.invalid', w.now, w.io), status)
}
for (const status of [429, 503]) {
  await fullRetry(status)
  await assert.rejects(fullRetry(status, { [service]: read(service).replace('response.status === ' + status, 'false') }), { code: 'ERR_ASSERTION' })
}

async function writing(raw, overrides = {}) {
  const w = world(overrides)
  const { prepareSecond } = w.load(writer)
  const send = (write, allowed = async () => true) =>
    prepareSecond(w.db, USER, idea, 'en', undefined, { now: () => w.now, write, allowed })
  const signals = []
  const saved = await send(async (_, signal) => {
    signals.push(signal)
    if (signals.length === 1) {
      await new Promise(resolve => setImmediate(resolve))
      return 'bad'
    }
    return raw
  })
  assert.equal(signals.length, 2, 'parallel writers')
  assert.deepEqual(signals.map(s => s.aborted), [true, false])
  assert.ok(saved?.id)
  const rows = name => w.tables.events.filter(row => row.name === name)
  for (const name of ['second_film_daily_slot', 'second_film_script_slot', 'second_film_written', 'film15_full_intent']) assert.equal(rows(name).length, 1)
  const info = rows('second_film_written')[0].metadata
  assert.ok(info.words >= info.words_min && info.words <= info.words_max)
  assert.deepEqual(info, { ok: true, ms: 0, calls: 2, reasons: [], words: info.words, words_min: info.words_min,
    words_max: info.words_max, language: 'en', letters: idea.length })
  for (const text of [idea, saved.script, saved.metadata.second_title]) assert.ok(!JSON.stringify(info).includes(text))
  for (const [replies, reasons, ok, allowed] of [
    [[new Error(idea), raw], ['error'], true],
    [['bad', '{}'], ['unreadable', 'title'], false],
    [[new Error('no_time'), '{"title":"ok"}'], ['timeout', 'scenes'], false],
    [[raw, raw], ['unsafe', 'unsafe'], false, async text => text === idea],
    [[], ['unsafe'], false, async () => false],
    [[raw, raw.replace('The Lantern', 'Other')], ['unsafe'], true, async text => !text.startsWith('The Lantern')],
  ]) {
    const test = world()
    // PostgREST compares ->> as text. The in-memory table compares the underlying number.
    const table = test.db.from
    test.db.from = name => {
      const q = table(name), eq = q.eq
      q.eq = (key, value) => eq(key, key === 'metadata->>start' ? Number(value) : value)
      return q
    }
    let n = 0
    const order = await test.load(writer).prepareSecond(test.db, USER, idea, 'en', undefined, {
      now: () => test.now, allowed: allowed ?? (async () => true),
      write: async () => { const value = replies[n++]; if (value instanceof Error) throw value; return value },
    })
    assert.equal(n, replies.length)
    if (ok) assert.ok(order?.id)
    else assert.equal(order, reasons.every(r => r === 'unsafe') ? 'unsafe' : null)
    const events = test.tables.events
    assert.equal(events.filter(e => e.name === 'film15_full_intent').length, Number(ok))
    assert.equal(events.filter(e => e.name === 'second_film_writing').length, 0)
    const metrics = events.filter(e => e.name === 'second_film_written')
    assert.equal(metrics.length, 1)
    assert.deepEqual(metrics[0].metadata.reasons, reasons)
    assert.equal(metrics[0].metadata.ok, ok)
    assert.equal(metrics[0].metadata.calls, n)
    assert.ok(!JSON.stringify(metrics).includes(idea))
  }
  const from = w.db.from
  w.db.from = name => {
    const q = from(name), insert = q.insert
    q.insert = row => { if (row.name === 'second_film_written') throw Error(); return insert(row) }
    return q
  }
  assert.ok((await prepareSecond(w.db, OTHER, idea, 'en', undefined, { now: () => w.now, write: async () => raw, allowed: async () => true })).id)
}

async function doorEvents(w, order, original = false) {
  const path = 'app/api/events/route.ts'
  const user = { id: USER, email: 'creator@example.invalid' }
  const load = createOfflineLoader({
    source: (file, text) => original && file === path ? base(file) : text,
    env: { NEXT_PUBLIC_SUPABASE_URL: 'https://example.invalid', SUPABASE_SERVICE_ROLE_KEY: 'fake' },
    globals: { Headers }, mocks: {
      'next/server': { NextResponse: { json: v => v } },
      '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user } }) } }) },
      '@supabase/supabase-js': { createClient: () => w.db },
      '@/lib/filmComplete/server': w.service,
      '@/lib/filmComplete/secondFilm0101': w.load(writer),
    },
  })
  const { POST } = load(path)
  const headers = new Headers({ 'user-agent': 'Mozilla/5.0 Chrome/130.0' })
  const send = async (name, id = order.id) => (await POST({ nextUrl: { hostname: 'example.invalid' }, headers,
    json: async () => ({ event_name: name, path: '/generate?private=1', metadata: {
      door: true, source_video_id: id, video_id: id, photo_count: 0, seconds: 3, title: idea,
    } }) })).stored
  const before = w.tables.events.length
  for (const name of ['film15_door_viewed','film15_door_pay_clicked','film15_door_closed','film15_plans_viewed','checkout_cancelled']) {
    assert.equal(await send(name), true, 'second door')
    const row = w.tables.events.at(-1)
    assert.equal(row.name, name)
    assert.equal(row.metadata.surface, 'second_film')
    assert.equal(row.metadata.film_complete_id, order.id)
    assert.ok(!('source_video_id' in row.metadata || 'video_id' in row.metadata))
    assert.ok(!JSON.stringify(row).includes(idea))
    assert.equal(row.path, '/generate')
  }
  const view = 'film15_door_viewed'
  user.id = OTHER
  assert.equal(await send(view), false)
  user.id = USER
  assert.equal(await send(view, OTHER), false)
  const meta = w.tables.events.find(e => e.id === order.id).metadata
  meta.surface = 'film_ready'
  assert.equal(await send(view), false)
  meta.surface = 'second_film'
  headers.set('sec-gpc', '1')
  assert.equal(await send(view), false)
  headers.delete('sec-gpc')
  headers.set('user-agent', 'Googlebot/2.1')
  assert.equal(await send(view), false)
  headers.set('user-agent', 'Mozilla/5.0 Chrome/130.0')
  await send('second_film_written')
  const added = w.tables.events.slice(before)
  assert.equal(added.length, 5)
  assert.equal(await send(view, VIDEO), true)
  const { contarPorta } = load('lib/admin/painel/porta2912.ts')
  const normal = w.tables.events.at(-1)
  const count = rows => contarPorta(rows, [], w.tables.profiles)
  assert.equal(count([normal]).portas, 1)
  assert.deepEqual(count([normal, ...added]), count([normal]))
  assert.deepEqual(count([{ ...normal, metadata: { ...normal.metadata, surface: 'second_film' } }]), count([]))
  assert.match(read('components/growth/FilmPlanComparison0101.tsx'), /doorId = second \? intentId : videoId/)
  assert.match(read('app/pricing/PricingClient.tsx'), /doorId = sourceFilmId \?\? pedidoDoFilme/)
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
  if (!Object.keys(overrides).length && rail === 'stripe') {
    await writing(raw)
    if (againstBase) await assert.rejects(writing(raw, { [writer]: base(writer) }), /parallel writers/)
    await audience(raw)
    await quota(raw)
    await assert.rejects(quota(raw, { [writer]: read(writer).replace('SCRIPTS_PER_DAY = 300', 'SCRIPTS_PER_DAY = 301') }), { code: 'ERR_ASSERTION' })
    console.log('One global daily slot, two accounts, saved script and UTC rollover passed')
  }
  assert.equal(parseSecond('{"next":[]}', idea, 'en'), null)
  let calls = 0
  const io = { now: () => w.now, allowed: async () => true, write: async () => { calls++; return raw } }
  const submit = () => prepareSecond(w.db, USER, idea, 'en', undefined, io)
  const both = await Promise.all([submit(), submit()])
  assert.equal(calls, 2)
  const order = await submit()
  assert.equal(calls, 2, 'reload reuses order')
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
  if (!Object.keys(overrides).length && rail === 'stripe') {
    if (againstBase) await assert.rejects(doorEvents(w, order, true), /second door/)
    await doorEvents(w, order)
  }
  w.pay()
  const pay = (plan, billing) => w.service.settleFilmComplete(w.db, {
    id: rail + ':fixture', payment_status: 'paid', mode: 'subscription', amount_total: 1,
    metadata: { ...w.service.filmCompleteCheckoutMetadata(order), supabase_user_id: USER, tier: plan, billing, intent_campaign: CAMPAIGN },
  }, 'https://local.invalid', w.now, w.io)
  await pay('pro', 'monthly')
  await pay('basic', 'annual')
  assert.equal(w.requests.length, 0)
  if (!Object.keys(overrides).length && rail === 'stripe') {
    await retryPayment(w, order, () => pay(tier, 'monthly'), 429)
  } else {
    await pay(tier, 'monthly')
    await pay(tier, 'monthly')
    assert.equal(w.requests.length, 1)
  }
  assert.equal(w.requests[0].body.prompt, order.metadata.dispatch_prompt)
  assert.equal(w.requests[0].body.film_complete_id, undefined)
  assert.equal(w.tables.events.filter(e => e.name === 'second_film_started').length, 1)
}
async function waitScreen(original = false) {
  const saved = { setTimeout, clearTimeout, fetch, location: globalThis.location }, clock = Date.now
  const timers = new Map()
  let now = clock()
  const tab = async (status, sessao = new Map()) => {
    const t = abrir({ comoNoNavegador: true, sessao, elemento: () => ({ scrollIntoView() {} }),
      fontes: { [door]: 'export default ()=>null', ...(original ? { [box]: base(box) } : {}) } })
    let calls = 0
    globalThis.location = window.location
    globalThis.fetch = async () => {
      calls++
      if (!status) throw Error()
      if (status === 202) return new Promise(() => {})
      if (status === 'unsafe') return Response.json({ reason: status }, { status: 422 })
      return Response.json({}, { status })
    }
    await t.montar(React.createElement(t.m(box).default, { actor: USER, suggestion: idea, immediate: true }))
    return { t, calls: () => calls, submissions: () => t.log.events.filter(([name]) => name === 'second_film_box_submitted').length }
  }
  const advance = async (t, ms) => {
    now += ms
    for (const [fn, at] of timers) if (now >= at) { timers.delete(fn); fn() }
    await t.assentar()
  }
  try {
    Date.now = () => now
    globalThis.setTimeout = (fn, ms) => { timers.set(fn, now + ms); return fn }
    globalThis.clearTimeout = fn => timers.delete(fn)
    for (const code of [422,503,0,429,409,400,401,403,500,200,'unsafe']) {
      const { t, calls, submissions } = await tab(code)
      await advance(t, 999)
      assert.equal(calls(), 1)
      await advance(t, 1)
      const expected = [422,503,0].includes(code) ? 2 : 1
      assert.equal(calls(), expected, 'single retry')
      await advance(t, 5000)
      assert.equal(calls(), expected)
      assert.equal(submissions(), 1)
      assert.equal(t.achar(p => p.role === 'alert').length, 1)
      await t.desmontar()
    }
    const first = await tab(202)
    const progress = t => t.um(p => p.className === 'sf-progress').props.children.props.style.animationDelay
    assert.equal(first.t.achar((_, tag) => tag === 'li').length, 3)
    await advance(first.t, 17000)
    await first.t.desmontar()
    const { t, submissions } = await tab(202, first.t.log.sessao)
    assert.equal(submissions(), 0)
    assert.equal(progress(t), '-17000ms')
    const status = () => t.texto(t.um(p => p.role === 'status' && p['aria-live'] === 'polite'))
    assert.match(status(), /usually about 15 seconds/)
    await advance(t, 8000)
    assert.equal(status(), 'Still writing. Almost there.')
    await t.desmontar()
    const paused = await tab(503)
    await advance(paused.t, 500)
    await paused.t.desmontar()
    const resumed = await tab(503, paused.t.log.sessao)
    assert.equal(resumed.calls(), 0)
    await advance(resumed.t, 500)
    await advance(resumed.t, 1000)
    assert.equal(resumed.calls(), 1)
    assert.equal(resumed.submissions(), 0)
    await resumed.t.desmontar()
  } finally {
    Object.assign(globalThis, saved)
    Date.now = clock
  }
}
if (againstBase) await assert.rejects(waitScreen(true), /single retry/)
await waitScreen()
await flow()
console.log('Parallel drafts, private metrics, second door, retry and reload passed', againstBase ? '(3 checks rejected e6d9df30b)' : '')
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

async function interaction(fontes = {}) {
  const events = {}, gestures = {}, scrolls = []
  let timer
  const parentElement = { addEventListener: (type, fn) => { events[type] = fn } }
  const field = { focus() {
    document.activeElement = field
    t.um((_, tag) => tag === 'textarea', 'next idea').props.onFocus?.()
  }, matches: () => true }
  const node = { parentElement, style: { setProperty(_, v) { node.inset = v } },
    scrollIntoView: opts => scrolls.push(opts), getBoundingClientRect: () => ({ top: 480, bottom: 760, height: 280 }) }
  const dialog = { open: false, showModal() { this.open = true }, close() {
    this.open = false
    t.um((_, tag) => tag === 'dialog', 'dialog').props.onClose()
  } }
  const t = abrir({ comoNoNavegador: true, elemento: tag => tag === 'dialog' ? dialog :
    tag === 'textarea' ? field : tag === 'div' ? node : { focus() {} },
    fontes: {
      'components/billing/PayPalButton0101.tsx': 'export const usePayPalScreen=()=>null',
      'components/growth/usePortaFotos2912.ts': 'export const usePortaFotos=()=>({photos:[],loaded:[],count:0,markSeen(){}})',
      'components/growth/useSameFilmQuote.ts': 'export const useSameFilmQuote=()=>({})',
      ...fontes,
    } })
  globalThis.Element = class { closest(selector) { return selector.includes('download') ? this : null } }
  globalThis.requestAnimationFrame = fn => fn()
  document.addEventListener = (type, fn) => { gestures[type] = fn }
  Object.assign(window, { innerHeight: 844, scrollBy() {}, setTimeout(fn) { timer = fn; return 1 },
    clearTimeout() { timer = null }, visualViewport: { height: 844, addEventListener(_, fn) { gestures.resize = fn } } })
  const Box = t.m(box).default, Door = t.m(door).default
  const offer = differentFilm => React.createElement(Door, { videoId: USER, differentFilm,
    quote: { confirmed: true, currency: 'usd', region: 'standard', remaining: () => 0 }, regra: 'filme',
    texto: { state: 'ready', scenes: ['a','b','c'] }, seconds: 15, title: 'Full film', button: 'Film the rest' })
  const render = children => t.montar(React.createElement(Box, { actor: USER, video: OTHER, suggestion: idea }, children))
  const count = name => t.achar(p => p.className === name).length
  const click = name => t.clicar(p => p.className === name, name)
  const download = () => events.click({ target: new Element() })
  await render(offer)
  events.timeupdate?.()
  events.ended?.()
  await t.assentar()
  assert.equal(count('pf-open'), 1, 'completion preserves the offer')
  assert.equal(scrolls.length, 0, 'completion never scrolls')
  download()
  gestures.pointerdown()
  timer?.()
  assert.equal(scrolls.length, 0, 'an intervening gesture cancels download scroll')
  download()
  timer?.()
  await t.assentar()
  assert.equal(scrolls[0]?.behavior, 'smooth')
  assert.equal(count('pf-open'), 1, 'download preserves the offer')
  await click('sf-different')
  assert.equal(document.activeElement, field)
  assert.equal(count('pf-open'), 1, 'focus preserves the offer')
  assert.equal(t.log.events.filter(([event]) => event === 'second_film_link_clicked').length, 1)
  window.visualViewport.height = 422
  gestures.resize()
  assert.equal(node.inset, '422px')
  await t.escrever((_, tag) => tag === 'textarea', 'Changed', 'next idea')
  assert.equal(count('pf-open'), 1)
  await click('pf-open')
  assert.ok(dialog.open)
  await click('pf-close')
  assert.equal(count('pf-open'), 0)
  assert.equal(count('sf-different'), 0)
  assert.equal(count('sf-reopen'), 1)
  assert.equal(field.value, 'Changed')
  await click('sf-reopen')
  assert.ok(dialog.open)
  await click('pf-close')
  await render(undefined)
  assert.equal(count('done-ready-offer sf-offer'), 0)
  assert.equal(count('sf-box'), 1)
  await t.desmontar()
}
await interaction()
const regressions = [
  [box, "delivery.addEventListener('click'", "delivery.addEventListener('ended', () => edit('hidden')); delivery.addEventListener('click'", 'children && <div', "text !== 'hidden' && children && <div"],
  [box, "delivery.addEventListener('click'", "delivery.addEventListener('ended', () => node.scrollIntoView()); delivery.addEventListener('click'"],
  [box, 'cancel()\n      pending', "edit('hidden'); cancel()\n      pending", 'children && <div', "text !== 'hidden' && children && <div"],
  [box, "'instant' : 'smooth'", "'instant' : 'instant'"],
  [box, 'window.clearTimeout(pending)', 'null'],
  [box, 'input.current.focus({ preventScroll: true })', 'void 0'],
  [box, 'second_film_link_clicked', 'wrong_name'],
  [box, 'window.innerHeight - height', '0'],
  [box, '<textarea ref={input}', "<textarea onFocus={() => edit('hidden')} ref={input}", 'children && <div', "text !== 'hidden' && children && <div"],
  [box, 'children && <div', 'edited === null && children && <div'],
  [door, 'setCompact(true)', 'setCompact(false)'],
  [door, 'onClick={open}', 'onClick={compact ? () => {} : open}'],
  [box, 'children && <div', 'true && <div', 'children(\n', 'children?.(\n'],
]
for (const [path, from, to, more, change] of regressions) {
  let source = read(path).replace(/\r\n/g, '\n')
  assert.ok(source.includes(from), from)
  source = source.replace(from, to)
  if (more) { assert.ok(source.includes(more)); source = source.replace(more, change) }
  await assert.rejects(interaction({ [path]: source }), { code: 'ERR_ASSERTION' }, from)
}
console.log('Completion, downloads, editing, link, keyboard, closing, reopening, no offer:', regressions.length, 'mutations rejected')
