// KINEO-SEM-PROTECAO-GUARDA-ACAO-0312 [CEO 03/12, N3-a; revisão Gemini do Pedido BA d28f26db6, ressalva filmQuality.ts:142] — guardião.
// Sem "no readable text" no prompt, o texto curto do Kling 4 (promptCurtoDoFilmeKling4) levava a época DUAS vezes e a ação caía no corte:
// Arthur Hale 1912 saía com 396 caracteres e nenhuma ação ("Wide shot. Period setting: 1912, …"). Com a proteção, sobrava o ponto órfão "Wide shot. . ".
//  A1 · com "no readable text": a época uma vez, a ação na ficha longa, sem ". .", ≤ 512.
//  A2 · sem "no readable text": a época uma vez, o lugar (bridge of the steamship) e a ação inteira (iceberg), ≤ 512.
//  A3 · a cena da Mary Celeste (N2-a) com a época, sem "no readable text": lugar e ação ficam.
//  A4 · a época sem época ("the historical era being narrated") sem proteção: não sai do plano (não há época curta na frente) e a ação fica.
//  A5 · chave desligada = byte a byte o código da main d28f26db6 (git show) em A1-A4.
// Mutantes: chave desligada; a época volta a depender da proteção; o resgate volta a depender da proteção; o ponto órfão fica.
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const MOD = 'lib/cinematic/filmQuality.ts'
const lf = (s) => s.replace(/\r\n/g, '\n')
const carrega = (troca) => createOfflineLoader({ evaluationTimeoutMs: 120000, source: (r, text) => (troca && r === MOD ? troca(lf(text)) : text) })
const ANTES = lf(execFileSync('git', ['show', `d28f26db6:${MOD}`], { encoding: 'utf8' }))
const NRT = ', no readable text, letters, numbers, labels or signage anywhere in the frame'
const FICHA = "Arthur Hale, Captain, exactly as the author wrote; appearance anchors: 40-50, grey hair under cap, facial hair: short grey beard, weathered fair skin; dressed for the role: a ship captain's uniform, a dark double-breasted coat with brass buttons and a peaked captain's cap; period look: a person of 1912, period clothing and hairstyle; a real person filmed in photorealistic live action, natural skin texture and real fabric clothing"
const ACAO = 'Captain Arthur Hale grips the icy brass telegraph on the dark bridge of the steamship as the iceberg looms out of the night fog.'
const hale = (nrt) => `Film visual medium: photorealistic, ultra-detailed. Wide shot. ${ACAO} The same main character appears in this scene, consistent design: ${FICHA}. 9:16 vertical framing, smooth camera motion${nrt ? NRT : ''}, same photorealistic look in every scene`
const MARY = 'A weathered sailor stepping onto the deck of the ghostly ship Mary Celeste, shrouded in thick fog, the empty helm creaking as the sails hang limp.'
const mary = `Film visual medium: photorealistic, ultra-detailed. Wide shot. ${MARY} The same main character appears in this scene, consistent design: Elena Ward, Captain, exactly as the author wrote; appearance anchors: 20-30, wavy blonde, fair skin; dressed for the role: a ship captain's uniform, a dark double-breasted coat with brass buttons and a peaked captain's cap; period look: a person of 1872, 19th-century clothing and hairstyle; a real person filmed in photorealistic live action, natural skin texture and real fabric clothing. 9:16 vertical framing, same photorealistic look in every scene`
const ERA = `Film visual medium: photorealistic, ultra-detailed. Wide shot. Period setting: the historical era being narrated, period cut. ${ACAO} The same main character appears in this scene, consistent design: ${FICHA}. 9:16 vertical framing`
const n = (s) => Array.from(s).length
const vezes = (s, re) => (s.match(re) ?? []).length

function entradas(ld) {
  const E = ld('@/lib/cinematic/epocaVisual2411.ts'), S = ld('@/lib/cinematic/sceneStyle.ts')
  const foto = S.deriveStyleAnchor('A captain on a steamship in 1912, photoreal documentary', undefined, 'photoreal')
  return { foto, a1: E.aplicarEpocaVisual(hale(true), '1912'), a2: E.aplicarEpocaVisual(hale(false), '1912'), a3: E.aplicarEpocaVisual(mary, '1872'), a4: ERA }
}
function checagens(ld) {
  const f = [], ok = (c, m) => { if (!c) f.push(m) }
  const Q = ld('@/' + MOD), e = entradas(ld)
  const c1 = Q.promptCurtoDoFilmeKling4(e.a1, e.foto)
  ok(vezes(c1, /Period setting/g) === 1 && /Captain Arthur Hale grips the icy brass telegraph/.test(c1) && !/\.\s+\./.test(c1) && n(c1) <= 512, `A1 com proteção: ${c1}`)
  const c2 = Q.promptCurtoDoFilmeKling4(e.a2, e.foto)
  ok(vezes(c2, /Period setting/g) === 1, `A2 a época duplicada sem proteção: ${c2}`)
  ok(/bridge of the steamship/.test(c2) && /iceberg looms/.test(c2) && n(c2) <= 512, `A2 sem proteção o lugar ou a ação caiu: ${c2}`)
  const c3 = Q.promptCurtoDoFilmeKling4(e.a3, e.foto)
  ok(/deck of the ghostly ship Mary Celeste/.test(c3) && /thick fog/.test(c3) && vezes(c3, /Period setting/g) === 1 && n(c3) <= 512, `A3 a Mary Celeste sem proteção: ${c3}`)
  return f
}
const base = checagens(carrega(null))
if (base.length) { console.error('FAIL\n' + base.join('\n')); process.exit(1) }
console.log('ok · A1-A3 passam na ponta')
// [KINEO-FRASE-INTEIRA-NO-TEXTO-CURTO-0412, N4-b] as comparações com um SHA de antes do N4-b (chave desligada = o commit anterior; "nada muda") medem
// este item SOZINHO: com o N4-b desligado. O N4-b muda o corte (sem ". ,", sem palavra órfã) e tem guardião próprio (test-n4b-frase-inteira-0412).
const N4B_LIGADO = 'export const FRASE_INTEIRA_NO_TEXTO_CURTO_0412: boolean = true'
const semN4b = (s) => { if (!s.includes(N4B_LIGADO)) throw new Error('a chave FRASE_INTEIRA_NO_TEXTO_CURTO_0412 sumiu'); return s.replace(N4B_LIGADO, N4B_LIGADO.replace('true', 'false')) }
{ // A4 e A5
  // as chaves se empilham: desligar o N3-a é desligar também as camadas de cima (N3-f e N3-g, que mexem no mesmo resgate) — N3-g 04/12
  const desl = (s) => s.replace('export const SEM_PROTECAO_GUARDA_ACAO_0312: boolean = true', 'export const SEM_PROTECAO_GUARDA_ACAO_0312: boolean = false')
    .replace('export const LUGAR_E_ACAO_PRIMEIRO_0312: boolean = true', 'export const LUGAR_E_ACAO_PRIMEIRO_0312: boolean = false')
    .replace('export const REGUA_DO_VERBO_E_LUGAR_0412: boolean = true', 'export const REGUA_DO_VERBO_E_LUGAR_0412: boolean = false')
  const ponta = carrega(null), off = carrega((s) => semN4b(desl(s))), velho = createOfflineLoader({ evaluationTimeoutMs: 120000, source: (r, t) => (r === MOD ? ANTES : t) })
  const e = entradas(ponta)
  const Qp = ponta('@/' + MOD), Qo = off('@/' + MOD), Qv = velho('@/' + MOD)
  const c4 = Qp.promptCurtoDoFilmeKling4(e.a4, e.foto)
  if (vezes(c4, /historical era being narrated/g) !== 1 || !/Captain Arthur Hale grips the icy brass telegraph/.test(c4) || n(c4) > 512) { console.error('FAIL A4 a época sem época sumiu ou a ação caiu: ' + c4); process.exit(1) }
  for (const k of ['a1', 'a2', 'a3', 'a4']) {
    if (Qo.promptCurtoDoFilmeKling4(e[k], e.foto) !== Qv.promptCurtoDoFilmeKling4(e[k], e.foto)) { console.error(`FAIL A5 chave desligada em ${k} não é a main d28f26db6`); process.exit(1) }
  }
  console.log('ok · A4 época sem época fica e a ação também · A5 chave desligada = d28f26db6 byte a byte')
}
let vivos = 0
for (const [nome, troca] of [
  ['a chave desligada', (s) => s.replace('export const SEM_PROTECAO_GUARDA_ACAO_0312: boolean = true', 'export const SEM_PROTECAO_GUARDA_ACAO_0312: boolean = false')],
  ['a época volta a depender da proteção', (s) => s.replace("if (period && (compactTextProtection || (SEM_PROTECAO_GUARDA_ACAO_0312 && !/historical era being narrated/i.test(period)))) {", 'if (period && compactTextProtection) {')],
  ['o resgate volta a depender da proteção', (s) => s.replace('if ((textProtection || (SEM_PROTECAO_GUARDA_ACAO_0312 && (identity || cast))) && Array.from(core).length > coreBudget) {', 'if (textProtection && Array.from(core).length > coreBudget) {')],
  ['o ponto órfão fica', (s) => s.replace("    if (SEM_PROTECAO_GUARDA_ACAO_0312) action = action.replace(/([.!?])\\s+\\.(?=\\s|$)/u, '$1')\n", '')],
]) {
  const src = lf(fs.readFileSync(MOD, 'utf8'))
  if (troca(src) === src) { console.error('MUTANTE NÃO APLICOU: ' + nome); vivos++; continue }
  if (!checagens(carrega(troca)).length) { console.error('MUTANTE VIVO: ' + nome); vivos++ } else console.log('morto · ' + nome)
}
if (vivos) { console.error(`FAIL · ${vivos} mutante(s) vivo(s)`); process.exit(1) }
console.log('PASS · 4 mutantes mortos')
process.exit(0)
