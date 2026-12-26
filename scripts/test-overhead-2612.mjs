#!/usr/bin/env node
// "A plane flies overhead" é o avião, não a câmera: a cena continua ganhando o seu eixo. "An overhead view" continua sendo pedido de câmera.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
process.chdir(join(dirname(fileURLToPath(import.meta.url)), '..'))
const MOD = 'lib/cinematic/cenaKling4.ts'
const COISA = ['A plane flies overhead as Ida crosses the bridge', 'Birds circling overhead while a man waits', 'A lamp swings overhead in the cabin', 'She reaches for the overhead bin', 'An overhead light flickers in the hall']
const CAMERA = ['An overhead view of the chessboard mid-game', 'Overhead, a woman opens a map on the table', 'Seen from overhead, a boat crosses the bay', 'The camera hangs overhead, looking down at the desk', 'A plane flies overhead, wide shot of the bridge']
const suite = (f) => { const K = createOfflineLoader({ source: (rel, t) => (f && rel === MOD ? f(t) : t) })(MOD)
  for (const t of COISA) assert.equal(K.planoQueACenaJaTem(t), null, t)
  for (const t of CAMERA) assert.ok(K.planoQueACenaJaTem(t), t) }
suite()
const muda = (a, b) => { assert.equal(fs.readFileSync(MOD, 'utf8').split(a).length, 2, 'alvo único: ' + a); return (t) => t.replace(a, () => b) }
const M = [muda('camera\\s+[a-z]+\\s+overhead|', ''), muda('(?:fl(?:y|ies|ying|ew)|', '(?:'), muda('(?!\\s+(?:lights?|lamps?|bulbs?|', '(?!\\s+(?:zz|'), muda('|swing(?:s|ing)?', '')]
for (const [i, m] of M.entries()) assert.throws(() => suite(m), undefined, 'contraprova passou: ' + i)
console.log(`ok: overhead (${COISA.length} de coisa, ${CAMERA.length} de câmera, ${M.length}/${M.length} contraprovas reprovadas)`)
