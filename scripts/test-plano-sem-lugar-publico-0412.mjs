// KINEO-PLANO-SEM-LUGAR-METADE-0412 [CEO 04/12, opção A com condição; simulação V8 do Gemini, docs/semana-3/CHAVES-INTERNAL-V8-0412.md] — guardião
// (Node, sem rede, sem render). A chave de 25/11 virou duas: a parte B (a cláusula do lugar do vizinho na metade do molde, determinística) abre para o
// cliente pela chave própria PLANO_SEM_LUGAR_METADE_0412; a parte A (a regra da pista de entorno no descritor e no supervisor: LLM) segue 'internal' em
// PLANO_SEM_LUGAR_2511. Com as 26 metades REAIS do molde ("Main subject of this shot: … shown in motion.") dos 35 filmes Kling 4 + Omni do planos.jsonl,
// para uma conta de CLIENTE (não é da casa), pelo mesmo caminho da rota (planoSemLugarLigado → cenaComLugar2511):
//  P1 a simulação do Gemini, reproduzida: na metade como foi enviada (sem a referência, a escala e a superfície), 19 das 26 ganham a cláusula, nenhuma
//     passa de 430, as 7 longas ficam byte a byte;
//  P2 com o N4-a ligado (a metade recalculada por promptDaSecao): as que ganham a cláusula, nenhuma passa de 430, a que não cabe fica byte a byte;
//  P3 a parte A NÃO abre: para o cliente, PLANO_SEM_LUGAR_2511 desliga; na rota, a metade lê a chave própria e o descritor/supervisor a de 25/11;
//  P4 DESLIGAR a parte B: 'internal' = o cliente com a metade de antes byte a byte e a casa ligada; 'off' = ninguém.
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const QP = 'lib/kling4QuatroPlanos.ts', R = 'app/api/generate-video-cinematic/route.ts'
const lf = (s) => s.replace(/\r\n/g, '\n')
const M = JSON.parse(fs.readFileSync('scripts/test-support/plano-sem-lugar-publico-0412.json', 'utf8')).metades
const cps = (s) => Array.from(s).length
const limpa = (s) => s.replace(/^Scene \d+: [^.]+\.\s*/u, '').replace(/\s(?:Wide|Medium|Close-up|Extreme close-up|Low-angle|High-angle|Over-the-shoulder)[^.]{0,40}shot\.(?=\s)/u, '').replace(/\s*Every (?:screen|page|sign|label|board|bottle|comic)[^.]*\./u, '').replace(/\s+/gu, ' ').trim()
// [KINEO-RESERVA-DO-LUGAR-0412] este guardião mede a abertura da metade sozinha (o N4-a de antes da reserva: 13 de 26; 14 antes do ajuste 2 do N4-b); a reserva do espaço da
// cláusula (commit seguinte) tem guardião próprio, test-reserva-do-lugar-0412.mjs, e leva as metades com lugar de 13 a 22.
const RESERVA = 'export const RESERVA_DO_LUGAR_0412: boolean = true'
const semReserva = (t) => { if (!t.includes(RESERVA)) throw new Error('a chave RESERVA_DO_LUGAR_0412 sumiu'); return t.replace(RESERVA, RESERVA.replace('true', 'false')) }
const fonte = semReserva(lf(fs.readFileSync(QP, 'utf8'))), rota = lf(fs.readFileSync(R, 'utf8'))
const carrega = (q) => createOfflineLoader({ evaluationTimeoutMs: 120000, source: (r, t) => (r === QP ? q ?? fonte : t) })
const ABERTA = "export const PLANO_SEM_LUGAR_METADE_0412: ModoPlanoSemLugar2511 = 'public'"
// quantas metades ganham a cláusula para o cliente: na metade enviada (a main) e com o N4-a (o que esta ponta envia)
// [N4-b ajuste 2, 04/12] a ficha Identity: não corta mais no "; " (o espaço volta à ação): no N4-a de antes da reserva a metade 54289e31 c2 (Bacon) leva a
// ação da cena no lugar da cláusula, 14 → 13. Com a reserva (a ponta) seguem 22 de 26 com lugar (test-reserva-do-lugar-0412).
const ALVO = { enviada: 19, n4a: 13 }

function rodar(ld, casa = false) {
  const Q = ld('@/' + QP), K = ld('@/lib/cinematic/cenaKling4.ts'), St = ld('@/lib/cinematic/sceneStyle.ts')
  const liga = Q.planoSemLugarLigado(Q.PLANO_SEM_LUGAR_METADE_0412, casa)
  const o = { enviada: [], n4a: [], aCliente: Q.planoSemLugarLigado(Q.PLANO_SEM_LUGAR_2511, false) }
  for (const m of M) {
    const total = Math.max(2, m.cenas_no_filme ?? 2), i = m.cena_longa - 1
    const hoje = limpa(m.texto_curto_enviado)
    o.enviada.push([hoje, liga ? Q.cenaComLugar2511(hoje, i, total) : hoje])
    const estilo = /stylized 3D/.test(m.texto_longo) ? 'animated3d' : 'photoreal'
    const style = St.deriveStyleAnchor(estilo === 'animated3d' ? 'stylized 3D animated film' : 'photorealistic documentary', undefined, estilo)
    const pista = /Main subject of this shot: (.*), shown in motion\./u.exec(m.texto_curto_enviado)[1]
    const metade = Q.promptDaSecao(K.promptDaCenaKling4(m.texto_longo, style, i, true), { pexelsQuery: pista, voiceover: '' }, { objetoConcreto: true })
    o.n4a.push([metade, liga ? Q.cenaComLugar2511(metade, i, total) : metade])
  }
  return o
}
const CLAUSULA = /\s*Setting: where this shot names no place, the same place as the (?:previous|next) shot\./u
function problemas(o) {
  const p = []
  for (const nome of ['enviada', 'n4a']) {
    const ganha = o[nome].filter(([a, b]) => a !== b)
    if (ganha.length !== ALVO[nome]) p.push(`P${nome === 'enviada' ? 1 : 2} ${ganha.length} metades ganham a cláusula (esperado ${ALVO[nome]})`)
    for (const [a, b] of o[nome]) {
      if (a !== b && cps(b) > 430) p.push(`P ${nome}: passou do teto de 430 (${cps(b)}): ${b}`)
      if (a !== b && (!CLAUSULA.test(b) || b.replace(CLAUSULA, '') !== a)) p.push(`P ${nome}: mudou além da cláusula: ${b}`)
    }
  }
  if (o.aCliente !== false) p.push('P3 a parte A (regra do LLM) abriu para o cliente')
  return p
}
const rotaCerta = (r) => r.includes('const planoSemLugarMetade0412 = planoSemLugarLigado(PLANO_SEM_LUGAR_METADE_0412, contaDaCasaExata2511(user.email))') &&
  r.includes("      if (q && typeof planoSemLugarMetade0412 !== 'undefined' && planoSemLugarMetade0412) q.prompts.splice(0, q.prompts.length, ...comLugarNasMetades2511(") &&
  r.includes("    if (typeof planoSemLugar2511 !== 'undefined' && planoSemLugar2511) PISTA_DE_CLIMA_2511.add(classicVisualPolicy)") &&
  r.split("...(typeof planoSemLugar2511 !== 'undefined' && planoSemLugar2511 ? { pistaDeClima: true } : {})").length - 1 === 3

let falhas = 0
const atual = rodar(carrega())
const p = problemas(atual)
if (p.length) { console.error('FAIL\n' + p.join('\n')); falhas++ } else console.log(`ok · P1 cliente, metade como enviada: ${ALVO.enviada} de 26 ganham o lugar do vizinho, nenhuma passa de 430 · P2 com o N4-a: ${ALVO.n4a} de 26`)
const ex = atual.enviada.find(([a, b]) => a !== b && b.includes('teenager looking in mirror'))
if (ex) console.log(`   007f5539 c2\n     antes: ${ex[0]}\n     agora: ${ex[1]}`)
if (!rotaCerta(rota)) { console.error('FAIL P3 na rota a metade não lê a chave própria, ou o descritor/supervisor deixaram a de 25/11'); falhas++ } else console.log("ok · P3 a parte A segue 'internal' (o cliente fica fora); na rota a metade lê PLANO_SEM_LUGAR_METADE_0412 e o descritor e o supervisor a PLANO_SEM_LUGAR_2511")

const interno = fonte.replace(ABERTA, ABERTA.replace("'public'", "'internal'"))
if (interno === fonte) { console.error("FAIL P4 a chave da metade não está em 'public'"); falhas++ } else {
  const ldI = carrega(interno), cli = rodar(ldI), casa = rodar(ldI, true)
  const off = rodar(carrega(fonte.replace(ABERTA, ABERTA.replace("'public'", "'off'"))), true)
  const igual = (o) => [...o.enviada, ...o.n4a].every(([a, b]) => a === b)
  if (!igual(cli)) { console.error("FAIL P4 'internal': o cliente não volta à metade de antes"); falhas++ }
  else if (problemas(casa).length) { console.error("FAIL P4 'internal': a casa perdeu a cláusula"); falhas++ }
  else if (!igual(off)) { console.error("FAIL P4 'off': alguém ainda recebe a cláusula"); falhas++ }
  else console.log("ok · P4 desligar a metade: 'internal' = o cliente com a metade de antes byte a byte (52) e a casa ligada; 'off' = ninguém")
}

const MUTANTES = [
  [QP, 'a metade volta a ser só da casa', ABERTA, ABERTA.replace("'public'", "'internal'")],
  [QP, 'a parte A abre junto', "export const PLANO_SEM_LUGAR_2511: ModoPlanoSemLugar2511 = 'internal'", "export const PLANO_SEM_LUGAR_2511: ModoPlanoSemLugar2511 = 'public'"],
  [QP, "'public' não liga o cliente", "planoSemLugarLigado = (modo: ModoPlanoSemLugar2511, contaDaCasa: boolean): boolean => modo === 'public' || ", 'planoSemLugarLigado = (modo: ModoPlanoSemLugar2511, contaDaCasa: boolean): boolean => '],
  [QP, 'sem o teto de 430', '  return cp1911(novo) <= PLANO_DA_FALA_TETO ? novo : promptDaCena\n', '  return novo\n'],
  [R, 'a metade volta a ler a chave de 25/11', "      if (q && typeof planoSemLugarMetade0412 !== 'undefined' && planoSemLugarMetade0412) q.prompts", "      if (q && typeof planoSemLugar2511 !== 'undefined' && planoSemLugar2511) q.prompts"],
  [R, 'o descritor passa a ler a chave da metade', "    if (typeof planoSemLugar2511 !== 'undefined' && planoSemLugar2511) PISTA_DE_CLIMA_2511.add(classicVisualPolicy)", "    if (typeof planoSemLugarMetade0412 !== 'undefined' && planoSemLugarMetade0412) PISTA_DE_CLIMA_2511.add(classicVisualPolicy)"],
]
let mortos = 0
for (const [arq, nome, de, para] of MUTANTES) {
  const base = arq === QP ? fonte : rota
  const m = base.replace(de, para)
  if (m === base) { console.error(`MUTANTE NÃO APLICOU: ${nome}`); falhas++; continue }
  let morto
  if (arq === R) morto = !rotaCerta(m)
  else { try { morto = problemas(rodar(carrega(m))).length > 0 } catch { morto = true } }
  if (morto) { mortos++; console.log(`morto · ${nome}`) } else { console.error(`MUTANTE VIVO: ${nome}`); falhas++ }
}
if (falhas) { console.error(`FAIL · ${falhas} falha(s)`); process.exit(1) }
console.log(`PASS · ${mortos} mutantes mortos`)
process.exit(0)
