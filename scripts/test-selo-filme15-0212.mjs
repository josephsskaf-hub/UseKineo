import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { offlineModules, React, renderToStaticMarkup, source } from './gpt24h-offline-support.mjs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { semH3Turbo0511 } from './test-support/desfaz-h3-turbo-0511.mjs'

const flag = 'lib/cinematic/filme15sSemH30212.ts'
const offer = 'lib/cinematic/standardFilmOffer0212.ts'
const read = 'lib/admin/film15Receipts0212.ts'
const modeDeclaration = /(FILME_15S_SEM_H3_0212: ModoFilme15sSemH30212 = )'(off|internal|public)'/
assert.match(readFileSync(flag, 'utf8'), modeDeclaration, 'the real release mode has an explicit declaration')
assert.equal(createOfflineLoader()(flag).FILME_15S_SEM_H3_0212, 'public', 'this junction must use the approved public default')
// MOTOR-INTERNO-2712 (d644e42f8). Disabling the 15 s badge must not
// restore retired providers in the fallback. Historical receipts stay intact.
const fallbackShort = 'Short films are available on Standard (Gemini Omni Flash 1.2) and Kling 4.0. Pick 35 s for this engine.'
function checkOffer(mode, change) {
  const load = createOfflineLoader({ source: (file, text) => {
    if (file === flag) text = text.replace(modeDeclaration, (_, assignment) => assignment + "'" + mode + "'")
    return file === offer && change ? change(text) : text
  } })
  assert.equal(load(flag).FILME_15S_SEM_H3_0212, mode, 'the test actually loaded the requested state')
  const { standardFilm15Offer, standardFilmRetirementOffer, filmDispatchErrorMessage } = load(offer)
  const duration = load('lib/durationByEngine.ts')
  const legacyRetirement = load('lib/engineLaunch.ts').engineRetired('veo')
  const retirement = standardFilmRetirementOffer(legacyRetirement, 15, '9:16')
  // b7c3087a6 retired MiniMax for new orders. Historical receipts below
  // still need to identify the original provider.
  assert.equal(legacyRetirement.alternative.label, 'Standard')
  assert.equal(legacyRetirement.alternative.key, 'seedance')
  assert.equal(standardFilmRetirementOffer(legacyRetirement, 15, '16:9'), legacyRetirement)
  assert.equal(standardFilmRetirementOffer(legacyRetirement, 30, '9:16'), legacyRetirement)
  assert.equal(standardFilmRetirementOffer(null, 15, '9:16'), null)
  const refusal = { error: legacyRetirement.message, reason: 'engine_retired', charged: false, engine: 'veo' }
  assert.equal(filmDispatchErrorMessage(410, refusal, 15, '9:16'), retirement.message)
  assert.equal(filmDispatchErrorMessage(410, refusal, 15, '16:9'), refusal.error)
  assert.equal(filmDispatchErrorMessage(410, refusal, 30, '9:16'), refusal.error)
  assert.equal(filmDispatchErrorMessage(500, refusal, 15, '9:16'), refusal.error)
  assert.equal(filmDispatchErrorMessage(410, { ...refusal, reason: 'other' }, 15, '9:16'), refusal.error)
  assert.equal(filmDispatchErrorMessage(410, { ...refusal, charged: true }, 15, '9:16'), refusal.error)
  assert.equal(filmDispatchErrorMessage(410, { ...refusal, engine: 'other' }, 15, '9:16'), refusal.error)
  for (const empty of [null, false, 0, '', [], {}]) {
    assert.equal(filmDispatchErrorMessage(500, empty, 15, '9:16'), undefined)
  }
  const expected = 'Gemini Omni Flash 1.2 first, with Kling 4.0 as backup'
  for (const seconds of [15, 30, 35, 45, 60]) for (const aspect of ['9:16', '16:9', '1:1']) {
    assert.equal(standardFilm15Offer(seconds, aspect), mode === 'public' && seconds === 15 && aspect === '9:16' ? expected : null)
  }
  assert.doesNotMatch(duration.ONLY_SEEDANCE_15S_MESSAGE + duration.SEEDANCE_DURATION_NOT_OFFERED_MESSAGE, /MiniMax|H3|Seedance 2\.5/i)
  if (mode === 'public') {
    assert.doesNotMatch(retirement.message + duration.ONLY_SEEDANCE_15S_MESSAGE, /MiniMax|H3 Turbo/i)
    assert.ok(duration.ONLY_SEEDANCE_15S_MESSAGE.includes(expected))
    assert.ok(retirement.message.includes(expected))
    assert.ok(retirement.message.includes('without a star photo'))
    assert.equal(retirement.alternative.label, 'Standard')
    assert.equal(retirement.alternative.key, legacyRetirement.alternative.key)
  } else {
    assert.equal(duration.ONLY_SEEDANCE_15S_MESSAGE, fallbackShort)
    assert.match(duration.SEEDANCE_DURATION_NOT_OFFERED_MESSAGE, /^Standard films \(Gemini Omni Flash 1\.2\) are /)
    assert.match(duration.SEEDANCE_DURATION_NOT_OFFERED_MESSAGE, /Nothing was charged\.$/)
    assert.equal(retirement, legacyRetirement)
  }
}
const route = readFileSync('app/api/generate-video-cinematic/route.ts', 'utf8')
const clips = readFileSync('lib/clips/clipServer.ts', 'utf8')
const client = readFileSync('app/(dashboard)/generate/GenerateClient.tsx', 'utf8')
assert.match(route, /const aposentado = engineRetired\(body\.engine\)/)
assert.match(route, /reason: ENGINE_RETIRED_REASON, engine: body\.engine,[^\n]+charged: false[^\n]+status: 410/)
assert.doesNotMatch(route, /standardFilmRetirementOffer|filmDispatchErrorMessage/)
assert.doesNotMatch(clips, /standardFilmRetirementOffer|filmDispatchErrorMessage/)
const dispatch = client.match(/^( *)if \(!res\.ok\) \{\s+setError\(filmDispatchErrorMessage\([\s\S]*?\n\1\}/m)?.[0]
assert.match(dispatch, /setError\(filmDispatchErrorMessage\(res\.status, data, cinematicPayload\.duration, cinematicPayload\.aspect \?\? '9:16', capacityLocale\) \?\? GENERIC_ERROR\)/)
assert.match(dispatch, /trackGenerationFailure\('generating', 'cinematic_dispatch_not_ok'/)
for (const mode of ['off', 'internal', 'public']) checkOffer(mode)
for (const [before, after] of [
  ["mode !== 'public'", "mode === 'off'"],
  ["aspect !== '9:16'", "aspect !== '16:9'"],
  ['duration !== 15', 'duration !== 30'],
  ['status !== 410', 'status === 410'],
  ['result.reason !== ENGINE_RETIRED_REASON', 'false'],
  ['result.charged !== false', 'false'],
  ['ordemCurta0201(GEMINI_OMNI_NOME_PUBLICO_2511, language)', '"Kling 4.0 first, with Kling 4.0 as backup"'],
]) {
  assert.throws(() => checkOffer('internal', text => text.replace(before, after)) || checkOffer('public', text => text.replace(before, after)))
}

const filmBox = 'components/create/CaixaNovaDoFilme.tsx'
const boxText = source(filmBox).replace(/^import '.*\.css'\r?\n/gm, '')
const stub = { __esModule: true, default: () => null }
function checkBox(text) {
  const load = offlineModules({
    replacements: {
      [filmBox]: text,
      [flag]: source(flag).replace(modeDeclaration, (_, assignment) => assignment + "'public'"),
    },
    mocks: {
      'components/InterfaceLanguage.tsx': { useUiCopy: () => text => text },
      'components/video/FilmReadyNotice1112.tsx': { useFilmReadyPermission: () => ({ open: false }) },
      'components/create/FundoDeCinema.tsx': stub, 'components/create/FilmReferencePlayer.tsx': stub,
      'components/create/FilmAdvancedSettings.tsx': { useFilmAdvanced: () => ({ starActive: false, blocked: false, surcharge: 0 }) },
      'components/create/CaixaDeCriar.tsx': { __esModule: true, default: ({ depoisDosAjustes, nota }) => React.createElement('section', null, depoisDosAjustes, nota) },
      'components/create/CreateTabs.tsx': stub, 'components/create/CreateNavConta.tsx': stub,
      'components/create/GoogleNoTopo.tsx': stub,
      'components/KineoBolt.tsx': { KineoBrandIcon: () => null },
      'lib/analytics.ts': { trackClosedEvent() {}, trackEvent() {} },
    },
  })
  const box = load(filmBox).default
  const motor = load('lib/create/motorOpcional.ts').MOTOR_PADRAO
  const render = extra => renderToStaticMarkup(React.createElement(box, {
    c: { motor, texto: 'A lighthouse in the mist', duracao: 15, formato: '9:16', lingua: 'auto', ...extra },
    preco: 10, showRecreate: false, showClip: false,
  }))
  assert.match(render({}), /data-standard-film-15s/)
  assert.doesNotMatch(render({ temFilmeGratis: true, firstFilmFree: false }), /data-standard-film-15s/, 'free entitlement suppresses the paid offer even before the free selection')
  assert.doesNotMatch(render({ firstFilmFree: true }), /data-standard-film-15s/)
}
checkBox(boxText)
const withoutFreeEntitlement = boxText.replace(' && !c.temFilmeGratis', '')
assert.notEqual(withoutFreeEntitlement, boxText)
assert.throws(() => checkBox(withoutFreeEntitlement), assert.AssertionError, 'M1 removes the free-entitlement guard')
console.log('M1: the mounted Film box suppresses the paid offer for a free entitlement.')

const marketing = 'lib/marketingPrice.ts'
const invite = client.match(/const shareRewardMixLabel = ([^\r\n]+)/)?.[1]
assert.ok(invite, 'the visible referral description uses the generated film mix')
assert.match(client, /When they buy a plan or credits, you each get 30 credits[^\n]+\$\{shareRewardMixLabel\}/)
function renderInvite(mode, expression) {
  const load = createOfflineLoader({ source: (file, text) => file === flag
    ? text.replace(modeDeclaration, (_, assignment) => assignment + "'" + mode + "'")
    : text })
  const { publicStandardShortFilmLabel } = load('lib/create/publicFilmControls1112.ts')
  const { describeSeedanceMix } = load(marketing)
  // Execute the mounted referral description's real expression using the real price ruler.
  return new Function('describeSeedanceMix', 'publicStandardShortFilmLabel', 'regraDaConta', 'return ' + expression)(describeSeedanceMix, publicStandardShortFilmLabel, 'filme')
}
for (const mode of ['off', 'internal']) assert.equal(renderInvite(mode, invite), renderInvite(mode, 'describeSeedanceMix(30)'))
const withPublicLabel = renderInvite('public', invite)
assert.match(withPublicLabel, /15-second Standard film/)
assert.doesNotMatch(withPublicLabel, /Seedance/)
assert.match(renderInvite('public', 'describeSeedanceMix(30)'), /Seedance/, 'ordinary checkout caller retains its own label')
assert.doesNotMatch(renderInvite('public', 'describeSeedanceMix(30)'), /Standard/, 'the removed label would fail the public assertion')

const owner = '00000000-0000-0000-0000-000000000021'
const other = '00000000-0000-0000-0000-000000000022'
const engineCases = [
  { engine: 'omni', event: 'gemini_omni_flash', model: 'google/gemini-omni-flash/v1.2/reference-to-video', label: 'Gemini Omni Flash 1.2', cost: 1.2285 },
  { engine: 'kling4', event: 'kling4', model: 'kling/v4/text-to-video', label: 'Kling 4.0', cost: 3.5835 },
  { engine: 'h3_max_turbo', event: 'h3_max_turbo', model: 'minimax/h3-max-turbo/text-to-video', label: 'MiniMax H3 Turbo', cost: 0.6 },
]
const real = createOfflineLoader()
const { composeClaimId } = real('lib/composeClaim.ts')
const { idDoSeloDoFilme15s0212 } = real('lib/cinematic/filme15sSemH30212Server.ts')
const { FILME_15S_MOTOR_EVENTO_0212: eventName, FILME_15S_SEM_H3_0212_VERSAO: version } = real(flag)
const { filmEngineUsed } = real('lib/filmEngineUsed.ts')
const { engineLabelFor } = real('lib/engineLabel.ts')
const files = engineCases.map((test, i) => ({ id: 'video-' + i, user_id: owner, render_id: 'render-' + i, engine_used: test.engine }))
const claims = files.map((film, i) => {
  const generation = 'generation-' + i
  return { id: composeClaimId(owner, generation), name: 'compose_submission_claim', user_id: owner, path: '/api/compose', session_id: generation,
    metadata: { render_id: film.render_id, generation_id: generation, duration: 15, quality: 'cinematic_ai', status: 'done' } }
})
const events = claims.map((claim, i) => ({
  id: idDoSeloDoFilme15s0212(owner, claim.session_id), name: eventName, user_id: owner,
  path: '/api/generate-video-cinematic', session_id: claim.session_id,
  metadata: { generation_id: claim.session_id, porta: 'pago', engine_used: engineCases[i].event,
    versao: version, seconds: 15, modelo: engineCases[i].model, cost_usd: engineCases[i].cost, cost_basis: 'assumed_per_second' },
}))
function fakeDb(rows) {
  return { from(table) {
    assert.equal(table, 'events')
    const filters = []
    const field = (row, key) => key.startsWith('metadata->>') ? row.metadata[key.slice(11)] : row[key]
    return {
      select() { return this },
      eq(key, value) { filters.push(row => field(row, key) === value); return this },
      in(key, values) { filters.push(row => values.includes(field(row, key))); return this },
      order() { return this },
      async range(from, to) { return { data: rows.filter(row => filters.every(filter => filter(row))).slice(from, to + 1), error: null } },
    }
  } }
}
function reader(change) {
  return createOfflineLoader({ mocks: { '../serverEvents': { writeServerEvent() { throw Error('must be read only') } } },
    ...(change ? { source: (file, text) => file === read ? change(text) : text } : {}),
  })(read).readFilm15Receipts
}
const run = (videos, rows, change) => reader(change)(fakeDb(rows), videos, '/api/admin/film-monitor')
const replace = (row, metadata) => ({ ...row, metadata: { ...row.metadata, ...metadata } })
async function checkReader(change) {
  const duplicated = await run([...files, files[0]], [...claims, ...events, events[0]], change)
  assert.equal(duplicated.size, 3)
  for (const [i, c] of engineCases.entries()) {
    const r = duplicated.get(files[i].id)
    assert.equal(r.engine, c.engine)
    assert.equal(r.costUsd, c.cost)
    assert.equal(r.reserve, c.engine === 'h3_max_turbo')
    const code = filmEngineUsed({ falModels: [c.model], falRequestIds: ['receipt'], authorizedCompletedUrls: ['fixture'] })
    assert.equal(engineLabelFor('cinematic_ai', code), c.label)
  }
  const check = async (event, film = files[0], claim = claims[0]) => (await run([film], [claim, event], change)).get(film.id)
  const [gemini,,h3] = events
  assert.equal((await check(replace(gemini, { cost_usd: 0 }))).costUsd, 0)
  assert.equal((await check(replace(gemini, { cost_usd: null }))).costUsd, null)
  assert.equal((await check(replace(gemini, { cost_usd: -1 }))).costUsd, null)
  assert.equal(await check({ ...gemini, user_id: other }), undefined)
  assert.equal(await check({ ...gemini, session_id: 'other-generation' }), undefined)
  assert.equal(await check({ ...gemini, name: 'free_film_engine_used' }), undefined)
  assert.equal(await check(replace(gemini, { generation_id: 'wrong-generation' })), undefined)
  assert.equal(await check(replace(gemini, { versao: 'unknown' })), undefined)
  assert.equal(await check(replace(gemini, { cost_basis: 'other' })), undefined)
  assert.equal(await check(replace(gemini, { porta: 'forjada' })), undefined)
  assert.equal(await check(replace(gemini, { modelo: h3.metadata.modelo })), undefined)
  assert.equal(await check(gemini, { ...files[0], engine_used: 'kling4' }), undefined)
  assert.equal(await check(gemini, files[0], replace(claims[0], { duration: 30 })), undefined)
  const collision = { ...claims[1], metadata: { ...claims[1].metadata, render_id: claims[0].metadata.render_id } }
  assert.equal((await run([files[0]], [...claims, collision, ...events], change)).size, 0)
  assert.equal((await check(replace(h3, { modelo: null }), files[2], claims[2])).engine, 'h3_max_turbo')
  assert.equal(await check(replace(h3, { modelo: null }), { ...files[2], engine_used: null }, claims[2]), undefined)
  assert.equal(engineLabelFor('cinematic_ai', 'seedance'), 'Seedance 1.5')
  assert.equal(engineLabelFor('cinematic_ai', 'seedance15_fallback'), 'Seedance 1.5')
}
await checkReader()
for (const [before, after] of [
  ['row.user_id !== film.user_id || ', ''],
  ["row.session_id !== generation.slice(0, 64) || ", ''],
  ['md.generation_id !== generation ||', 'false ||'],
  ["md.cost_basis !== 'assumed_per_second'", 'false'],
  ['!validDoor.has(md.porta)', 'false'],
  ['delivered && delivered !== engine', 'false'],
  ['modeled !== engine', 'false'],
  ['cost : null', 'cost : 0'],
  ['md.duration !== 15', 'false'],
]) {
  await assert.rejects(() => checkReader(text => text.replace(before, after)), { name: 'AssertionError' })
}
assert.throws(() => checkOffer('internal', text => text.replace("if (!body || typeof body !== 'object') return undefined", '')), { name: 'TypeError' })
console.log('Selo 15 s: oferta por flag, duração e formato, recibos por conta e filme, custo, selos da Library e 17 mutantes.')

const redoFile = 'lib/freeRedo/filmServer.ts'
async function checkRedo(change) {
  const redo = createOfflineLoader({ source: (file, text) => file === redoFile && change ? change(text) : text })(redoFile)
  const videoId = '00000000-0000-0000-0000-000000000313'
  const request = { userId: owner, videoId, sceneIndex: 0 }
  const unavailableSideEffect = () => { throw new Error('a refação não deve gravar ou acionar serviços') }

  function world(engine, orderStatus = null) {
    const reads = [], polling = []
    const now = Date.parse('2026-12-02T19:00:00Z')
    const row = { id: videoId, user_id: owner, engine_used: engine, status: 'completed', render_id: 'render-313' }
    const db = { from(table) {
      const keys = []
      const query = {
        select(fields) { if (table === 'videos') assert.match(fields, /\bengine_used\b/); return query },
        eq(key, value) { keys.push([key, value]); return query },
        order() { return query },
        limit() { return query },
        async maybeSingle() {
          reads.push({ table, keys })
          const data = table === 'videos' && keys.every(([key, value]) => row[key] === value) ? row
            : table === 'events' && orderStatus && keys.some(([key]) => key === 'id') &&
              keys.some(([key, value]) => key === 'user_id' && value === owner)
              ? { metadata: { status: orderStatus, fal_request_id: 'fixture-scene', model: 'fixture-model', updated_at: new Date(now).toISOString() } }
              : null
          return { data, error: null }
        },
        update: unavailableSideEffect,
        insert: unavailableSideEffect,
      }
      return query
    } }
    return { reads, polling, dependencies: { db, secret: 'fixture', now: () => now, loadClaim: unavailableSideEffect,
      pollScene: async (...args) => { polling.push(args); return { status: 'pending' } },
      pollRender: unavailableSideEffect, submitScene: unavailableSideEffect, submitRender: unavailableSideEffect, event: unavailableSideEffect } }
  }

  for (const engine of ['omni', 'gemini_omni_flash', 'kling4', 'h3_max_turbo', null]) {
    const { reads, dependencies } = world(engine)
    const lite = await redo.acompanharRefacaoFilme(dependencies, { ...request, lite: true })
    const full = await redo.acompanharRefacaoFilme(dependencies, request)
    const start = await redo.iniciarRefacaoFilme(dependencies, request)
    const gemini = engine === 'omni' || engine === 'gemini_omni_flash'
    assert.equal(lite.body.estado, 'unavailable')
    assert.equal(full.body.motivo, gemini ? 'motor_sem_refacao' : 'sem_fonte')
    assert.equal(start.body.motivo, full.body.motivo)
    assert.equal(reads.some(row => row.keys.some(([key]) => key === 'metadata->>render_id')), !gemini)
    const crossAccount = await redo.acompanharRefacaoFilme(dependencies, { ...request, userId: other, lite: true })
    assert.equal(crossAccount.status, 404)
  }

  for (const status of ['failed', 'scene']) for (const lite of [true, false]) {
    const blocked = world('omni', status)
    const hidden = await redo.acompanharRefacaoFilme(blocked.dependencies, { ...request, lite })
    assert.equal(hidden.body.estado, 'unavailable')
    assert.equal(hidden.status, lite ? 200 : 409)
    assert.deepEqual(blocked.reads.map(row => row.table), ['videos'])
    assert.deepEqual(blocked.polling, [])
    const retry = await redo.iniciarRefacaoFilme(blocked.dependencies, request)
    assert.equal(retry.body.motivo, 'motor_sem_refacao')
    assert.deepEqual(blocked.polling, [])
    const control = world('h3_max_turbo', status)
    const visible = await redo.acompanharRefacaoFilme(control.dependencies, { ...request, lite })
    assert.equal(visible.body.estado, status === 'failed' ? 'failed_retry' : 'working')
    assert.equal(control.polling.length, status === 'failed' ? 0 : 1)
  }
}
await checkRedo()
await assert.rejects(() => checkRedo(text => text.replace(
  "video.engine_used === 'omni' || video.engine_used === 'gemini_omni_flash'", 'false',
)), { name: 'AssertionError' })
await assert.rejects(() => checkRedo(text => text.replace('if (motorSemRefacao(video)) {', 'if (false) {')), { name: 'AssertionError' })
console.log('Refação: Gemini sem botão ou polling mesmo com pedido falho ou em curso; H3 preservado; 2 mutantes.')

const editorFile = 'app/(dashboard)/generate/GenerateClient.tsx'
// Exercise the current decision and label in both line endings. A free film,
// a reference, or a different format must not promise the paid provider.
function checkCurrentBadge(text) {
  const summary = text.replaceAll('\r\n','\n').match(/const standard15Offer = publicStandardShortFilmLabel\(duration, aspectRequested\)\n  const engineSummary = ([\s\S]+?)\n  const showStep1/)[1]
  assert.equal(text.split('AI Generated • ${engineSummary}.').length, 2)
  const choose = new Function('aiEngine','standard15Offer','hasPaid','firstFilmFreeAvailable','referenceState','return '+summary)
  const { publicStandardShortFilmLabel } = createOfflineLoader()('lib/create/publicFilmControls1112.ts')
  const current = publicStandardShortFilmLabel(15,'9:16')
  assert.equal(current, 'Starts with Gemini Omni Flash 1.2')
  assert.equal(choose('seedance', current, true, false, 'none'), current)
  assert.equal(choose('hollywood', current, true, false, 'none'), 'Kling 4.0')
  assert.equal(choose('seedance', current, false, false, 'none'), 'Standard')
  assert.equal(choose('seedance', current, true, true, 'none'), 'Standard')
  assert.equal(choose('seedance', current, true, false, 'reference'), 'Standard')
  assert.equal(choose('seedance', publicStandardShortFilmLabel(15,'16:9'), true, false, 'none'), 'Standard')
}
const today = client.replaceAll('\r\n','\n')
for (const text of [today,today.replaceAll('\n','\r\n')]) checkCurrentBadge(text)
assert.throws(() => checkCurrentBadge(today.replace('AI Generated • ${engineSummary}', 'AI Generated • other copy')), assert.AssertionError)
assert.throws(() => checkCurrentBadge(today.replace("!firstFilmFreeAvailable && referenceState === 'none'", 'true')), assert.AssertionError)
// The reversible H3 patch predates its removal. Prove that historical
// operation on the commit that shipped the badge, separately from today's UI.
const editor = execFileSync('git', ['show','e4557ddc1fb24cb3db91ca2c1b7829a304ae129b:'+editorFile],
  {encoding:'utf8',maxBuffer:8<<20,windowsHide:true})
const editorLf = editor.replace(/\r\n/g, '\n')
for (const input of [editorLf, editorLf.replaceAll('\n', '\r\n')]) {
  const projected = semH3Turbo0511(input, editorFile)
  assert.equal(semH3Turbo0511(projected, editorFile), projected)
}
assert.throws(() => semH3Turbo0511(editor.replace('AI Generated • ${engineSummary}', 'AI Generated • other copy'), editorFile),
  /rótulo do selo ausente/)
console.log('Recibo legado H3: projeção idempotente e mutante de texto recusado.')
