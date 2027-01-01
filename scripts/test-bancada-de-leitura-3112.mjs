// BANCADA-DE-LEITURA-3112 — sem rede, banco ou modelo de verdade.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const R = 'app/api/admin/bancada-de-leitura/route.ts'
const mundo = (troca = (s) => s) => {
  const w = { user: { id: 'u1', email: 'admin' }, linhas: [], gravadas: [], arquivos: [], semArquivo: false, semReserva: false, pedidos: [], leitura: null, lado: 0, pico: 0, resposta: () => ({ choices: [{ finish_reason: 'stop', message: { content: '{"a":1}' } }], usage: { prompt_tokens: 1000, completion_tokens: 100 } }) }
  const db = { storage: { from: (b) => { assert.equal(b, 'renders'); return { upload: async (p, c, o) => { if (w.semArquivo) return { error: {} }; w.arquivos.push([p, c, o]); return { error: null } }, getPublicUrl: (p) => ({ data: { publicUrl: 'https://s.test/' + p } }) } } }, from: (t) => { assert.equal(t, 'events'); const q = { select: () => q, eq: (k, v) => { assert.deepEqual([k, v], ['name', 'bancada_de_leitura_3112']); return q }, gte: (k) => { assert.equal(k, 'created_at'); return q },
    limit: async () => w.leitura ?? { data: [...w.linhas, ...w.gravadas], error: null },
    insert: (l) => ({ select: () => ({ single: async () => { if (w.semReserva) return { error: {} }; w.gravadas.push(l); return { data: { id: w.gravadas.length }, error: null } } }) }),
    update: (l) => ({ eq: async (k, id) => { assert.equal(k, 'id'); w.gravadas[id - 1] = { ...w.gravadas[id - 1], ...l }; return { error: null } } }) }; return q } }
  const load = createOfflineLoader({ source: (p, t) => (p === R ? troca(t) : t), globals: { setTimeout, clearTimeout }, mocks: {
    'next/server': { NextResponse: { json: (body, o) => ({ body, status: o?.status ?? 200 }) } },
    '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: w.user }, error: null }) } }) },
    '../_shared/db': { isAdminEmail: (e) => e === 'admin', serviceClient: () => db },
    '@/lib/openaiDireto2512': { openaiDireto2512: () => ({ chat: { completions: { create: async (corpo, op) => {
      w.pedidos.push({ corpo, op }); w.pico = Math.max(w.pico, ++w.lado)
      await new Promise((r) => setImmediate(r)); w.lado--
      return w.resposta(corpo)
    } } } }) },
  } })
  const post = (body, h = {}) => load(R).POST({ url: 'https://www.example.test/api', headers: new Headers({ 'content-type': 'application/json', origin: 'https://www.example.test', ...h }), json: async () => body })
  return { w, post }
}
const pedido = { modelo: 'luna', system: 'Read the story.', itens: ['A baker feeds a stray cat.'] }

async function provar(troca) {
  let { w, post } = mundo(troca)
  let r = await post(pedido)
  assert.equal(r.status, 200)
  assert.equal(r.body.itens[0].texto, '{"a":1}')
  assert.equal(w.pedidos[0].corpo.model, 'gpt-6-luna')
  assert.equal(w.pedidos[0].corpo.reasoning_effort, 'none')
  assert.equal(w.pedidos[0].corpo.store, false)
  assert.equal(w.pedidos[0].op.maxRetries, 0)
  assert.equal(w.gravadas.length, 1)
  assert.doesNotMatch(JSON.stringify(w.gravadas), /baker|Read the story|\{\\"a/, 'o texto não é gravado')
  assert.equal(w.gravadas[0].metadata.custo_usd, 0.00015)
  // Quem não é da casa não chega ao modelo nem ao banco.
  for (const [user, status] of [[null, 401], [{ id: 'c', email: 'cliente@example.test' }, 403]]) {
    ({ w, post } = mundo(troca)); w.user = user
    assert.equal((await post(pedido)).status, status)
    assert.deepEqual([w.pedidos.length, w.gravadas.length], [0, 0])
  }
  ({ w, post } = mundo(troca))
  assert.equal((await post(pedido, { origin: 'https://outro.test' })).status, 403)
  for (const ruim of [{ modelo: 'gpt-4o' }, { modelo: '__proto__' }, { system: '' }, { itens: [] }, { itens: Array(25).fill('x') }, { itens: [''] }, { schema: 'x' }, { max_tokens: 9000 }]) assert.equal((await post({ ...pedido, ...ruim })).status, 400, JSON.stringify(ruim))
  assert.equal(w.pedidos.length, 0)
  // O teto do dia fecha antes de gastar, e também quando não dá para ler o gasto.
  w.linhas = [{ metadata: { custo_usd: 2.9999 } }]
  assert.equal((await post({ ...pedido, modelo: 'sol', max_tokens: 3000 })).status, 429)
  w.linhas = [{ metadata: {} }]
  assert.equal((await post(pedido)).status, 429)
  w.leitura = { data: null, error: { message: 'x' } }
  assert.equal((await post(pedido)).status, 503)
  w.leitura = null; w.linhas = []
  assert.ok(w.gravadas.every((l) => l.metadata.custo_usd === 0), 'recusado não conta')
  w.semReserva = true
  assert.equal((await post(pedido)).status, 503)
  assert.equal(w.pedidos.length, 0)
  // Pedidos ao mesmo tempo nunca passam do teto juntos, e o esquema entra na conta.
  ;({ w, post } = mundo(troca))
  const grande = { ...pedido, modelo: 'sol', max_tokens: 3000, itens: Array(24).fill('x') }
  const juntos = await Promise.all([post(grande), post(grande), post(grande)])
  assert.ok(juntos.filter((x) => x.status === 200).length <= 2)
  ;({ w, post } = mundo(troca))
  w.linhas = [{ metadata: { custo_usd: 2.9 } }]
  assert.equal((await post({ ...pedido, modelo: '4o', schema: { type: 'object', description: 'y'.repeat(200_000) } })).status, 429)
  // Muitos itens: oito lado a lado, na ordem, e um erro não derruba os outros.
  ;({ w, post } = mundo(troca))
  w.resposta = (c) => { const n = Number(c.messages[1].content); if (n === 5) throw Object.assign(new Error('limite'), { status: 429 }); return { choices: [{ finish_reason: 'stop', message: { content: 'r' + n } }], usage: { prompt_tokens: 1, completion_tokens: 1 } } }
  r = await post({ ...pedido, itens: Array.from({ length: 24 }, (_, i) => String(i)), schema: { type: 'object' } })
  assert.equal(w.pico, 8)
  assert.deepEqual([...r.body.itens].map((x) => x.texto ?? x.erro), Array.from({ length: 24 }, (_, i) => (i === 5 ? 'http_429' : 'r' + i)))
  assert.equal(w.pedidos[0].corpo.response_format.json_schema.strict, true)
  assert.equal(w.arquivos.length, 0)
  // Tempo esgotado sem a conta do fornecedor: vale o pior custo. Recusa com código não custa.
  for (const [erro, caro] of [[new Error('tempo'), true], [Object.assign(new Error('x'), { status: 400 }), false]]) {
    ;({ w, post } = mundo(troca)); w.resposta = () => { throw erro }
    await post({ ...pedido, max_tokens: 3000 })
    assert.equal(w.gravadas[0].metadata.custo_usd > 0.0015, caro)
  }
  // Guardado: o texto fica no arquivo e a resposta traz só o resumo. Sem o arquivo, a resposta vem inteira.
  ;({ w, post } = mundo(troca))
  r = await post({ ...pedido, guardar: 'juiz-antes-2' })
  const [[caminho, conteudo, opcoes]] = w.arquivos
  assert.match(caminho, /^u1\/bancada\/[0-9a-f-]{36}-juiz-antes-2\.json$/)
  assert.equal(opcoes.contentType, 'application/json')
  assert.equal(JSON.parse(conteudo).itens[0].texto, '{"a":1}')
  assert.deepEqual([r.status, r.body.arquivo, r.body.itens[0].texto, r.body.itens[0].motivo], [200, 'https://s.test/' + caminho, undefined, 'stop'])
  w.semArquivo = true
  r = await post({ ...pedido, guardar: 'outro' })
  assert.deepEqual([r.body.arquivo, r.body.itens[0].texto], [undefined, '{"a":1}'])
  ;({ w, post } = mundo(troca))
  for (const guardar of ['', 'ab', '../fora', 'com espaco', 7, null]) assert.equal((await post({ ...pedido, guardar })).status, 400)
  assert.deepEqual([w.pedidos.length, w.arquivos.length], [0, 0])
}
await provar()
for (const [de, para] of [
  ["if (!isAdminEmail(user.email)) return nao('forbidden', 403)", ''], ["if (error || !user) return nao('unauthorized', 401)", "if (error || !user) return nao('unauthorized', 200)"],
  ['if (gasto > TETO_24H_USD)', 'if (false)'], ['if (!lido) { await fechar(0); return', 'if (!lido) { return'], ["if (reserva === null) return nao('gasto_ilegivel', 503)", ''], ['metadata: anotar(teto) })', 'metadata: anotar(0) })'], ['(b.schema ? JSON.stringify(b.schema).length : 0)', '0'], [': TETO_24H_USD), 0)', ': 0), 0)'],
  ['LADO_A_LADO = 8', 'LADO_A_LADO = 24'], ['Object.prototype.hasOwnProperty.call(MODELOS, b.modelo)', 'b.modelo in MODELOS'], ['itens: itens.length, ms,', 'itens, ms,'],
  ['/^[a-z0-9_-]{3,60}$/', '/^.+$/'], ['.then((r) => !r.error,', '.then(() => true,'], ['texto: undefined', 'x: 1'], ["if (typeof s !== 'number') incerto(i)", ''],
]) {
  assert.ok(readFileSync(R, 'utf8').replace(/\r/g, '').includes(de), de)
  await assert.rejects(provar((t) => t.replace(/\r/g, '').replace(de, () => para)), undefined, de)
}
assert.match(readFileSync(R, 'utf8'), /export const fetchCache = 'force-no-store'/)
console.log('BANCADA-DE-LEITURA-3112 ok, 15 mutantes')
