// KINEO-N2-EPOCA-DEPOIS-DO-MEIO-0312 · chave própria [CEO 03/12, N3-e; revisão Gemini do Pedido BA d28f26db6, ressalva 5] — guardião.
// O N2-a só podia ser desligado pela chave antiga EPOCA_VISUAL_2411, que desliga aplicarEpocaVisual inteira. Agora EPOCA_DEPOIS_DO_MEIO_0312.
//  K1 · ligada = byte a byte o N2-a no ar (git show d28f26db6), em 6 prompts (com e sem trava do meio, com folha, com teto, com ação movida).
//  K2 · desligada = byte a byte o de antes do N2-a (git show 510788226): a época na frente da trava, o resto de aplicarEpocaVisual igual.
//  K3 · desligada, a época ainda entra (não é a chave antiga): "Period setting: 1872" presente.
// Mutantes: a chave desligada (K1 cai); a trava do meio ignora a chave (K2 cai).
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const MOD = 'lib/cinematic/epocaVisual2411.ts'
const lf = (s) => s.replace(/\r\n/g, '\n')
const carrega = (troca) => createOfflineLoader({ evaluationTimeoutMs: 120000, source: (r, text) => (troca && r === MOD ? troca(lf(text)) : text) })
const deSha = (sha) => { const src = lf(execFileSync('git', ['show', `${sha}:${MOD}`], { encoding: 'utf8' })); return createOfflineLoader({ evaluationTimeoutMs: 120000, source: (r, t) => (r === MOD ? src : t) }) }
const ACAO = 'A weathered sailor stepping onto the deck of the ghostly ship Mary Celeste, shrouded in thick fog, the empty helm creaking as the sails hang limp.'
const CENA = `Film visual medium: photorealistic, ultra-detailed. Wide shot. photorealistic, ultra-detailed. ${ACAO} 9:16 vertical framing, no readable text, letters, numbers, labels or signage anywhere in the frame, same photorealistic look in every scene`
const CHAMADAS = [
  (E) => E.aplicarEpocaVisual(CENA, '1872'),
  (E) => E.aplicarEpocaVisual(`Wide shot. ${ACAO}`, '1872'),
  (E) => E.aplicarEpocaVisual(`Film visual medium: 3D Pixar animated film. Close-up. A knight in a suit of armour raises his sword in 1348.`, '1348'),
  (E) => E.aplicarEpocaVisual(CENA, '1872', true),
  (E) => E.aplicarEpocaVisual(CENA, '1872', false, undefined, 400),
  (E) => E.aplicarEpocaVisual(`Film visual medium: photorealistic, ultra-detailed. Medium shot. The street outside is busy with traffic and posters. ${ACAO} Rain falls on the window of the room. The lamps of the harbour flicker in the wind while the old sailors argue about the cargo.`, '1872', false, 'ghostly ship deck weathered sailor fog helm'),
]
const saidas = (ld) => { const E = ld('@/' + MOD); return CHAMADAS.map((c) => c(E)) }
const DESL = (s) => s.replace('export const EPOCA_DEPOIS_DO_MEIO_0312: boolean = true', 'export const EPOCA_DEPOIS_DO_MEIO_0312: boolean = false')
const noAr = saidas(deSha('d28f26db6')), antesDoN2a = saidas(deSha('510788226'))

function checagens(ligada, desligada) {
  const f = []
  ligada.forEach((s, i) => { if (s !== noAr[i]) f.push(`K1 ligada ≠ d28f26db6 no prompt ${i}: ${s.slice(0, 160)}`) })
  desligada.forEach((s, i) => { if (s !== antesDoN2a[i]) f.push(`K2 desligada ≠ 510788226 no prompt ${i}: ${s.slice(0, 160)}`) })
  if (!/Period setting: 1872/.test(desligada[0])) f.push('K3 desligada, a época sumiu (virou a chave antiga)')
  if (noAr[0] === antesDoN2a[0]) f.push('K1/K2 o prompt 0 deveria diferir entre o N2-a e o antes')
  return f
}
const base = checagens(saidas(carrega(null)), saidas(carrega(DESL)))
if (base.length) { console.error('FAIL\n' + base.join('\n')); process.exit(1) }
console.log('ok · K1 ligada = d28f26db6 · K2 desligada = 510788226 · K3 a época segue entrando (6 prompts)')
let vivos = 0
for (const [nome, troca] of [
  ['a chave desligada', DESL],
  ['a trava do meio ignora a chave', (s) => s.replace("const meio = EPOCA_DEPOIS_DO_MEIO_0312 ? /^Film visual medium: .+?\\.\\s+/u.exec(corpo)?.[0] ?? '' : ''", "const meio = /^Film visual medium: .+?\\.\\s+/u.exec(corpo)?.[0] ?? ''")],
]) {
  const src = lf(fs.readFileSync(MOD, 'utf8'))
  if (troca(src) === src) { console.error('MUTANTE NÃO APLICOU: ' + nome); vivos++; continue }
  const mut = (s) => troca(s)
  if (!checagens(saidas(carrega(mut)), saidas(carrega((s) => DESL(mut(s))))).length) { console.error('MUTANTE VIVO: ' + nome); vivos++ } else console.log('morto · ' + nome)
}
if (vivos) { console.error(`FAIL · ${vivos} mutante(s) vivo(s)`); process.exit(1) }
console.log('PASS · 2 mutantes mortos')
process.exit(0)
