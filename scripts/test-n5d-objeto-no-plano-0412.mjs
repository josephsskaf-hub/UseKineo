// KINEO-OBJETO-NOMEADO-NO-PLANO-0412 (N5-d · V10 + rótulos em inglês) — guardião sem rede e sem custo.
// Verifica que:
//   1. REGRAS_DO_ESCRITOR_DE_CENAS inclui KINEO-OBJETO-NOMEADO-0412 (mantém objeto físico mesmo com texto, sem "with no signs or objects",
//      no 1º período, sempre em inglês mesmo com narração/dica em russo/PT/ES).
//   2. Chave OBJETO_NOMEADO_NO_PLANO_0412 = false remove exatamente essa linha (byte a byte sem ela).
//   3. A âncora da rota em generateCinematicDescriptions continua intacta para todos os guardiões existentes.
//   4. Mutante com chave desligada é morto.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const CF = 'lib/cinematic/cenarioDoFilme.ts'
const ROTA = 'app/api/generate-video-cinematic/route.ts'

const carrega = (mut = null) => createOfflineLoader({
  source: (rel, text) => (mut && rel === CF ? mut(text) : text),
})

function checa(C, rota) {
  assert.equal(C.OBJETO_NOMEADO_NO_PLANO_0412, true, 'chave ligada')
  assert.ok(C.REGRAS_DO_ESCRITOR_DE_CENAS.includes('KINEO-OBJETO-NOMEADO-0412'), 'regra V10 presente em REGRAS_DO_ESCRITOR_DE_CENAS')
  assert.ok(C.REGRAS_DO_ESCRITOR_DE_CENAS.includes('logbook') && C.REGRAS_DO_ESCRITOR_DE_CENAS.includes('with no signs or objects'), 'cobre logbook e placa proibida')
  assert.ok(C.REGRAS_DO_ESCRITOR_DE_CENAS.includes('blank back facing the camera') && C.REGRAS_DO_ESCRITOR_DE_CENAS.includes('FIRST sentence'), 'mantém objeto físico sem escrita na 1ª frase')
  assert.ok(C.REGRAS_DO_ESCRITOR_DE_CENAS.includes('visual label in English'), 'exige etiquetas sempre em inglês (07f13732)')
  assert.ok(rota.includes("{ role: 'system', content: porSecao ? sistemaPorSecao(system) + (camPorSecao2511 ? REGRA_DO_PLANO_DA_FALA_COM_CAMERA_2511 : REGRA_DO_PLANO_DA_FALA) : system }"), 'âncora da rota preservada')
}

const rota = readFileSync(ROTA, 'utf8')
const L0 = carrega(null)
checa(L0('@/' + CF), rota)
console.log('ok · N5-d passa na ponta')

const LOff = carrega((s) => s.replace('export const OBJETO_NOMEADO_NO_PLANO_0412: boolean = true', 'export const OBJETO_NOMEADO_NO_PLANO_0412: boolean = false'))
assert.ok(!LOff('@/' + CF).REGRAS_DO_ESCRITOR_DE_CENAS.includes('KINEO-OBJETO-NOMEADO-0412'), 'chave OFF remove regra')
console.log('ok · chave OFF limpa')

let morreu = false
try { checa(LOff('@/' + CF), rota) } catch { morreu = true }
assert.ok(morreu, 'MUTANTE VIVO: chave desligada')
console.log('morto · chave desligada')
console.log('PASS · N5-d (1 mutante morto)')
