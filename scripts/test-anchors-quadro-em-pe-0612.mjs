#!/usr/bin/env node
// Guardião offline de KINEO-ANCHORS-QUADRO-EM-PE-0612 (Item 4 da Missão 10x · 06/12).
// Executa o lib/hollywood/anchors.ts VIVO (sem projeção) e prova:
//  (1) OFF = origin/main 0982cde96 byte a byte;
//  (2) 0612-0559 (fachada CBF e cadinho de ouro): ZERO tokens "statue"/"sculpted" no FLUX, mantendo pessoas vestidas;
//  (3) estátua real (Cleópatra): mantém cobertura de estátua (quadril + tronco + peito feminino);
//  (4) 0512-1846 / 0512-1029: todo still de cena leva "camera upright, level horizontal horizon";
//  (5) folha de personagem (Character reference sheet) fica byte a byte intacta;
//  (6) 7/7 mutantes mortos.
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const MOD = 'lib/hollywood/anchors.ts'

let ok = 0, fail = 0
const falhas = []
const checa = (nome, cond) => {
  if (cond) { ok++; console.log('  ok  ' + nome) }
  else { fail++; falhas.push(nome); console.log('  ✗   ' + nome) }
}

class FalQueueSubmitError extends Error {}
const carrega = (mut) => createOfflineLoader({
  root: ROOT,
  source: (rel, text) => (rel.replace(/\\/g, '/') === MOD && mut ? mut(text) : text),
  mocks: {
    '@fal-ai/client': { fal: { config() {}, queue: { status: async () => ({ status: 'COMPLETED' }), result: async () => ({ data: { images: [{ url: 'https://fal.test/s.jpg' }] } }) } } },
    '@/lib/falQueue': { submitFalQueueOnce: async () => 'req-1', FalQueueSubmitError },
  },
})(MOD)

const ON = carrega()
const OFF = carrega((t) => t
  .replace('export const FIGURA_VESTIDA_SEM_ESTATUA_FANTASMA_0612: boolean = true', 'export const FIGURA_VESTIDA_SEM_ESTATUA_FANTASMA_0612: boolean = false')
  .replace('export const QUADRO_EM_PE_STILL_0612: boolean = true', 'export const QUADRO_EM_PE_STILL_0612: boolean = false'))
const BASE_SRC = execFileSync('git', ['-C', ROOT, 'show', 'origin/main:' + MOD], { encoding: 'utf8' })
const BASE = carrega(() => BASE_SRC)

const CBF = 'Exterior dusk shot of the 1983 Rio de Janeiro football confederation headquarters building.'
const CADINHO = 'Dark workshop furnace glowing orange as molten gold from a football trophy pours into a metal crucible.'
const MARY = 'Wide shot of the 1872 wooden sailing ship Mary Celeste drifting in Atlantic mist.'
const CLEOPATRA = 'A close-up of a beautifully crafted golden Cleopatra statue in an ancient Egyptian hall.'
const FOLHA = 'Character reference sheet, exactly one character, nobody else: Bolt, a small white dog.'

const still = (m, cena, aspect = '9:16') => m.cinematicSceneStillPrompt({ scenePrompt: cena, styleSuffix: '', aspect })

console.log('(A) OFF = origin/main byte a byte e reprodução do defeito')
checa('A1 OFF = origin/main 0982cde96 byte a byte em todos os casos', [CBF, CADINHO, MARY, CLEOPATRA, FOLHA].every((c) => still(OFF, c) === still(BASE, c)))
checa('A2 base/OFF injetava "statue or sculpted figure" até na fachada da CBF e no cadinho, sem câmera em pé', still(BASE, CBF).includes('statue or sculpted figure') && still(BASE, CADINHO).includes('statue or sculpted figure') && !still(BASE, MARY).includes('camera upright'))

console.log('(B) Conserto ON')
checa('B1 fachada da CBF e cadinho de ouro (0612-0559): ZERO "statue"/"sculpted" no prompt do FLUX, mantendo pessoas vestidas', !/\bstatue|sculpted\b/i.test(still(ON, CBF)) && !/\bstatue|sculpted\b/i.test(still(ON, CADINHO)) && still(ON, CBF).startsWith(ON.FIGURA_VESTIDA_PESSOA_0612 + ' '))
checa('B2 cena de estátua real (Cleópatra): mantém proteção de estátua cobrindo quadril E tronco + peito feminino', still(ON, CLEOPATRA).startsWith(ON.FIGURA_VESTIDA_ESTATUA_0612 + ' ') && still(ON, CLEOPATRA).includes('hips and torso covered'))
checa('B3 Mary Celeste (0512-1846) e demais cenas ganham "camera upright, level horizontal horizon" em 9:16 e 16:9', still(ON, MARY, '9:16').includes(ON.CAMERA_EM_PE_0612) && still(ON, MARY, '16:9').includes(ON.CAMERA_EM_PE_0612))
checa('B4 cláusula upright é POSITIVA (sem "no rotation"/"rotated"/"sideways" que o FLUX desenha)', !/\b(?:no|not|never|rotated|sideways|tilted)\b/i.test(ON.CAMERA_EM_PE_0612))
checa('B5 folha de personagem (Character reference sheet) fica byte a byte igual à base (sem prefixo nem upright extra)', still(ON, FOLHA) === still(BASE, FOLHA))

console.log('(M) Mutantes (7/7 devem morrer)')
const mutantes = [
  ['M1 desliga FIGURA_VESTIDA_SEM_ESTATUA_FANTASMA_0612', (t) => t.replace('FIGURA_VESTIDA_SEM_ESTATUA_FANTASMA_0612: boolean = true', 'FIGURA_VESTIDA_SEM_ESTATUA_FANTASMA_0612: boolean = false'), (m) => !/\bstatue|sculpted\b/i.test(still(m, CBF))],
  ['M2 desliga QUADRO_EM_PE_STILL_0612', (t) => t.replace('QUADRO_EM_PE_STILL_0612: boolean = true', 'QUADRO_EM_PE_STILL_0612: boolean = false'), (m) => still(m, MARY).includes(m.CAMERA_EM_PE_0612)],
  ['M3 remove statue da regex CENA_CITA_ESTATUA_0612_RE', (t) => t.replace('statues?|', ''), (m) => still(m, CLEOPATRA).startsWith(m.FIGURA_VESTIDA_ESTATUA_0612 + ' ')],
  ['M4 sempre usa FIGURA_VESTIDA_ESTATUA_0612 (ignora regex)', (t) => t.replace('CENA_CITA_ESTATUA_0612_RE.test(cena) ? FIGURA_VESTIDA_ESTATUA_0612 : FIGURA_VESTIDA_PESSOA_0612', 'FIGURA_VESTIDA_ESTATUA_0612'), (m) => !/\bstatue|sculpted\b/i.test(still(m, CBF))],
  ['M5 tira "and torso" da estátua', (t) => t.replace('hips and torso covered', 'hips covered'), (m) => still(m, CLEOPATRA).includes('hips and torso covered')],
  ['M6 tira guarda !ehFolha no upright (polui folha de personagem)', (t) => t.replace('if (QUADRO_EM_PE_STILL_0612 && !ehFolha', 'if (QUADRO_EM_PE_STILL_0612'), (m) => still(m, FOLHA) === still(BASE, FOLHA)],
  ['M7 pula ajustarStill0612 no retorno', (t) => t.replace('return ajustarStill0612(bruto, cena)', 'return bruto'), (m) => !/\bstatue|sculpted\b/i.test(still(m, CBF)) && still(m, MARY).includes(m.CAMERA_EM_PE_0612)],
]
const srcOrig = readFileSync(path.join(ROOT, MOD), 'utf8')
let mortos = 0
for (const [nome, fn, prova] of mutantes) {
  const mutado = fn(srcOrig)
  if (mutado === srcOrig) { fail++; falhas.push(nome + ' (não aplicou)'); continue }
  let vivo = false
  try { vivo = Boolean(prova(carrega(fn))) } catch { vivo = false }
  if (!vivo) { mortos++; ok++; console.log('  ok  ' + nome + ' (morto)') }
  else { fail++; falhas.push(nome + ' (VIVO!)'); console.log('  ✗   ' + nome + ' ficou VIVO') }
}

console.log(`\n${ok} ok · ${fail} falha(s) · ${mortos}/${mutantes.length} mutantes mortos`)
process.exit(fail === 0 ? 0 : 1)
