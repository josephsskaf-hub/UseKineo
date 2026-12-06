// KINEO-QUADRO-EM-PE-H3-0612 + KINEO-MARY-CELESTE-1872-0612 — guardião offline + mutantes (Missão 10x · 06/12).
// Prova executando o código real de lib/cinematic/quadroEmPeH30612.ts, lib/home/watchStarters.ts,
// lib/platformDecision.ts, lib/cinematic/elencoEpoca.ts e inspecionando os pontos de chamada em route.ts:
//   (A) chaves OFF = comportamento idêntico a origin/main 0982cde96 byte a byte;
//   (B) H3 Turbo t2v e i2v recebem "Camera upright, level horizontal horizon." uma vez só, sem afetar Kling/Veo/Omni;
//   (C) route.ts chama promptH3EmPe0612 nos 2 pontos de despacho (submitToFal + clássico) preservando buildFalInput;
//   (D) starters Mary Celeste (watchStarters + platformDecision) disparam epocaDaHistoria = 1872 / 19th-century;
//   (M) 7/7 mutantes morrem.
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

let ok = 0
const falhas = []
const checa = (n, c) => { if (c) { ok++; console.log('  ok  ' + n) } else { falhas.push(n); console.log('  FALHA ' + n) } }

const H3_FILE = 'lib/cinematic/quadroEmPeH30612.ts'
const WATCH_FILE = 'lib/home/watchStarters.ts'
const PLAT_FILE = 'lib/platformDecision.ts'
const EPOCA_FILE = 'lib/cinematic/elencoEpoca.ts'
const ROUTE_FILE = 'app/api/generate-video-cinematic/route.ts'

const carrega = (file, mut) => createOfflineLoader({ source: (rel, text) => (rel === file && mut ? mut(text) : text) })(file)

const H3 = carrega(H3_FILE)
const H3_OFF = carrega(H3_FILE, (t) => t.replace('export const QUADRO_EM_PE_H3_0612: boolean = true', 'export const QUADRO_EM_PE_H3_0612: boolean = false'))
const WATCH = carrega(WATCH_FILE)
const WATCH_OFF = carrega(WATCH_FILE, (t) => t.replace('export const MARY_CELESTE_EPOCA_1872_0612: boolean = true', 'export const MARY_CELESTE_EPOCA_1872_0612: boolean = false'))
const PLAT = carrega(PLAT_FILE)
const PLAT_OFF = carrega(PLAT_FILE, (t) => t.replace('export const MARY_CELESTE_EPOCA_1872_0612: boolean = true', 'export const MARY_CELESTE_EPOCA_1872_0612: boolean = false'))
const EPOCA = carrega(EPOCA_FILE)
const ROTA = fs.readFileSync(ROUTE_FILE, 'utf8').replace(/\r\n/g, '\n')

const H3_T2V = 'minimax/h3-max-turbo/text-to-video'
const H3_I2V = 'minimax/h3-max-turbo/image-to-video'
const P_DECK = 'A 19th-century wooden sailing ship drifts through Atlantic fog, deserted deck.'

// (A) Chaves OFF = origin/main 0982cde96 byte a byte
checa('A1 OFF: promptH3EmPe0612 devolve prompt original byte a byte no H3 T2V e I2V',
  H3_OFF.promptH3EmPe0612(H3_T2V, P_DECK) === P_DECK &&
  H3_OFF.promptH3EmPe0612(H3_I2V, P_DECK) === P_DECK)
checa('A2 OFF: watchStarters Mary Celeste igual à origin/main byte a byte (sem 1872)',
  WATCH_OFF.WATCH_PUBLIC_STARTERS['filme-mary-celeste'] === 'Create a narrated mystery short about the Mary Celeste found drifting with nobody aboard. Open on the ship at sea, then explore the empty deck and cabin. Present the disappearance as an unresolved mystery and separate evidence from theories.' &&
  EPOCA.epocaDaHistoria(WATCH_OFF.WATCH_PUBLIC_STARTERS['filme-mary-celeste']) === null)
checa('A3 OFF: platformDecision stories igual à origin/main byte a byte (sem 1872)',
  PLAT_OFF.decidePlatformRoute('reach', 'stories').prompt === 'Tell the fact-checked mystery of the Mary Celeste as a suspenseful vertical story. Open on the abandoned ship, reveal one clue at a time, and end with the strongest unresolved question.' &&
  EPOCA.epocaDaHistoria(PLAT_OFF.decidePlatformRoute('reach', 'stories').prompt) === null)

// (B) ON: H3 T2V & I2V recebem orientação positiva, sem duplicar e sem tocar outros motores
const outT2v = H3.promptH3EmPe0612(H3_T2V, P_DECK)
const outI2v = H3.promptH3EmPe0612(H3_I2V, P_DECK)
checa('B1 ON: H3 T2V e I2V prefixam Camera upright, level horizontal horizon.',
  outT2v === `${H3.PREFIXO_H3_EM_PE_0612} ${P_DECK}` && outI2v === `${H3.PREFIXO_H3_EM_PE_0612} ${P_DECK}`)
checa('B2 ON: não duplica prefixo quando prompt já traz orientação em pé',
  H3.promptH3EmPe0612(H3_I2V, outI2v) === outI2v &&
  H3.promptH3EmPe0612(H3_T2V, 'Wooden deck, camera upright, level horizontal horizon, fog.') === 'Wooden deck, camera upright, level horizontal horizon, fog.')
checa('B3 ON: outros motores (Kling, Veo, Gemini Omni) intactos byte a byte',
  H3.promptH3EmPe0612('fal-ai/kling-video/v2.5-turbo/pro/image-to-video', P_DECK) === P_DECK &&
  H3.promptH3EmPe0612('fal-ai/veo3.1/image-to-video', P_DECK) === P_DECK &&
  H3.promptH3EmPe0612('fal-ai/google/gemini-omni-video', P_DECK) === P_DECK)
checa('B4 ON: prompt vazio não inventa texto', H3.promptH3EmPe0612(H3_T2V, '') === '' && H3.promptH3EmPe0612(H3_I2V, '   ') === '   ')

// (C) Ligação real em app/api/generate-video-cinematic/route.ts
checa('C1 route.ts importa promptH3EmPe0612 e aplica nos dois despachos (submitToFal e clássico)',
  ROTA.includes("import { promptH3EmPe0612 } from '@/lib/cinematic/quadroEmPeH30612'") &&
  ROTA.includes("if (typeof input.prompt === 'string') input.prompt = promptH3EmPe0612(model, input.prompt)") &&
  ROTA.includes("if (typeof input.prompt === 'string') input.prompt = promptH3EmPe0612(m, input.prompt)"))

// (D) ON: Mary Celeste starters travam época 1872 / 19th-century
const epWatch = EPOCA.epocaDaHistoria(WATCH.WATCH_PUBLIC_STARTERS['filme-mary-celeste'])
const epPlat = EPOCA.epocaDaHistoria(PLAT.decidePlatformRoute('reach', 'stories').prompt)
checa('D1 ON: watchStarters Mary Celeste fixa 1872 / 19th-century e navio de madeira',
  epWatch?.ano === 1872 && epWatch?.rotulo === '19th-century' && /19th-century wooden sailing ship/i.test(WATCH.WATCH_PUBLIC_STARTERS['filme-mary-celeste']))
checa('D2 ON: platformDecision stories Mary Celeste fixa 1872 / 19th-century e navio de madeira',
  epPlat?.ano === 1872 && epPlat?.rotulo === '19th-century' && /19th-century wooden sailing ship/i.test(PLAT.decidePlatformRoute('reach', 'stories').prompt))

// (M) Mutantes — todos devem morrer
let mortos = 0
const mutantes = [
  ['M1 chave H3 desligada', H3_FILE, (t) => t.replace('export const QUADRO_EM_PE_H3_0612: boolean = true', 'export const QUADRO_EM_PE_H3_0612: boolean = false'),
    (M) => !M.promptH3EmPe0612(H3_I2V, P_DECK).startsWith(M.PREFIXO_H3_EM_PE_0612)],
  ['M2 H3 T2V removido do conjunto', H3_FILE, (t) => t.replace("  'minimax/h3-max-turbo/text-to-video',\n", ''),
    (M) => M.promptH3EmPe0612(H3_T2V, P_DECK) === P_DECK],
  ['M3 H3 I2V removido do conjunto', H3_FILE, (t) => t.replace("  'minimax/h3-max-turbo/image-to-video',\n", ''),
    (M) => M.promptH3EmPe0612(H3_I2V, P_DECK) === P_DECK],
  ['M4 aplica também em Kling/outros motores', H3_FILE, (t) => t.replace('if (!H3_TURBO_MODELOS_0612.has(model)) return prompt', 'if (false) return prompt'),
    (M) => M.promptH3EmPe0612('fal-ai/kling-video/v2.5-turbo/pro/image-to-video', P_DECK) !== P_DECK],
  ['M5 duplica prefixo em prompt já em pé', H3_FILE, (t) => t.replace('if (JA_TEM_HORIZONTE_EM_PE_0612.test(limpo)) return prompt', 'if (false) return prompt'),
    (M) => M.promptH3EmPe0612(H3_I2V, `${M.PREFIXO_H3_EM_PE_0612} ${P_DECK}`).split(M.PREFIXO_H3_EM_PE_0612).length > 2],
  ['M6 chave Mary Celeste desligada em watchStarters', WATCH_FILE, (t) => t.replace('export const MARY_CELESTE_EPOCA_1872_0612: boolean = true', 'export const MARY_CELESTE_EPOCA_1872_0612: boolean = false'),
    (M) => EPOCA.epocaDaHistoria(M.WATCH_PUBLIC_STARTERS['filme-mary-celeste']) === null],
  ['M7 chave Mary Celeste desligada em platformDecision', PLAT_FILE, (t) => t.replace('export const MARY_CELESTE_EPOCA_1872_0612: boolean = true', 'export const MARY_CELESTE_EPOCA_1872_0612: boolean = false'),
    (M) => EPOCA.epocaDaHistoria(M.decidePlatformRoute('reach', 'stories').prompt) === null],
]
for (const [nome, file, mut, check] of mutantes) {
  const M = carrega(file, mut)
  const morreu = check(M)
  if (morreu) mortos++
  checa(`mutante morto: ${nome}`, morreu)
}

console.log(`\nResumo quadro-em-pe-h3-0612: ${ok} ok · ${falhas.length} falha(s) · ${mortos}/${mutantes.length} mutantes mortos`)
if (falhas.length) { console.error('Falhas:', falhas); process.exit(1) }
