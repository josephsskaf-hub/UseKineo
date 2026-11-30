// KINEO-ACAO-ATE-O-FIM-3011 [CEO semana 3, 30/11] — guardião. Os 3 a 7 s finais saíam parados (05 a 09 da auditoria do Gemini): o último plano leva a
// sobra do clipe (07: 3+3+3+6; 09: 2+3+3+7) com uma ação curta.
//  A1 · comAcaoAteOFim: o último plano de 5 s ou mais ganha a frase do movimento até o fim ANTES da proteção ("no readable text…", "Mouth closed…");
//       os outros planos e o último curto ficam byte a byte; idempotente.
//  A2 · o montador do Kling 4 (buildKling4TrialInput): sem a marca no timing = byte a byte; com a marca, só o último plano longo muda, e todo plano cabe
//       nos 512 code points do schema.
//  A3 · a rota: a marca só com o interruptor + conta exata + pedido explícito, nos dois caminhos (o envio por kling4PorSecao e o ensaio do dry-run).
// Mutantes: o limiar de 5 s ignorado; a frase depois da proteção; a marca ignorada no montador; a rota sem a marca no envio.
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const MOD = 'lib/acaoAteOFim3011.ts', K4 = 'lib/kling4Trial.ts', ROTA = 'app/api/generate-video-cinematic/route.ts'
const carrega = (trocas = {}) => { const ld = createOfflineLoader({ evaluationTimeoutMs: 120000, source: (rel, text) => (trocas[rel] ? trocas[rel](text.replace(/\r\n/g, '\n')) : text) }); return { A: ld('@/' + MOD), K: ld('@/' + K4) } }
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
  const hoje = K.buildKling4TrialInput(PLANOS, [], t), com = K.buildKling4TrialInput(PLANOS, [], { ...t, acaoAteOFim3011: true })
  const mp = (x) => x.input.multi_prompt
  const ultimo = mp(com)[mp(com).length - 1]
  ok(ultimo.duration >= 5, `A2 o caso precisa de último plano longo (veio ${ultimo.duration} s)`)
  ok(ultimo.prompt.includes(A.FRASE_ACAO_ATE_O_FIM), 'A2 o montador não pôs a frase no último plano longo')
  ok(mp(com).slice(0, -1).every((p, i) => JSON.stringify(p) === JSON.stringify(mp(hoje)[i])), 'A2 outro plano mudou')
  ok(mp(com).every((p) => Array.from(p.prompt).length <= 512), 'A2 plano acima de 512 code points')
  ok(JSON.stringify(K.buildKling4TrialInput(PLANOS, [], t)) === JSON.stringify(hoje) && !mp(hoje)[mp(hoje).length - 1].prompt.includes(A.FRASE_ACAO_ATE_O_FIM), 'A2 sem a marca não é o de hoje')
  // A3
  ok(/const acaoAteOFim3011 = acaoAteOFimLigada\(ACAO_ATE_O_FIM_3011, isDryRunAccount\(user\.email\)\) && direcaoPedida3011/u.test(rota), 'A3 a rota não liga pelo interruptor + conta + pedido explícito')
  ok(/if \(typeof acaoAteOFim3011 !== 'undefined' && acaoAteOFim3011\) Object\.assign\(r\.timing, \{ acaoAteOFim3011: true \}\)/u.test(rota), 'A3 o envio (kling4PorSecao) não leva a marca')
  ok(/buildKling4TrialInput\(motor1411\.kling4!, \[\], \{ \.\.\.\(acaoAteOFim3011 \? \{ acaoAteOFim3011: true \} : \{\}\)/u.test(rota), 'A3 o ensaio do dry-run não leva a marca')
  ok(A.ACAO_ATE_O_FIM_3011 === 'internal' && !A.acaoAteOFimLigada('internal', false) && !A.acaoAteOFimLigada('off', true), 'A3 interruptor')
  return f
}
const rota = fs.readFileSync(ROTA, 'utf8')
const base = checagens(carrega(), rota)
if (base.length) { console.error('FAIL\n' + base.join('\n')); process.exit(1) }
console.log('ok · A1-A3 passam na ponta')
const MUT = [
  ['o limiar de 5 s ignorado', MOD, (s) => s.replace('(segundos[k] ?? 0) < PLANO_LONGO_3011', 'false')],
  ['a frase depois da proteção', MOD, (s) => s.replace('out[k] = `${antes}. ${FRASE_ACAO_ATE_O_FIM} ${p.slice(m.index).replace(/^,\\s*/u, \'\')}`', 'out[k] = `${p} ${FRASE_ACAO_ATE_O_FIM}`')],
  ['a marca ignorada no montador', K4, (s) => s.replace('timing?.acaoAteOFim3011 === true ? comAcaoAteOFim(shots, seconds) : shots', 'shots')],
]
let vivos = 0
for (const [nome, arq, troca] of MUT) {
  const src = fs.readFileSync(arq, 'utf8').replace(/\r\n/g, '\n')
  if (troca(src) === src) { console.error('MUTANTE NÃO APLICOU: ' + nome); vivos++; continue }
  if (!checagens(carrega({ [arq]: troca }), rota).length) { console.error('MUTANTE VIVO: ' + nome); vivos++ } else console.log('morto · ' + nome)
}
{ const m = rota.replace("if (typeof acaoAteOFim3011 !== 'undefined' && acaoAteOFim3011) Object.assign(r.timing, { acaoAteOFim3011: true })", 'void 0')
  if (m === rota || !checagens(carrega(), m).length) { console.error('MUTANTE VIVO: rota sem a marca no envio'); vivos++ } else console.log('morto · rota sem a marca no envio') }
if (vivos) { console.error(`FAIL · ${vivos} mutante(s) vivo(s)`); process.exit(1) }
console.log(`PASS · ${MUT.length + 1} mutantes mortos`)
process.exit(0)
