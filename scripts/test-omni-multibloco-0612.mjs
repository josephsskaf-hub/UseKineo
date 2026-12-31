#!/usr/bin/env node
// Guardião offline de KINEO-OMNI-MULTIBLOCO-0612 (Item 2 da Missão 10x · 06/12).
// Executa o código real transpilado de lib/cinematic/omniMultiBloco0612.ts sem rede, sem banco e sem gasto.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const MOD = 'lib/cinematic/omniMultiBloco0612.ts'
// A divisão do tempo em blocos é um arquivo puro, usado também pela tela (30/12). Um defeito plantado vale nos dois.
const CONTA = 'lib/cinematic/duracoesDosBlocos0612.ts'

let ok = 0, fail = 0
const falhas = []
const checa = (nome, cond) => {
  if (cond) { ok++; console.log('  ok  ' + nome) }
  else { fail++; falhas.push(nome); console.log('  ✗   ' + nome) }
}

const carrega = (mut) => createOfflineLoader({
  root: ROOT,
  source: (rel, text) => ([MOD, CONTA].includes(rel.replace(/\\/g, '/')) && mut ? mut(text) : text),
})(MOD)

const M = carrega()

const MARY_17S = {
  segundosAlvo: 17,
  aspecto: '9:16',
  estiloVisual: 'Photorealistic 19th-century maritime cinema, misty Atlantic dawn',
  narracaoCompleta: 'The ghost ship Mary Celeste was found drifting with no crew aboard. Its wooden deck stood empty with no signs of struggle. Inside the quiet cabin, the captain logbook lay open and dinner sat untouched on the table. Theories point to alcohol fumes sparking a panicked evacuation across the open ocean.',
  cenas: [
    { prompt: 'Wide shot of the 1872 wooden sailing brigantine Mary Celeste drifting through dense Atlantic fog at dawn.', voiceover: 'The ghost ship Mary Celeste was found drifting with no crew aboard.', seconds: 6, stillUrl: 'https://fal.test/mc1.jpg' },
    { prompt: 'Medium tracking shot across the empty weathered wooden deck of the 1872 sailing ship with slack ropes and empty davits.', voiceover: 'Its wooden deck stood empty with no signs of struggle. Inside the quiet cabin, the captain logbook lay open and dinner sat untouched on the table.', seconds: 6 },
    { prompt: 'Dim 1872 wooden cabin with brass compass, oil lamp, open logbook and untouched meal, faint alcohol vapor rising from the hold.', voiceover: 'Theories point to alcohol fumes sparking a panicked evacuation across the open ocean.', seconds: 5 },
  ],
}

const JULES_54S = {
  segundosAlvo: 54,
  aspecto: '9:16',
  estiloVisual: 'Photorealistic historical sports documentary, 1980s film grain',
  narracaoCompleta: 'Football most famous golden trophy vanished without a trace. Brazil won permanent possession of the Jules Rimet Cup in 1970. In December 1983 thieves broke into the confederation headquarters in Rio de Janeiro and stole it. Investigators suspect it was melted down into gold bars or sold to a secret collector. Police arrested suspects yet the trophy never reappeared. Years earlier in 1966 it had been stolen in England and rescued by a dog named Pickles.',
  referencias: [{ url: 'https://fal.test/pickles.jpg', tipo: 'animal', descricao: 'Pickles, a black and white mixed-breed dog' }],
  cenas: [
    { prompt: 'Packed 1970 stadium crowd cheering as a golden winged trophy rises under floodlights.', voiceover: 'Football most famous golden trophy vanished without a trace. Brazil won permanent possession of the Jules Rimet Cup in 1970.', seconds: 9 },
    { prompt: 'Dusk exterior of the 1983 Rio de Janeiro headquarters building with plain unmarked stone facade.', voiceover: 'In December 1983 thieves broke into the confederation headquarters in Rio de Janeiro and stole it.', seconds: 9 },
    { prompt: 'Dark workshop furnace glowing orange as molten gold pours into a small metal crucible.', voiceover: 'Investigators suspect it was melted down into gold bars or sold to a secret collector.', seconds: 9 },
    { prompt: '1980s detective desk with magnifying glass, blank manila folder and vintage rotary phone.', voiceover: 'Police arrested suspects yet the trophy never reappeared.', seconds: 9 },
    { prompt: '1966 rainy London suburban hedge where @Image1 sniffs a newspaper-wrapped golden trophy cup.', voiceover: 'Years earlier in 1966 it had been stolen in England and rescued by a dog named Pickles.', seconds: 9 },
    { prompt: 'Warm sunset over an empty football pitch as stadium lights flicker on.', voiceover: 'The mystery of the missing cup endures to this day.', seconds: 9 },
  ],
}

console.log('(A) Chave e porta (OFF = origin/main byte a byte)')
checa('A1 chave padrão nasce em internal (nunca abre cliente sozinha)', M.OMNI_MULTIBLOCO_0612 === 'internal')
checa('A2 off retorna null mesmo para conta da casa', M.montarBlocosOmni0612({ ...MARY_17S, modo: 'off', casaExata: true }) === null)
checa('A3 internal sem casaExata retorna null (cliente externo intacto)', M.montarBlocosOmni0612({ ...MARY_17S, modo: 'internal', casaExata: false }) === null)
checa('A4 internal com casaExata=true monta plano completo', M.montarBlocosOmni0612({ ...MARY_17S, modo: 'internal', casaExata: true }) !== null)
checa('A5 15 s (<= 15) e 61 s (> 60) ficam fora do multi-bloco (null)', M.duracoesDosBlocosOmni0612(15) === null && M.duracoesDosBlocosOmni0612(61) === null && M.duracoesDosBlocosOmni0612(NaN) === null)

console.log('(B) Particionamento exato por duração (17-60 s)')
checa('B1 17 s → [9, 8] (2 blocos exatos, sem pagar 30 s)', JSON.stringify(M.duracoesDosBlocosOmni0612(17)) === '[9,8]')
checa('B2 19 s → [10, 9] (2 blocos exatos)', JSON.stringify(M.duracoesDosBlocosOmni0612(19)) === '[10,9]')
checa('B3 30 s → [15, 15] (2 blocos de 15 s)', JSON.stringify(M.duracoesDosBlocosOmni0612(30)) === '[15,15]')
checa('B4 35 s → [12, 12, 11] (3 blocos equilibrados)', JSON.stringify(M.duracoesDosBlocosOmni0612(35)) === '[12,12,11]')
checa('B5 54 s → [14, 14, 13, 13] e 60 s → [15, 15, 15, 15]', JSON.stringify(M.duracoesDosBlocosOmni0612(54)) === '[14,14,13,13]' && JSON.stringify(M.duracoesDosBlocosOmni0612(60)) === '[15,15,15,15]')

console.log('(C) Montagem real: Mary Celeste 17 s (2 blocos) e Jules Rimet 54 s (4 blocos com folha animal)')
const p17 = M.montarBlocosOmni0612({ ...MARY_17S, modo: 'internal', casaExata: true })
checa('C1 Mary Celeste 17 s gera 2 blocos (9 s + 8 s) com costura de voz/legenda única e áudio nativo mudo', p17 && p17.blocos.length === 2 && p17.blocos[0].duration === 9 && p17.blocos[1].duration === 8 && p17.costura.vozUnica === true && p17.costura.legendaUnica === true && p17.costura.audioNativoDosClipes === 'muted')
checa('C2 Bloco 1 usa i2v com still inicial; Bloco 2 usa t2v com cabeçalho de continuidade da Parte 1 e contexto do plano anterior', p17.blocos[0].model === 'google/gemini-omni-flash/v1.2/image-to-video' && p17.blocos[0].input.image_url === 'https://fal.test/mc1.jpg' && p17.blocos[1].model === 'google/gemini-omni-flash/v1.2/text-to-video' && String(p17.blocos[1].input.prompt).includes('Part 2 of 2') && String(p17.blocos[1].input.prompt).includes('CONTINUING IMMEDIATELY AFTER:'))
checa('C3 Todas as 3 cenas entram nos blocos e timestamps de cada bloco fecham exatamente na duração do bloco', p17.blocos.flatMap((b) => b.cenasIndices).join(',') === '0,1,2' && p17.blocos.every((b) => b.planosCurtos[0].start === 0 && b.planosCurtos[b.planosCurtos.length - 1].end === b.duration))
checa('C4 100% das palavras da narração preservadas na junção dos blocos (zero corte de fala)', p17.blocos.map((b) => b.narracaoDoBloco).join(' ') === p17.costura.narracaoCompleta)
checa('C5 câmera em pé / horizonte nivelado entra em todos os blocos', p17.blocos.every((b) => String(b.input.prompt).includes('Camera upright, level horizontal horizon.')))

const p54 = M.montarBlocosOmni0612({ ...JULES_54S, modo: 'internal', casaExata: true })
checa('C6 Jules Rimet 54 s gera 4 blocos (14+14+13+13 s) todos em reference-to-video reutilizando a MESMA folha de Pickles', p54 && p54.blocos.length === 4 && p54.costura.reutilizaMesmaFolha === true && p54.blocos.every((b) => b.model === 'google/gemini-omni-flash/v1.2/reference-to-video' && b.input.image_urls[0] === 'https://fal.test/pickles.jpg'))
checa('C7 referência animal usa "the animal in the first reference image" (nunca "the person") e troca @Image1 por <IMAGE_REF_0>', p54.blocos.every((b) => String(b.input.prompt).includes('the animal in the first reference image') && !String(b.input.prompt).includes('the person in the first reference image')) && p54.blocos.some((b) => String(b.input.prompt).includes('<IMAGE_REF_0> sniffs')))

console.log('(D) Aspecto e custos')
const p169 = M.montarBlocosOmni0612({ ...MARY_17S, segundosAlvo: 30, aspecto: '16:9', modo: 'internal', casaExata: true })
checa('D1 16:9 aceito (schema Gemini v1.2); 1:1 recusado (null)', p169 !== null && p169.aspectRatio === '16:9' && p169.blocos.every((b) => b.input.aspect_ratio === '16:9' && String(b.input.prompt).includes('widescreen 16:9')) && M.montarBlocosOmni0612({ ...MARY_17S, aspecto: '1:1', modo: 'internal', casaExata: true }) === null)
const c18 = M.custoOmniMultiBloco0612(18), c30 = M.custoOmniMultiBloco0612(30), c60 = M.custoOmniMultiBloco0612(60)
checa('D2 custos exatos: 18 s = $1,4742 vídeo ($1,8192 total), 30 s = $2,457 vídeo (40 cr), 60 s = $4,914 vídeo (80 cr, margem Creator >= 40%)',
  c18.videoUsd === 1.4742 && c30.videoUsd === 2.457 && c30.creditosEscalaDono80 === 40 && c60.videoUsd === 4.914 && c60.creditosEscalaDono80 === 80 && c60.margemCreatorMensalPct >= 40)

console.log('(M) Mutantes (8/8 devem morrer)')
const mutantes = [
  ['M1 chave vira public', (t) => t.replace("OMNI_MULTIBLOCO_0612: ModoOmniMultiBloco0612 = 'internal'", "OMNI_MULTIBLOCO_0612: ModoOmniMultiBloco0612 = 'public'"), (m) => m.OMNI_MULTIBLOCO_0612 === 'internal'],
  ['M2 off deixa passar', (t) => t.replace("return modo === 'public' || (modo === 'internal' && casaExata === true)", 'return true'), (m) => m.montarBlocosOmni0612({ ...MARY_17S, modo: 'off', casaExata: true }) === null],
  ['M3 aceita 1:1 fora do schema', (t) => t.replace("args.aspecto === '16:9' ? '16:9' : null", "args.aspecto === '16:9' ? '16:9' : '9:16'"), (m) => m.montarBlocosOmni0612({ ...MARY_17S, aspecto: '1:1', modo: 'internal', casaExata: true }) === null],
  ['M4 cobra 15 s fixo por bloco (desperdício em 17 s)', (t) => t.replace('const base = Math.floor(total / blocos)', 'const base = 15'), (m) => JSON.stringify(m.duracoesDosBlocosOmni0612(17)) === '[9,8]'],
  ['M5 folha só no bloco 1', (t) => t.replace('const model = refsDoBloco.length > 0 ? GEMINI_OMNI_REF_MODEL_0212', 'const model = refsDoBloco.length > 0 && b === 0 ? GEMINI_OMNI_REF_MODEL_0212'), (m) => m.montarBlocosOmni0612({ ...JULES_54S, modo: 'internal', casaExata: true }).blocos.every((b) => b.model === 'google/gemini-omni-flash/v1.2/reference-to-video')],
  ['M6 bicho vira person na ref', (t) => t.replace("ref.tipo === 'animal' ? 'animal'", "ref.tipo === 'animal' ? 'person'"), (m) => m.montarBlocosOmni0612({ ...JULES_54S, modo: 'internal', casaExata: true }).blocos.every((b) => String(b.input.prompt).includes('the animal in the first reference image'))],
  ['M7 perde cabeçalho de continuidade da Parte 2', (t) => t.replace('CONTINUING IMMEDIATELY AFTER:', 'NEXT:'), (m) => String(m.montarBlocosOmni0612({ ...MARY_17S, modo: 'internal', casaExata: true }).blocos[1].input.prompt).includes('CONTINUING IMMEDIATELY AFTER:')],
  ['M8 perde trava upright', (t) => t.replaceAll('Camera upright, level horizontal horizon.', ''), (m) => m.montarBlocosOmni0612({ ...MARY_17S, modo: 'internal', casaExata: true }).blocos.every((b) => String(b.input.prompt).includes('Camera upright, level horizontal horizon.'))],
]
const srcOrig = [MOD, CONTA].map((f) => readFileSync(path.join(ROOT, f), 'utf8')).join('\n')
let mortos = 0
for (const [nome, fn, prova] of mutantes) {
  const mutado = fn(srcOrig)
  if (mutado === srcOrig) { fail++; falhas.push(nome + ' (não aplicou)'); console.log('  ✗   ' + nome + ' não aplicou'); continue }
  let vivo = false
  try { vivo = Boolean(prova(carrega(fn))) } catch { vivo = false }
  if (!vivo) { mortos++; ok++; console.log('  ok  ' + nome + ' (morto)') }
  else { fail++; falhas.push(nome + ' (VIVO!)'); console.log('  ✗   ' + nome + ' ficou VIVO') }
}

console.log(`\n${ok} ok · ${fail} falha(s) · ${mortos}/${mutantes.length} mutantes mortos`)
process.exit(fail === 0 ? 0 : 1)
