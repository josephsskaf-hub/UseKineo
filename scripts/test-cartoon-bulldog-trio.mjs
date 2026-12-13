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
for (const target of ['entrada','simples0212.entrada']) assert.ok(src.includes('desenhoInfantil.ativo) '+target+'.prompt = withBulldogTrio('+target+'.prompt, desenhoInfantil.personagem.id, promptDoPedido)'))
console.log('OK — 3 leads, public/internal, 2 Omni paths, word boundaries and unrelated casts')
