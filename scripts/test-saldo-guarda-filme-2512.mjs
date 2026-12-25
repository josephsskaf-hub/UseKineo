// KINEO-SALDO-GUARDA-FILME-2512 — com o saldo do fornecedor zerado, o filme de 15 s recusado pelos dois motores vai para a fila (render_parked) em vez de se perder. A rota inteira, sem rede e sem banco.
// Um envio sem resposta pode ter virado trabalho pago: aí NADA muda, para nunca cobrar duas vezes.
import assert from 'node:assert/strict'
import { pedirFilme } from './test-support/rota-do-filme-2412.mjs'
const FALAS = ['Every night, a shy baker leaves a loaf of bread outside his door.', 'One morning, he finds an old iron key inside the empty basket.', 'The key opens a hidden pantry full of rare spices behind his oven.']
const ROTEIRO = `HOOK: [Pexels: bread basket] ${FALAS[0]}\n\nMICRO REWARD 1: [Pexels: old key] ${FALAS[1]}\n\nPAYOFF: [Pexels: pantry shelves] ${FALAS[2]}`
const CENAS = ['Wide shot. A shy baker crouches at his doorstep and sets a loaf into a basket under moonlight.', 'Medium shot. The baker lifts an old iron key out of the empty basket at sunrise, puzzled.', 'Wide shot. The baker turns the key and a hidden pantry full of spice jars opens behind his oven.']
const ia = (t) => (/\\"descriptions\\"/.test(t) ? JSON.stringify({ descriptions: CENAS }) : /casting/i.test(t) && /characters/.test(t) ? JSON.stringify({ characters: [] }) : null)
const J = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } })
const SALDO = () => J({ detail: 'User is locked. Reason: Exhausted balance. Top up your balance at fal.ai/dashboard/billing.' }, 403)
const ACESSO = () => J({ detail: 'model is locked for your account' }, 403)
const MODERACAO = () => J({ detail: [{ msg: 'content policy violation', type: 'content_policy_violation' }] }, 422)
const SEM_RESPOSTA = () => J({ detail: 'upstream error' }, 503)
const PRAZO = () => J({ detail: 'request timeout' }, 408)
const CORTADA = () => new Response(new ReadableStream({ start(c) { c.enqueue(new TextEncoder().encode('{"detail":"User is lock')); c.error(new Error('conexão cortada')) } }), { status: 403 })
const GEMINI = /queue\.fal\.run\/google\/gemini-omni-flash/, KLING = /queue\.fal\.run\/(?:fal-ai\/)?kling/
const ASSINANTE = { plan: 'creator', has_paid: true, trial_status: null, video_credits: 150 }
const motor = (gemini, kling) => (url) => (/\/requests\//.test(url) ? null : GEMINI.test(url) ? gemini?.() ?? null : KLING.test(url) ? kling?.() ?? null : null)
const filme = (redeAntes, o = {}) => pedirFilme({ email: 'a@example.org', script: ROTEIRO, idea: 'a shy baker finds a key in the basket', iaAntes: ia, redeAntes, ...o, corpo: { voice_mode: 'narrator', dialogue_or_ask: undefined, dialogue_idea: undefined, ...(o.corpo ?? {}) } })
const despacho = (r) => r.evento('cinematic_dispatch_result')[0]
let n = 0
const caso = async (nome, f) => { await f(); n++; console.log('ok    ' + nome) }

for (const [quem, o] of [['teste grátis', {}], ['assinante', { perfil: ASSINANTE }]]) await caso(`saldo zerado nos dois motores, ${quem}: o filme fica guardado, o crédito volta e o alarme sabe`, async () => {
  const r = await filme(motor(SALDO, SALDO), o)
  assert.deepEqual([r.status, r.json.parked, r.json.queued, r.json.charged, r.json.refunded, r.json.reason], [503, true, true, false, true, 'balance_quota'], JSON.stringify(r.json).slice(0, 300))
  assert.match(r.json.error, /Your film is saved/)
  const guardado = r.evento('render_parked'); assert.equal(guardado.length, 1); assert.equal(guardado[0].reason, 'balance_quota'); assert.match(JSON.stringify(guardado[0].request), /leaves a loaf of bread outside/)
  assert.equal(r.credito.reduce((a, b) => a + b, 0), 0)
  assert.deepEqual([despacho(r).balance_exhausted, despacho(r).reason_histogram.balance_quota, despacho(r).accepted, despacho(r).claim_action], [true, 2, 0, 'released'])
})
await caso('Gemini sem saldo e Kling aceita: o filme sai normal, sem fila e sem alarme', async () => {
  const r = await filme(motor(SALDO, null)); assert.equal(r.status, 200, JSON.stringify(r.json).slice(0, 300)); assert.equal(r.evento('render_parked').length, 0); assert.equal(despacho(r).balance_exhausted, false)
})
await caso('um dos envios sem resposta: não guarda (pode haver trabalho pago do outro lado)', async () => {
  for (const [g, k] of [[SALDO, SEM_RESPOSTA], [SEM_RESPOSTA, SALDO]]) { const r = await filme(motor(g, k)); assert.notEqual(r.status, 200); assert.equal(r.json.parked, undefined); assert.equal(r.evento('render_parked').length, 0) }
})
await caso('recusa que não é saldo: não guarda, e o alarme de saldo não toca', async () => {
  for (const f of [MODERACAO, ACESSO]) { const r = await filme(motor(f, f)); assert.notEqual(r.status, 200); assert.equal(r.json.parked, undefined); assert.equal(r.evento('render_parked').length, 0); assert.equal(despacho(r).balance_exhausted, false) }
})
await caso('o banco não grava a fila: a resposta não diz que o filme está guardado, e o crédito volta uma vez só', async () => {
  for (const o of [{}, { perfil: ASSINANTE }]) {
    const r = await filme(motor(SALDO, SALDO), { ...o, falhaAoGravar: (t, l) => t === 'events' && l.name === 'render_parked' })
    assert.deepEqual([r.status, r.json.parked, r.evento('render_parked').length], [503, false, 0]); assert.doesNotMatch(r.json.error, /saved|queue/i); assert.match(r.json.error, /Nothing started and your credits were refunded/)
    assert.deepEqual(r.credito.map(Math.sign), [-1, 1]); assert.equal(r.credito[0] + r.credito[1], 0)
  }
})
await caso('prazo esgotado do lado deles (408) ou recusa cortada no meio: não guarda; saldo só com a palavra deles', async () => {
  for (const [g, k, saldo] of [[SALDO, PRAZO, false], [PRAZO, SALDO, false], [PRAZO, PRAZO, false], [CORTADA, CORTADA, false], [SALDO, CORTADA, true]]) {
    const r = await filme(motor(g, k)); assert.notEqual(r.status, 200); assert.notEqual(r.json.parked, true); assert.equal(r.evento('render_parked').length, 0); assert.equal(despacho(r).balance_exhausted, saldo)
    assert.ok(r.credito.filter((x) => x > 0).length <= 1, 'nunca dois estornos')
  }
})
await caso('contraprova: sem o conserto, o filme se perde', async () => {
  const r = await filme(motor(SALDO, SALDO), { source: (f, t) => (f === 'app/api/generate-video-cinematic/route.ts' ? t.replace('      recusasViramDesfecho2512(ctxDespacho())', '      void 0') : t) })
  assert.equal(r.json.parked, undefined); assert.equal(r.evento('render_parked').length, 0)
})
console.log(`ok: saldo guarda o filme (${n} casos na rota inteira)`)
