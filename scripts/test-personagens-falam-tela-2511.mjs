import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import vm from 'node:vm'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const require = createRequire(import.meta.url)
const { aba, React, read } = require('../docs/studio-na-moldura-1011/runtime.cjs')
const release = 'lib/cinematic/filmVoice2511.ts'
const film = 'app/(dashboard)/generate/GenerateClient.tsx'
const cartoon = 'components/kidsCartoon/KidsCartoonTemplate.tsx'
const entry = 'app/(dashboard)/studio/create/page.tsx'
const idea = 'Íris opens the blue door & asks: Who is there?'
const speakers = 'HOOK: [Pexels: blue door]\nÍris: Who is there?\nRui: It is me.\nPAYOFF: [Pexels: hallway]\nÍris: Please come in.'
const gateSource = (src, enabled) => src.replace(/(FILM_VOICE_RELEASE: 'off' \| 'on' = )'(?:off|on)'/, (_, prefix) => prefix + (enabled ? "'on'" : "'off'"))
const active = { [release]: gateSource(read(release), true) }
// KINEO-ESCONDE-CLIP-RECREATE-3011 [dono 30/11 10:22: "esconde o clip e o recreate"] — reancorado: a base congelada do Studio tem a porta
// Clip; o "OFF = base" roda com o interruptor religado (o fechado é provado em test-esconde-clip-recreate-3011).
const VIS = 'lib/produtosVisiveis.ts'
const rollback = { [release]: gateSource(read(release), false), [VIS]: read(VIS).replace('CLIP_VISIVEL = false', 'CLIP_VISIVEL = true').replace('RECREATE_VISIVEL = false', 'RECREATE_VISIVEL = true').replace('ADS_VISIVEL = false', 'ADS_VISIVEL = true') /* KINEO-ESCONDE-ADS-3011: o religado religa também o Ads (a porta Ad do Studio volta) */ }
assert.match(read(release), /FILM_VOICE_RELEASE:.*= 'on'/, 'a chave abre para o cliente')

function fromBase(file, ref = '43a94f1b0') {
  return execFileSync('git', ['show', ref + ':' + file], { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 })
}
function matches(source, file, test) {
  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const found = []
  function visit(node) {
    if (test(node)) found.push(node)
    ts.forEachChild(node, visit)
  }
  visit(tree)
  return found
}
function expression(source, name, file) {
  const nodes = matches(source, file, node => ts.isVariableDeclaration(node) && node.name.getText() === name)
  assert.equal(nodes.length, 1, 'uma declaração de ' + name)
  return nodes[0].initializer.getText()
}
function calls(file, path, source = read(file)) {
  return matches(source, file, node => ts.isCallExpression(node) && node.arguments.length > 0 && ts.isStringLiteral(node.arguments[0]) &&
    node.arguments[0].text === path && /^(fetch|fetchResilienteSemDinheiro|postJson)$/.test(node.expression.getText())).map(node => node.getText())
}
function evaluate(code, context) {
  return vm.runInNewContext(ts.transpileModule(code, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText, context, { timeout: 4000 })
}
const voiceButton = (props, tag) => tag === 'button' && ['Narrator', 'Characters talk'].includes(props.children)
const picked = tab => tab.all(voiceButton).filter(node => node.props['aria-pressed']).map(node => node.props.children)
const action = (props, tag) => tag === 'button' && /^studio-(simple|moldura)-generate$/.test(props['data-testid'] ?? '')

const charactersButton = (p, t) => voiceButton(p, t) && p.children !== 'Narrator'
function setSeconds(tab, seconds) {
  const settings = p => p['data-testid'] === 'studio-simple-settings'
  const chip = p => p['data-cx-chip'] === 'duracao'
  if (tab.all(settings).length) tab.click(settings, 'Settings')
  if (tab.all(chip).length) tab.click(chip, 'Length')
  tab.click((p, t) => t === 'button' && (String(p['data-studio-duration']) === String(seconds) ||
    (p.className === 'ksx-opt' && p.children[0] === seconds)), 'Length ' + seconds)
  if (tab.all(p => p.className === 'ksx-done').length) tab.click(p => p.className === 'ksx-done', 'Done')
}
function abaComConta(overrides) {
  const tab = aba({ ...overrides, 'components/AccountActorContext.ts': "export const useAccountActor = () => 'teste'" })
  Object.assign(window, { sessionStorage, location: { search: '', pathname: '/create/film', hash: '' } })
  return tab
}
function pedidoDaAba(tab) {
  const href = tab.log.pushes[0]
  const { pathname, searchParams } = new URL(href, 'https://example.invalid')
  const id = searchParams.get('pedido')
  if (!id) return href // versões históricas levavam os campos no endereço
  assert.equal(searchParams.has('prompt'), false)
  const salvo = tab.m('lib/create/pedidoNaAba2912').readFilmRequest('teste', id)
  assert.ok(salvo)
  return pathname + '?' + salvo.query
}
function launch(file, props, overrides, selection) {
  const tab = abaComConta(overrides)
  tab.mount(React.createElement(tab.m(file).default, { filmes: [], motor: 'seedance', campanha: 'voice_test', ideiaInicial: idea, ...props }))
  if (selection) {
    assert.deepEqual(picked(tab), ['Narrator'])
    const oneTap = file.includes('StudioNaMoldura')
    assert.equal(Boolean(tab.one(charactersButton, 'long film').props.disabled), !oneTap)
    if (oneTap) {
      tab.click(charactersButton, 'adjust settings with one click')
      assert.deepEqual(picked(tab), ['Characters talk'])
      assert.match(tab.html(), /Dialogue set to 15 s, Realistic and English/)
      tab.click((p,t) => t === 'button' && p.children === 'Undo', 'restore prior settings')
      assert.deepEqual(picked(tab), ['Narrator'])
      assert.match(tab.html(), /60 s|60<!-- --> s|60s/)
    }
    setSeconds(tab, 15)
    assert.ok(!tab.one(charactersButton, 'short film').props.disabled)
    if (selection === 'characters') {
      tab.click(charactersButton, 'Characters talk')
      setSeconds(tab, 35)
      assert.equal(Boolean(tab.one(charactersButton, '35s').props.disabled), !oneTap)
      assert.deepEqual(picked(tab), [oneTap ? 'Narrator' : 'Characters talk'])
      setSeconds(tab, 15)
      if (oneTap) {
        assert.deepEqual(picked(tab), ['Narrator'], 'a compatible duration alone cannot reactivate dialogue')
        tab.click(charactersButton, 'explicitly choose again')
      }
    }
    assert.deepEqual(picked(tab), [selection === 'characters' ? 'Characters talk' : 'Narrator'])
  } else assert.deepEqual(picked(tab), [])
  const html = tab.html()
  tab.click(action, 'Generate')
  assert.equal(tab.log.pushes.length, 1)
  return { html, url: pedidoDaAba(tab) }
}
// Pin the released composer (new palette, photo controls and account header).
// Compare the entire OFF markup and keep the older navigation and POST checks.
const RELEASED_UI = '01dc415f03bdca09aace2f75297323e21a06b4b9'
function makeWorld(enabled) {
  return createOfflineLoader({ source: (file, str) => file === release ? gateSource(str, enabled) : str })
}
const live = makeWorld(true)
const off = makeWorld(false)
const onFields = live('@/lib/cinematic/filmVoice2511').voiceModeFields
const offFields = off('@/lib/cinematic/filmVoice2511').voiceModeFields

function filmRequests(fields, voiceMode, source = read(film), mode = 'cinematic_ai', changes = {}) {
  const captured = []
  const record = (path, request) => captured.push({ path, method: request.method, body: JSON.parse(request.body) })
  // FALA-GRATIS-ANTES-2312: "Shorten it for me" usa a mesma rota, mas só encurta a fala do narrador. Fica à parte e nunca leva a voz dos personagens.
  const all = calls(film, '/api/generate-script', source), shortens = all.filter(code => code.includes('shorten_to_words:'))
  assert(shortens.length <= 1 && shortens.every(code => !/writerVoiceFields|voice_mode|forceAuthoring/.test(code)), 'o encurtador é só do narrador')
  const writer = all.filter(code => !shortens.includes(code))
  const generator = calls(film, '/api/generate-video-cinematic', source)
  assert.equal(writer.length, 2, 'writer normal e recuperação de 422')
  assert.equal(generator.length, 1)
  const context = {
    fetch: record, fetchResilienteSemDinheiro: record, voiceModeFields: fields, voiceMode, mode, filmLook: undefined, publicLookEntry: false,
    requestId: null, freeFilmFrom: null, // Sem retomada de um pedido anterior do Studio.
    CONTINUACAO_CEDO_2912: 'off', soEstilo2912: null, initialUserId: null,
    inglesEscolhido2612: {}, duracoesDaNarracao2812: alvo => [alvo],
    myVoiceUrl: null, useClonedVoice: false, searchParams: null, signal: undefined,
    dispatchOwner: 'fixture-owner', leavingPage: false, reconnectAttempt: 0,
    quality: 'cinematic_ai', cinematicGenerationId: 'sample-voice-2511', trimmed: idea, duration: 15, language: 'en',
    aspectRequested: '9:16', scriptMode: 'ai', analysis: null, aiEngine: 'seedance', cineBrollScenes: undefined,
    telaFinal2812: false, originalComTela2812: live('lib/telaDoFim2812.ts').originalComTela2812, ideiaDoPlanoRef: { current: null },
    cineUsable: false, ideiaDoRoteiroRef: { current: null }, estrelaRef: { current: null }, kidsCartoonId: null, hd1080NoFilme: () => false, cartoonTalk: false,
    dispatchTimeoutSignal: () => undefined, CINEMATIC_DISPATCH_TIMEOUT_MS: 10000,
    restoredPreview: { prompt: '', style: undefined }, previewStyleCue: live('@/lib/cinematic/characterVoiceAvailable').previewStyleCue,
    characterVoiceAvailable: live('@/lib/cinematic/characterVoiceAvailable').characterVoiceAvailable,
    filmVoiceEnabled: () => fields === onFields,
    ideia: idea, rawSource: idea, duracaoPedida: 15, alvo: { targetSeconds: 15 },
    alvoAnalise: 15, opts: { completionApproved: true }, modoDoTextoNoCurto: null, ...changes,
  }
  const voiceFunctions = matches(source, film, n => ts.isFunctionDeclaration(n) && ['voiceForFilm', 'voiceAvailableForFilm', 'writerVoiceFields', 'resumedStyle'].includes(n.name?.text)).map(n => n.getText())
  const body = source.includes('const cinematicBody =')
    ? 'const cinematicBody = ' + expression(source, 'cinematicBody', film) + '\n' : ''
  evaluate(voiceFunctions.join('\n') + '\nconst cinematicPayload = ' + expression(source, 'cinematicPayload', film) + '\n' + body + [...writer, ...generator].join('\n'), context)
  assert.deepEqual(captured.map(request => [request.method, request.path]), [
    ['POST', '/api/generate-script'], ['POST', '/api/generate-script'], ['POST', '/api/generate-video-cinematic'],
  ])
  return captured.map(request => request.body)
}

for (const [file, props] of [
  ['components/studio/StudioSimples.tsx', {}],
  ['components/create/StudioNaMoldura.tsx', {}],
  ['components/create/StudioNaMoldura.tsx', { caixaNova: true }],
]) {
  const stable = Object.fromEntries([file, 'components/studio/StudioSimples.tsx', 'components/create/CaixaNovaDoFilme.tsx', 'components/create/CaixaDeCriar.tsx', 'lib/growth/studioSimples.ts'].map(path => [path, fromBase(path)]))
  if (props.caixaNova) {
    // O OFF da voz preserva a caixa atual, inclusive o atalho de ajustes no próprio Film.
    for (const path of ['components/create/CaixaNovaDoFilme.tsx', 'components/create/CaixaDeCriar.tsx', 'components/create/FilmAdvancedSettings.tsx']) {
      stable[path] = fromBase(path, '61c5a5d7d708ddd0b56badb088f9c096e2387a87')
    }
  }
  const released = Object.fromEntries(Object.keys(stable).map(path => [path, fromBase(path, RELEASED_UI)]))
  const desligado = launch(file, props, rollback, null)
  const base = launch(file, props, { ...stable, ...rollback }, null)
  const reference = launch(file, props, { ...released, ...rollback }, null)
  assert.deepEqual(desligado, reference, 'OFF preserva toda a montagem e o destino publicados')
  assert.equal(desligado.url, base.url, 'OFF preserva também o destino histórico')
  for (const selection of ['characters', 'narrator']) {
    const clicked = launch(file, props, active, selection)
    const path = new URL(clicked.url, 'https://example.invalid')
    assert.equal(path.pathname, '/studio/create')
    assert.equal(path.searchParams.get('prompt'), idea)
    const signup = new URL('/signup?redirect=' + encodeURIComponent(path.pathname + path.search), path)
    const returned = new URL(signup.searchParams.get('redirect'), path)
    const searchParams = Object.fromEntries(returned.searchParams)
    const declaration = expression(read(entry), '{ voice_mode: initialVoiceMode }', entry)
    const restored = evaluate(declaration, { searchParams, voiceModeFields: onFields }).voice_mode
    assert.equal(restored, selection)
    assert.deepEqual(filmRequests(onFields, restored).map(body => body.voice_mode), [selection, selection, selection])
  }
}
assert.deepEqual(filmRequests(offFields, 'characters'), filmRequests(offFields, 'characters', fromBase(film, '3c97062fc')), 'OFF preserva os três corpos anteriores')
assert.deepEqual(filmRequests(onFields, 'characters', read(film), 'fast').slice(0, 2).map(body => body.voice_mode), [undefined, undefined])
const aligned = filmRequests(onFields, 'characters', read(film), 'cinematic_ai', { opts: undefined })
assert.equal(aligned[1].align_short_plan, true)
assert.deepEqual(aligned.map(body => body.voice_mode), ['characters', 'characters', 'characters'])

{
  const tab = aba(active)
  const editor = tab.m('components/studio/StudioSimples.tsx').default
  tab.mount(React.createElement(editor, { filmes: [], motor: 'seedance', campanha: 'voice_test', ideiaInicial: idea, showFilmStyle: true, initialVoiceMode: 'characters' }))
  setSeconds(tab, 15)
  assert.deepEqual(picked(tab), ['Characters talk'], 'restored eligible preference')
  for (const style of ['Anime', 'Cartoon', 'Realistic']) {
    tab.click((p,t) => t === 'button' && p.children === style, style)
    assert.deepEqual(picked(tab), ['Characters talk'], style)
    assert.equal(Boolean(tab.one(charactersButton, style).props.disabled), style !== 'Realistic')
  }
}

// Real controls of the Film entry: the handoff keeps the literal text, including an explicit Anime cue.
{
  const literal = 'Anime: Íris asks Rowan, “Is the moon still there?” & waits.\nRowan: Always.'
  const external = 'viewer@example.invalid'
  const decideLook = live('@/lib/cinematic/filmLook2511Server').selectedFilmLook
  const selectable = (p,t) => t === 'select' && p.id === 'sm-lingua'
  for (const showFilmStyle of [false, true]) {
    const tab = abaComConta(active)
    tab.mount(React.createElement(tab.m('components/create/StudioNaMoldura.tsx').default,
      { motor:'seedance',campanha:'voice_test',ideiaInicial:literal,showFilmStyle }))
    if (showFilmStyle) tab.click((p,t) => t === 'button' && p.children === 'Anime','choose Anime')
    tab.select(selectable,'pt','Portuguese')
    tab.click(charactersButton,'dialogue from 60s in Portuguese')
    assert.deepEqual(picked(tab),['Characters talk'])
    assert.equal(tab.one(selectable,'language').props.value,'en')
    const style = tab.all((p,t) => t === 'button' && p.children === 'Realistic')
    assert.equal(style.length, Number(showFilmStyle), 'external visitor never gets private style selector')
    if (showFilmStyle) assert.equal(style[0].props['aria-pressed'],true)
    tab.click((p,t) => t === 'button' && p.children === 'Undo','restore the whole prior choice')
    assert.deepEqual(picked(tab), ['Narrator'])
    assert.equal(tab.one(selectable,'restored language').props.value,'pt')
    if (showFilmStyle) assert.equal(tab.one((p,t) => t==='button' && p.children==='Anime','original style').props['aria-pressed'],true)
    tab.click(charactersButton,'select again')
    if (showFilmStyle) {
      tab.click((p,t) => t==='button' && p.children==='Anime','manual incompatible style')
      assert.deepEqual(picked(tab),['Narrator'])
      assert.match(tab.html(),/Narrator selected because dialogue needs Realistic/)
      tab.click((p,t) => t==='button' && p.children==='Realistic','manual compatible style')
      assert.deepEqual(picked(tab),['Narrator'])
      tab.click(charactersButton,'dialogue again')
    }
    tab.select(selectable,'es','incompatible language')
    assert.deepEqual(picked(tab), ['Narrator'])
    assert.match(tab.html(), /Narrator selected because dialogue needs English/)
    tab.select(selectable,'en','compatible language')
    assert.deepEqual(picked(tab), ['Narrator'])
    tab.click(charactersButton,'final explicit choice')
    assert.equal(tab.log.pushes.length,0)
    tab.click(action,'Generate')
    const query=Object.fromEntries(new URL(pedidoDaAba(tab),'https://example.invalid').searchParams)
    assert.deepEqual([query.prompt,query.language,query.duration,query.look,query.voice_mode],[literal,'en','15','photoreal','characters'])
    const filmLook=decideLook(query.look,external,query)
    assert.equal(filmLook,'photoreal')
    const requests=filmRequests(onFields,query.voice_mode,read(film),'cinematic_ai',{filmLook, trimmed:literal, ideia:literal, rawSource:literal})
    for (const [i,payload] of requests.entries()) {
      const request={...payload,duration:payload.targetSeconds ?? payload.duration}
      assert.equal(decideLook(request.look,external,request),'photoreal','server look at '+i)
      assert.equal(request.voice_mode,'characters')
      assert.equal(i===2 ? request.prompt : request.topic,literal)
    }
    for (const bad of [{duration:60},{language:'pt'},{engine:'fast'},{look:'anime'},{aspect:'1:1'},{kids_cartoon:'fixture'},{voice_mode:'narrator'}]) {
      const input={...query,...bad}
      assert.equal(decideLook(input.look,external,input),undefined,JSON.stringify(bad))
    }
    assert.equal(off('@/lib/cinematic/filmLook2511Server').selectedFilmLook(query.look,external,query),undefined,'rollback closes public preset')
  }
}

for (const gate of [live, off]) {
  const enabled = gate === live
  const draft = gate('@/lib/growth/cardEntryResumeDraft')
  const parked = gate('@/lib/filaQuedaFal')
  const previews = gate('@/lib/scenePreview')
  const plan = gate('@/lib/growth/planoDoFilme')
  const prefix = 'X'.repeat(140)
  const savedId = '11200000-0000-4000-8000-000000002511'
  const otherId = '21200000-0000-4000-8000-000000002511'
  const literal = { t: 100, idea: prefix + ' first ending', script: speakers, language: 'en', previewId: savedId }
  const matching = { idea: prefix, script: speakers, language: 'en', previewId: savedId }
  assert.equal(previews.previaIdentityFields(savedId).previewId, savedId)
  assert.equal(previews.previaIdentityFields('bad').previewId, undefined)
  assert.equal(previews.mesmaPreviaParaRetomar(literal, matching), true)
  assert.equal(previews.mesmaPreviaParaRetomar(literal, { ...matching, previewId: otherId }), false, 'mesmo prefixo e roteiro, outra reserva')
  assert.equal(previews.mesmaPreviaParaRetomar(literal, { ...matching, previewId: undefined }), false, 'sem id, o prefixo nunca prova identidade')
  const saved = draft.serializeCardEntryDraft({ prompt: idea, duration: 15, quality: 'cinematic_ai', mode: 'cinematic_ai', engine: 'seedance', at: 100, voiceMode: 'characters', scriptMode: 'verbatim' })
  // Checkout return keeps an edited script even with the voice picker disabled.
  assert.equal(draft.readCardEntryDraft(saved, 101).script_mode, 'verbatim')
  const noMode = draft.readCardEntryDraft(JSON.stringify({ prompt: idea, at: 100 }), 101)
  assert.equal(noMode.script_mode, undefined)
  assert.equal(draft.readCardEntryDraft(saved, 101).voice_mode, enabled ? 'characters' : undefined)
  assert.equal(draft.readCardEntryDraft(JSON.stringify({ prompt: idea, at: 100 }), 101).voice_mode, undefined, 'rascunho anterior à chave')
  const [story] = calls(cartoon, '/api/kids-cartoon/story')
  const [make] = calls(cartoon, '/api/generate-video-cinematic')
  assert.ok(story && make)
  const payloads = []
  const kids = gate('@/lib/kidsCartoon/kidsCartoon')
  evaluate(story + '\n' + make, {
    fetch: (_url, opts) => payloads.push(JSON.parse(opts.body)), postJson: (_url, body) => payloads.push(body),
    kidsCinematicPayload: kids.kidsCinematicPayload, generationId: 'sample-cartoon-2511', texto: idea,
    character: kids.KIDS_CHARACTERS[0].id, language: 'en', duration: 15, dur: 15,
    captions: true, frame: null, ideaId: null, idea, voiceMode: 'characters', voiceModeFields: enabled ? onFields : offFields,
  })
  assert.deepEqual(payloads.map(body => body.voice_mode), enabled ? ['narrator', 'narrator'] : [undefined, undefined])
  assert.equal(payloads[1].engine, kids.KIDS_CARTOON_ENGINE)
  assert.equal(payloads[1].script_mode, 'verbatim')
  assert.equal(parked.corpoDaRetomada(parked.pedidoEstacionavel(payloads[1]), 'retry').voice_mode, enabled ? 'narrator' : undefined)
  const filmDraft = {prompt: speakers, duration: 15, ...(enabled ? onFields : offFields)('characters')}
  assert.equal(parked.corpoDaRetomada(parked.pedidoEstacionavel(filmDraft), 'retry').voice_mode, enabled ? 'characters' : undefined)
  for (const invalid of [null, 'dialogue', ['characters'], { mode: 'characters' }]) {
    assert.equal(parked.pedidoEstacionavel({ prompt: idea, duration: 15, voice_mode: invalid }).voice_mode, undefined)
  }
  const preview = new URL(previews.previaPath({ prompt: idea, voiceMode: 'characters' }), 'https://example.invalid')
  assert.equal(preview.searchParams.get('voice_mode'), enabled ? 'characters' : null)
  const resume = new URL(previews.previaResumeStudioHref({ idea, script: speakers, t: 100, language: 'en', voice_mode: 'characters' }), preview)
  assert.equal(resume.searchParams.get('voice_mode'), enabled ? 'characters' : null)
  assert.equal(resume.searchParams.get('script_mode'), 'verbatim')
  assert.equal(resume.searchParams.get('prompt'), speakers, 'a ideia não substitui o roteiro da prévia')
  const rawScript = speakers.replaceAll('Íris', 'Nia')
  const manualPreview = new URL(previews.previaPath({ prompt: rawScript, voiceMode: 'characters', scriptMode: 'verbatim' }), preview)
  assert.equal(manualPreview.searchParams.get('script_mode'), enabled ? 'verbatim' : null)
  const manualResume = new URL(previews.previaResumeStudioHref({ idea: rawScript, script: speakers, t: 100, language: 'en', voice_mode: 'characters', script_mode: 'verbatim' }), preview)
  assert.equal(manualResume.searchParams.get('prompt'), enabled ? rawScript : speakers, 'falas literais aprovadas continuam literais')
  assert.equal(manualResume.searchParams.get('script_mode'), 'verbatim')
  assert.equal(previews.previaResumeScript({ idea: rawScript, script: speakers, t: 100, language: 'en', voice_mode: 'characters', script_mode: 'verbatim' }), enabled ? rawScript : speakers)
  for (const separator of ['Pexels:', 'Pexels -', 'Pexels –', 'Pexels']) {
    const marked = speakers.replaceAll('Pexels:', separator)
    assert.equal(plan.cenasDoPlano(marked).length, 2, separator)
    assert.deepEqual(Array.from(plan.cenasDoPlano(marked, true), scene => scene.texto), ['Íris: Who is there?\nRui: It is me.', 'Íris: Please come in.'], separator)
  }
}
for (const file of ['components/create/CreateShell.tsx', 'app/create/[tab]/AbaComChegada.tsx']) {
  const tab = aba(active)
  const jumps = []
  window.location = { assign: href => jumps.push(href) }
  tab.mount(React.createElement(tab.m(file).default, { tab: 'cartoon', actor: 'fixture-cartoon', destino: '/kids-cartoon?utm_source=home_card' }))
  assert.deepEqual(picked(tab), ['Narrator'])
  tab.type((p, t) => t === 'textarea' && p.id === 'ct-idea', idea, 'Cartoon idea')
  assert.equal(tab.one(charactersButton, 'Cartoon narrado').props.disabled, true)
  tab.click(p => Boolean(p['data-create-continue']), 'Continue')
  assert.equal(new URL(jumps[0], 'https://example.invalid').pathname, '/kids-cartoon')
  const { lerRascunhoDoDesenho } = tab.m('lib/ads/rascunhoDoVisitante.ts')
  assert.equal(lerRascunhoDoDesenho('fixture-other'), null)
  const saved = lerRascunhoDoDesenho('fixture-cartoon')
  assert.equal(saved.voice_mode, 'narrator')
  assert.equal(saved.idea, idea)
}
console.log('Verdes: montagens Film/Cartoon, modos padrão e explícito, cadastro, escritores, POST, prévia, rascunho, fila e falas no plano. OFF equivalente à base.')

const picker = read('components/studio/FilmVoicePicker.tsx')
for (const part of ['29–45 spoken words', 'up to two adults', '15-second photorealistic film in English', 'Other films use narration']) assert.ok(picker.includes(part))
const refusal = matches(read(film), film, node => ts.isIfStatement(node) && node.expression.getText().includes("data.reason === 'fala_curta_cliente'"))[0]
assert.ok(refusal)
function onResponse(status, data) {
  const seen = []
  const context = {res: {status}, data, trimmed: speakers, generationInFlightRef: { current: true }, activationAutoGenerateRef: { current: true }, onboardingAutoGenerateRef: { current: true }}
  for (const setter of ['setPrompt','setScriptMode','setPhase','setError','setDialogueEditHint']) context[setter] = value => seen.push([setter,value])
  vm.runInNewContext('(function(){'+refusal.getText()+'})()',context)
  return seen
}
assert.deepEqual(onResponse(422,{narrationTooShort:true,reason:'fala_curta_cliente',missingWords:5,error:'There are 24 spoken words.'}),[['setPrompt',speakers],['setScriptMode','verbatim'],['setDialogueEditHint','Add about 5 more spoken words.'],['setError',null],['setPhase','idle']])
assert.deepEqual(onResponse(422,{narrationTooShort:true,reason:'narration_too_short'}),[])
assert.deepEqual(onResponse(503,{narrationTooShort:true,reason:'fala_curta_cliente'}),[])

// Exercise the actual preview, both checkout buttons and the return banner, without a checkout.
async function resumeEditedPreview(originalScript, treatment, expectedStyle, selectedVoice = 'characters') {
  const edited = 'Make a ' + treatment + ' about two adult cabinetmakers.'
  const expectedVoice = selectedVoice
  const neutral = 'Mira and Rowan check the brass latch beneath the workshop window.'
  const previewId = '97ec3acf-10fd-45ae-abf4-7737fdfdfd11'
  const ownerId = 'account-a'
  const projection = { show:true, ownerId, idea:edited, script:neutral, language:'en', previewId, scenes:[], price:'fixture', films:1, go:'/starter',
    film199:{go:'/single', seconds:15, balance:0} }
  const disk = new Map(), session = new Map()
  const storage = map => ({getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)})
  async function mount(file, props, responses) {
    const tab = aba({ ...active, 'components/InterfaceLanguage.tsx': "export const useInterfaceLanguage = () => 'en'" })
    globalThis.localStorage = storage(disk)
    globalThis.sessionStorage = storage(session)
    // O teste acompanha os recibos. Não navega para o checkout.
    Object.assign(globalThis.window, { location: { href: '', search: '', assign() {} }, sessionStorage, localStorage, setTimeout() {}, clearTimeout() {} })
    globalThis.fetch = async (url, options) => {
      const key = (options?.method ?? 'GET') + ' ' + url
      assert.ok(Object.hasOwn(responses, key), key)
      return {ok:true, json:async()=>responses[key]}
    }
    tab.mount(React.createElement(tab.m(file).default, props))
    await tab.settle()
    return tab
  }
  const preview = await mount('app/(dashboard)/studio/previa/ScenePreviewClient.tsx',
    {ownerId, initialIdea:idea, originalScript, from:'generate', voiceMode:selectedVoice}, {
      'GET /api/scene-preview':{left:2}, 'POST /api/scene-preview':projection, 'POST /api/scene-preview/cta':{},
    })
  preview.type(p=>p.id==='previa-idea', edited, 'edit visual idea')
  preview.click((p,t)=>t==='button' && p.children==='See free preview','preview')
  await preview.settle()
  preview.click(p=>p['data-testid']==='scene-preview-to-film','turn into film')
  const key = session.get('kineo:previa:v1:owner:' + ownerId)
  const saved = disk.get(key)
  assert.equal(JSON.parse(saved).voice_mode, expectedVoice)
  for (const testId of ['region-preview-pricing-cta','region-film-199-cta']) {
    disk.set(key,saved)
    const pricing = await mount('components/PreviewPricingStrip.tsx', {}, {'GET /api/scene-preview/pricing-strip?surface=pricing':projection})
    const link = pricing.one(p=>p['data-testid']===testId,testId).props
    link.onClick({ preventDefault() {}, currentTarget: { getAttribute: key => link[key] } })
    const banner = await mount('components/ScenePreviewResumeBanner.tsx', {ownerId}, {})
    const query = new URL(banner.one((p,t)=>t==='a','resume').props.href,'https://example.invalid').searchParams
    const literal = originalScript ?? neutral
    assert.equal(query.get('voice_mode'),expectedVoice)
    assert.equal(query.get('preview_style'),expectedStyle ?? null)
    assert.equal(query.get('prompt'),literal)
    assert.equal(query.get('script_mode'),'verbatim')
    assert.ok(!query.toString().includes('cabinetmakers'))
    let style = query.get('preview_style') ?? undefined
    if (testId==='region-film-199-cta') {
      const drafts = live('@/lib/growth/cardEntryResumeDraft')
      const restored = drafts.readCardEntryDraft(session.get(drafts.CARD_ENTRY_DRAFT_KEY),Date.now(),ownerId,true)
      assert.deepEqual([restored.prompt,restored.voice_mode,restored.preview_style,restored.script_mode],[literal,expectedVoice,expectedStyle,'verbatim'])
      style = restored.preview_style
    }
    const source = live('@/lib/cinematic/characterVoiceAvailable')
    const [,,post] = filmRequests(onFields,selectedVoice,read(film),'cinematic_ai',{trimmed:literal,restoredPreview:{prompt:literal,style}})
    assert.deepEqual([post.prompt,post.voice_mode],[literal,expectedVoice])
    const styleText = live('@/lib/cinematic/elencoTrava').textoDoLook(post.prompt, post.original_idea)
    assert.equal(live('@/lib/cinematic/sceneStyle').deriveStyleAnchor(styleText).look, expectedStyle ?? 'photoreal')
    assert.equal(source.characterVoiceAvailable(15, 'en', styleText), !expectedStyle)
    console.log(testId, treatment, selectedVoice, '→', post.voice_mode, originalScript ? 'literal' : 'preview')
  }
}
for (const script of [undefined, speakers]) {
  await resumeEditedPreview(script, 'film noir', 'noir')
  await resumeEditedPreview(script, 'hand-drawn anime film', 'anime')
  await resumeEditedPreview(script, 'photorealistic film', undefined)
}
await resumeEditedPreview(undefined, 'film noir', 'noir', 'narrator')
await resumeEditedPreview(undefined, 'photorealistic film', undefined, 'narrator')
await resumeEditedPreview(undefined, '3D animated film', 'animated3d')
await resumeEditedPreview(undefined, 'watercolor illustration', 'illustration')
for (const value of ['toString', '__proto__', 'photoreal', null, ['noir']]) {
  assert.equal(live('@/lib/cinematic/characterVoiceAvailable').previewStyle(value), undefined)
}
assert.equal(off('@/lib/cinematic/characterVoiceAvailable').previewStyle('noir'), undefined)
assert.equal(off('@/lib/cinematic/elencoTrava').textoDoLook(idea, 'film noir'), idea)

for (const inputs of [
  {filmLook: 'anime'}, {trimmed: 'An anime film', rawSource: 'An anime film', ideia: 'An anime film'},
  {kidsCartoonId: 'test'}, {duration: 35, duracaoPedida: 35, alvo: {targetSeconds: 35}},
]) assert.deepEqual(filmRequests(onFields, 'characters', read(film), 'cinematic_ai', inputs).map(r => r.voice_mode), ['characters','characters','characters'])

const route = 'app/api/generate-video-cinematic/route.ts'
const writerRoute = 'app/api/generate-script/route.ts'
const routeSource = read(route)
const writerSource = read(writerRoute)
const start = routeSource.indexOf('    const faladoPedido2511 = ')
const writerStart = routeSource.indexOf('    const ideiaNoEscritor = ', start)
const gateStart = routeSource.indexOf('    const faladoNoPortao2511 = ', writerStart)
const gateEnd = routeSource.indexOf('    const desenhado2412 = ', gateStart)
assert.ok(start > 0 && start < writerStart && writerStart < gateStart && gateStart < gateEnd)
const eligibility = routeSource.slice(start, writerStart)
const gateCode = routeSource.slice(gateStart, gateEnd)
const callWriter = expression(routeSource, 'ideiaNoEscritor', route)
const writerGate = matches(writerSource, writerRoute, n => ts.isIfStatement(n) && n.expression.getText().includes('lerVoiceMode(body.voice_mode)'))[0].expression.getText()
const { parseUserScript } = live('@/lib/scriptParser')
const { textoDoLook } = live('@/lib/cinematic/elencoTrava')
const { characterVoiceAvailable } = live('@/lib/cinematic/characterVoiceAvailable')
const voice = live('@/lib/cinematic/falaDosPersonagens2511')
const ruler = live('@/lib/cinematic/roteiroFalado2511')
for (const [label, duration, cartoon, look, original, words, expected] of [
  ['Cartoon', 15, true, undefined, '', 28, 'narrator'],
  ['Anime by selection', 15, false, 'anime', '', 28, 'narrator'],
  ['Anime in original idea', 15, false, undefined, 'Use a hand drawn anime visual style in a quiet repair shop.', 28, 'narrator'],
  ['35 seconds', 35, false, undefined, '', 28, 'narrator'],
  ['short film below minimum', 15, false, undefined, '', 28, '422'],
  ['short film at minimum', 15, false, undefined, '', 29, 'characters'],
  ['short film at maximum', 15, false, undefined, '', 45, 'characters'],
]) {
  const line = n => Array(n).fill('word').join(' ')
  const prompt = '[Pexels: garden] Mira: ' + line(14) + '.\n[Pexels: door] Rowan: ' + line(words - 14) + '.'
  const body = { voice_mode: 'characters', original_idea: original, prompt, look, kids_cartoon: cartoon ? 'fixture' : undefined }
  const released = [], forwarded = []
  let writerOptions
  const context = {
    tempos2912: { fim() {} }, longaPedida2412: false, lerRecusaDoEscritor2912: () => null, escritaRecusada2912: null,
    ...ruler, ...voice, characterVoiceAvailable, textoDoLook, prompt, duration, styleSuffix: '', explicitFilmLook: look,
    body, desenhoInfantil: {ativo: cartoon}, narrationLanguage: {language: 'en'}, user: {email:'fixture@example.invalid'},
    parsedScript: parseUserScript(prompt), contaDaCasaExata2511: () => false,
    releaseBirthClaim: async reason => released.push(reason), NextResponse: {json: (data, opts) => ({...opts, data})},
    escreverIdeiaNoServidor: async opts => { writerOptions = opts; await opts.escritor({topic: original || prompt}) },
    req: {url: 'https://example.invalid/local'}, NextRequest: Request, URL,
    escritorMarcadoDoGenerateScript: async request => { forwarded.push(await request.json()); return {status:200,json:async()=>({})} },
  }
  const result = await evaluate('(async()=>{\n' + eligibility + '\n' + callWriter + '\n' + gateCode + '\nreturn faladoNoPortao2511\n})()', context)
  const eligible = expected !== 'narrator'
  assert.equal(writerOptions.falado === true, eligible, label + ' writer choice')
  assert.equal(forwarded[0].voice_mode === 'characters', eligible, label + ' delegated writer')
  const direct = evaluate(writerGate, {body, language:'en', topic: original || 'Two people in a garden', user:context.user, alvoSegundos:duration,
    characterVoiceAvailable, selectedFilmLook: () => look, lerVoiceMode: x => x, hasViralMarkers: () => false, reguaDoDialogo2511: () => ({})})
  assert.equal(direct, eligible, label + ' direct writer')
  assert.deepEqual(released, expected === '422' ? ['fala_curta_cliente_no_charge'] : [], label)
  if (expected === '422') {
    assert.equal(result.status, 422)
    assert.equal(result.data.reason, 'fala_curta_cliente')
    assert.deepEqual(onResponse(result.status,result.data), [['setPrompt',speakers],['setScriptMode','verbatim'],['setDialogueEditHint','Add about 1 more spoken word.'],['setError',null],['setPhase','idle']])
  } else assert.equal(result, expected === 'characters', label)
  console.log(label, '→', expected)
}
