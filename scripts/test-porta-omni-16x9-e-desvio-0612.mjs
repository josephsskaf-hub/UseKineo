// KINEO-OMNI-16X9-PORTA-0612 — guardião offline + mutantes (Item 7a · Missão 10x · 06/12).
// Prova executando o código real de lib/cinematic/portaOmni16x9_0612.ts:
//   (A) chaves OFF ou !casaExata = origin/main byte a byte (16:9 -> null; fala > 15,5 s -> caminho_atual);
//   (B) 16:9 15 s monta payloads válidos Omni v1.2 (ref com image_urls, i2v com image_url, t2v) + upright; 1:1/4:5 seguem null;
//   (C) estouro de fala 15,8 s / 17 s / 19 s / 24 s redireciona para omni_multibloco com margem 0,16 s/bloco; <= 15,5 s segue caminho_atual;
//   (M) 8/8 mutantes morrem.
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

let ok = 0
const falhas = []
const checa = (n, c) => { if (c) { ok++; console.log('  ok  ' + n) } else { falhas.push(n); console.log('  FALHA ' + n) } }

const MOD = 'lib/cinematic/portaOmni16x9_0612.ts'
const carrega = (mut) => createOfflineLoader({ source: (rel, text) => (rel === MOD && mut ? mut(text) : text) })(MOD)

const M = carrega()
const TIROS_15 = [
  { prompt: 'Wide shot of the 1872 wooden sailing ship Mary Celeste drifting in dense Atlantic fog.', duration: 5 },
  { prompt: 'Medium tracking shot across the empty weathered wooden deck with slack ropes.', duration: 5 },
  { prompt: 'Dim wooden cabin with open logbook, brass compass and untouched meal on the table.', duration: 5 },
]

// (A) Chave OFF / !casaExata = origin/main byte a byte
checa('A1 chave 16:9 nasce em internal (nunca abre cliente sozinha)', M.OMNI_16X9_PORTA15S_0612 === 'internal')
checa('A2 OFF: 16:9 devolve null mesmo para casa; 9:16 segue aceito',
  M.aspectoSuportadoNoOmni0612('16:9', 'off', true) === null &&
  M.aspectoSuportadoNoOmni0612('9:16', 'off', false) === '9:16' &&
  M.montarPedidoOmni15s16x9_0612({ modo: 'off', casaExata: true, aspecto: '16:9', tiros: TIROS_15 }) === null)
checa('A3 internal sem casaExata: 16:9 e desvio de fala devolvem null / caminho_atual',
  M.aspectoSuportadoNoOmni0612('16:9', 'internal', false) === null &&
  M.redirecionarFalaLongaParaMultiBloco0612({ modo: 'internal', casaExata: false, segundosFala: 17.0, aspecto: '9:16' }).acao === 'caminho_atual')
checa('A4 OFF no desvio de fala: 17 s volta para caminho_atual',
  M.redirecionarFalaLongaParaMultiBloco0612({ modo: 'off', casaExata: true, segundosFala: 17.0, aspecto: '9:16' }).acao === 'caminho_atual')

// (B) ON (internal + casaExata): 16:9 15 s (ref, i2v, t2v) + bloqueio de 1:1 e 4:5
const pRef = M.montarPedidoOmni15s16x9_0612({
  casaExata: true, aspecto: '16:9', tiros: TIROS_15,
  referencias: [{ url: 'https://fal.test/pickles.jpg', tipo: 'animal', nome: 'Pickles' }],
})
const pI2v = M.montarPedidoOmni15s16x9_0612({ casaExata: true, aspecto: '16:9', tiros: TIROS_15, stillInicialUrl: 'https://fal.test/mc1.jpg' })
const pT2v = M.montarPedidoOmni15s16x9_0612({ casaExata: true, aspecto: '16:9', tiros: TIROS_15 })
checa('B1 16:9 ref usa endpoint reference-to-video, image_urls, animal (nunca person) e upright',
  pRef !== null && pRef.model === 'google/gemini-omni-flash/v1.2/reference-to-video' &&
  pRef.entrada.aspect_ratio === '16:9' && pRef.entrada.duration === 15 && pRef.entrada.resolution === '720p' &&
  pRef.entrada.image_urls[0] === 'https://fal.test/pickles.jpg' &&
  pRef.entrada.prompt.includes('widescreen 16:9') && pRef.entrada.prompt.includes('Camera upright, level horizontal horizon.') &&
  pRef.entrada.prompt.includes('the animal in the first reference image (Pickles)'))
checa('B2 16:9 i2v usa image-to-video com image_url; t2v usa text-to-video',
  pI2v?.model === 'google/gemini-omni-flash/v1.2/image-to-video' && pI2v?.entrada.image_url === 'https://fal.test/mc1.jpg' &&
  pT2v?.model === 'google/gemini-omni-flash/v1.2/text-to-video' && !('image_url' in pT2v.entrada))
checa('B3 1:1 e 4:5 continuam bloqueados (null) mesmo com chave ligada',
  M.aspectoSuportadoNoOmni0612('1:1', 'public', true) === null &&
  M.aspectoSuportadoNoOmni0612('4:5', 'public', true) === null)

// (C) Desvio de fala longa (15,6–30 s) para Omni 2 blocos (evita cair no H3)
const d15 = M.redirecionarFalaLongaParaMultiBloco0612({ casaExata: true, segundosFala: 15.2, aspecto: '9:16' })
const d158 = M.redirecionarFalaLongaParaMultiBloco0612({ casaExata: true, segundosFala: 15.8, aspecto: '9:16' })
const d17 = M.redirecionarFalaLongaParaMultiBloco0612({ casaExata: true, segundosFala: 17.0, aspecto: '9:16' })
const d19 = M.redirecionarFalaLongaParaMultiBloco0612({ casaExata: true, segundosFala: 19.0, aspecto: '16:9' })
const d31 = M.redirecionarFalaLongaParaMultiBloco0612({ casaExata: true, segundosFala: 31.0, aspecto: '9:16' })
checa('C1 <= 15,5 s e > 30 s ficam no caminho_atual (não invadem bloco único 15 s nem 35/60 s)',
  d15.acao === 'caminho_atual' && d31.acao === 'caminho_atual')
checa('C2 15,8 s (arredondaria 16 s no H3) → omni_multibloco 17 s [9,8]',
  d158.acao === 'omni_multibloco' && d158.segundosAlvo === 17 && JSON.stringify(d158.blocos) === '[9,8]')
checa('C3 17,0 s (0512-1846) → [9,9] e 19,0 s 16:9 (0512-1029) → [10,10] com margem 0,16 s/bloco',
  d17.acao === 'omni_multibloco' && JSON.stringify(d17.blocos) === '[9,9]' &&
  d19.acao === 'omni_multibloco' && JSON.stringify(d19.blocos) === '[10,10]' && d19.aspecto === '16:9')
checa('C4 1:1 com fala 17 s fica no caminho_atual (fora do schema Omni)',
  M.redirecionarFalaLongaParaMultiBloco0612({ casaExata: true, segundosFala: 17.0, aspecto: '1:1' }).acao === 'caminho_atual')

// (M) Mutantes — 8/8 devem morrer
let mortos = 0
const mutantes = [
  ['M1 chave 16:9 vira public', (t) => t.replace("OMNI_16X9_PORTA15S_0612: ModoOmni16x9_0612 = 'internal'", "OMNI_16X9_PORTA15S_0612: ModoOmni16x9_0612 = 'public'"),
    (X) => X.OMNI_16X9_PORTA15S_0612 !== 'internal'],
  ['M2 16:9 vaza quando modo=off', (t) => t.replace("if (aspecto === '16:9' && omni16x9Ligado0612(modo, casaExata)) return '16:9'", "if (aspecto === '16:9') return '16:9'"),
    (X) => X.aspectoSuportadoNoOmni0612('16:9', 'off', true) !== null],
  ['M3 aceita 1:1 no aspectoSuportadoNoOmni0612', (t) => t.replace("return null\n}", "return '9:16'\n}"),
    (X) => X.aspectoSuportadoNoOmni0612('1:1', 'public', true) !== null],
  ['M4 bicho vira person na ref 16:9', (t) => t.replace("r.tipo === 'animal' ? 'animal'", "r.tipo === 'animal' ? 'person'"),
    (X) => !X.montarPedidoOmni15s16x9_0612({ casaExata: true, aspecto: '16:9', tiros: TIROS_15, referencias: [{ url: 'https://fal.test/p.jpg', tipo: 'animal', nome: 'Pickles' }] }).entrada.prompt.includes('the animal')],
  ['M5 perde trava upright em 16:9', (t) => t.replace(' Camera upright, level horizontal horizon.', ''),
    (X) => !X.montarPedidoOmni15s16x9_0612({ casaExata: true, aspecto: '16:9', tiros: TIROS_15 }).entrada.prompt.includes('Camera upright')],
  ['M6 desvio de fala ignora modo=off', (t) => t.replace('if (!omniMultiBlocoLigado(modo, args.casaExata)) return { acao: \'caminho_atual\' }', 'if (false) return { acao: \'caminho_atual\' }'),
    (X) => X.redirecionarFalaLongaParaMultiBloco0612({ modo: 'off', casaExata: true, segundosFala: 17.0, aspecto: '9:16' }).acao !== 'caminho_atual'],
  ['M7 desvio de fala invade <= 15,5 s', (t) => t.replace('s <= TETO_BLOCO_UNICO_OMNI_S', 's <= 10'),
    (X) => X.redirecionarFalaLongaParaMultiBloco0612({ casaExata: true, segundosFala: 15.2, aspecto: '9:16' }).acao !== 'caminho_atual'],
  ['M8 desvio de fala remove margem de 0,16 s/bloco', (t) => t.replace('const segundosAlvo = segundosComMargemCompose0612(s)', 'const segundosAlvo = Math.ceil(s)'),
    (X) => JSON.stringify(X.redirecionarFalaLongaParaMultiBloco0612({ casaExata: true, segundosFala: 17.0, aspecto: '9:16' }).blocos) !== '[9,9]'],
]
for (const [nome, mut, check] of mutantes) {
  const X = carrega(mut)
  const morreu = check(X)
  if (morreu) mortos++
  checa(`mutante morto: ${nome}`, morreu)
}

console.log(`\nResumo porta-omni-16x9-e-desvio-0612: ${ok} ok · ${falhas.length} falha(s) · ${mortos}/${mutantes.length} mutantes mortos`)
if (falhas.length) { console.error('Falhas:', falhas); process.exit(1) }
