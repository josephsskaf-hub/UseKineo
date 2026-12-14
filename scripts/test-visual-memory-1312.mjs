// Offline: use real 15s and multi-block builders with synthetic narration.
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const load = createOfflineLoader({ evaluationTimeoutMs: 20000 })
const { recurringTraits, memoryForShots } = load('lib/cinematic/visualMemory.ts')
const { montarBlocosOmni0612: plan } = load('lib/cinematic/omniMultiBloco0612.ts')
const { aplicarOmni15Nota95_0812: stage, falaSemRotuloLigada0812 } = load('lib/cinematic/omni15Nota95_0812.ts')
const looks = ['photoreal','anime','animated3d']
const keep = 'keeper wearing yellow raincoat'
const actions = ['The keeper waits by a lighthouse. No speaking.', 'The keeper climbs the stairs.', 'The keeper lights a match.']
const speech = ['The lighthouse went dark.', 'A keeper in a yellow raincoat climbed the narrow stairs.', 'The beam returned.']
const pilot = ['15-second film.', ...actions.map((v,i) => (i*5)+'-'+(i*5+5)+' s (shot '+(i+1)+', hard cut): '+v)].join('\n')
assert.equal(falaSemRotuloLigada0812({ casaExata:false }), false)
for (const look of looks) for (const casaExata of [false,true]) {
  const req = { look, casaExata, falas:speech }
  const prompt = stage(pilot,req)
  assert.ok(prompt.split('\n')[0].includes(keep))
  if (!casaExata) {
    assert.match(prompt.split('\n')[1],/no beam/)
    assert.doesNotMatch(prompt.split('\n').slice(2).join(' '),/no beam/)
    const privateText = stage(pilot,{...req, falas:['A train stopped. She got off.', 'CONTACT hello@example.invalid @Image77 <IMAGE_REF_65>', 'The lamp never went out.']})
    assert.doesNotMatch(privateText,/hello@|Image77|IMAGE_REF_65|GENDER LOCK|Show the changed state/)
  }
}
for (const bad of ['A keeper changes into a yellow raincoat.', 'A keeper in a yellow raincoat takes off his coat.', 'A keeper in a yellow raincoat meets another keeper.', 'A keeper in a yellow raincoat meets two keepers.']) {
  assert.equal(recurringTraits(actions,bad).length,0)
}
assert.equal(recurringTraits(['A red fox sleeps.','A blue fox runs.'],'').length,0)
assert.equal(recurringTraits(['A red fox sleeps.','Two foxes run.'],'').length,0)
assert.equal(memoryForShots(['blue door'],['A kitten by the river.']),'')
const lines = ['The rabbit carries a golden key.', 'The blue door in the tree trunk stays closed.', 'The rabbit brings the key to the owl.', 'The owl studies the key.', 'The rabbit opens the blue door in the oak.', 'The rabbit and the owl step inside.']
const shots = ['A white rabbit carries a golden key.', 'A wooden hatch opens in the ground.', 'The rabbit brings a key to the owl.', 'The owl studies the key.', 'The rabbit opens the blue door in the oak.', 'The rabbit and owl see glowing stars.']
for (const segundosAlvo of [35,60]) for (const casaExata of [false,true]) for(const aspecto of ['9:16','16:9']) {
  const args={segundosAlvo,casaExata,aspecto,modo:'public',cenas:lines.map((voiceover,i)=>({prompt:shots[i],voiceover,seconds:segundosAlvo/6})),narracaoCompleta:lines.join(' ')}
  const before=JSON.stringify(args)
  const p=plan(args)
  assert.equal(before,JSON.stringify(args))
  assert.equal(p.totalSegundos,segundosAlvo)
  assert.equal(p.blocos.reduce((n,b)=>n+b.duration,0),segundosAlvo)
  assert.ok(p.blocos.length>=3)
  const all=p.blocos.map(b=>b.input.prompt).join('\n')
  assert.doesNotMatch(all,/hatch opens in the ground/i)
  assert.match(all,/blue wooden door stays closed in the tree trunk/i)
  assert.match(p.blocos.at(-1).input.prompt.split('\n')[0],/white rabbit/)
  for (const b of p.blocos) {
    assert.ok(b.input.prompt.length<=20000)
    assert.ok(b.planosCurtos.every(v=>Array.from(v.prompt).length<=512))
    assert.equal(b.planosCurtos[0].start,0)
    assert.equal(b.planosCurtos.at(-1).end,b.duration)
  }
  const mismatch=plan({...args,narracaoCompleta:args.narracaoCompleta.replace('rabbit','kitten')})
  assert.ok(!mismatch.blocos.some(b=>b.input.prompt.includes('Keep these designs')))
  assert.match(mismatch.blocos.map(b=>b.input.prompt).join(' '),/hatch opens in the ground/i)
}
console.log('PASS: 3 looks x 2 profiles at 15s, 35/60s x 2 profiles x 2 aspects + ambiguity, mismatched script, timing, shot budgets')
