// KINEO-RESERVA-DO-LUGAR-0412 [CEO 04/12, opção A, item 1] — guardião (Node, sem rede, sem render).
// Com o N4-a (a metade leva a ação da cena-mãe) e a cláusula do lugar do vizinho aberta ao cliente (PLANO_SEM_LUGAR_METADE_0412 = 'public'), a metade
// com a ação ocupava os 430 e a cláusula não cabia: 14 das 26 metades reais com lugar, contra 19 na metade enviada; as duas do 815dbef7 (a cena-mãe
// sem lugar nenhum, que o motor encheu de floresta) saíam com ação e SEM lugar. Agora, com a cena-mãe sem "Setting:", a ação é cortada deixando o
// espaço da cláusula. Pelo caminho da rota (promptDaCenaKling4 → promptDaSecao → planoSemLugarLigado → cenaComLugar2511), conta de CLIENTE, as 26 metades
// REAIS do molde (scripts/test-support/plano-sem-lugar-publico-0412.json):
//  R1 a tabela: com a reserva 8 com ação · 22 com lugar · 8 com os dois (sem ela 10 · 14 · 3); nenhuma passa de 430; nenhuma perde o lugar que tinha;
//  R2 815dbef7 c2 (etiqueta "woman in jeans"): ação E lugar — "A woman in stylish shorts jeans trains vigorously." + a cláusula do plano anterior;
//  R3 815dbef7 c3 (etiqueta "robotic arms assembling"): o lugar e o foco; a ação inteira (com "robotic arm") passa 12 do teto com a ficha da mulher:
//     ação E lugar aqui pede compactar a ficha na metade, decisão da CEO (dito na entrega);
//  R4 desligar: RESERVA_DO_LUGAR_0412 = false, ou a metade fechada ('internal'/'off') para o cliente = o N4-a de antes (c1ddc2e5e), byte a byte nas 26.
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const ANTES = 'c1ddc2e5e' // o N4-a e a abertura da metade, sem a reserva
const QP = 'lib/kling4QuatroPlanos.ts'
const lf = (s) => s.replace(/\r\n/g, '\n')
const M = JSON.parse(fs.readFileSync('scripts/test-support/plano-sem-lugar-publico-0412.json', 'utf8')).metades
const cps = (s) => Array.from(s).length
const fonte = lf(fs.readFileSync(QP, 'utf8'))
const antes = lf(execFileSync('git', ['show', `${ANTES}:${QP}`], { encoding: 'utf8' }))
const carrega = (q) => createOfflineLoader({ evaluationTimeoutMs: 120000, source: (r, t) => (r === QP ? q : t) })
const RESERVA = 'export const RESERVA_DO_LUGAR_0412: boolean = true'
const METADE = "export const PLANO_SEM_LUGAR_METADE_0412: ModoPlanoSemLugar2511 = 'public'"
const chave = (m) => `${m.filme} c${m.cena}`
const CLAUSULA = /Setting: where this shot names no place, the same place as the (?:previous|next) shot\./u

function metades(q) {
  const ld = carrega(q), Q = ld('@/' + QP), K = ld('@/lib/cinematic/cenaKling4.ts'), St = ld('@/lib/cinematic/sceneStyle.ts')
  const liga = Q.planoSemLugarLigado(Q.PLANO_SEM_LUGAR_METADE_0412, false)
  const o = {}
  for (const m of M) {
    const total = Math.max(2, m.cenas_no_filme ?? 2), i = m.cena_longa - 1
    const estilo = /stylized 3D/.test(m.texto_longo) ? 'animated3d' : 'photoreal'
    const style = St.deriveStyleAnchor(estilo === 'animated3d' ? 'stylized 3D animated film' : 'photorealistic documentary', undefined, estilo)
    const pista = /Main subject of this shot: (.*), shown in motion\./u.exec(m.texto_curto_enviado)[1]
    const h = Q.promptDaSecao(K.promptDaCenaKling4(m.texto_longo, style, i, true), { pexelsQuery: pista, voiceover: '' }, { objetoConcreto: true })
    o[chave(m)] = liga ? Q.cenaComLugar2511(h, i, total) : h
  }
  return o
}
const comAcao = (h) => !/shown in motion\./u.test(h), comLugar = (h) => /Setting: |Place: /u.test(h)
const tabela = (o) => { const v = Object.values(o); return { acao: v.filter(comAcao).length, lugar: v.filter(comLugar).length, dois: v.filter((h) => comAcao(h) && comLugar(h)).length } }
// [N4-b ajuste 2, 04/12] a ficha Identity: sem o corte no "; ": antes da reserva a metade 54289e31 c2 (Bacon) troca a cláusula pela ação (10·14·3 → 11·13·3);
// a ponta não muda (8·22·8)
const ALVO = { acao: 8, lugar: 22, dois: 8 }, ALVO_ANTES = { acao: 11, lugar: 13, dois: 3 }
const C2 = 'A woman in stylish shorts jeans trains vigorously.'
const C3 = 'Main subject of this shot: robotic arms assembling, shown in motion.'

let ref = null
function problemas(o) {
  const p = [], t = tabela(o)
  if (t.acao !== ALVO.acao || t.lugar !== ALVO.lugar || t.dois !== ALVO.dois) p.push(`R1 tabela ${JSON.stringify(t)} (esperado ${JSON.stringify(ALVO)})`)
  for (const [k, h] of Object.entries(o)) {
    if (cps(h) > 430) p.push(`R1 ${k} passou de 430 (${cps(h)})`)
    if (comLugar(ref[k]) && !comLugar(h)) p.push(`R1 ${k} perdeu o lugar que tinha`)
  }
  const c2 = o['815dbef7 c2'], c3 = o['815dbef7 c3']
  if (!(c2.includes(C2) && CLAUSULA.test(c2))) p.push(`R2 815dbef7 c2 sem ação e lugar: ${c2}`)
  if (!(c3.includes(C3) && CLAUSULA.test(c3))) p.push(`R3 815dbef7 c3 sem o foco e o lugar: ${c3}`)
  return p
}

let falhas = 0
ref = metades(antes)
const ta = tabela(ref)
if (JSON.stringify(ta) !== JSON.stringify(ALVO_ANTES)) { console.error(`FAIL o N4-a de antes (${ANTES}) não dá a tabela ${JSON.stringify(ALVO_ANTES)}: ${JSON.stringify(ta)}`); falhas++ }
const atual = metades(fonte)
const p = problemas(atual)
if (p.length) { console.error('FAIL\n' + p.join('\n')); falhas++ } else {
  console.log(`ok · R1 26 metades reais, cliente: com ação ${ALVO.acao} · com lugar ${ALVO.lugar} · com os dois ${ALVO.dois} (antes da reserva ${ALVO_ANTES.acao} · ${ALVO_ANTES.lugar} · ${ALVO_ANTES.dois}); nenhuma passa de 430 nem perde lugar`)
  console.log(`ok · R2 815dbef7 c2 com ação e lugar\n     antes: ${ref['815dbef7 c2']}\n     agora: ${atual['815dbef7 c2']}`)
  console.log(`ok · R3 815dbef7 c3 com o foco e o lugar (a ação inteira passa 12 do teto com a ficha)\n     antes: ${ref['815dbef7 c3']}\n     agora: ${atual['815dbef7 c3']}`)
}

const igualAntes = (q, nome) => {
  const o = metades(q), dif = Object.keys(o).filter((k) => o[k] !== ref[k])
  if (dif.length) { console.error(`FAIL R4 ${nome} difere de ${ANTES}: ${dif.join(', ')}`); falhas++ } else console.log(`ok · R4 ${nome} = ${ANTES} byte a byte (26)`)
}
if (!fonte.includes(RESERVA) || !fonte.includes(METADE)) { console.error('FAIL R4 chaves não encontradas'); falhas++ } else {
  igualAntes(fonte.replace(RESERVA, RESERVA.replace('true', 'false')), 'reserva desligada')
  // a metade fechada para o cliente: nada de reserva, a metade do N4-a de antes (e sem cláusula, como na main)
  const fechada = (modo) => { const q = fonte.replace(METADE, METADE.replace("'public'", `'${modo}'`)), r = antes.replace(METADE, METADE.replace("'public'", `'${modo}'`)); const o = metades(q), o2 = metades(r); return Object.keys(o).filter((k) => o[k] !== o2[k]) }
  for (const modo of ['internal', 'off']) { const d = fechada(modo); if (d.length) { console.error(`FAIL R4 metade '${modo}': a reserva ainda corta a ação (${d.join(', ')})`); falhas++ } else console.log(`ok · R4 metade '${modo}' = ${ANTES} '${modo}' byte a byte (a reserva só age com a cláusula aberta)`) }
}

const MUTANTES = [
  ['sem a reserva', RESERVA, RESERVA.replace('true', 'false')],
  ['a reserva não desconta da ação', ' - 1 - reserva, inteira)', ' - 1, inteira)'],
  ['sem a metade sem a linha do foco', '      if (a) return m(a.slice(foco.length + 1))', '      if (false) return m(a.slice(foco.length + 1))'],
  ['sem o molde que deixa a cláusula caber', '        if (cp1911(soLugar) + reserva <= PLANO_DA_FALA_TETO) return soLugar', '        if (false) return soLugar'],
  ['a reserva não exige a cláusula aberta', "RESERVA_DO_LUGAR_0412 && PLANO_SEM_LUGAR_METADE_0412 === 'public' && !lugar", 'RESERVA_DO_LUGAR_0412 && !lugar'],
]
let mortos = 0
for (const [nome, de, para] of MUTANTES) {
  const m = fonte.replace(de, para)
  if (m === fonte) { console.error(`MUTANTE NÃO APLICOU: ${nome}`); falhas++; continue }
  let morto
  if (nome === 'a reserva não exige a cláusula aberta') {
    const q = m.replace(METADE, METADE.replace("'public'", "'internal'")), r = antes.replace(METADE, METADE.replace("'public'", "'internal'"))
    const o = metades(q), o2 = metades(r)
    morto = Object.keys(o).some((k) => o[k] !== o2[k])
  } else { try { morto = problemas(metades(m)).length > 0 } catch { morto = true } }
  if (morto) { mortos++; console.log(`morto · ${nome}`) } else { console.error(`MUTANTE VIVO: ${nome}`); falhas++ }
}
if (falhas) { console.error(`FAIL · ${falhas} falha(s)`); process.exit(1) }
console.log(`PASS · ${mortos} mutantes mortos`)
process.exit(0)
