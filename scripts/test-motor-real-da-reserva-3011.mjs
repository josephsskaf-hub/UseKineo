// KINEO-MOTOR-REAL-DA-RESERVA-3011 [CEO 30/11, filme 02f40046] — guardião. O Kling 4 grátis falhou na fal (provider_failed), a reserva fez as 3 cenas no
// MiniMax H3 Max Turbo, e o evento free_film_engine_used só dizia 'seedance15_fallback' (nome antigo), sem a falha do Kling.
//  M1 · motorRealDaReserva3011: o modelo da fal → 'h3_max_turbo' / 'seedance15'; outro modelo = null.
//  M2 · seloComMotorReal3011: só o evento da reserva ganha motor_real, modelo_real e kling4_falhou (motivo + id); engine_used e o resto ficam iguais;
//       evento do Kling 4 (ou do Gemini) = null (nada muda).
//  M3 · gravarMotorRealDaReserva3011 com um banco de mentira: lê o evento pelo id md5 de sempre e grava o metadata novo; evento ausente = false, nada gravado.
//  M4 · lib/kling4TrialFallback.ts grava o motor real depois da RPC transition_kling4_trial_fallback nos DOIS caminhos (o que finaliza e o que repara).
// Mutantes: o modelo do H3 não reconhecido; engine_used trocado; grava em evento do Kling 4; o caminho de reparo sem a gravação.
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const MOD = 'lib/kling4TrialBudget.ts', FB = 'lib/kling4TrialFallback.ts'
const lf = (s) => s.replace(/\r\n/g, '\n')
const carrega = (troca) => createOfflineLoader({ evaluationTimeoutMs: 120000, source: (rel, text) => (troca && rel === MOD ? troca(lf(text)) : text) })('@/' + MOD)
const H3 = 'minimax/h3-max-turbo/image-to-video'
const EVENTO = { country: 'BR', film_id: 'x', seconds: 15, cost_usd: 2.355, cost_basis: 'reserved_upper_bound', engine_used: 'seedance15_fallback', trial_version: 'kling4-2810' }
const USER = 'e92d81bf-1111-4222-8333-944455556666', JOB = '02f40046-05ca-4bf5-bacd-15c60ca03c4e'
function bancoDeMentira(metadata) {
  const gravados = []
  const consulta = (op, valor) => { const q = { filtros: {}, eq(k, v) { q.filtros[k] = v; return q }, maybeSingle: async () => ({ data: metadata ? { metadata } : null, error: null }), then: (ok) => { gravados.push({ valor, filtros: q.filtros }); return Promise.resolve({ error: null }).then(ok) } }; return q }
  return { gravados, from: () => ({ select: () => consulta('select'), update: (v) => consulta('update', v) }) }
}
async function checagens(B, fb) {
  const f = [], ok = (c, m) => { if (!c) f.push(m) }
  // M1
  ok(B.motorRealDaReserva3011(H3) === 'h3_max_turbo' && B.motorRealDaReserva3011('minimax/h3-max-turbo/text-to-video') === 'h3_max_turbo', 'M1 H3')
  ok(B.motorRealDaReserva3011('fal-ai/bytedance/seedance/v1.5/pro/text-to-video') === 'seedance15', 'M1 Seedance')
  ok(B.motorRealDaReserva3011('kling/v4/image-to-video') === null && B.motorRealDaReserva3011(null) === null, 'M1 outro modelo')
  // M2
  const novo = B.seloComMotorReal3011(EVENTO, { modelo: H3, motivo: 'provider_failed', klingId: '01a22db5-ab3e-7091-85a2-7c490f3c73f6' })
  ok(novo && novo.motor_real === 'h3_max_turbo' && novo.modelo_real === H3 && novo.kling4_falhou?.motivo === 'provider_failed' && novo.kling4_falhou?.request_id === '01a22db5-ab3e-7091-85a2-7c490f3c73f6', `M2 selo: ${JSON.stringify(novo)}`)
  ok(novo && Object.entries(EVENTO).every(([k, v]) => novo[k] === v), 'M2 engine_used ou outro campo mudou')
  ok(B.seloComMotorReal3011({ ...EVENTO, engine_used: 'kling4' }, { modelo: H3, motivo: 'x', klingId: 'y' }) === null && B.seloComMotorReal3011({ ...EVENTO, engine_used: 'omni' }, { modelo: H3, motivo: 'x', klingId: 'y' }) === null, 'M2 evento do Kling/Gemini mudou')
  // M3
  const db = bancoDeMentira({ ...EVENTO })
  const gravou = await B.gravarMotorRealDaReserva3011(db, { jobId: JOB, userId: USER, modelo: H3, motivo: 'provider_failed', klingId: 'k' })
  const id = await B.idDoEventoDoFilmeGratis(USER, JOB)
  ok(gravou === true && db.gravados.length === 1 && db.gravados[0].valor?.metadata?.motor_real === 'h3_max_turbo' && db.gravados[0].filtros.id === id && db.gravados[0].filtros.name === 'free_film_engine_used', `M3 gravação: ${JSON.stringify(db.gravados)}`)
  const vazio = bancoDeMentira(null)
  ok(await B.gravarMotorRealDaReserva3011(vazio, { jobId: JOB, userId: USER, modelo: H3, motivo: 'x', klingId: 'k' }) === false && vazio.gravados.length === 0, 'M3 sem evento gravou')
  // M4
  const n = (fb.match(/await args\.db\.rpc\('transition_kling4_trial_fallback'[^\n]*\n\s*try \{ await gravarMotorRealDaReserva3011\(args\.db,/gu) ?? []).length
  ok(n === 2, `M4 a gravação do motor real depois da RPC nos dois caminhos (achei ${n})`)
  return f
}
const fb = lf(fs.readFileSync(FB, 'utf8'))
const base = await checagens(carrega(null), fb)
if (base.length) { console.error('FAIL\n' + base.join('\n')); process.exit(1) }
console.log('ok · M1-M4 passam na ponta')
const MUT = [
  ['o H3 não reconhecido', (s) => s.replace("if (/minimax\\/h3-max-turbo\\//u.test(m)) return 'h3_max_turbo'", '')],
  ['engine_used trocado', (s) => s.replace("return { ...atual, motor_real: real,", "return { ...atual, engine_used: real, motor_real: real,")],
  ['grava em evento do Kling 4', (s) => s.replace("if (!atual || atual.engine_used !== 'seedance15_fallback') return null", 'if (!atual) return null')],
]
let vivos = 0
for (const [nome, troca] of MUT) {
  const src = lf(fs.readFileSync(MOD, 'utf8'))
  if (troca(src) === src) { console.error('MUTANTE NÃO APLICOU: ' + nome); vivos++; continue }
  if (!(await checagens(carrega(troca), fb)).length) { console.error('MUTANTE VIVO: ' + nome); vivos++ } else console.log('morto · ' + nome)
}
{ const semReparo = fb.replace(/(try \{ await args\.db\.rpc\('transition_kling4_trial_fallback'[^\n]*\n)\s*try \{ await gravarMotorRealDaReserva3011[^\n]*\n/u, '$1')
  if (semReparo === fb || !(await checagens(carrega(null), semReparo)).length) { console.error('MUTANTE VIVO: o caminho de reparo sem a gravação'); vivos++ } else console.log('morto · o caminho de reparo sem a gravação') }
if (vivos) { console.error(`FAIL · ${vivos} mutante(s) vivo(s)`); process.exit(1) }
console.log(`PASS · ${MUT.length + 1} mutantes mortos`)
process.exit(0)
