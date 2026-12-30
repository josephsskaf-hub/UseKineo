// Offline from the public Cartoon body to the actual per-block model inputs.
// All jobs, reference URLs, narration and evaluator responses are synthetic.
import assert from 'node:assert/strict'
import { despachosOmni } from './test-support/despachos-omni-1112.mjs'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const load = createOfflineLoader({ globals:{ AbortController, setTimeout, clearTimeout } })
const k = load('lib/kidsCartoon/kidsCartoon.ts')
const { cartoonMemory, nextCartoonIdeas, nextCartoonDraft } = load('lib/kidsCartoon/cartoonSequel.ts')
const { episodeSetup } = load('lib/growth/episodeGuide.ts')
const { supportedDurationsFor } = load('lib/durationByEngine.ts')
const { publicFilmDurations } = load('lib/create/publicFilmControls1112.ts')
const { isKling4PaidFilmSeconds } = load('lib/kling4PaidFilm.ts')
const { resolverViaMultiBloco0612 } = load('lib/cinematic/omniPagante35s0612.ts')
const { despacharOmniMultiBloco0612: send, extrairReferenciasMultiBloco0612: references } =
  load('lib/cinematic/omniMultiBlocoDespacho0612.ts')
const { sceneLinesV2, scoreCoherenceV2, evidenceFromBirth } = load('lib/regua95/coherenceV2.ts')
const route = readFileSync('app/api/generate-video-cinematic/route.ts', 'utf8')
assert.match(route, /longCartoon = styleAnchor.look === 'animated3d' && isMultiBlockDuration\(duration\) && !privatePair/)
// A conferência prévia das fichas também monta blocos. Não conte esse
// campo como prova de que o ensaio ou o despacho recebeu o desenho.
const preview = route.match(/const ensaioOmniMultiBloco0612 = montarEnsaioOmniMultiBloco0612\(\{([\s\S]*?)\n      \}\)/)
assert.match(preview?.[1] ?? '', /^        cartoon: longCartoon,/m)
assert.equal(despachosOmni(route)[1]?.campo('cartoon'), 'longCartoon')
assert.match(route, /fichasPelosPlanos3012\([^;]*?montarBlocosOmni0612\(\{[^}]*?cartoon: longCartoon,/)
assert.match(route.slice(route.indexOf('const despachoMultiBloco0612:')), /cartoon: longCartoon,\s+referencias: portaCartoon0612/)
const standard = publicFilmDurations(supportedDurationsFor('seedance'))
assert.deepEqual([...standard], [15,30,35,45,60])
assert.deepEqual([...k.KIDS_CARTOON_DURATIONS], [...standard])
for (const seconds of [15,30,35,45,60,90]) {
  const setup = engine => episodeSetup({ engine, seconds, language:'es', aspect:'9:16' })
  assert.equal(setup('seedance')?.seconds, standard.includes(seconds) ? seconds : undefined)
  assert.equal(setup('hollywood')?.seconds, isKling4PaidFilmSeconds(seconds) ? seconds : undefined)
}
const lines = [
  'Fynn the dragon opens a tiny box. He discovers a golden feather.',
  'Lumi the fox comes to help him. She rolls out a map.',
  'Fynn and Lumi follow the path. They walk to the next hill.',
  'The feather glows on its own. The old clock rings at dawn.',
  'Lumi finds a second feather. She blows it off the bridge.',
  'Fynn catches the feather in his paws. He dances in the sunlight.',
  'Lumi waves goodbye to Fynn. She walks into the forest.',
  'Fynn tucks the feather into the box. He shuts the lid and smiles.',
]
const characterReferences = ['Fynn','Lumi'].map((nome, i) => ({ nome, url:'https://example.invalid/' + i + '.jpg' }))
const refs = references({ characterReferences })
const submit = async (_, model) => ({ requestId:'offline', model, submittedAt:'offline' })
function request(seconds, speech, hero='fynn', aspect='9:16', language='en') {
  const script = speech.join(' ')
  const body = k.kidsCinematicPayload({ generationId:'offline', request:{duration:seconds, character:hero, language}, script })
  const { personagem:lead } = k.desenhoInfantilDoPedido({ raw:body.kids_cartoon, engine:body.engine, duration:body.duration, aberto:true, texto:script })
  assert.ok(lead)
  const opt = { casaExata:false, paganteAtivo:true, segundosAlvo:seconds, aspecto:aspect, ehStandard:true, estrelaAtiva:false, modoVoz:'narrador' }
  const via = resolverViaMultiBloco0612(opt)
  assert.equal(via.ativa, true)
  return { ...opt, modo:via.modoDespacho, guias0812:true, palavrasPorSegundo:2.6, submit,
    cartoon:{ lead, foreground:k.prefixoDoProtagonista(lead) }, referencias:refs, narracaoCompleta:script,
    estiloVisual:k.KIDS_STYLE_ANCHOR.lookPhrase + k.KIDS_STYLE_ANCHOR.suffix,
    cenas:speech.map(voiceover => ({ prompt:k.travarDesenhoInfantil('Film visual medium: animated cartoon. ' + voiceover +
      ' Mouth closed, no speaking.', { personagem:lead, ancora:null }), voiceover, seconds:7 })) }
}
for (const duration of [15,30,35,45,60]) {
  const memory = cartoonMemory({ character:'fynn', script:lines.join(' '), duration, language:'en', captions:false })
  const choices = nextCartoonIdeas(memory, 'en')
  assert.equal(choices.length, 3)
  for (const choice of choices) {
    const draft = nextCartoonDraft(memory, choice, 'test-series')
    assert.equal(draft.character, 'fynn')
    assert.equal(draft.duration, duration)
    assert.equal(JSON.parse(draft.series).setup.duration, duration)
    assert.equal(draft.captions, false)
    assert.match(draft.idea,/Fynn/)
    assert.match(draft.idea,/Lumi/)
    assert.equal(draft.stage,'idle')
  }
}

async function checkEvidence(result, duration) {
  const { scenes, narration } = evidenceFromBirth({ voiceover_script:result.narracoes.join(' '),
    scene_fal_inputs:result.inputs, scene_prompts:['wrong'], scene_narrations:result.narracoes })
  const evidence = sceneLinesV2(scenes)
  for (const scene of scenes) {
    for (const row of scene.prompt.split('\n').slice(1)) assert.ok(evidence.includes(row), row)
  }
  const calls = []
  const rating = await scoreCoherenceV2({ scenes, narration, filmSeconds:duration, idea:'A feather', ideaSource:'pedido_direto' },
    { apiKey:'mock', fetchImpl:async (_url, req) => {
      calls.push(JSON.parse(req.body).messages[1].content)
      return {ok:true, json:async()=>({choices:[{message:{content:JSON.stringify({
        idea_fidelity:80, narration_vs_scenes:60, problems:['Fixture'], worst_scene:2, summary:'Fixture',
      })}}]})}
    } })
  assert.equal(calls.length, 2)
  assert.equal(rating?.prompt_layout, 'omni_timed_parts_v1')
  assert.equal(rating?.score, 70)
  assert.equal(rating?.worst_scene, 2)
  for (const message of calls) {
    assert.match(message, /local clock/)
    assert.ok(message.includes(scenes.at(-1).prompt.split('\n').at(-1)))
  }
  const last = scenes.at(-1)
  const probe = { ...last, prompt:last.prompt.replace('\n',' ' + 'x'.repeat(1600) + '\n') }
  const tail = probe.prompt.split('\n').at(-1)
  const check = part => sceneLinesV2([...scenes.slice(0, -1), part]).includes(tail)
  assert.ok(check(probe))
  for (const prompt of [
    probe.prompt.replace('(Part ' + scenes.length, '(Part 1'),
    probe.prompt.replace('from Part ' + (scenes.length - 1), 'from Part 9'),
    probe.prompt.replace('0-', '2-'),
    probe.prompt.replace('shot 1,', 'shot 3,'),
    probe.prompt.replace('vertical 9:16', 'widescreen 16:9'),
    probe.prompt + '\nnot a valid cut',
  ]) assert.equal(check({ ...probe, prompt }), false)
}

const durations = {30:[15,15], 35:[12,12,11], 45:[15,15,15], 60:[15,15,15,15]}
for (const seconds of [30,35,45,60]) {
  const speech = lines.slice(0, Math.ceil(seconds/7.5))
  const args = request(seconds, speech)
  const expected = durations[seconds]
  const original = await send(args)
  assert.equal(original.ok, true)
  assert.deepEqual([...original.clipSeconds], expected)
  assert.equal(original.narracoes.join(' '), speech.join(' '))
  assert.equal(original.posts, expected.length)
  for (const {prompt, image_urls} of original.inputs) {
    assert.deepEqual([...image_urls], characterReferences.map(r=>r.url))
    assert.match(prompt, /Fynn, a round mint-green baby dragon/)
    assert.match(prompt, /Fynn \(character\).+Lumi \(character\)/)
    assert.doesNotMatch(prompt, /\(person\)|clearly visible in the foreground|Main character in the foreground/)
    assert.match(prompt, /No dialogue/)
    if (/\bLumi\b/.test(prompt.split('\n').slice(1).join(' '))) assert.match(prompt,/Lumi = fox/)
  }
  assert.equal(refs[0].tipo, undefined)
  await checkEvidence(original, seconds)
  const wide = await send(request(seconds, speech, 'fynn', '16:9'))
  assert.deepEqual([...wide.clipSeconds], expected)
  assert.ok(wide.prompts.every(p=>p.includes('CARTOON CAST')))
  const lean = await send({ ...args, referencias:[] })
  assert.equal(lean.posts, expected.length)
  assert.ok(lean.prompts.every(p=>p.includes('mint-green') && !p.includes('REFERENCES:')))
  const revised = await send({ ...args, revisarBlocos1112:async ({blocos}) => ({
    prompts:blocos.map(b=>b.prompt.replace(/^.+\n/,'Revised.\n').replace('golden feather','golden feather in sunlight')),
    narracoes:blocos.map(b=>b.narracaoDoBloco) }) })
  assert.ok(revised.prompts.every(p=>p.includes('mint-green') && p.includes('REFERENCES:')))
  assert.match(revised.prompts[0], /golden feather in sunlight/)
  // A review can keep the complete cast while dropping the shot timeline.
  const noTiming = await send({ ...args, revisarBlocos1112:async ({blocos}) => ({
    prompts:blocos.map(b=>b.prompt.replace(/^.*?\), /,'').replace('golden feather','golden feather in sunlight')),
    narracoes:blocos.map(b=>b.narracaoDoBloco) }) })
  assert.deepEqual(noTiming.prompts.map(p=>p.split('\n',1)[0]),original.prompts.map(p=>p.split('\n',1)[0]))
  assert.match(noTiming.prompts[0], /golden feather in sunlight/)
  await checkEvidence(noTiming, seconds)
  const retry = await send({ ...args, submit:async (input, model) => {
    if (input.image_urls) throw {http:422}
    return submit(input, model)
  } })
  assert.equal(retry.fallbacksSemRef, expected.length)
  assert.equal(retry.posts, 2*expected.length)
  for (const {prompt,image_urls} of retry.inputs) {
    assert.equal(image_urls,undefined)
    assert.doesNotMatch(prompt,/reference image|IMAGE_REF_|REFERENCES:|the main character/)
    assert.match(prompt,/mint-green/)
    assert.match(prompt,/No dialogue/)
  }
  const missed = await send({...args, submit: async () => { throw {http:503} }})
  assert.equal(missed.ok, false)
  assert.equal(missed.posts, expected.length)
  const plain = await send({...args, cartoon:undefined})
  assert.ok(plain.prompts.every(p=>!p.includes('CARTOON CAST')))
  const custom = await send({...args, cartoon:{}, cenas:args.cenas.map(c=>({...c, prompt:c.voiceover}))})
  assert.ok(custom.prompts.every(p=>p.includes('CARTOON CAST') && !p.includes('mint-green') && !p.includes('(person)')))
  console.log('OK', seconds, 's', expected.join('+'), 'cuts', original.prompts.reduce((n,p)=>n+p.split('\n').length-1,0))
}

for (const [language, intro, kind] of [
  ['pt', 'Lumi encontra Mia, a esquila dourada, perto da ponte.', 'esquila dourada'],
  ['es', 'Lumi encuentra a Mia, la ardilla dorada, cerca del puente.', 'ardilla dorada'],
  ['en', 'Lumi meets Mia, the golden squirrel, by the bridge.', 'golden squirrel'],
]) {
  for (const seconds of [30,35,45,60]) {
    const speech = Array.from({length:Math.ceil(seconds/7.5)}, (_,i) =>
      i === 0 ? intro : 'Lumi follows Mia across the bridge to the garden.')
    const story = request(seconds, speech, 'lumi','9:16',language)
    const guests = ['Lumi','Mia'].map((descricao,i)=>({descricao, url:refs[i].url}))
    const clips = await send({ ...story, referencias:guests })
    for (const prompt of clips.prompts) {
      assert.ok(prompt.includes('Mia = ' + kind), language + ' guest lost')
      assert.match(prompt,/small orange fox/)
      assert.doesNotMatch(prompt,/\(person\)|\bschoolgirl\b|\bmint-green\b/)
    }
    const memory = cartoonMemory({character:'lumi',duration:seconds,language,script:speech.join(' '),captions:true})
    assert.ok(memory.guests.some(g=>g.name==='Mia' && g.kind===kind))
    assert.ok(!memory.cast.includes('mia'))
    for (const choice of nextCartoonIdeas(memory,'en')) {
      const draft = nextCartoonDraft(memory,choice,'memory')
      assert.equal(draft.language,language)
      assert.ok(draft.idea.includes(kind))
    }
  }
}
// Rejected images: keep the distinct identities and prop transfer, including direct tags.
const transfer = request(35, lines.slice(0,5))
for (const hasStill of [true,false]) {
  const alt = await send({ ...transfer,
    cenas:transfer.cenas.map(c=>({...c, stillUrl:hasStill ? 'https://example.invalid/still.jpg' : null})),
    revisarBlocos1112:async ({blocos})=>({
      prompts:blocos.map(b=>b.prompt.replace(/(\n0-\d+ s \(shot 1, hard cut\): )[^'\n]+/,
        '$1@Image1 hands the key to <IMAGE_REF_1>. The character in the second reference image opens the same tree door.')),
      narracoes:blocos.map(b=>b.narracaoDoBloco),
    }),
    submit:async (input, model) => { if(input.image_urls) throw {http:422}
      return submit(input, model) },
  })
  for (const input of alt.inputs) {
    assert.equal(Boolean(input.image_url),hasStill)
    assert.match(input.prompt,/Fynn hands the key to Lumi\. Lumi opens the same tree door\./)
    assert.doesNotMatch(input.prompt,/IMAGE_REF|@Image|reference image|the main character/)
  }
}
console.log('OK · 3 languages, recurring guest, same story and separate roles on rejected images')

// The public catalog is the source of truth. Never opt in a private character.
let continuations = 0, blocks = 0, films = 0
const catalog = k.cartoonCharacters(false)
assert.ok(catalog.length > 0 && !catalog.some(c => c.id === 'cora'))
for (const lead of catalog) {
  const script = lead.name + ' follows the map along the river. The golden key glows in the sun.'
  for (const duration of k.KIDS_CARTOON_DURATIONS) {
    const memory = cartoonMemory({ character:lead.id, script, duration, language:'en', captions:false })
    const choices = nextCartoonIdeas(memory, 'en')
    assert.equal(choices.length, 3)
    for (const choice of choices) {
      const draft = nextCartoonDraft(memory, choice, 'test-series')
      assert.ok(draft.idea.includes(lead.name))
      assert.equal(draft.character, lead.id)
      assert.equal(draft.duration, duration)
      continuations++
    }
    if (duration === 15) continue
    const speech = Array(Math.ceil(duration/7.5)).fill(script)
    const film = await send({ ...request(duration, speech, lead.id), referencias:[] })
    assert.equal(film.ok, true)
    assert.equal(film.posts, durations[duration].length)
    for (const prompt of film.prompts) {
      assert.ok(prompt.includes(lead.sheet), lead.id)
      blocks++
    }
    films++
  }
}
console.log('OK · public catalog', catalog.length, { films, blocks, continuations })

// An original character with the same name as a catalog member is still the
// customer's own design. No reference or network request is needed here.
const { ownIdentity, withOwnShot } = load('lib/cinematic/characterContinuity.ts')
const { characterBrief } = load('lib/create/ownCast.ts')
for (const seconds of [30,35,45,60]) {
  const speech = Array(Math.ceil(seconds/7.5)).fill('Fynn opens a window. A blue star glows softly.')
  const card = characterBrief({ name:'Fynn', look:'a silver robot with a red button', story:'Find the star.', anchor:'' })
  const lead = ownIdentity(card,speech.join(' '))
  const args = request(seconds, speech)
  const result = await send({...args, referencias:[], cartoon:{ lead, foreground:'Lead character: '+lead.sheet+'. ' },
    cenas:args.cenas.map(c=>({...c,prompt:withOwnShot(c.voiceover,lead)}))})
  assert.equal(result.ok,true)
  assert.deepEqual([...result.clipSeconds],durations[seconds])
  assert.equal(result.narracoes.join(' '),speech.join(' '))
  for(const part of result.prompts) {
    assert.equal(part.split(lead.sheet).length,2,part)
    assert.doesNotMatch(part,/dragon|mint-green/)
    assert.match(part,/opens a window/)
  }
}
