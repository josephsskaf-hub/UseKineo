// KINEO-ACAO-ATE-O-FIM-3011 [CEO semana 3, 30/11] — guardião. Os 3 a 7 s finais saíam parados (05 a 09 da auditoria do Gemini): o último plano leva a
// sobra do clipe (07: 3+3+3+6; 09: 2+3+3+7) com uma ação curta.
//  A1 · comAcaoAteOFim: o último plano de 5 s ou mais ganha a frase do movimento até o fim ANTES da proteção ("no readable text…", "Mouth closed…");
//       os outros planos e o último curto ficam byte a byte; idempotente.
//  A2 · planosComAcaoAteOFim (antes do montador, com os MESMOS segundos que ele calcula): só o último plano longo muda no envio do Kling 4, todo plano
//       cabe nos 512 code points; sem timing = os planos de entrada; lib/kling4Trial.ts fica igual à base (preso pelo recibo do test-k4-despacho-0211).
//  A3 · a rota: a frase só com o interruptor + conta exata + pedido explícito, nos dois caminhos (o envio por kling4PorSecao e o ensaio do dry-run).
// Mutantes: o limiar de 5 s ignorado; a frase depois da proteção; os segundos errados antes do montador; a rota sem a frase no envio.
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { semSaldoGuarda2512 } from './test-support/desfaz-saldo-guarda-2512.mjs' // KINEO-SALDO-GUARDA-FILME-2512 — recibo exato do aviso da recusa em lib/kling4Trial.ts
import { deltaCorte2712 } from './test-support/recibo-corte-2712.mjs'
import { semLimiteCampanha3012 } from './test-support/desfaz-limite-campanha-3012.mjs' // LIMITE-DA-CAMPANHA-3012: recibo exato da confirmação do grupo
import { semReservaFecha3112 } from './test-support/desfaz-reserva-fecha-3112.mjs' // RESERVA-FECHA-NA-HORA-3112: recibo exato da trava de 512 e da consulta
import { semFotoManda3112 } from './test-support/desfaz-foto-manda-3112.mjs'
import { deltaMotoresGuias0812Exato } from './test-support/desfaz-motores-guias-0812.mjs' // KINEO-MOTORES-GUIAS-0812 — recibo exato dos guias em lib/kling4Trial.ts

// KINEO-VIRAR-PACOTE2-3011 [dono 30/11 "Videos ficaram perfeitos"] — a porta da rota avaliada nos casos: 'all' = cliente entra, casa só com o pedido;
// 'internal' = só a casa com o pedido; 'off' = ninguém. A expressão sai da própria linha da rota e roda com contas e pedidos de mentira.
function portaDaRota(rota, re) {
  const m = re.exec(rota)
  if (!m) return null
  const expr = m[1].replace(/ as \{[^}]*\}/g, '')
  return (casa, pedido) => new Function('isDryRunAccount', 'user', 'direcaoPedida3011', 'body', `return (${expr})`)(() => casa, { email: 'x' }, pedido, { direcao_3011: pedido, dry_run: false })
}
const CASOS_DA_PORTA = [['all', false, false, true], ['all', false, true, true], ['all', true, false, false], ['all', true, true, true], ['internal', false, false, false], ['internal', false, true, false], ['internal', true, false, false], ['internal', true, true, true], ['off', false, true, false], ['off', true, true, false]]

const MOD = 'lib/acaoAteOFim3011.ts', K4 = 'lib/kling4Trial.ts', ROTA = 'app/api/generate-video-cinematic/route.ts'
const lf = (s) => s.replace(/\r\n/g, '\n')
// KINEO-ABRE-ESQUECIDAS-2712 — o aviso da recusa (KINEO-SALDO-GUARDA-FILME-2512) já está na main desde 25/12: o recibo tira o mesmo trecho dos DOIS lados. Só do lado novo, este teste ficava vermelho em toda árvore, sem mudança nenhuma.
// Normaliza somente o par exato de mudanças no envio. Uma alteração no modelo ou no corpo continua visível.
function semAviso3112(texto) {
  const cabecalho = "import { filaComAviso3112 } from '@/lib/cinematic/filaComAviso3112'\n"
  const url = '`https://queue.fal.run/${model}`'
  const envio = '  const response = await (deps.fetchImpl ?? fetch)(filaComAviso3112(' + url + '), {'
  if (!texto.startsWith(cabecalho) || texto.split(envio).length !== 2) return texto
  return texto.slice(cabecalho.length).replace(envio, '  const response = await (deps.fetchImpl ?? fetch)(' + url + ', {')
}
const baseK4Crua = semFotoManda3112(semAviso3112(lf(execFileSync('git', ['show', `origin/main:${K4}`], { encoding: 'utf8', maxBuffer: 64 << 20 }))))
const BASE_K4 = semLimiteCampanha3012(semSaldoGuarda2512(semReservaFecha3112(baseK4Crua, K4)))
const k4PresoAoRecibo = (cru) => { const texto = semReservaFecha3112(semFotoManda3112(semAviso3112(cru)), K4), k4 = semLimiteCampanha3012(semSaldoGuarda2512(texto)); return k4 === BASE_K4 || deltaCorte2712(texto, semReservaFecha3112(baseK4Crua, K4), K4) || deltaMotoresGuias0812Exato(k4, BASE_K4, K4) }
const carrega = (trocas = {}) => { const ld = createOfflineLoader({ evaluationTimeoutMs: 120000, source: (rel, text) => (trocas[rel] ? trocas[rel](lf(text)) : text) }); return { A: ld('@/' + MOD), K: ld('@/' + K4) } }
const P = (x) => `Photoreal film. ${x}, no readable text, letters, numbers, labels or signage anywhere in the frame. Mouth closed, no speaking.`
const PLANOS = [P('A hand opens an old drawer'), P('A pair of lungs glows inside a chest'), P('Red blood cells rush through a vein'), P('A close-up of fingernails under soft light')]
const FALAS = ['Nails do not breathe.', 'Oxygen does not come from the air.', 'It comes through your blood.', 'So painting them is safe, as long as you let them rest between coats and keep the skin around them clean and healthy.']
function checagens({ A, K }, rota) {
  const f = [], ok = (c, m) => { if (!c) f.push(m) }
  // A1
  const r = A.comAcaoAteOFim(PLANOS, [3, 3, 3, 6])
  ok(r.slice(0, 3).every((p, i) => p === PLANOS[i]), 'A1 um plano que não é o último mudou')
  ok(r[3].includes(A.FRASE_ACAO_ATE_O_FIM) && r[3].indexOf(A.FRASE_ACAO_ATE_O_FIM) < r[3].indexOf('no readable text') && r[3].endsWith('Mouth closed, no speaking.'), `A1 a frase não entrou antes da proteção: ${r[3]}`)
  ok(JSON.stringify(A.comAcaoAteOFim(PLANOS, [4, 4, 3, 4])) === JSON.stringify(PLANOS), 'A1 o último plano curto (4 s) mudou')
  ok(JSON.stringify(A.comAcaoAteOFim(r, [3, 3, 3, 6])) === JSON.stringify(r), 'A1 não é idempotente')
  // A2
  const t = { voiceovers: FALAS, wordsPerSecond: 2.5 }
  const hoje = K.buildKling4TrialInput(PLANOS, [], t), com = K.buildKling4TrialInput(A.planosComAcaoAteOFim(PLANOS, t), [], t)
  const mp = (x) => x.input.multi_prompt
  const ultimo = mp(com)[mp(com).length - 1]
  ok(ultimo.duration >= 5, `A2 o caso precisa de último plano longo (veio ${ultimo.duration} s)`)
  ok(ultimo.prompt.includes(A.FRASE_ACAO_ATE_O_FIM), 'A2 o envio não leva a frase no último plano longo')
  ok(mp(com).slice(0, -1).every((p, i) => JSON.stringify(p) === JSON.stringify(mp(hoje)[i])), 'A2 outro plano mudou')
  ok(mp(com).every((p) => Array.from(p.prompt).length <= 512), 'A2 plano acima de 512 code points')
  ok(!mp(hoje)[mp(hoje).length - 1].prompt.includes(A.FRASE_ACAO_ATE_O_FIM), 'A2 sem a frase não é o de hoje')
  ok(JSON.stringify(A.planosComAcaoAteOFim(PLANOS, undefined)) === JSON.stringify(PLANOS) && JSON.stringify(A.planosComAcaoAteOFim(PLANOS, { ...t, voiceovers: FALAS.slice(1) })) === JSON.stringify(PLANOS), 'A2 sem timing (ou de outro tamanho) deveria devolver os planos')
  { const k4Hoje = lf(fs.readFileSync(K4, 'utf8')) // KINEO-MOTORES-GUIAS-0812 [CEO 08/12]: + o recibo EXATO dos guias (o mesmo que o test-k4-despacho-0211 aceita); edição a mais continua reprovando
    ok(!k4PresoAoRecibo(k4Hoje.replace('filaComAviso3112(`https://queue.fal.run/${model}`)', 'filaComAviso3112(`https://queue.fal.run/outro`)')), 'A2 o recibo aceitou outro modelo')
    ok(k4PresoAoRecibo(k4Hoje), 'A2 lib/kling4Trial.ts mudou (preso pelo recibo do test-k4-despacho-0211)')
    ok(!k4PresoAoRecibo(k4Hoje + '\n// edição a mais\n') && !k4PresoAoRecibo(k4Hoje.replace('no readable text', 'readable text')), 'A2 o recibo aceitou uma edição a mais em lib/kling4Trial.ts') }
  // A6 · [KINEO-ABRE-ESQUECIDAS-2712] com a limpeza do último plano aberta ao cliente, plano sem nada a limpar só ganha a frase: igual ao de antes, letra por letra
  ok(A.LIMPEZA_FINAL_V8_1012 === 'public' && JSON.stringify(A.comAcaoAteOFim(PLANOS, [3, 3, 3, 6], { modoLimpezaV8: 'off' })) === JSON.stringify(r) && JSON.stringify(A.planosComAcaoAteOFim(PLANOS, t, { modoLimpezaV8: 'off' })) === JSON.stringify(A.planosComAcaoAteOFim(PLANOS, t)), 'A6 a limpeza mexeu em plano sem nada a limpar')
  // A4 · [revisor 30/11] perto do teto o plano fica como está (o montador cortava a proteção "no readable text…" para caber a frase)
  { const longo = P('A slow aerial shot follows a lone fishing boat crossing a grey, wind-whipped bay at dawn while seagulls circle above the mast and a lighthouse blinks on the distant cliff, the crew in yellow raincoats pulling heavy nets over the side as waves break against the hull')
    const r2 = A.comAcaoAteOFim([PLANOS[0], longo], [6, 9])
    ok(Array.from(longo).length > A.TETO_COM_A_FRASE_3011 - Array.from(A.FRASE_ACAO_ATE_O_FIM).length && r2[1] === longo, `A4 o plano perto do teto mudou (${Array.from(longo).length} cp)`) }
  // A5 · a proteção do COMEÇO não é o fim: a frase vai para o fim do plano, não antes da ação
  { const comeco = 'Photoreal film, no readable text anywhere. A long tracking shot follows the runner up the hill as the crowd cheers.'
    const r3 = A.comAcaoAteOFim([PLANOS[0], comeco], [6, 9])[1]
    ok(r3.startsWith('Photoreal film, no readable text anywhere. A long tracking shot') && r3.endsWith(A.FRASE_ACAO_ATE_O_FIM) && !/s{2}/u.test(r3) && !/s{2}/u.test(r[3]), `A5 a frase entrou no lugar errado: ${r3}`) }
  // A3
  { const porta = portaDaRota(rota, /const acaoAteOFim3011 = acaoAteOFimLigada\(ACAO_ATE_O_FIM_3011, isDryRunAccount\(user\.email\)\) && (\(!isDryRunAccount\(user\.email\) \|\| direcaoPedida3011\)) \/\//u)
    ok(!!porta, 'A3 a porta da rota mudou de forma')
    if (porta) for (const [modo, casa, pedido, esperado] of CASOS_DA_PORTA) ok((A.acaoAteOFimLigada(modo, casa) && porta(casa, pedido)) === esperado, `A3 porta: modo ${modo}, casa ${casa}, pedido ${pedido} → esperado ${esperado}`) }
  ok(/if \(typeof acaoAteOFim3011 !== 'undefined' && acaoAteOFim3011\) r\.prompts = planosComAcaoAteOFim\(r\.prompts, r\.timing\)/u.test(rota), 'A3 o envio (kling4PorSecao) não leva a frase')
  ok(/buildKling4TrialInput\(acaoAteOFim3011 \? planosComAcaoAteOFim\(motor1411\.kling4!, t3011\) : motor1411\.kling4!, \[\], t3011\)/u.test(rota), 'A3 o ensaio do dry-run não leva a frase')
  ok(A.ACAO_ATE_O_FIM_3011 === 'all' && !A.acaoAteOFimLigada('internal', false) && !A.acaoAteOFimLigada('off', true), 'A3 interruptor (all desde KINEO-VIRAR-PACOTE2-3011)')
  return f
}
const rota = fs.readFileSync(ROTA, 'utf8')
const base = checagens(carrega(), rota)
if (base.length) { console.error('FAIL\n' + base.join('\n')); process.exit(1) }
console.log('ok · A1-A3 passam na ponta')
const MUT = [
  ['o limiar de 5 s ignorado', (s) => s.replace('(segundos[k] ?? 0) < PLANO_LONGO_3011', 'false')],
  ['a frase depois da proteção', (s) => s.replace(": `${p.slice(0, m.index).replace(/[\\s.,;]+$/u, '')}. ${FRASE_ACAO_ATE_O_FIM} ${p.slice(m.index).replace(/^,?\\s*/u, '')}`", ': `${p} ${FRASE_ACAO_ATE_O_FIM}`')],
  ['sem o teto da frase', (s) => s.replace('if (Array.from(novo).length > TETO_COM_A_FRASE_3011) return out', '')],
  ['a proteção do começo vale', (s) => s.replace('.find((x) => soProtecao(p.slice(x.index ?? 0)))', '.find(() => true)')],
  ['os segundos errados antes do montador', (s) => s.replace('return comAcaoAteOFim(planos, segundos)', 'return comAcaoAteOFim(planos, segundos.map(() => 3))')],
]
let vivos = 0
for (const [nome, troca] of MUT) {
  const src = lf(fs.readFileSync(MOD, 'utf8'))
  if (troca(src) === src) { console.error('MUTANTE NÃO APLICOU: ' + nome); vivos++; continue }
  if (!checagens(carrega({ [MOD]: troca }), rota).length) { console.error('MUTANTE VIVO: ' + nome); vivos++ } else console.log('morto · ' + nome)
}
{ const m = rota.replace("if (typeof acaoAteOFim3011 !== 'undefined' && acaoAteOFim3011) r.prompts = planosComAcaoAteOFim(r.prompts, r.timing)", 'void 0')
  if (m === rota || !checagens(carrega(), m).length) { console.error('MUTANTE VIVO: rota sem a frase no envio'); vivos++ } else console.log('morto · rota sem a frase no envio') }
if (vivos) { console.error(`FAIL · ${vivos} mutante(s) vivo(s)`); process.exit(1) }
console.log(`PASS · ${MUT.length + 1} mutantes mortos`)
process.exit(0)
