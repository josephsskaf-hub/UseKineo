// KINEO-METADE-COM-ACAO-DA-CENA-0412 (N4-a) [CEO 04/12; varredura V1 do Gemini, docs/revisao-videos/varredura-0412/VARREDURA-PLANOS-0412.md] — guardião (Node, sem rede, sem render).
// A metade de uma cena fundida (filme grátis de 4 planos, sem a descrição por seção) ia ao motor só com a etiqueta da seção:
// "Main subject of this shot: <pista>, shown in motion." — sem verbo e sem lugar. Pelo caminho de produção (promptDaCenaKling4 → promptDaSecao), com 12 metades REAIS:
//  A1 a main 369b735a8 reproduz o que foi enviado (sem a referência "Scene N:", a escala e a superfície, que a rota põe depois).
//  A2 a metade cuja etiqueta fala da ação da cena-mãe leva a etiqueta como foco e a frase de ação da cena (verbo e lugar); ≤ 430; a mesma cauda.
//  A3 a metade cuja etiqueta é outro momento (o espelho do 007f5539, o relógio do 625707ac, o penthouse do c362b199) NÃO leva a ação da vizinha: a etiqueta de hoje, só com o
//     "Place:" da cena-mãe se houver; cena-mãe sem ação legível (d02f83e9): byte a byte a main.
//  A4 chave desligada = main byte a byte nas 12.
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const MAIN = '369b735a8'
const QP = 'lib/kling4QuatroPlanos.ts'
const lf = (s) => s.replace(/\r\n/g, '\n')
const J = JSON.parse(fs.readFileSync('scripts/test-support/n4a-metades-reais-0412.json', 'utf8')).metades
// [KINEO-RESERVA-DO-LUGAR-0412] este guardião mede o N4-a sozinho: a reserva do espaço da cláusula do lugar (commit seguinte, guardião próprio
// test-reserva-do-lugar-0412.mjs) fica desligada aqui; com ela, 625707ac c1 e c2 trocam a ação inteira pela cortada, de propósito.
const RESERVA = 'export const RESERVA_DO_LUGAR_0412: boolean = true'
const semReserva = (t) => { if (!t.includes(RESERVA)) throw new Error('a chave RESERVA_DO_LUGAR_0412 sumiu'); return t.replace(RESERVA, RESERVA.replace('true', 'false')) }
const carrega = (troca) => createOfflineLoader({ evaluationTimeoutMs: 120000, source: (r, t) => { const x = r === QP ? semReserva(t) : t; return troca ? troca(r, x) : x } })
const cps = (s) => Array.from(s).length
const limpa = (s) => s.replace(/^Scene \d+: [^.]+\.\s*/u, '').replace(/\s(?:Wide|Medium|Close-up|Extreme close-up|Low-angle|High-angle|Over-the-shoulder)[^.]{0,40}shot\.(?=\s)/u, '').replace(/\s*Every (?:screen|page|sign|label)[^.]*\./u, '').replace(/\s+/gu, ' ').trim()
const chave = (m) => `${m.filme} c${m.cena}`
// o que cada metade real tem de trazer depois do conserto
const COM_ACAO = {
  '007f5539 c1': 'A dimly lit bedroom, a teenager lying in bed, scrolling through their phone',
  '625707ac c1': 'A luxurious private jet interior, plush leather seats and soft ambient lighting.',
  '815dbef7 c2': 'A woman in stylish shorts jeans trains vigorously',
  '7f8fcccf c3': 'A traveler strides past a familiar pillar in the airport',
  '815dbef7 c3': 'Main subject of this shot: robotic arms assembling. A woman in stylish shorts jeans trains vigorously, suddenly caught off-guard as a robotic arm lunges forward', // "arms" ~ "arm" (3 letras na ação)
}
// a metade COM a ação não leva o Place: da cena-mãe (a ação já diz onde; no 007f5539 c1 "Place: a gym." brigava com "A dimly lit bedroom")
const COM_LUGAR = { '007f5539 c2': 'Place: a gym.' }
const SEM_LUGAR = ['007f5539 c1']
// c362b199: as etiquetas vieram trocadas de cena no filme real ("luxury watch closeup" na cena do jato, "penthouse city view" na do relógio).
// Uma palavra só em comum ("city") não basta: as duas ficam como hoje, nenhuma leva a ação da cena errada.
// Cena-mãe do 2120f018 (prova paga de 11/11, a mesma do guardião KINEO-K4-PLANO-VARIADO-1111): o enquadramento "A close-up of" sai.
const ORBE = "A close-up of a glowing orb of light, symbolizing God's presence, radiating warmth and illuminating the surrounding landscape of mountains and crashing waves"

function metades(ld) {
  const K = ld('@/lib/cinematic/cenaKling4.ts'), S = ld('@/lib/cinematic/sceneStyle.ts'), Q = ld('@/' + QP)
  const o = {}
  for (const m of J) {
    const style = S.deriveStyleAnchor(m.estilo === 'animated3d' ? 'stylized 3D animated film' : 'photorealistic documentary', undefined, m.estilo)
    const cena = K.promptDaCenaKling4(m.texto_longo_da_cena, style, m.cena_longa - 1, true)
    o[chave(m)] = Q.promptDaSecao(cena, { pexelsQuery: m.pista, voiceover: '' }, { objetoConcreto: true })
  }
  o.ondas = Q.acaoDaMetade0412 ? Q.acaoDaMetade0412('waves crashing on rocks', ORBE, 400, true) : null
  o.sol = Q.acaoDaMetade0412 ? Q.acaoDaMetade0412('sunrise over mountains', ORBE, 400, true) : null
  o.soEstilo = Q.acaoDaMetade0412 ?Q.acaoDaMetade0412('cinematic lighting smooth camera', 'photorealistic, ultra-detailed, dramatic cinematic lighting, smooth camera motion', 400) : null
  return o
}
function problemas(t, main) {
  const p = []
  const no = (ruim, msg) => { if (ruim) p.push(msg) }
  for (const m of J) {
    const k = chave(m), s = t[k], cauda = main[k].slice(main[k].search(/,?\s*no readable text/u)).replace(/^,\s*/u, ' ')
    no(cps(s) > 430 || !s.endsWith(cauda.trim()), `${k}: tamanho ${cps(s)} ou cauda trocada: ${s}`)
    if (COM_ACAO[k]) {
      no(!s.includes(`Main subject of this shot: ${m.pista}. `) || s.includes('shown in motion') || !s.includes(COM_ACAO[k]), `A2 ${k}: a metade não levou o foco + a ação da cena: ${s}`)
    } else {
      const esperado = COM_LUGAR[k] ? main[k].replace('Main subject of this shot:', `${COM_LUGAR[k]} Main subject of this shot:`) : main[k]
      no(s !== esperado, `A3 ${k}: devia ser a metade de hoje${COM_LUGAR[k] ? ' com o lugar da cena' : ''}:\n    esperado: ${esperado}\n    agora:    ${s}`)
    }
    if (COM_LUGAR[k]) no(!s.includes(COM_LUGAR[k]), `A2 ${k}: o lugar da cena-mãe não veio: ${s}`)
    if (SEM_LUGAR.includes(k)) no(/Place: /u.test(s), `A2 ${k}: a metade com a ação levou o Place: da cena-mãe: ${s}`)
    if (COM_ACAO[k]) no(/\b(?:close[- ]?up|wide shot|medium shot) of\b/iu.test(s.slice(s.indexOf('Main subject'))), `A2 ${k}: o enquadramento da cena-mãe veio junto: ${s}`)
  }
  no(!String(t.ondas).startsWith('Main subject of this shot: waves crashing on rocks. A glowing orb of light'), `A2 2120f018 o enquadramento da cena-mãe ficou (ou a ação não veio): ${t.ondas}`)
  no(t.sol !== null, `A3 2120f018 "sunrise over mountains" (só "mountains" em comum) levou a ação do orbe: ${t.sol}`)
  no(t.soEstilo !== null,`A3 cena-mãe só com estilo virou ação: ${t.soEstilo}`)
  return p
}

let falhas = 0
const antigo = execFileSync('git', ['show', `${MAIN}:${QP}`], { encoding: 'utf8' })
const main = metades(carrega((r, t) => (r === QP ? antigo : t)))
// A1 é a main INTEIRA (os arquivos que esta ponta muda: o N4-b e o N4-c mexem no texto curto da cena-mãe); A2 a A4 isolam o N4-a: só este arquivo da main
const DA_MAIN = Object.fromEntries([QP, 'lib/cinematic/filmQuality.ts', 'lib/cinematic/superficieSemTexto.ts'].map((a) => [a, execFileSync('git', ['show', `${MAIN}:${a}`], { encoding: 'utf8' })]))
const mainInteira = metades(createOfflineLoader({ evaluationTimeoutMs: 120000, source: (r, t) => DA_MAIN[r] ?? t }))
const naoRepro = J.filter((m) => limpa(mainInteira[chave(m)]) !== limpa(m.texto_curto_enviado))
if (naoRepro.length) { console.error(`FAIL A1 a main não reproduz o enviado: ${naoRepro.map(chave).join(', ')}`); falhas++ } else console.log(`ok · A1 a main ${MAIN} reproduz as 12 metades reais enviadas (sem a referência, a escala e a superfície)`)

const atual = metades(carrega())
const p = problemas(atual, main)
if (p.length) { console.error('FAIL\n' + p.join('\n')); falhas++ } else console.log(`ok · A2 ${Object.keys(COM_ACAO).length} metades com o foco + a ação da cena · A3 as outras ${J.length - Object.keys(COM_ACAO).length} como hoje (2 com o Place: da cena)`)
for (const k of Object.keys(COM_ACAO)) console.log(`   ${k}\n     main:  ${main[k]}\n     agora: ${atual[k]}`)

const qpAtual = semReserva(lf(fs.readFileSync(QP, 'utf8')))
const desl = qpAtual.replace('export const METADE_COM_ACAO_DA_CENA_0412: boolean = true', 'export const METADE_COM_ACAO_DA_CENA_0412: boolean = false')
if (desl === qpAtual) { console.error('FAIL A4 chave não encontrada'); falhas++ } else {
  const d = metades(carrega((r, t) => (r === QP ? desl : t)))
  const dif = J.map(chave).filter((k) => d[k] !== main[k])
  if (dif.length) { console.error(`FAIL A4 chave desligada difere da main: ${dif.join(', ')}`); falhas++ } else console.log(`ok · A4 chave desligada = main ${MAIN} byte a byte (12 metades)`)
}

const MUTANTES = [
  ['volta ao molde de hoje', 'export const METADE_COM_ACAO_DA_CENA_0412: boolean = true', 'export const METADE_COM_ACAO_DA_CENA_0412: boolean = false'],
  ['a ação da cena vai a toda metade (repete a vizinha)', 'if (comuns < 2) return null', 'if (false) return null'],
  ['uma palavra em comum basta (o relógio no penthouse)', 'if (comuns < 2) return null', 'if (comuns < 1) return null'],
  ['a ação só conta palavras de 4+ letras (arm ≠ arms)', 'daAcao = palavras(a, 3)', 'daAcao = palavras(a)'],
  ['o enquadramento da cena-mãe fica', ".replace(ENQUADRAMENTO_0412, '')", ''],
  ['a metade com a ação leva o Place: da cena-mãe', 'const montarCom = (q: string, l = lugar)', 'const montarCom = (q: string, l = lugarN4)'],
  ['o corte larga as palavras que ligam à etiqueta', 'if (!c || [...daEtiqueta].filter', 'if (!c || false && [...daEtiqueta].filter'],
  ['a metade não herda o Place: da cena-mãe', "const lugarN4 = lugar || (/Place: [^.]+\\./u.exec(p)?.[0] ?? '')", 'const lugarN4 = lugar'],
  ['cena-mãe só com estilo vira ação', '|| SO_ESTILO_0412.test(a)) return null', ') return null'],
  ['o corte mantém a cláusula de estilo da ficha', '[montarCom(quemSemEstilo(quem)), false]', '[montar, false]'],
  ['só a frase inteira (sem o corte em fronteira)', '[montar, true], [montarCom(quemSemEstilo(quem)), false]', '[montar, true]'],
]
let mortos = 0
for (const [nome, de, para] of MUTANTES) {
  const m = qpAtual.replace(de, para)
  if (m === qpAtual) { console.error(`MUTANTE NÃO APLICOU: ${nome}`); falhas++; continue }
  let t
  try { t = metades(carrega((r, x) => (r === QP ? m : x))) } catch { mortos++; console.log(`morto · ${nome} (não carrega)`); continue }
  if (problemas(t, main).length) { mortos++; console.log(`morto · ${nome}`) } else { console.error(`MUTANTE VIVO: ${nome}`); falhas++ }
}
if (falhas) { console.error(`FAIL · ${falhas} falha(s)`); process.exit(1) }
console.log(`PASS · ${mortos} mutantes mortos`)
process.exit(0)
