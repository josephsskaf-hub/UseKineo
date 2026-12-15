// Synthetic examples only. Real adapter + evaluator, no external service.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const load = createOfflineLoader({ globals:{ AbortController, setTimeout, clearTimeout } })
const { geminiDoGratis0212 } = load('lib/cinematic/geminiNaEsteira2511.ts')
const { aplicarOmni15Nota95_0812: direct } = load('lib/cinematic/omni15Nota95_0812.ts')
const { lineArtBrief15 } = load('lib/cinematic/sceneStyle.ts')
const { personagemContinuo } = load('lib/cinematic/personagemContinuo.ts')
const { evidenceFromBirth, sceneLinesV2, scoreCoherenceV2 } = load('lib/regua95/coherenceV2.ts')
const { isSeedance15 } = load('lib/durationByEngine.ts')
const words = ['A little fox waits.', 'He lifts a lantern.', 'The lamp glows.', 'The fox exits.', 'Only the lantern remains.', 'Its light fades.']
function build(lengths, img=true) {
  const multi_prompt = lengths.map((duration,i) => ({
    duration, prompt: 'Beat-' + (i+1) + '. ' + 'An oak at dawn. '.repeat(32) + 'Action-' + (i+1) + '.',
  }))
  return geminiDoGratis0212('on', img ? 'kling/v4/image-to-video' : 'kling/v4/text-to-video',
    { resolution:'720p', aspect_ratio:'9:16', duration:15, multi_prompt, ...(img ? {start_image_url:'https://example.invalid/first.jpg'} : {}) }).entrada
}

for (const lengths of [[8,7],[5,6,4],[4,3,4,4],[3,3,3,3,3],[2,2,3,2,3,3]]) {
  const original = build(lengths)
  const falas = words.slice(0, lengths.length)
  const narration = falas.join(' ')
  const prompt = direct(original.prompt, { casaExata:false, look:'animated3d', falas })
  assert.match(prompt, /opening image as the model sheet/)
  assert.doesNotMatch(prompt, /GENDER LOCK|A little fox waits/)
  assert.equal(prompt.match(/Match returning designs/g)?.length, lengths.length - 1)
  assert.equal(prompt.match(/object-only shots/g)?.length, lengths.length - 1)
  assert.deepEqual(prompt.match(/^\d+-\d+ s \(shot \d+, hard cut\)/gm),original.prompt.match(/^\d+-\d+ s \(shot \d+, hard cut\)/gm))
  const { scenes } = evidenceFromBirth({ voiceover_script:narration, scene_fal_inputs:[{...original,prompt}],
    scene_prompts:['fallback text'], clip_word_starts:[0] })
  assert.equal(scenes.length,1)
  const input = { idea:'A fox follows its light.', ideaSource:'pedido_direto', scenes, narration, filmSeconds:15 }
  const old = prompt.replace(/\s+/g,' ').slice(0,1500)
  assert.ok(!old.includes('Action-' + lengths.length + '.'))
  const evidence = sceneLinesV2(scenes)
  assert.ok(evidence.includes(narration))
  assert.ok(!evidence.includes('fallback text'))
  for (let i=1;i<=lengths.length;i++) assert.ok(evidence.includes('Action-' + i + '.'))
  assert.match(sceneLinesV2([{...scenes[0], disposition:'rejected'}]), /REJECTED/)

  // Extra evidence must not change the scoring rubric or create another call.
  const calls = []
  const result = await scoreCoherenceV2(input, { apiKey:'mock', fetchImpl:async (_url,req) => {
    calls.push(JSON.parse(req.body).messages[1].content)
    return { ok:true, json:async()=>({ choices:[{message:{content:JSON.stringify({
      idea_fidelity:70,narration_vs_scenes:60,problems:['Mismatch.'],worst_scene:1,summary:'Synthetic issue.',
    })}}] }) }
  } })
  assert.equal(calls.length,2)
  for (const message of calls) {
    assert.match(message,/Compare all timed shots in sequence/)
    assert.ok(message.includes('Action-' + lengths.length + '.'))
  }
  assert.equal(result?.prompt_layout,'omni_timed_15s_v1')
  assert.equal(result?.narration_vs_scenes,60)
  assert.equal(result?.score,65)
  assert.equal(await scoreCoherenceV2(input, {apiKey:'mock',fetchImpl:async()=>({ok:false})}), null)
}

const p=build([5,5,5]).prompt
const scene = {scene:1,spoken:'A short story.',prompt:p}
for(const bad of [p.replace('5-10 s','6-10 s'),p.replace('shot 2','shot 1'),p.replace('10-15 s','10-14 s'),
  p.replace('3 shots','2 shots'),p+'\nunexpected text']) {
  assert.ok(!sceneLinesV2([{...scene,prompt:bad}]).includes('Action-3.'))
}
assert.ok(!sceneLinesV2([scene,scene]).includes('Action-3.'))
assert.ok(!sceneLinesV2([{...scene,prompt:'x'.repeat(1500)+'OVERFLOW'}]).includes('OVERFLOW'))
const ctx={ casaExata:false, look:'animated3d', falas:words.slice(0,3) }
// Exercise the active pronoun rule as well. A public-only negative assertion
// cannot catch accidentally restoring it on an image-anchored drawing.
const withPronouns = { casaExata:true, falas:['A baker waits.', 'She opens a box.', 'She smiles.'] }
assert.match(direct(p,{...withPronouns,look:'photoreal'}), /GENDER LOCK/)
for (const look of ['animated3d','illustration']) {
  const anchored = direct(p,{...withPronouns,look})
  assert.match(anchored,/opening image as the model sheet/)
  assert.doesNotMatch(anchored,/GENDER LOCK/)
  assert.match(direct(build([5,5,5],false).prompt,{...withPronouns,look}), /GENDER LOCK/)
}
for(const look of ['anime','photoreal',undefined]) assert.doesNotMatch(direct(p,{...ctx,look}),/model sheet/)
assert.doesNotMatch(direct(build([5,5,5],false).prompt,ctx),/model sheet/)
assert.doesNotMatch(direct(p,{...ctx,modos:{identidade:'off'}}),/model sheet/)
assert.match(direct(p,{...ctx,falas:['A stickman skates.', 'He falls.', 'He rises.']}),/retain its line limbs/)
assert.equal(personagemContinuo(['A stickman skates.','The stick-figure falls.','A stick man rises.']),'stick man')
assert.equal(personagemContinuo(['A matchstickman skates.', 'A matchstickman smiles.']), null)

const story='A drawn figure dances.'
for (const tail of ['Clean 2D line animation.', 'Animação 2D de traços simples.', 'Animación 2D de líneas.']) {
  const script=story+' '+tail
  const brief=lineArtBrief15(script,null,false)
  assert.equal(brief.script,story)
  assert.equal(brief.style.look,'illustration')
  assert.match(brief.style.lookPhrase,/flat 2D line animation/)
  assert.equal(lineArtBrief15(script,null,true).script,script)
  assert.equal(lineArtBrief15(story,script,false).script,story)
}
for (const text of ['He enjoys clean 2D line animation.', 'She says “Clean 2D line animation.”',
  'A 3D animation. Clean 2D line animation.', 'A figure dances. Clean 2D line animation on the screen.']) {
  assert.equal(lineArtBrief15(text,null,false),null)
}
assert.ok(isSeedance15('seedance'))
assert.ok(!isSeedance15('kling'))
const route=readFileSync('app/api/generate-video-cinematic/route.ts','utf8')
assert.match(route,/const lineArt15 = duration === 15 && isSeedance15\(body.engine\) && !desenhoInfantil.ativo/)
assert.match(route,/lineArt15 && !verbatimDoCliente2011 && !parseUserScript\(prompt\).hasMarkers/)
assert.ok(route.indexOf('lineArt15.script')<route.indexOf('const parsedScript = parseUserScript(prompt)'))
assert.match(route,/Object.assign\(styleAnchor, lineArt15.style\)/)
// Execute only the pure blocks of the route, with no server or writer.
const clip = (start, end) => {
  const i = route.indexOf(start)
  const j = route.indexOf(end,i)
  assert.ok(i > 0 && j > i)
  return route.slice(i,j)
}
const brief = clip('const promptDoPedido = prompt','const faladoPedido2511 =')
const speech = clip('if (lineArt15 && !verbatimDoCliente2011', 'const rubricaLigada1112Rota =')
const choice = clip('const styleAnchor = deriveStyleAnchor(', 'if (romanceAdulto.ativo) Object.assign(styleAnchor')
const compiled = new vm.Script(ts.transpileModule([brief,speech,choice,';({prompt,styleAnchor})'].join('\n'),
  {compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText)
const {parseUserScript} = load('lib/scriptParser.ts')
const full=story+' Clean 2D line animation.'
function throughRoute(opts={}) {
  return compiled.runInNewContext({
    ...load('lib/cinematic/sceneStyle.ts'), isSeedance15, parseUserScript, textoDoLook:s=>s,
    prompt:full, body:{engine:'seedance'}, duration:15, explicitFilmLook:'animated3d',
    styleSuffix:'', verbatimDoCliente2011:false, desenhoInfantil:{ativo:false}, seedanceShortFilm:true,
    ...opts,
  }, {timeout:2000})
}
const normal=throughRoute()
assert.equal(normal.prompt,story)
assert.equal(normal.styleAnchor.look,'illustration')
assert.equal(throughRoute({verbatimDoCliente2011:true}).prompt,full)
for (const opts of [{duration:35},{duration:60},{body:{engine:'kling'}},{explicitFilmLook:'photoreal'},
  {explicitFilmLook:'anime'},{desenhoInfantil:{ativo:true}},{body:{voice_mode:'characters'}}]) {
  assert.equal(throughRoute(opts).prompt, full)
  assert.notEqual(throughRoute(opts).styleAnchor.look,'illustration')
}
console.log('OK · Omni 15 s · 2–6 cuts, identity, style, fallback, negative controls and fixed reviewer scores')
