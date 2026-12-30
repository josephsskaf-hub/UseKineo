import assert from 'node:assert/strict'
import fs from 'node:fs'
import React from 'react'
import jsx from 'react/jsx-runtime'
import ts from 'typescript'
import vm from 'node:vm'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const path = 'lib/firstLook2912.ts'
const read = name => fs.readFileSync(name, 'utf8')
const load = (from = '', to = '') => createOfflineLoader({
  source: (file, text) => file === path && from ? text.replace(from, to) : text,
})(path)
const clip = 'https://example.test/shot.mp4'
const source = { width: 1080, height: 1920, duration: 15, elements: [
  { type: 'video', track: 2, source: clip, volume: '0%', time: 0, duration: 15, speed: '95%', trim_start: 0 },
  { type: 'audio', track: 4, source: 'https://example.test/voice', time: 0, duration: 14, volume: '100%' },
  { type: 'audio', track: 8, source: 'https://example.test/music', time: 0, duration: 15, volume: '12%', trim_start: 8, audio_fade_in: .8, audio_fade_out: 1.2 },
  { type: 'text', track: 5, time: 1, duration: .4, text: '[color #FFD700]ONE[/color] TWO' },
  { type: 'text', track: 9, time: 0, duration: 15, text: 'usekineo.com/free' },
] }
const look = m => m.firstLook(source, clip, true, { veredito: 'limpo', ms: 1000, usd: .001 })
const safety = m => {
  assert.ok(look(m))
  for (const veredito of ['barrado', 'sem_conferir', 'sem_conferir_entregue', 'sem_chave', undefined])
    assert.equal(m.firstLook(source, clip, true, { veredito, ms: 1 }), null)
  assert.equal(m.firstLook(source, clip, true, { veredito: 'limpo', ms: 10001 }), null)
  assert.equal(m.firstLook(source, clip + '2', true, { veredito: 'limpo', ms: 1 }), null)
  assert.equal(m.firstLook({ ...source, elements: source.elements.slice(0,-1) }, clip, true, { veredito: 'limpo', ms: 1 }), null)
  assert.equal(m.nextLook({ phase: 'processing', first_look_blocked: true }), 'remove')
  assert.equal(m.nextLook({ phase: 'failed' }), 'remove')
}
const delivery = m => {
  assert.equal(m.nextLook({ phase: 'processing', final_video_url: clip }), 'wait')
  assert.equal(m.nextLook({ phase: 'done' }), 'remove')
  assert.equal(m.nextLook({ phase: 'done', final_video_url: clip }), 'deliver')
}
const handoff = m => {
  assert.equal(m.holdForLoop(true, false), true)
  assert.equal(m.holdForLoop(true, true), false)
  assert.equal(m.holdForLoop(false, false), false)
}
const repair = m => {
  assert.equal(m.nextLook({ phase: 'processing', quality_review: true }), 'wait')
  assert.equal(m.nextLook({ phase: 'processing', refilming: true }), 'replay')
  assert.equal(m.nextLook({ phase: 'processing', refilming: true, first_look_blocked: true }), 'remove')
}
const m = load()
for (const [check, from, to] of [
  [safety, "check.veredito !== 'limpo'", 'false'],
  [safety, 'data.first_look_blocked', 'false'],
  [delivery, "data.phase === 'done'", 'true'],
  [handoff, 'playing && !hidden', 'false'],
  [repair, "data.refilming ? 'replay'", "data.refilming ? 'remove'"],
]) {
  check(m)
  assert.ok(read(path).includes(from))
  const mutant = load(from, to)
  assert.throws(() => check(mutant), assert.AssertionError, from)
}
assert.equal(m.ESTREIA_NA_HORA_2912, 'public')
assert.equal(m.enabled(false), true)
assert.equal(m.enabled(false, 'internal'), false)
assert.equal(m.enabled(true), true)
assert.equal(m.enabled(true, 'off'), false)
assert.equal(m.enabled(false, 'public'), true)
const film = look(m)
assert.equal(film.cuts[0].rate, .95)
assert.equal(film.audio[1].trim, 8)
assert.equal(m.gainAt(film.audio[0], 3), 1)
assert.equal(m.gainAt(film.audio[1], .4), .06)
assert.ok(Math.abs(m.gainAt(film.audio[1], 14.4) - .06) < 1e-6)
assert.equal(film.layers[0].text, source.elements[3].text)
assert.equal(film.layers[1].text, 'usekineo.com/free')
// The live 15 s path rewrites the music gain and adds effects after compose.
const real = createOfflineLoader({ globals: { Intl }, mocks: { '@/lib/openai': { pickHighlightWord: () => '' } } })
const { buildCreatomateSource } = real('lib/compose.ts')
const style = real('lib/filmes/faceless15.ts')
const words = ['The','last','train','leaves','at','dawn.'].map((word,i) => ({word,start:i*2,end:i*2+1}))
const inputs = { clipUrls: [clip], voiceoverUrl: 'voice', voiceoverScript: words.map(w=>w.word).join(' '),
  sceneCaptions: [], duration: 15, realAudioDuration: 14, watermark: true, musicUrl: 'music',
  quality: 'cinematic_ai', kling4TrialEngine: 'kling4', whisperWords: words, aspect: '9:16' }
const actual = buildCreatomateSource(inputs)
style.aplicarFaceless15(actual, style.resolverFaceless15({...inputs, interna:true}), { whisperWords: words })
const projected = m.firstLook(actual, clip, true, { veredito: 'limpo', ms: 720 })
assert.ok(projected)
assert.equal(projected.audio.find(t => t.source === 'music').volume, .14)
assert.equal(projected.audio.length, actual.elements.filter(e => e.type === 'audio').length)
for (const e of actual.elements.filter(e => e.type === 'text')) {
  assert.ok(projected.layers.some(l => l.text === e.text && l.time === e.time && l.duration === e.duration))
}
const policy = real('lib/safety/nudityPolicy.ts')
assert.equal(policy.quadrosParaConferir(15), 8)
for (const [score, safe] of [[.49,true],[.5,false],[null,false]]) {
  const verdict = policy.decidirNudez(Array.from({length:8}, (_,i)=>({i,sexual:i===7?score:0,flagged:false})),8)
  assert.equal(!!m.firstLook(actual, clip, true, {...verdict,ms:900}), safe)
}
const client = read('app/(dashboard)/generate/GenerateClient.tsx')
const compose = read('app/api/compose/route.ts')
const status = read('app/api/compose/status/[renderId]/route.ts')
assert.match(compose, /conferirNudezDoVideo/)
assert.match(compose, /falRequestIds\.length === 1/)
assert.match(status, /portaoDeNudez\(\{ db: dbNudez/)
assert.match(status, /first_look_blocked/)
assert.match(status, /refilming/)
// Execute the eligibility and timeout code from POST, with no real credentials,
// clock, database, image extraction, or provider calls.
const checkBlock = compose.slice(compose.indexOf('const previewClip ='), compose.indexOf('// Step 1 — Scale the voiceover script'))
const checkScript = ts.transpileModule('(async () => {' + checkBlock + '\nreturn previewCheck})()', {
  compilerOptions:{ module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022 },
}).outputText
const claim = {userId:'owner',response:{duration:15},falRequestIds:['one'],authorizedCompletedUrls:[clip]}
async function admission(changes={}, mode='internal', result='limpo') {
  let calls=0, expire
  const verdict=vm.runInNewContext(checkScript,{
    user:{email:'fixture'}, authenticatedUserId:'owner', cinematicBirthClaim:claim, clipUrls:[clip],
    isServiceFinish:false, avatarMode:false, quality:'cinematic_ai', falaPedida2611:false, faladoPrevisto2611:false,
    desenhoDoClaim:()=>null, claimEhMultiBloco0912:()=>false, linhas2812:null,
    firstLookEnabled:internal=>m.enabled(internal,mode), contaDaCasaExata:()=>true,
    kling4TrialClipSecondsFromClaim:()=>15, req:{headers:{get:()=> '1'}},
    process:{env:{OPENAI_API_KEY:'fake'}}, CHECK_LIMIT_MS:m.CHECK_LIMIT_MS,
    setTimeout:(cb,ms)=>{assert.equal(ms,10000);expire=cb},clearTimeout:()=>{},
    require:()=>({conferirNudezDoVideo:async(u,s)=>{
      calls++
      assert.equal(u,clip);assert.equal(s,15)
      if(result==='late') return new Promise(()=>{})
      if(result==='error') throw Error('offline')
      return {veredito:result,ms:100,usd:.001}
    }}),
    ...changes,
  })
  if(result==='late') expire()
  const response=m.firstLook(source,clip,true,await verdict)
  return [calls,!!response]
}
assert.deepEqual(await admission(),[1,true])
assert.deepEqual(await admission({},'off'),[0,false])
assert.deepEqual(await admission({contaDaCasaExata:()=>false},'public'),[1,true])
for(const overrides of [{contaDaCasaExata:()=>false},{isServiceFinish:true},{avatarMode:true},
  {falaPedida2611:true},{desenhoDoClaim:()=>true},{claimEhMultiBloco0912:()=>true},{clipUrls:['other']},
  {cinematicBirthClaim:{...claim,userId:'other'}},{cinematicBirthClaim:{...claim,response:{duration:30}}},
  {cinematicBirthClaim:{...claim,falRequestIds:['one','two']}},{process:{env:{}}}])
  assert.deepEqual(await admission(overrides),[0,false])
for(const result of ['error','late','barrado','sem_conferir']) assert.deepEqual(await admission({},'internal',result),[1,false])
assert.ok(client.indexOf('await firstLook.waitForEnd') > 0 && client.indexOf('await firstLook.waitForEnd') < client.indexOf('setFinalVideoUrl(url)', client.indexOf("if (data.phase === 'done')", client.indexOf('const reviewDelay'))))
assert.doesNotMatch(read('components/premiere/FirstLook2912.tsx'), /video_ready_viewed|href=|<a |Offer|publish/i)

// Render every state with an empty async dictionary, including accessible labels.
const copy = JSON.parse(read('lib/ui/firstLookCopy2912.json'))
const locales = real('lib/ui/interfaceLanguage.ts').INTERFACE_LANGUAGE_OPTIONS.map(o => o.code)
const device = { userAgent: 'iPhone', standalone: false }
let language, native = false, state
const ui = createOfflineLoader({
  globals: { navigator: device, matchMedia: () => ({matches:false}),
    window: { Capacitor: { isNativePlatform: () => native } } },
  mocks: {
    react: { useRef:() => ({}), useState:() => [state.shift()], useEffect:()=>{} },
    'react/jsx-runtime': jsx, './firstLook.module.css': {}, '@/lib/analytics': {},
    '@/components/InterfaceLanguage': {
      useInterfaceLanguage: usage => { assert.equal(usage, 'avisos'); return language },
      useUiCopy: () => text => { throw Error('Untranslated label: ' + text) },
    },
    '@/lib/ui/useTextosCriacao': { useTextosCriacao: () => undefined },
  },
})('components/premiere/FirstLook2912.tsx')
assert.equal(locales.length, 16)
assert.equal(Object.keys(copy.en).length, 10)
const refilm = 'We’re filming one scene again. Keep watching this version. We’ll replace it right here.'
for (language of [...locales, 'he']) {
  const dict = copy[language]
  assert.deepEqual(Object.keys(dict).sort(), Object.keys(copy.en).sort())
  assert.ok(Object.values(dict).every(s => s.trim()))
  for (const [active, audible, ready, refilming] of [
    [false,false,false,false], [true,true,false,true], [true,false,true,false],
  ]) {
    state = [0,active,audible,ready]
    const room = ui.FirstLook({session:{film},refilming,failed:assert.fail})
    const [info, screen] = room.props.children
    const [note, sound] = info.props.children
    const [title, status] = note.props.children
    assert.equal(room.props['aria-label'], dict['First look'])
    assert.equal(title.props.children, dict[ready ? 'Your film is ready' : 'First look'])
    assert.equal(status.props.children, dict[ready ? 'The final film will play after this loop.' : refilming ? refilm : 'Your download is almost ready.'])
    assert.equal(sound.props.children, dict[ready ? 'Watch final film' : audible ? 'Mute' : 'Tap for sound'])
    assert.equal(screen.props['aria-label'], dict[ready ? 'Watch final film' : active ? 'Pause' : 'Play'])
  }
}
assert.equal(ui.firstLookBrowser(), true)
native = true
assert.equal(ui.firstLookBrowser(), false)
native = false
device.standalone = true
assert.equal(ui.firstLookBrowser(), false)
assert.match(client, /clipUrls\.length === 1 && firstLookBrowser\(\)\s*\? \{ 'x-kineo-first-look'/)
assert.deepEqual(await admission({req:{headers:{get:()=>null}}}),[0,false])

// Run the existing ready-view effect across the handoff and repeated tab visits.
const startEffect = client.indexOf('const readyViewedTrackedRef =')
const effect = client.slice(startEffect, client.indexOf('])', startEffect) + 2)
const effectJs = ts.transpileModule(effect, {compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText
const viewed = [], ref = {current:null}, tab = new EventTarget()
let cleanup
function visit(phase, finalVideoUrl) {
  cleanup?.()
  vm.runInNewContext(effectJs, { phase, finalVideoUrl, document:tab, useRef:()=>ref, useEffect:fn=>{cleanup=fn()},
    generationAttemptRef:{current:'attempt'}, initialUserId:'owner', publicVideoId:'film',
    trackEvent:name=>viewed.push(name), rememberReadyView:()=>{} })
}
tab.visibilityState='visible'
visit('composing',null)
visit('done',null)
tab.visibilityState='hidden'
visit('done',clip)
assert.deepEqual(viewed,[])
tab.visibilityState='visible'
tab.dispatchEvent(new Event('visibilitychange'))
tab.dispatchEvent(new Event('visibilitychange'))
visit('done',clip)
assert.deepEqual(viewed,['video_ready_viewed'])
assert.match(status, /sendReadyOnce\(mailDb, user\.id, renderId,/)
assert.doesNotMatch(read('app/api/cron/send-video-ready/route.ts'), /film_first_look_2912/)
// Drive the actual wait component. An offer passed by the surrounding editor
// must never share the first-look screen, including during the second shoot.
function offerGate(mutate) {
  const { EsperaNoFluxo } = createOfflineLoader({
    mocks: { react: React, 'react/jsx-runtime': jsx, './useFluxoCopy': { useFluxoCopy: () => s => s, comNumeros: (_,s) => s },
      './Palco': { tamanhoDoTexto: () => 'g', Cartas:'cards', LugarDoAviso:'notice' },
      '@/lib/renderWaitCopy':{}, '@/lib/growth/fotosDaEspera2712':{} },
    source: (_, text) => mutate ? text.replace('if (firstLook)', 'if (false)') : text,
  })('components/fluxoA/Espera.tsx')
  const result = EsperaNoFluxo({ firstLook:'player', itens:[], titulo:'Test', depoisDoTitulo:'offer', children:'download' })
  assert.equal(result.props.children, 'player')
}
offerGate(false)
assert.throws(() => offerGate(true), assert.AssertionError)

// Playback policy fixtures, not user-agent spoofing. Safari can reject even
// silent autoplay. Both policies require a synchronous unlock for sound.
async function browser(blockAutoplay) {
  const doc = new EventTarget(), video = new EventTarget(), win = new EventTarget()
  let stopped = 0, closed = 0
  let gesture = false, playing = false, sound = false, ready = false, failures = 0, starts = 0
  let tick, resumes = 0, calls = 0
  Object.assign(video, { paused:true, readyState:4, currentTime:0,
    async play() {
      calls++
      assert.ok(this.muted)
      if (blockAutoplay && !gesture) throw Error('NotAllowedError')
      this.paused = false
      this.dispatchEvent(new Event('playing'))
    },
    removeAttribute() { this.src = "" }, load() {},
    pause() { this.paused = true; this.dispatchEvent(new Event('pause')) },
  })
  class AudioContext {
    currentTime = 0
    async resume() { assert.ok(gesture); resumes++; this.state = 'running' }
    async decodeAudioData() { return { duration: 30 } }
    createBufferSource() { return { start(){starts++}, stop(){stopped++}, connect(n){return n}, disconnect(){} } }
    createGain() { return {gain:{},connect(){},disconnect(){}} }
    async close() { closed++ }
  }
  const { playback } = createOfflineLoader({globals:{
    document:doc, window:win, AbortController, AudioContext, requestAnimationFrame:fn=>{tick=fn;return 1},
    cancelAnimationFrame:()=>{}, fetch:async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(2)}),
  }})('components/premiere/firstLookPlayback.ts')
  const props={playing:v=>playing=v,sound:v=>sound=v,ready:()=>ready=true,failed:()=>failures++,tick:()=>{}}
  const player=playback(video,film,props)
  const press=async()=>{ gesture=true; const action=player.tap(); gesture=false; await action }
  await Promise.resolve()
  assert.equal(playing,!blockAutoplay)
  assert.equal(resumes,0)
  assert.equal(starts,0)
  await press()
  assert.ok(sound && playing && starts===2 && resumes===1)
  video.currentTime=4; tick()
  assert.equal(player.stats().played_5s,false)
  doc.hidden=true;doc.dispatchEvent(new Event('visibilitychange'))
  assert.ok(video.paused && !playing && !sound)
  assert.equal(starts,stopped)
  doc.hidden=false;doc.dispatchEvent(new Event('visibilitychange'))
  await Promise.resolve()
  assert.equal(sound,false)
  for (const exit of ['popstate','pagehide']) {
    await press()
    assert.ok(sound && starts>stopped)
    win.dispatchEvent(new Event(exit))
    assert.ok(video.paused && !sound && !playing)
    assert.equal(starts,stopped)
    const unlocking=press()
    win.dispatchEvent(new Event(exit))
    await unlocking
    assert.equal(starts,stopped)
    assert.equal(sound,false)
  }
  await press()
  video.currentTime=6;tick()
  assert.equal(player.stats().played_5s,true)
  let swapped=false
  const waiting=player.waitForEnd().then(()=>{swapped=true})
  await Promise.resolve()
  assert.ok(ready && !swapped && playing)
  if(blockAutoplay) await press()
  else video.dispatchEvent(new Event('ended'))
  await waiting
  assert.ok(swapped && !playing && video.paused)
  player.dispose()
  const closing = playback(video,film,props)
  gesture=true;await closing.tap();gesture=false
  assert.ok(starts>stopped)
  closing.dispose()
  assert.equal(starts,stopped)
  assert.ok(video.paused && closed===2)
  doc.hidden=true
  const before=calls, hidden=playback(video,film,props)
  await hidden.tap()
  assert.equal(calls,before)
  hidden.dispose()
  assert.equal(failures,0)
}
await browser(true)
await browser(false)
console.log('First look: safety, delivery, handoff, repair, real mix, 16 languages + Hebrew, app exclusion, ready once, Safari/Chrome policies, tab, back, close and 6 mutants passed')
