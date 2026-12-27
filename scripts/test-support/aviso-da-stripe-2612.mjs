// O aviso da Stripe pelo caminho de verdade: a rota app/api/stripe/webhook inteira, com a conta e as assinaturas do mundo de mentira da troca de plano (mundo-da-troca-2612.mjs) e as outras tabelas
// em memória. Sem rede. `troca` = a linha que uma contraprova estraga, como naquele mundo.
import assert from 'node:assert/strict'
import { createOfflineLoader } from './offline-ts-loader.mjs'

const copia = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)))
/** O pedaço do PostgREST que o webhook usa. `linhas.profiles` guarda a própria conta do mundo, e não uma cópia. */
export function banco(linhas, aoGravar = () => null) {
  const from = (nome) => {
    const filtros = [], q = { op: 'select', dado: null, corte: null }, lista = () => (linhas[nome] ??= []), valor = (l, c) => (c.includes('->>') ? l[c.split('->>')[0]]?.[c.split('->>')[1]] : l[c]) ?? null, batem = () => lista().filter((l) => filtros.every((f) => f(l)))
    const roda = () => {
      if (q.op === 'select') { const l = batem(); return { data: copia(q.corte === null ? l : l.slice(0, q.corte)), error: null } }
      const erro = aoGravar(nome, q); if (erro) return { data: null, error: erro }
      if (q.op === 'insert') { for (const l of [].concat(q.dado)) if (l.id != null && lista().some((x) => x.id === l.id)) return { data: null, error: { code: '23505', message: 'duplicate key' } }; lista().push(...copia([].concat(q.dado))); return { data: copia([].concat(q.dado)), error: null } }
      const l = batem(); if (q.op === 'delete') linhas[nome] = lista().filter((x) => !l.includes(x)); else for (const x of l) Object.assign(x, copia(q.dado)); return { data: copia(l), error: null }
    }
    const um = (falta) => async () => { const r = roda(); return r.error ? r : { data: r.data[0] ?? null, error: r.data[0] ? null : falta } }, b = {
      select: () => b, order: () => b, limit: (n) => { q.corte = n; return b }, insert: (d) => { q.op = 'insert'; q.dado = d; return b }, update: (d) => { q.op = 'update'; q.dado = d; return b }, delete: () => { q.op = 'delete'; return b },
      eq: (c, v) => { filtros.push((l) => valor(l, c) === v); return b }, neq: (c, v) => { filtros.push((l) => valor(l, c) !== v); return b }, is: (c, v) => { filtros.push((l) => valor(l, c) === v); return b }, in: (c, v) => { filtros.push((l) => v.includes(valor(l, c))); return b },
      lt: (c, v) => { filtros.push((l) => valor(l, c) < v); return b }, gte: (c, v) => { filtros.push((l) => valor(l, c) >= v); return b }, contains: (c, v) => { filtros.push((l) => Object.entries(v).every(([k, x]) => l[c]?.[k] === x)); return b },
      maybeSingle: um(null), single: um({ code: 'PGRST116', message: 'no rows' }), then: (ok, ruim) => Promise.resolve().then(roda).then(ok, ruim),
    }; return b
  }
  return { from }
}

const montados = new Map(); let atual = null, serie = 0
/** A rota é montada uma vez por contraprova, e lê sempre o mundo do aviso que está sendo entregue. */
function rota(troca) {
  const chave = troca ? troca[0] : ''; if (montados.has(chave)) return montados.get(chave)
  class Relogio extends Date { constructor(...a) { if (a.length) super(...a); else super(atual.hora.agora) } static now() { return atual.hora.agora } }
  const source = (a, t) => { if (!troca || troca[1] !== a) return t; assert.equal(t.split(troca[2]).length, 2, `contraprova "${troca[0]}" sem âncora única`); return t.replace(troca[2], () => troca[3]) }
  const L = createOfflineLoader({ source, globals: { Date: Relogio, setTimeout: (f) => setTimeout(f, 0), console: { log() {}, warn() {}, error: (...a) => (atual.erros ??= []).push(a.join(' ')) } }, env: { NEXT_PUBLIC_SUPABASE_URL: 'x', SUPABASE_SERVICE_ROLE_KEY: 'y', STRIPE_WEBHOOK_SECRET: 'z' }, mocks: {
    'next/server': { NextResponse: { json: (body, i) => ({ status: i?.status ?? 200, body }) } }, '@supabase/supabase-js': { createClient: () => ({ from: (t) => atual.banco.from(t), rpc: (nome, args) => atual.banco.rpc(nome, args) }) },
    '@/lib/stripe': { stripe: { webhooks: { constructEvent: (corpo) => JSON.parse(corpo) }, subscriptions: { retrieve: async (id) => copia(atual.subs[id]) } } },
  } })
  const R = L('app/api/stripe/webhook/route.ts'); montados.set(chave, R); return R
}
/** Entrega um aviso. O mesmo `id` de novo = a Stripe repetindo o mesmo aviso. `m.erros` = o que a rota escreveu como erro. */
export async function avisa(m, tipo, objeto, id = 'evt_' + ++serie) {
  atual = m; const R = rota(m.troca), corpo = JSON.stringify({ id, type: tipo, created: Math.floor(m.hora.agora / 1000), data: { object: objeto } })
  const r = await R.POST({ text: async () => corpo, headers: { get: () => 'assinado' } }); return { status: r.status, body: copia(r.body), id }
}
