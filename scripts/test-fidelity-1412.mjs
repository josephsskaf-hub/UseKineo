// Synthetic fixtures only. No user content, generation, database or provider access.
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const load = createOfflineLoader({ evaluationTimeoutMs:20000, globals:{AbortSignal} })
const {alignVisualFacts:fix,SHOT_DIRECTION} = load('lib/cinematic/shotFidelity.ts')
const {buildKling4TrialInput:wire} = load('lib/kling4Trial.ts')
const {geminiDoGratis0212:gemini} = load('lib/cinematic/geminiNaEsteira2511.ts')
const {aplicarOmni15Nota95_0812:stage} = load('lib/cinematic/omni15Nota95_0812.ts')
const {montarBlocosOmni0612:plan} = load('lib/cinematic/omniMultiBloco0612.ts')
const {deriveStyleAnchor:style} = load('lib/cinematic/sceneStyle.ts')
const {eixosDoFilmeGratis:frame,promptDaCenaKling4:compact} = load('lib/cinematic/cenaKling4.ts')
assert.match(SHOT_DIRECTION,/request.*subject, action and object.*owner.*handoffs.*completing once/)
const passive='A fox looks at the box.'
const act='A fox opens the box.'
const wrong='A girl carries a blue umbrella.'
const right='A girl carries a red umbrella.'
let cases=0
function check(shots,lines,expected=shots) {
  const input=JSON.stringify([shots,lines])
  const result=fix(shots,lines)
  assert.deepEqual([...result],expected)
  assert.deepEqual([...fix(result,lines)],expected)
  assert.equal(JSON.stringify([shots,lines]),input)
  cases++
}
for(const lines of [
  ['The fox opens the box.',right,'The girl holds the same umbrella.'],
  ['A raposa abre a caixa.','A menina leva um guarda-chuva vermelho.','A menina segura o mesmo guarda-chuva.'],
  ['El zorro abre la caja.','La niña lleva un paraguas rojo.','La niña sostiene el mismo paraguas.']
]) check([passive,wrong,'The girl holds a blue umbrella inside a cafe.'],lines,[act,right,'The girl holds a red umbrella inside a cafe.'])
check(['The boy watches the ball.'],['O menino chuta a bola.'],['The boy kicks the ball.'])
check(['A woman stands by a small book.'],['La mujer cierra un libro.'],['A woman closes a small book.'])
check(['The robot gazes at the key.'],['The robot lifts the key.'],['The robot lifts the key.'])
check([passive,wrong],[act])
check([wrong,'The boy has a blue umbrella.'],[right,'The boy has the same umbrella.'],[right,'The boy has a blue umbrella.'])
check([right,'The office closes.',wrong],[right,'Hours later.','The girl carries the same umbrella.'])
check([right,'Her hands are empty.'],[right,'She leaves the umbrella behind.'])
for(const line of ['The dog opens the box.','The fox closes the book.','The fox does not open the box.','The fox imagines opening the box.','“The fox opens the box.”','The fox opens the box?','No people.','Contact private@example.invalid','']) check([passive],[line])
for(const shot of ['@Image1 '+passive,'A toy fox looks at the box.',passive+' She opens it later.','Two foxes watch the box.','The fox watches a locked box.','A fox looks at the box, then runs away.','The fox waits.','A bedroom with a letter.']) check([shot],[act])
for(const line of ['The boy carries a red umbrella.','She wishes for a red umbrella.','The girl trades a red umbrella for a blue one.','A red umbrella.','The girl carried a red umbrella earlier.','A girl holds a red book.']) check([wrong],[line])
for(const shot of ['The girl and boy hold a blue umbrella.','A girl holds a blue umbrella under red lighting.','A girl holds a blue umbrella handle.','A girl carries a blue umbrella and a book.','A girl holds a blue umbrella. She dyes it red.','@Image1 '+wrong,'A girl carries a blue umbrella in a dream.']) check([shot],[right])
check(['Empty hands.','She sits on a beach.'],['She put down the book.','Hours later she leaves the office for the beach.'])
// Wrong place, era or species alone cannot justify inventing a replacement.
check(['A dragon looks at the box.'], [act])
check(['A fox looks at the box in Paris.'], ['In Rome a fox opens the box.'])
check(['Medieval village. '+passive], ['In the future a fox opens the box.'])
check(['The girl holds the book.', 'A beach at sunset.'], ['She leaves her book.', 'Hours later she is on the beach.'])
const lines=['A raposa abre a caixa.','A menina leva um guarda-chuva vermelho.','A menina segura o mesmo guarda-chuva.']
const shots=[passive+' Warm light.',wrong,'The girl holds a blue umbrella inside a cafe.']
for (const look of ['photoreal','animated3d','anime']) {
  const anchor=style('A fox','',look)
  const prompts=frame(shots,anchor).map((p,i)=>compact(p,anchor,i,true))
  const timing={voiceovers:lines,wordsPerSecond:2.5}
  const before=JSON.stringify([prompts,timing])
  const w=wire(prompts,[],timing)
  assert.equal(JSON.stringify([prompts,timing]),before)
  assert.equal(w.input.multi_prompt.length,shots.length)
  assert.equal(w.input.multi_prompt[0].prompt,prompts[0].replace(passive,act))
  assert.match(w.input.multi_prompt[1].prompt,/red umbrella/)
  assert.match(w.input.multi_prompt[2].prompt,/red umbrella inside a cafe/)
  assert.equal(w.input.multi_prompt.reduce((n,s)=>n+Number(s.duration),0),15)
  for (const casaExata of [false,true]) {
    const p=stage(gemini('on',w.model,w.input).entrada.prompt,{look,casaExata,falas:lines})
    assert.match(p,/fox opens the box/i)
    assert.match(p,/red umbrella/i)
    assert.doesNotMatch(p,/blue umbrella/)
    if (!casaExata) assert.doesNotMatch(p,/raposa|menina/)
  }
  const withImage=wire(prompts,['https://example.invalid/ref.jpg'],timing)
  assert.match(withImage.input.multi_prompt[0].prompt,/looks at the box/)
}
for (const segundosAlvo of [35,60]) for (const casaExata of [false,true]) for (const aspecto of ['9:16','16:9']) {
  const speech=[...lines,'The rain stops.','The girl waves.','The girl goes home.']
  const visuals=[...shots,'The sky clears.','A girl waves.','The girl goes home.']
  const args={segundosAlvo,casaExata,aspecto,modo:'public',cenas:speech.map((voiceover,i)=>({prompt:visuals[i],voiceover,seconds:segundosAlvo/6})),narracaoCompleta:speech.join(' ')}
  const frozen=JSON.stringify(args)
  const p=plan(args)
  assert.equal(JSON.stringify(args),frozen)
  assert.equal(p.blocos.reduce((n,b)=>n+b.duration,0),segundosAlvo)
  const prompts=p.blocos.map(b=>b.input.prompt).join('\n')
  assert.match(prompts,/fox opens the box/i)
  assert.match(prompts,/red umbrella/i)
  assert.doesNotMatch(prompts,/blue umbrella/)
}
console.log('OK',cases,'synthetic cases + 3 styles on Kling/Gemini 15s + 8 Omni 35/60s plans')

check(['A dragon looks at the key.'],['O dragão pega a chave dourada.'],['A dragon picks up the golden key.'])
check(['A penguin watches the key.'],['El pingüino recogió la llave dorada.'],['A penguin picks up the golden key.'])
check(['A wolf stands beside the box.'],['O lobo abriu a caixa.'],['A wolf opens the box.'])
check(['An owl watches a book.'],['A coruja leu um livro.'],['An owl reads a book.'])
check(['A puppy looks at the ball.'],['The puppy picked up the ball.'],['A puppy picks up the ball.'])
for (const sentence of ['The dragon never picks up the key.', 'O dragão não pega a chave.', 'O lobo pega a chave.', 'O dragão entrega a chave.', 'The dragon picks up a book.']) check(['A dragon looks at the key.'],[sentence])
check(['A puppy watches the door.'],['O cachorrinho pega a porta.'])
const {rotulosDeFalante0812:labels} = load('lib/cinematic/omni15Nota95_0812.ts')
for (const s of ['Title: Moon. Location: Park.', 'Título: Lua. Cena: Parque.', 'Lugar: Alcázar. Fecha: Hoy.']) assert.equal(labels(s).length,0)
assert.equal(labels('Mia: “Vem!” Cora: “Já vou!”').length,2) // NOME-DE-QUEM-FALA-2612: sem aspas nem travessão não há prova de diálogo, e o nome fica
const tagWire=wire(['A luggage tag reads "LIMA".','A suitcase opens.','Rain falls.'],[],{voiceovers:lines,wordsPerSecond:2.5})
const tagged=gemini('on',tagWire.model,tagWire.input).entrada.prompt
for(const casaExata of [false,true]){
 const prompt=stage(tagged,{casaExata,falas:['A tag reads LIMA.','A suitcase opens.','Rain falls.']})
 assert.match(prompt,/no invented lettering/)
 assert.match(prompt,/LIMA/)
}
console.log('PASS: new actions, guarded dialogue labels and exact writing')
