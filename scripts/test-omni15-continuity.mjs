// Offline only. Exercise real builders and transport serialization with no network or account.
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const load = createOfflineLoader({ evaluationTimeoutMs: 20000, globals: { AbortSignal } })
const { aplicarOmni15Nota95_0812: stage } = load('lib/cinematic/omni15Nota95_0812.ts')
const { reconcileShots: fix } = load('lib/cinematic/omni15Continuity.ts')
const gem = load('lib/cinematic/geminiNaEsteira2511.ts')
const { buildKling4TrialInput } = load('lib/kling4Trial.ts')
const key = 'A squirrel discovers a golden key beside the oak.'
const early = 'A wooden hatch opens in the ground.'
const end = 'The squirrel opens the blue door in the oak.'
const lines = ['Mia finds a golden key.', 'The blue door in the oak stays shut.', 'Mia opens the blue door just once.']
const shots = [key, early, end]
const image = 'https://example.invalid/first.jpg'
const visual = 'A blue wooden door stays closed in the tree trunk.'
function same(input, speech) {
  assert.deepEqual([...fix(input, speech)], input)
}
for (const story of [
  lines,
  ['Mia encontra a chave.', 'A porta azul no tronco continua fechada.', 'Mia abre a porta azul.'],
  ['Mia encuentra la llave.', 'La puerta azul en el árbol sigue cerrada.', 'Mia abre la puerta azul.'],
]) {
  const result = [...fix(shots,story)]
  assert.deepEqual(result,[key, visual, end])
  same(result,story)
}
same(['The mother duck watches her ducklings.'],['A mãe dos patinhos chegou.'])
// Keep the exact compound adjective order from the pilot, including the
// two surrounding beats, and verify the location independently of a reveal.
const trio = ['Lila finds the golden key.', early, 'Teo opens the door.']
const pt = ['Lila, a cadelinha de lenço vermelho, achou uma chave dourada.',
  'Pingo, o coelho branco, indicou a porta azul fechada no tronco.',
  'Só então Téo, o gatinho laranja, abriu a porta. Lá dentro brilhavam vaga-lumes.']
assert.deepEqual([...fix(trio, pt)], [trio[0],visual,'Teo opens the blue door.'])
for (const closed of [pt[1], 'La puerta azul cerrada en el árbol.', 'The closed blue door in the tree.']) {
  assert.equal(fix([early],[closed])[0], visual)
}
same([early], ['Pingo imagina outra porta azul fechada no tronco.'])
const {doorRevealDirection: reveal} = load('lib/cinematic/omni15Continuity.ts')
assert.match(reveal(pt), /same key.*exactly once.*Keep it open/)
assert.match(reveal(['She opened the door. Inside the cabin, a lamp glowed.']), /^Open the door/)
assert.match(reveal(['Abrió la puerta. Dentro había luz.']), /Keep it open/)
for (const phrase of ['Téo abriu a porta. Lá dentro, ela se fechou.', 'She never opened the door. Inside it was dark.',
  'He opened the door. Inside he shut it.', 'He opened two doors.', 'He opened the door. Inside was another door.',
  'Ela abriu a porta e foi embora.', 'He tries to open the door. Light inside.']) assert.equal(reveal([phrase]),'')
const passage = ['Uma raposa encontra uma chave.', 'Ela abre uma portinha azul no tronco.', 'Um passarinho sai pela porta e pousa no nariz dela.']
for (const speech of [passage, [passage.join(' ')], ['Abrió una puertita. Un pájaro sale por la puerta.'],
  ['She opened a tiny door.', 'A moth flew through the doorway.']]) {
  assert.match(reveal(speech), /exactly once.*Keep it open across cuts.*clear gap/)
}
assert.match(reveal(['A chave gira e a portinha se abre. Lá dentro voam vaga-lumes.']), /Keep it open/)
assert.match(fix(['The fox opens the hatch in the ground.'],[passage[1]])[0], /blue door in the tree trunk/)
for (const phrase of ['Ela não abre uma portinha. O pássaro sai pela porta.', 'No abre una puerta. El pájaro sale por la puerta.',
  'Ela abre uma portinha. Ele sai pela porta e fecha a porta.', 'Ela abre uma portinha. Ele sai pela outra porta.',
  'Ela abre uma porta azul. Ele passa pela porta vermelha.', 'Abre una puerta. No pasa por la puerta.',
  'Ela abre uma portinha no tronco. Ele sai pela porta no chão.', 'A porta não se abre. Lá dentro há luz.',
  'Ela sonha que abre uma porta. Um passarinho sai pela porta.', 'Ela abre uma portinha. Um passarinho sai pela janela.', 'Ela abre uma portinha. Ela abre a porta de novo. Lá dentro há luz.']) {
  assert.equal(reveal([phrase]), '')
}
const pilot = '15-second vertical film.\n0-5 s (shot 1, hard cut): A fox finds a key.\n5-9 s (shot 2, hard cut): A wooden hatch opens in the ground.\n9-15 s (shot 3, hard cut): A kitten opens the door.'
for (const casaExata of [false,true]) {
  const opts = {casaExata, look:'animated3d', falas:passage}
  assert.match(stage(pilot,opts).split('\n')[0], /Keep it open across cuts/)
  assert.doesNotMatch(stage(pilot,{...opts,manualShots:true}), /Keep it open/)
  assert.doesNotMatch(stage(pilot,{...opts,falas:passage.slice(1)}), /Keep it open/)
  const directive = stage(pilot,{casaExata,look:'animated3d',falas:pt})
  assert.match(directive.split('\n')[0], /Keep it open/)
  assert.match(directive.split('\n')[2], /blue wooden door stays closed in the tree trunk/)
}
same(shots,lines.slice(1))
same(shots,[])
assert.equal(fix([key,'A wooden hatch opens in the ground.', 'Mia opens the door.'], [lines[0], lines[1], 'Mia opens the door.'])[2], 'Mia opens the blue door.')
same(shots,['', '', ''])
for (const ambiguous of ['Another door in the oak stays closed.', 'The blue door in the oak is not closed.',
  'Is the door in the tree closed?', 'Two doors in the oak stay shut.', 'She dreams of a door in the tree.',
  'The door in the tree opens, then the door in the ground.', 'A porta não está fechada.']) {
  same(shots, [lines[0], ambiguous, 'The owl waves.'])
}
same(['An oak door opens in the ground.','A door opens in the tree.'], ['The door in the ground opens.', 'The door in the tree opens.'])
same(['The second door opens in the ground.'],[lines[1]])
same(['Two doors, a hatch opens in the ground.'],[lines[1]])
same(['The brass key is on the floor.'], [lines[1]])
assert.match(fix(['A key on the floor. The hatch opens in the ground.'], [lines[1]])[0], /^A key on the floor\. The blue door stays closed in the tree trunk\.$/)
assert.match(fix(['Mia opens the blue door in the oak.'], [lines[1]])[0], /pauses at the blue door, still closed/)
const dark = 'A stone lighthouse at night, its beam sweeping over the harbour as the fishing boats come home.'
const unlit = 'On the night the lighthouse went dark, every boat in the harbor came home. Not one was missing.'
assert.equal(fix([dark],[unlit])[0], 'A stone lighthouse at night, its lantern dark and still as the fishing boats come home.')
for (const phrase of ['The lighthouse never went dark.', 'What if the lighthouse went dark?', 'The light went out.', 'The lighthouse went dark and came back on.']) same([dark],[phrase])
const ducks = 'The mother duck watches her ducklings waddle toward green mountains.'
assert.match(fix([ducks],['Cinco patinhos foram além das montanhas brincar.'])[0], /her five ducklings/)
assert.equal(fix(['Three kittens play.'],['Cuatro gatitos juegan.'])[0], 'Four kittens play.')
for (const phrase of ['Five ducklings left, then four ducklings came back.', 'Two birds arrive.', 'Only two ducklings remain.', 'One of five ducklings jumped.']) same([ducks],[phrase])
same(['One of three kittens sleeps.'],['Four kittens play.'])

const timing = {voiceovers:lines,wordsPerSecond:2.5}
let submissions=0
for (const mode of ['text','image','reference','natural']) {
  const wire = buildKling4TrialInput(shots,mode==='image'?[image]:[],timing)
  const withRef = mode==='reference'||mode==='natural'
  const multi_prompt = wire.input.multi_prompt.map((s,i)=>({...s, prompt:(i===1?'':'@Image1 ') + s.prompt}))
  const input = withRef
    ? {entrada:gem.geminiDoKling4({...wire.input,multi_prompt,image_urls:[image]},['Mia'],{referenciaNatural:mode==='natural'}), model:gem.GEMINI_OMNI_REF_MODEL}
    : gem.geminiDoGratis0212('on',wire.model,wire.input)
  assert.ok(input?.entrada)
  const base = input.entrada.prompt
  const off = Object.fromEntries(['continuidade','fiel','ausencia','estado','genero','boca','corte','final','identidade'].map(k=>[k,'off']))
  assert.equal(stage(base,{casaExata:false,falas:lines,modos:off}),base)
  for (const broken of [base.replace('0-', '1-'),base.replace('shot 2,','shot 3,'),base.replace('-15 s','-14 s'),base + '\nnot a shot']) {
    assert.equal(stage(broken,{casaExata:false,falas:lines}),broken)
  }
  for (const casaExata of [false,true]) {
    const prompt=stage(base,{casaExata,falas:lines})
    const parts=prompt.split('\n')
    assert.match(parts[2], /blue wooden door stays closed in the tree trunk/)
    assert.doesNotMatch(prompt,/hatch|in the ground/i)
    assert.equal(parts.filter(p=>p.includes('opens the blue door')).length,1)
    assert.match(parts[3], /opens the blue door.*Final shot:/)
    assert.match(parts[0], /CHARACTER LOCK/)
    if(!casaExata)assert.doesNotMatch(prompt,/Story beat|Mia finds a golden key/)
    if (mode==='image') assert.doesNotMatch(parts[1],/Wide shot/)
    assert.deepEqual(parts.slice(1).map(p=>p.split(':')[0]),base.split('\n').slice(1).map(p=>p.split(':')[0]))
    const refs = /<IMAGE_REF_\d+>|first reference image/g
    assert.deepEqual(prompt.match(refs),base.match(refs))
    const expected = JSON.stringify({...input.entrada,prompt})
    const job=await gem.submitGeminiTrialVideo({...input.entrada,prompt},{
      apiKey:'offline-only',fetchImpl:async(url,init)=>{
        assert.equal(init.method,'POST')
        assert.equal(init.body,expected)
        assert.equal(new URL(url).pathname, '/'+input.model)
        submissions++
        return {ok:true,json:async()=>({request_id:'offline-id'})}
      }
    },input.model)
    assert.equal(job.requestId,'offline-id')
  }
}
assert.equal(submissions,8)
console.log('PASS · chronological 15 s, EN/PT/ES, counts, lighthouse, ambiguity, identity, references, customer/internal, 8 simulated sends')
