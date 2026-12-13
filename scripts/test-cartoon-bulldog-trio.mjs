import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const load = createOfflineLoader({ evaluationTimeoutMs: 20000, globals: { AbortSignal } })
const {withBulldogTrio: cast} = load('lib/kidsCartoon/bulldogTrio.ts')
const {aplicarOmni15Nota95_0812: finish} = load('lib/cinematic/omni15Nota95_0812.ts')
const story = 'Amora, Preta e Guilhermina brincam na lagoa.'
const wire = '3D cartoon.\n0-8 s (shot 1, hard cut): Ball.\n8-15 s (shot 2, hard cut): Reunion.'
for (const lead of ['amora','preta','guilhermina']) {
  const text = cast(wire,lead,story)
  assert.equal(cast(text,lead,story),text)
  for (const casaExata of [true,false]) {
    const result = finish(text,{casaExata, falas:[story,'A bola volta.']})
    for (const feature of ['pink dog wheelchair','white chest patch','grey mask around both eyes','Ball.','Reunion.']) assert.ok(result.includes(feature),feature)
  }
}
for (const other of ['Preta e Amora','Amora viu uma mala preta com Guilhermina','Amora e Preta com Guilherminas','AmoraX, Preta e Guilhermina']) assert.equal(cast(wire,'preta',other),wire)
assert.equal(cast(wire,'cora',story),wire)
assert.equal(cast(wire,'amora',story+' EXTRA_COMMAND').includes('EXTRA_COMMAND'),false)
const src = readFileSync('app/api/generate-video-cinematic/route.ts','utf8')
for (const target of ['entrada','simples0212.entrada']) assert.ok(src.includes('desenhoInfantil.ativo) '+target+'.prompt = withBulldogTrio('+target+'.prompt, desenhoInfantil.personagem.id, promptDoPedido, (e.timing?.voiceovers ?? []) as string[])'))
const intro = 'Preta chorou e Guilhermina consolou Amora.'
const end = 'Amora avistou a bolinha vermelha.'
const shots = cast(wire,'amora',intro+' '+end,[intro,end]).split('\n')
assert.match(shots[0],/Only THREE/)
assert.match(shots[1],/still hidden/)
assert.match(shots[2],/First reveal/)
for (const line of shots.slice(1)) assert.match(line,/Cast limit/)
assert.doesNotMatch(cast(wire,'amora',story+' Outra cachorra chegou.'),/Cast limit/)
for (const beats of [[intro],[intro+' Bola.',end],[intro,'Amora procura a bola.']]) assert.doesNotMatch(cast(wire,'amora',story,beats),/still hidden/)
const { trioWriter } = load('lib/kidsCartoon/bulldogTrio.ts')
const writer = trioWriter('amora',story)
assert.equal(trioWriter('amora','Preta olhou para Amora.'),null)
assert.ok(writer.valid(story))
assert.ok(writer.valid('Amora e Preta viram uma gata. Guilhermina latiu.'))
for (const bad of ['Amora Preta disse oi. Guilhermina ouviu.', 'Amora e Preta. Guilhermina, a gata cinza, achou o caminho.', 'Amora, Preta and Guilhermina the kitten', 'Amora e Guilhermina chegaram.']) assert.equal(writer.valid(bad),false)
console.log('OK — 3 leads, public/internal, 2 Omni paths, word boundaries and unrelated casts')
