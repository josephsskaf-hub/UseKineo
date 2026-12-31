import assert from 'node:assert/strict'
import vm from 'node:vm'
import { offlineModules, source } from './gpt24h-offline-support.mjs'

const generator = 'app/(dashboard)/generate/GenerateClient.tsx'
const success = 'app/checkout/success/page.tsx'
const policy = 'lib/growth/cardEntryResumeDraft.ts'
const link = 'lib/create/editorCheckoutReturn1112.ts'
const cartoon = 'components/kidsCartoon/KidsCartoonTemplate.tsx'
const film = 'components/studio/StudioSimples.tsx'
const clip = 'app/(dashboard)/clips/ClipsClient.tsx'
const id = '00000000-0000-4000-8000-000000000021'
const otherId = '00000000-0000-4000-8000-000000000022'
const owner = 'fixture-owner'
const input = {
  prompt: 'An 雪 robot reads A & B.\nKeep this line.',
  quality: 'cinematic_ai', duration: 35, mode: 'cinematic_ai', engine: 'seedance',
  ownerId: owner, look: 'animated3d', publicLookEntry: true, aspect: '16:9', language: 'fr',
  scriptMode: 'verbatim', at: 1000,
}
const makeStorage = () => {
  const values = {}
  return Object.assign(values, {
    getItem: key => values[key] ?? null,
    setItem: (key, value) => { values[key] = value },
    removeItem: key => { delete values[key] },
  })
}

function roundTrip(overrides = {}) {
  const storage = makeStorage()
  let now = 1100
  const Clock = class extends Date { static now() { return now } }
  const read = file => overrides[file] ?? source(file)
  const browser = {
    sessionStorage: storage,
    location: new URL('https://fixture.test/create/film?utm_source=menu'),
    history: { state: {}, replaceState(_state, _title, href) { browser.location = new URL(href) } },
  }
  const load = offlineModules({ replacements: overrides, globals: { sessionStorage: storage, window: browser, Date: Clock } })
  const drafts = load(policy)
  const destinations = load(link)
  assert(drafts.CHECKOUT_EDITOR_RETURN_1112, 'public release')
  storage.setItem(drafts.CARD_ENTRY_DRAFT_KEY, drafts.serializeCardEntryDraft(input))
  assert.deepEqual(JSON.parse(JSON.stringify(drafts.checkoutFilmDraftSummary(storage.getItem(drafts.CARD_ENTRY_DRAFT_KEY), now))),
    { engine: 'seedance', mode: 'cinematic_ai', duration: 35 }, 'checkout success offers a script-free return')
  assert.equal(drafts.readCardEntryDraft(storage.getItem(drafts.CARD_ENTRY_DRAFT_KEY), now, 'other-account'), null)
  assert.equal(drafts.readCardEntryDraft(storage.getItem(drafts.CARD_ENTRY_DRAFT_KEY), now), null)
  const old = drafts.readCardEntryDraft(JSON.stringify({ prompt: 'An old draft', at: 1000 }), now, owner)
  assert(old?.fresh && !old.look && !old.script_mode, 'old draft remains readable with no fabricated choices')

  const code = read(generator).replace(/\r\n/g, '\n')
  const restore = code.slice(code.indexOf("    if (searchParams?.get('resume') !== 'wall_v1')"), code.indexOf('    // Mount-only.', code.indexOf("    if (searchParams?.get('resume') !== 'wall_v1')")))
  assert(restore.includes('wall_v1_resume_restored'), 'real effect')
  const view = { phase: 'idle' }
  vm.runInNewContext(`(() => {${restore.replace(' as Duration', '')}})()`, {
    CHECKOUT_EDITOR_RETURN_1112: true, searchParams: new URLSearchParams('resume=wall_v1'), initialUserId: owner,
    capNewFilmDuration: load('lib/create/publicFilmControls1112.ts').capNewFilmDuration,
    pedidoPago: { current: null }, wallV1ResumeRanRef: { current: false }, episodePaymentParent: () => null, Date: Clock, sessionStorage: storage,
    CARD_ENTRY_DRAFT_KEY: drafts.CARD_ENTRY_DRAFT_KEY, readCardEntryDraft: drafts.readCardEntryDraft,
    escolhaRestauradaRef: { current: false }, WALL_V1_VERSION: 'wall_v1', trackEvent: () => {},
    setResumeAguardandoClique: value => { view.wait = value }, setPrompt: value => { view.prompt = value },
    setQuality: value => { view.quality = value }, setDuration: value => { view.duration = value },
    setMode: value => { view.mode = value }, setAiEngine: value => { view.engine = value },
    setVoiceMode: () => {}, setScriptMode: value => { view.scriptMode = value },
    setRestoredFilmDraft: value => { view.film = value }, setLanguage: value => { view.language = value },
  })
  assert(view.wait && view.phase === 'idle' && !/handleGenerate|router\.push/.test(restore), 'payment does not generate')
  const payloadStart = code.indexOf('        const cinematicPayload = {')
  const payload = code.slice(payloadStart, code.indexOf('          vertical: analysis?.niche', payloadStart))
  assert(payload.includes("script_mode: revisao3012 ? revisao3012.colado ? 'verbatim' : 'ai' : scriptMode"), 'real POST payload')
  const result = vm.runInNewContext(payload + '}; cinematicPayload', { pedidoComoCliente3112: () => ({}),
    revisao3012: null, requestId: null, freeFilmFrom: null, // a normal order has no saved Studio request
    CONTINUACAO_CEDO_2912: load('lib/growth/continuacaoRelease2412.ts').CONTINUACAO_CEDO_2912, hasPaid: true,
    telaFinal2812: false, originalComTela2812: load('lib/telaDoFim2812.ts').originalComTela2812,
    ideiaDoPlanoRef: { current: null }, ideiaDoRoteiroRef: { current: null },
    filmLook: view.film?.look, publicLookEntry: view.film?.look_source === 'create_film', trimmed: view.prompt,
    myVoiceUrl: null, useClonedVoice: false, searchParams: null,
    voiceModeFields: () => ({}), voiceForFilm: () => undefined, cinematicGenerationId: 'pending',
    duration: view.duration, language: view.language, aspectRequested: view.film?.aspect, scriptMode: view.scriptMode,
  })
  for (const [field, expected] of Object.entries({ look: 'animated3d', look_source: 'create_film', prompt: input.prompt, duration: 35,
    language: 'fr', aspect: '16:9', script_mode: 'verbatim' })) assert.equal(result[field], expected, `dispatch ${field}`)

  const cartoonDraft = load('lib/kidsCartoon/cartoonReturnDraft.ts')
  assert(cartoonDraft.saveCartoonReturn(id, owner, {
    idea: input.prompt, ideaId: null, language: 'fr', duration: 35, character: 'cora', captions: true,
    stage: 'review', script: 'A literal cartoon script.', caption: 'Cartoon',
  }))
  const from = browser.location
  browser.location = new URL('https://fixture.test/create/cartoon?volta=1&intent_campaign=originals_cartoon')
  destinations.tagEditorCheckoutHistory('cartoon',id)
  assert.equal(browser.location.searchParams.get('resume'),'1')
  assert.equal(browser.location.searchParams.has('volta'),false)
  assert.equal(browser.location.searchParams.get('draft'),id)
  assert.equal(browser.location.searchParams.get('intent_campaign'),'originals_cartoon')
  browser.location = from
  destinations.rememberEditorCheckout('cartoon', id)
  assert.equal(destinations.editorCheckoutHref(), '/create/cartoon?resume=1&draft=' + id, 'return to Cartoon')
  assert.equal(cartoonDraft.readCartoonReturn(id, 'other-account'), null)
  assert.equal(cartoonDraft.readCartoonReturn(id, owner)?.script, 'A literal cartoon script.')
  destinations.rememberEditorCheckout('clip', id)
  assert.equal(destinations.editorCheckoutHref(), '/create/clip?volta=1&draft=' + id + '&checkout_return=1')
  const films = load('lib/create/libraryFilmDraft.ts')
  const filmDraft = { text: input.prompt, duration: 35, language: 'fr', aspect: '16:9', verbatim: true, engine: 'seedance', look: 'animated3d', dialogue: null }
  assert(films.leaveFilmForLibrary(owner, filmDraft, id))
  destinations.rememberEditorCheckout('film', id)
  destinations.tagEditorCheckoutHistory('film', id)
  assert.equal(destinations.editorCheckoutHref(), '/create/film?checkout_return=' + id)
  assert.equal(browser.location.searchParams.get('checkout_return'), id, 'Back points to the draft left from the menu')
  assert.equal(browser.location.searchParams.get('utm_source'), 'menu', 'retain attribution on Back')
  assert(films.leaveFilmForLibrary(owner, { ...filmDraft, text: 'A different project.' }, otherId))
  assert.equal(films.takeLibraryFilmDraft('other-account', id), null)
  assert.equal(films.takeLibraryFilmDraft(owner, browser.location.searchParams.get('checkout_return'))?.text, filmDraft.text, 'Back restores this Film draft')
  assert.equal(films.takeLibraryFilmDraft(owner, id), null, 'Back consumes only the matching receipt')
  assert.equal(films.takeLibraryFilmDraft(owner, otherId)?.text, 'A different project.')
  now += 45 * 60 * 1000
  assert.equal(destinations.editorCheckoutHref(), null, 'expired route marker')
  assert.match(read(success), /if \(editorReturn\) destination = editorReturn/, 'real success CTA keeps the editor')
  for (const file of [cartoon, film, clip, generator]) assert.match(read(file), /editorPricingLink\(event\)/, 'Pricing links in ' + file)
}

function mutant(file, from, to) {
  const code = source(file)
  assert(code.includes(from), 'anchor exists ' + from)
  return { [file]: code.replace(from, to) }
}
roundTrip()
for (const [file, from, to, failure] of [
  [policy, "CHECKOUT_EDITOR_RETURN_1112_MODE = 'public'", "CHECKOUT_EDITOR_RETURN_1112_MODE = 'off'", /public release/],
  [policy, 'look: input.look', 'look: undefined', /dispatch look/],
  [generator, "...(filmLook ? { look: filmLook } : {}),", "...{},", /dispatch look/],
  [success, 'if (editorReturn) destination = editorReturn', 'if (editorReturn) destination = \'/studio\'', /real success CTA/],
  [link, "return '/create/cartoon?resume=", "return '/studio?resume=", /return to Cartoon/],
  [link, "current.searchParams.set('checkout_return', draft)", "current.searchParams.delete('checkout_return')", /Back points to the draft/],
]) assert.throws(() => roundTrip(mutant(file, from, to)), failure)
console.log('PASS · wall POST, Cartoon, and browser Back preserve the right editor draft; six mutants detected')
