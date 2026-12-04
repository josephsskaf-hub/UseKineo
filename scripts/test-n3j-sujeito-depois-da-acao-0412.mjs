// KINEO-N3J-SUJEITO-DEPOIS-DA-ACAO-0412 [CEO 04/12, N3-j; docs/semana-3/ENSAIO-FILMES-DE-TESTE-N3-0412.md] — guardião (Node, sem rede, sem render).
// Ensaio sem gasto de 04/12 08:29 (main 6c7498346): nos roteiros A e C da Mary Celeste a cena 1 foi ao Kling 4 com a ficha, "Main subject clearly
// visible in frame: a ghost ship in fog." e a proteção de texto — sem a ação. Causa (por execução): a troca do sujeito obrigatório
// (KINEO-PLANO-COM-ACAO-1111) só olhava o começo da ação ANTES de a época sair; com "Period setting: 1872, …" na frente a âncora ^ falhava, o sujeito
// ficava como 1ª frase, a régua do N3-g media o navio (que cabia) e a ação caía no corte. Trava, pelo caminho de produção (promptDaCenaKling4):
//  J1 a main reproduz o texto do ensaio A byte a byte; A e C sem a ação.
//  J2 A e C: a 1ª frase de ação INTEIRA no texto curto; ≤ 512; cauda; a ficha com nome, papel e roupa do papel (A com a origem).
//  J3 os mesmos planos sem a época na frente (a troca antiga já funcionava): byte a byte a main.
//  J4 chave desligada = byte a byte a main nos 4 textos.
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const MAIN = '768729c91'
const FQ = 'lib/cinematic/filmQuality.ts'
const lf = (s) => s.replace(/\r\n/g, '\n')
const J = JSON.parse(fs.readFileSync('scripts/test-support/ensaio-n3j-sujeito-obrigatorio-0412.json', 'utf8'))
const carrega = (troca) => createOfflineLoader({ evaluationTimeoutMs: 120000, source: (r, t) => (troca ? troca(r, t) : t) })
const cps = (s) => Array.from(s).length
const FRASE = {
  A: 'A foggy night envelops the Mary Celeste as Captain Elena Ward steps aboard, her silhouette illuminated by the dim lantern light',
  C: 'A low-angle shot of Captain Elena Ward stepping onto the weathered deck of the Mary Celeste, fog swirling around her feet',
}
const semEpoca = (s) => s.replace('Period setting: 1872, period cut, seams and fabric, period maritime construction. ', '')

function textos(ld) {
  const K = ld('@/lib/cinematic/cenaKling4.ts'), S = ld('@/lib/cinematic/sceneStyle.ts')
  const o = {}
  for (const k of ['A', 'C']) {
    const foto = S.deriveStyleAnchor(J[k].roteiro + ' photoreal', undefined, 'photoreal')
    o[k] = K.promptDaCenaKling4(J[k].cena1, foto, 0, true)
    o[`${k}semEpoca`] = K.promptDaCenaKling4(semEpoca(J[k].cena1), foto, 0, true)
  }
  return o
}
function problemas(t, main) {
  const p = []
  const no = (ruim, msg) => { if (ruim) p.push(msg) }
  for (const k of ['A', 'C']) {
    const s = t[k]
    no(!s.includes(FRASE[k]), `J2 ${k}: a 1ª frase de ação não entrou inteira: ${s}`)
    no(cps(s) > 512 || !s.endsWith(' Mouth closed, no speaking.'), `J2 ${k}: tamanho ${cps(s)} ou cauda`)
    no(!/Identity: Elena Ward, Captain/.test(s) || !/dressed for the role: a ship captain's uniform/.test(s), `J2 ${k}: a ficha perdeu nome, papel ou roupa: ${s}`)
    no(/\., no readable/.test(s), `J2 ${k}: ponto antes da proteção: ${s}`)
    no(t[`${k}semEpoca`] !== main[`${k}semEpoca`], `J3 ${k} sem época mudou:\n  main: ${main[`${k}semEpoca`]}\n  agora: ${t[`${k}semEpoca`]}`)
  }
  no(!/origin: an American person/.test(t.A), `J2 A: a origem saiu da ficha: ${t.A}`)
  return p
}

// [KINEO-FRASE-INTEIRA-NO-TEXTO-CURTO-0412, N4-b] as comparações com um SHA de antes do N4-b (chave desligada = o commit anterior; "nada muda") medem
// este item SOZINHO: com o N4-b desligado. O N4-b muda o corte (sem ". ,", sem palavra órfã) e tem guardião próprio (test-n4b-frase-inteira-0412).
const N4B_LIGADO = 'export const FRASE_INTEIRA_NO_TEXTO_CURTO_0412: boolean = true'
const semN4b = (s) => { if (!s.includes(N4B_LIGADO)) throw new Error('a chave FRASE_INTEIRA_NO_TEXTO_CURTO_0412 sumiu'); return s.replace(N4B_LIGADO, N4B_LIGADO.replace('true', 'false')) }
let falhas = 0
const antigo = execFileSync('git', ['show', `${MAIN}:${FQ}`], { encoding: 'utf8' })
const main = textos(carrega((r, t) => (r === FQ ? antigo : t)))
if (main.A !== J.kling4_no_ensaio_A) { console.error(`FAIL J1 a main não reproduz o texto do ensaio A:\n  ${main.A}`); falhas++ }
if (main.A.includes('steps aboard') || main.C.includes('stepping onto')) { console.error('FAIL J1 a main não tem o defeito'); falhas++ }
if (!falhas) console.log(`ok · J1 a main ${MAIN} reproduz o ensaio A byte a byte (${cps(main.A)}); A e C sem a ação`)

// J3 "sem época = a main" = a troca do N3-j não mexe neles: a referência é o código de agora com o N3-j desligado (o N4-b tira o ". ," deles, de propósito)
const semJ = textos(carrega((r, t) => (r === FQ ? lf(t).replace('export const SUJEITO_DEPOIS_DA_ACAO_0412: boolean = true', 'export const SUJEITO_DEPOIS_DA_ACAO_0412: boolean = false') : t)))
const refJ3 = { ...main, AsemEpoca: semJ.AsemEpoca, CsemEpoca: semJ.CsemEpoca }
const atual = textos(carrega())
const p = problemas(atual, refJ3)
if (p.length) { console.error('FAIL\n' + p.join('\n')); falhas++ } else console.log('ok · J2 a 1ª frase de ação inteira em A e C · J3 sem época = main byte a byte')
for (const k of ['A', 'C']) console.log(`   ${k} main (${cps(main[k])}): ${main[k]}\n   ${k} agora (${cps(atual[k])}): ${atual[k]}`)

const fqAtual = lf(fs.readFileSync(FQ, 'utf8'))
const desl = fqAtual.replace('export const SUJEITO_DEPOIS_DA_ACAO_0412: boolean = true', 'export const SUJEITO_DEPOIS_DA_ACAO_0412: boolean = false')
if (desl === fqAtual) { console.error('FAIL J4 chave não encontrada'); falhas++ } else {
  const d = textos(carrega((r, t) => (r === FQ ? semN4b(desl) : t)))
  const dif = Object.keys(d).filter((k) => d[k] !== main[k])
  if (dif.length) { console.error(`FAIL J4 chave desligada difere da main: ${dif.join(', ')}`); falhas++ } else console.log(`ok · J4 chave desligada = main ${MAIN} byte a byte (4 textos)`)
}

const MUTANTES = [
  ['volta ao comportamento de hoje (sem a troca depois da época)', 'if (SUJEITO_DEPOIS_DA_ACAO_0412) {\n    const sujeitoAinda', 'if (false) {\n    const sujeitoAinda'],
  ['a régua mede só o núcleo, não a frase inteira', 'const nucleo = fraseInteira ? semAposto0412(', 'const nucleo = false ? semAposto0412('],
  ['a troca aceita o sujeito sem frase de ação depois', "if (sujeitoAinda && !/^(?:Main subject|Visible|Identity|Named character)/u.test(sujeitoAinda[2])) {", 'if (sujeitoAinda && sujeitoAinda[2].length > 999) {'],
]
let mortos = 0
for (const [nome, de, para] of MUTANTES) {
  const m = fqAtual.replace(de, para)
  if (m === fqAtual) { console.error(`MUTANTE NÃO APLICOU: ${nome}`); falhas++; continue }
  let t
  try { t = textos(carrega((r, x) => (r === FQ ? m : x))) } catch { mortos++; console.log(`morto · ${nome} (não carrega)`); continue }
  if (problemas(t, refJ3).length) { mortos++; console.log(`morto · ${nome}`) } else { console.error(`MUTANTE VIVO: ${nome}`); falhas++ }
}
if (falhas) { console.error(`FAIL · ${falhas} falha(s)`); process.exit(1) }
console.log(`PASS · ${mortos} mutantes mortos`)
process.exit(0)
