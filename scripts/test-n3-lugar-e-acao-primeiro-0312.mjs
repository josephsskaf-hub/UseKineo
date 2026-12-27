// KINEO-N3-LUGAR-E-ACAO-PRIMEIRO-0312 [CEO 03/12, N3-f; docs/semana-3/ENSAIO-N2-PRODUCAO-0312.md] — guardião (Node, sem rede, sem render).
// O ensaio do N2 em produção (d28f26db6, dry-run 04/12 02:25 UTC, geração 177b6e64) mandou ao Kling 4 a cena 1 sem "steps onto the weathered deck
// of the Mary Celeste" e a cena 3 só com "final moment of the story…". Trava:
//  L1 a main reproduz o defeito byte a byte (as cenas 1 e 2 são as que foram ao ar; a 1 e a 3 perdem verbo e lugar).
//  L2 este roteiro exato: cada cena tem o verbo e o lugar da sua frase do roteiro, ≤ 512, cauda "Mouth closed, no speaking.", sem "her., no".
//  L3 um roteiro de cliente sem ano (enfermeira; papel sem época, último plano com a frase genérica): o mesmo, e a roupa do papel não some.
//  L4 o que já guardava verbo e lugar fica byte a byte o de antes (a pessoa do 657ad797 com as tranças e a blusa; ação curta; sem ficha).
//  L5 chave desligada = byte a byte o N3-a (7c3d43aec).
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const MAIN = 'd28f26db6', N3A = 'a99973b228038df70dfe8d63436033de768b9dff' // cinco blobs idênticos aos de 7c3d43aec na história de main
const FQ = 'lib/cinematic/filmQuality.ts'
const lf = (s) => s.replace(/\r\n/g, '\n')
const E = JSON.parse(fs.readFileSync('scripts/test-support/ensaio-n2-mary-celeste-0312.json', 'utf8'))
const doCommit = (sha, arqs) => Object.fromEntries(arqs.map((a) => [a, execFileSync('git', ['show', `${sha}:${a}`], { encoding: 'utf8' })]))
const carrega = (troca) => createOfflineLoader({ evaluationTimeoutMs: 120000, source: (r, t) => (troca ? troca(r, t) : t) })

const CAUDA = '9:16 vertical framing, subject framed in the upper two-thirds with the lower third clear for captions, smooth camera motion, no watermark, no logo, no readable text, letters, numbers, labels or signage anywhere in the frame, same photorealistic look in every scene, one consistent color grade and lighting, same lens and film grain, characters act naturally within the scene without addressing the viewer, 9:16 vertical framing.'
const FICHA_ENF = 'The same main character appears in this scene, consistent design: Clara Diaz, Nurse, exactly as the author wrote; dressed for the role: a nurse\'s scrubs, light blue short-sleeved top and matching trousers with a lanyard badge and a stethoscope around the neck; a real person filmed in photorealistic live action, natural skin texture and real fabric clothing.'
const CLIENTE = [
  `Film visual medium: photorealistic, ultra-detailed. Opening shot: show the described subject and action immediately in the first frame, clearly readable; no unrelated establishing landscape or slow fade-in. photorealistic, ultra-detailed. Nurse Clara Diaz, dressed in crisp hospital scrubs, rushes down the crowded hospital corridor, pushing a stretcher past the waiting patients. ${FICHA_ENF} ${CAUDA}`,
  `Film visual medium: photorealistic, ultra-detailed. final moment of the story, a different place and angle from the opening shot, showing how it ends, photorealistic, ultra-detailed. Nurse Clara Diaz sits on the hospital rooftop at dawn, holding a paper cup of coffee, smiling tiredly at the rising sun. ${FICHA_ENF} ${CAUDA}`,
]
// o que tem de sobreviver em cada cena: [verbo + lugar da frase do roteiro]
const ENSAIO_TEM = [[/steps onto the weathered deck of the Mary Celeste/], [/crawls across the wet planks/], [/kneels on the deck/, /lantern/]]
const CLIENTE_TEM = [[/rushes down the crowded hospital corridor/], [/sits on the hospital rooftop at dawn/]]
// a 1ª frase da ação vai inteira (corte por frase, nunca no meio)
const ENSAIO_FRASE = ['Captain Elena Ward steps onto the weathered deck of the Mary Celeste, fog swirling around her', "slowly crawls across the wet planks of the ship's deck", 'Captain Elena Ward kneels on the deck, her hand grasping a cold brass lantern, its surface glistening with moisture']
const ALEX = 'The same main character appears in this scene, consistent design: Alex Carter, exactly as the author wrote; appearance anchors: 25-35, short brown, clean-shaven, light skin; a real person filmed in photorealistic live action, natural skin texture and real fabric clothing.'
// já guardavam verbo e lugar: nada muda
const COMUNS = [
  `Film visual medium: photorealistic, ultra-detailed. A close-up of a woman's hand holding a smartphone in a café, her fingers poised above the screen. The same main character appears in this scene, consistent design: a beautiful 26-year-old South African woman, with warm brown skin, expressive dark brown eyes and long neat black braids, wearing a cream blouse and elegant black trousers. ${CAUDA}`,
  `Film visual medium: photorealistic, ultra-detailed. Wide shot. Marcus Reed reads a newspaper on a park bench. The same main character appears in this scene, consistent design: Marcus Reed, a bearded man; appearance anchors: 40-50, dark, full dark beard, tan; a real person filmed in photorealistic live action. ${CAUDA}`,
  `Film visual medium: photorealistic, ultra-detailed. Wide shot. A woman walks her dog along a quiet beach at sunset, waves rolling in. ${CAUDA}`,
  // ação longa cuja 1ª oração já cabia no corte de antes: não muda (a ficha não encurta à toa)
  `Film visual medium: photorealistic, ultra-detailed. Wide shot. Alex Carter sits by the kitchen window, sipping tea slowly while watching the rain fall on the busy street below, as his phone buzzes again and again on the wooden table beside an untouched plate of toast and a pile of unopened letters from the bank. ${ALEX} ${CAUDA}`,
  // núcleo que o corte de antes já guardava (a oração de lugar "where…" vem depois): não muda (N3-g, a régua é verbo e lugar)
  `Film visual medium: photorealistic, ultra-detailed. Wide shot. Alex Carter walks slowly through the endless grey corridors of the abandoned textile factory where his grandfather once worked for forty long years under the flickering yellow lights that still hum above the silent rusted looms and the broken windows that let the cold wind and the rain pour in. ${ALEX} ${CAUDA}`,
  // núcleo (sujeito + verbo + lugar, sem vírgula nem "as/where") que não cabe nem no último degrau da ficha: a troca não ganha, fica o de antes
  `Film visual medium: photorealistic, ultra-detailed. Wide shot. Alex Carter walks slowly through the endless grey corridors of the abandoned textile factory of his grandfather on the far edge of the old industrial district of northern Manchester under the flickering yellow lights of the great hall of the silent rusted looms of the north wing of the forgotten mill beside the frozen canal of the sleeping town. ${ALEX} ${CAUDA}`,
]

function textos(ld) {
  const K = ld('@/lib/cinematic/cenaKling4.ts'), S = ld('@/lib/cinematic/sceneStyle.ts')
  const foto = S.deriveStyleAnchor(E.roteiro + ' photoreal', undefined, 'photoreal')
  const f = (lista) => lista.map((c, i) => K.promptDaCenaKling4(c, foto, i, true))
  return { ensaio: f(E.cenas), cliente: f(CLIENTE), comuns: [...f(COMUNS), ...COMUNS.map((c, i) => K.promptDaCenaKling4(c.replace(', no readable text, letters, numbers, labels or signage anywhere in the frame', ''), foto, i, true))] }
}
const cps = (s) => Array.from(s).length
function problemas(t, ref) {
  const p = []
  const no = (ruim, msg) => { if (ruim) p.push(msg) }
  for (const [nome, lista, tem] of [['ensaio', t.ensaio, ENSAIO_TEM], ['cliente sem ano', t.cliente, CLIENTE_TEM]]) {
    lista.forEach((s, i) => {
      for (const re of tem[i]) no(!re.test(s), `L2/L3 ${nome} cena ${i + 1} sem ${re}: ${s}`)
      no(cps(s) > 512 || !s.endsWith(' Mouth closed, no speaking.'), `L2/L3 ${nome} cena ${i + 1}: tamanho ${cps(s)} ou cauda`)
      no(/[.!?], no readable/.test(s), `L2/L3 ${nome} cena ${i + 1}: ponto antes da proteção: ${s}`)
    })
  }
  t.ensaio.forEach((s, i) => no(!s.includes(ENSAIO_FRASE[i]), `L2 ensaio cena ${i + 1}: a 1ª frase da ação não entrou inteira: ${s}`))
  no(!/dressed for the role: a ship captain's uniform/.test(t.ensaio[0]) || !/dressed for the role: a ship captain's uniform/.test(t.ensaio[2]), 'L2 a roupa do papel sumiu da capitã')
  for (const [i, s] of t.cliente.entries()) no(!/dressed for the role: a nurse's scrubs/.test(s), `L3 cena ${i + 1}: a roupa do papel sumiu da enfermeira: ${s}`)
  t.comuns.forEach((s, i) => no(s !== ref.comuns[i], `L4 comum ${i + 1} mudou:\n  antes: ${ref.comuns[i]}\n  agora: ${s}`))
  return p
}

// [KINEO-FRASE-INTEIRA-NO-TEXTO-CURTO-0412, N4-b] as comparações com um SHA de antes do N4-b (chave desligada = o commit anterior; "nada muda") medem
// este item SOZINHO: com o N4-b desligado. O N4-b muda o corte (sem ". ,", sem palavra órfã) e tem guardião próprio (test-n4b-frase-inteira-0412).
const N4B_LIGADO = 'export const FRASE_INTEIRA_NO_TEXTO_CURTO_0412: boolean = true'
const semN4b = (s) => { if (!s.includes(N4B_LIGADO)) throw new Error('a chave FRASE_INTEIRA_NO_TEXTO_CURTO_0412 sumiu'); return s.replace(N4B_LIGADO, N4B_LIGADO.replace('true', 'false')) }
let falhas = 0
const ARQS = [FQ, 'lib/cinematic/cenaKling4.ts', 'lib/cinematic/elencoTrava.ts', 'lib/cinematic/epocaVisual2411.ts', 'lib/cinematic/seresFieis.ts']
const main = doCommit(MAIN, ARQS), n3a = doCommit(N3A, ARQS)
const tMain = textos(carrega((r, t) => main[r] ?? t))
const tN3a = textos(carrega((r, t) => n3a[r] ?? t))
// L1 — o defeito existe na main, byte a byte como foi ao ar
if (tMain.ensaio[0] !== E.kling4_em_producao[0]) { console.error('FAIL L1 a main não reproduz a cena 1 que foi ao ar'); falhas++ }
if (ENSAIO_TEM[0].some((re) => re.test(tMain.ensaio[0])) || ENSAIO_TEM[2].every((re) => re.test(tMain.ensaio[2]))) { console.error('FAIL L1 a main não tem o defeito'); falhas++ }
if (CLIENTE_TEM.every((t, i) => t.every((re) => re.test(tMain.cliente[i])))) { console.error('FAIL L3 o roteiro de cliente não exercita o defeito na main'); falhas++ }
if (!falhas) console.log('ok · L1 a main reproduz a cena 1 do ensaio byte a byte e perde verbo e lugar nas cenas 1 e 3; o cliente sem ano também perde')

// L4 "nada muda" = o N3-f não mexe: a referência é o código de agora com o N3-f desligado (o N4-b mexe no corte desses casos, de propósito)
const refN3f = textos(carrega((r, t) => (r === FQ ? lf(t).replace('export const LUGAR_E_ACAO_PRIMEIRO_0312: boolean = true', 'export const LUGAR_E_ACAO_PRIMEIRO_0312: boolean = false') : t)))
const atual = textos(carrega())
const p = problemas(atual, refN3f)
if (p.length) { console.error('FAIL\n' + p.join('\n')); falhas++ } else console.log('ok · L2 ensaio, L3 cliente sem ano e L4 casos que já cabiam')
for (const [i, s] of atual.ensaio.entries()) console.log(`   cena ${i + 1} (${cps(s)}): ${s}`)
for (const [i, s] of atual.cliente.entries()) console.log(`   cliente ${i + 1} main (${cps(tMain.cliente[i])}): ${tMain.cliente[i]}
   cliente ${i + 1} agora (${cps(s)}): ${s}`)

// L5 — chave desligada = N3-a byte a byte
const fqAtual = lf(fs.readFileSync(FQ, 'utf8'))
const desl = fqAtual.replace('export const LUGAR_E_ACAO_PRIMEIRO_0312: boolean = true', 'export const LUGAR_E_ACAO_PRIMEIRO_0312: boolean = false')
if (desl === fqAtual) { console.error('FAIL L5 chave não encontrada'); falhas++ } else {
  const tDesl = textos(carrega((r, t) => (r === FQ ? semN4b(desl) : t)))
  const dif = ['ensaio', 'cliente', 'comuns'].flatMap((k) => tDesl[k].map((s, i) => (s !== tN3a[k][i] ? `${k} ${i + 1}` : '')).filter(Boolean))
  if (dif.length) { console.error(`FAIL L5 chave desligada difere do N3-a ${N3A}: ${dif.join(', ')}`); falhas++ } else console.log(`ok · L5 chave desligada = N3-a ${N3A} byte a byte`)
}

const MUTANTES = [
  ['o gatilho dispara sempre que a ação não cabe', '&& perdeuAPrimeiraOracao0312(action, cortaEmFronteira(action', '&& true || perdeuAPrimeiraOracao0312(action, cortaEmFronteira(action'],
  ['a frase genérica do último plano fica', 'let a = acao.replace(FINAL_GENERICO_0412_RE(), \'\')', 'let a = acao'], // N3-g: a frase sai pela constante
  ['a ficha não encurta', "if (!roupaInteira) f = f.replace(/(dressed for the role: [^,;]+)[^;]*/i, '$1')", 'if (!roupaInteira) f = f'],
  ['a roupa do papel some da ficha', "if (!roupaInteira) f = f.replace(/(dressed for the role: [^,;]+)[^;]*/i, '$1')", "f = f.replace(/;?\\s*dressed for the role: [^;]*/i, '')"],
  ['a troca entra mesmo sem ganho', 'if (!perdeuAPrimeiraOracao0312(action, cortadaNova, identity[1], sujeitoTrocado0412)) {', 'if (true) {'],
  ['o ponto antes da proteção volta', "if (textProtection.startsWith(',')) core = core.replace(/[.!?]\\s*$/u, '')", 'if (false) core = core'],
]
// a corrida sem o N4-b tem a sua referência (o N3-f desligado, também sem o N4-b) e tem de estar limpa sem mutante: senão todo mutante "morreria" de graça
const refSemN4b = textos(carrega((r, t) => (r === FQ ? semN4b(lf(t)).replace('export const LUGAR_E_ACAO_PRIMEIRO_0312: boolean = true', 'export const LUGAR_E_ACAO_PRIMEIRO_0312: boolean = false') : t)))
const baseSemN4b = problemas(textos(carrega((r, t) => (r === FQ ? semN4b(lf(t)) : t))), refSemN4b)
if (baseSemN4b.length) { console.error('FAIL a base sem o N4-b não está limpa:\n' + baseSemN4b.join('\n')); falhas++ }
let mortos = 0
for (const [nome, de, para] of MUTANTES) {
  const m = fqAtual.replace(de, para)
  if (m === fqAtual) { console.error(`MUTANTE NÃO APLICOU: ${nome}`); falhas++; continue }
  let t
  try { t = textos(carrega((r, x) => (r === FQ ? m : x))) } catch { mortos++; console.log(`morto · ${nome} (não carrega)`); continue }
  // morto na produção OU no N3-f sozinho (sem o N4-b): o ". ," também sai pelo N4-b, que cobre o mesmo caso na produção
  if (problemas(t, refN3f).length || problemas(textos(carrega((r, x) => (r === FQ ? semN4b(m) : x))), refSemN4b).length) { mortos++; console.log(`morto · ${nome}`) } else { console.error(`MUTANTE VIVO: ${nome}`); falhas++ }
}
if (falhas) { console.error(`FAIL · ${falhas} falha(s)`); process.exit(1) }
console.log(`PASS · ${mortos} mutantes mortos`)
process.exit(0)
