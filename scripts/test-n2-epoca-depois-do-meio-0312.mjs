// KINEO-N2-EPOCA-DEPOIS-DO-MEIO-0312 [CEO 03/12, N2-a; MOTORES-NOTA-8-0312, acréscimo de 03/12 19:38] — guardião.
// Os 3 filmes de teste da casa (Gemini Omni, 15 s) foram ao motor com o texto curto "Film visual medium: photorealistic, ultra-detailed.
// photorealistic, ultra-detailed." — sem lugar e sem ação. Causa: aplicarEpocaVisual (chave EPOCA_VISUAL_2411 'internal') punha "Period setting: …"
// ANTES da trava do meio, e os cortes do texto do Kling 4 ancoram em ^Film visual medium:.
//  E1 · aplicarEpocaVisual mantém a trava do meio como a 1ª coisa do prompt, a época logo depois (antes da escala, se houver).
//  E2 · o roteiro do Mary Celeste ("stepping onto the deck of the ghostly ship Mary Celeste, shrouded in thick fog") sai no texto curto do Kling 4
//       (promptCurtoDoFilmeKling4, o real) COM e SEM a época, até 512 caracteres, e o meio não vira o plano inteiro.
//  E3 · o mesmo no corte da moldura (semMolduraParaKling4, o real): o lugar e a ação ficam.
//  E4 · prompt sem a trava do meio: a época segue na frente, como antes (byte a byte com a regra de sempre).
// Mutante: a época de volta na frente da trava.
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const MOD = 'lib/cinematic/epocaVisual2411.ts'
const lf = (s) => s.replace(/\r\n/g, '\n')
const carrega = (troca) => createOfflineLoader({ evaluationTimeoutMs: 120000, source: (r, text) => (troca && r === MOD ? troca(lf(text)) : text) })
const ACAO = 'A weathered sailor stepping onto the deck of the ghostly ship Mary Celeste, shrouded in thick fog, the empty helm creaking as the sails hang limp.'
const CENA = `Film visual medium: photorealistic, ultra-detailed. Wide shot. photorealistic, ultra-detailed. ${ACAO} 9:16 vertical framing, subject framed in the upper two-thirds with the lower third clear for captions, smooth camera motion, no watermark, no logo, no readable text, letters, numbers, labels or signage anywhere in the frame, same photorealistic look in every scene, one consistent color grade and lighting, same lens and film grain, mysterious, cinematic_dark, documentary, consistent color grade across all scenes, 9:16 vertical framing`
const TEM_LUGAR = (s) => /deck of the ghostly ship Mary Celeste/u.test(s) && /shrouded in thick fog/u.test(s)

function checagens(ld) {
  const f = [], ok = (c, m) => { if (!c) f.push(m) }
  const E = ld('@/' + MOD), Q = ld('@/lib/cinematic/filmQuality.ts'), K = ld('@/lib/cinematic/cenaKling4.ts'), S = ld('@/lib/cinematic/sceneStyle.ts')
  const estilo = S.deriveStyleAnchor('A sailor on the ghost ship Mary Celeste in 1872, photoreal documentary', undefined, 'photoreal')
  // E1
  const comEpoca = E.aplicarEpocaVisual(CENA, '1872')
  ok(comEpoca.startsWith('Film visual medium: photorealistic, ultra-detailed. ') && /^Film visual medium: [^.]+\. (?:Wide shot\. )?Period setting: 1872/u.test(comEpoca), `E1 a trava do meio não é a 1ª coisa: ${comEpoca.slice(0, 160)}`)
  ok(comEpoca.includes(ACAO.slice(0, 60)), 'E1 a ação sumiu do prompt da cena')
  // E2
  for (const [rotulo, p] of [['com a época', comEpoca], ['sem a época', CENA]]) {
    const curto = Q.promptCurtoDoFilmeKling4(p, estilo)
    ok(TEM_LUGAR(curto), `E2 ${rotulo}: o lugar e a ação não estão no texto curto: ${curto}`)
    ok(Array.from(curto).length <= 512, `E2 ${rotulo}: o texto curto passou de 512 (${Array.from(curto).length})`)
    ok(!/^Film visual medium: [^.]+\.\s*(?:photorealistic, ultra-detailed\.)?\s*$/u.test(curto.trim()), `E2 ${rotulo}: o texto curto ficou só com o meio`)
  }
  // E3
  for (const [rotulo, p] of [['com a época', comEpoca], ['sem a época', CENA]]) {
    const semMoldura = K.semMolduraParaKling4(p, estilo)
    ok(TEM_LUGAR(semMoldura) && semMoldura.startsWith('Film visual medium: '), `E3 ${rotulo}: o corte da moldura perdeu o lugar ou o meio: ${semMoldura.slice(0, 200)}`)
  }
  // E4
  const semMeio = E.aplicarEpocaVisual(`Wide shot. ${ACAO}`, '1872')
  ok(/^Wide shot\. Period setting: 1872/u.test(semMeio), `E4 sem a trava do meio a época não ficou na frente: ${semMeio.slice(0, 120)}`)
  return f
}
const base = checagens(carrega(null))
if (base.length) { console.error('FAIL\n' + base.join('\n')); process.exit(1) }
console.log('ok · E1-E4 passam na ponta')
let vivos = 0
for (const [nome, troca] of [
  ['a época de volta na frente da trava', (s) => s.replace("  return meio + escala + periodo + ' ' + resto", "  return escala + periodo + ' ' + meio + resto").replace("const movido = (meio + escala + periodo + ' ' + frase", "const movido = (escala + periodo + ' ' + meio + frase")],
]) {
  const src = lf(fs.readFileSync(MOD, 'utf8'))
  if (troca(src) === src) { console.error('MUTANTE NÃO APLICOU: ' + nome); vivos++; continue }
  if (!checagens(carrega(troca)).length) { console.error('MUTANTE VIVO: ' + nome); vivos++ } else console.log('morto · ' + nome)
}
if (vivos) { console.error(`FAIL · ${vivos} mutante(s) vivo(s)`); process.exit(1) }
console.log('PASS · 1 mutante morto')
process.exit(0)
