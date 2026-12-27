// O banco (Supabase) e a Stripe de mentira, por HTTP, para o site de verdade montado. Nada fala com a produção. node falso.mjs <pasta do código> <arquivo de registro>
import http from 'node:http'
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
const [, , pasta, registro] = process.argv, { faturasDaStripe } = await import(pathToFileURL(pasta + '/scripts/test-support/faturas-da-stripe-2712.mjs').href)
const U = '11111111-1111-4111-8111-111111111111', DIA = 86400, MES = 30 * DIA, agora = () => Math.floor(Date.now() / 1000), anota = (o) => fs.appendFileSync(registro, JSON.stringify(o) + '\n')
const usuario = { id: U, aud: 'authenticated', role: 'authenticated', email: 'cliente@exemplo.test', email_confirmed_at: '2026-11-01T00:00:00Z', created_at: '2026-11-01T00:00:00Z', app_metadata: { provider: 'email' }, user_metadata: {}, identities: [] }
let tabelas, sub, F, semGravar = false, demora = 0, adianta = 0
/** Uma pessoa no Creator (ou no Studio), com `dias` pela frente e `usou` créditos do mês. */
function pessoa({ usou = 75, dias = 20, recarga = 0, naoGrava = false, teste = false, plano = 'basic', saldo = null, livre = false, filmes = 0 } = {}) {
  const [cota, preco] = { basic: [150, 1900], pro: [320, 3900] }[plano]
  semGravar = naoGrava; demora = 0; adianta = 0
  const inicio = agora() - (30 - dias) * DIA
  F = faturasDaStripe({ agora, mes: MES }); sub = { id: 'sub_teste', object: 'subscription', status: 'active', customer: 'cus_teste', collection_method: 'charge_automatically', cancel_at_period_end: false, cancel_at: null, pause_collection: null, schedule: null, discounts: [], current_period_start: inicio, current_period_end: inicio + MES, metadata: { supabase_user_id: U, tier: plano, plan_credits: String(cota) },
    items: { object: 'list', data: [{ id: 'si_teste', object: 'subscription_item', quantity: 1, discounts: [], price: { id: 'price_teste', object: 'price', currency: 'usd', unit_amount: preco, product: 'prod_' + plano, recurring: { interval: 'month', interval_count: 1 } } }] }, latest_invoice: { id: 'in_abertura', object: 'invoice', status: 'paid', billing_reason: 'subscription_create' } }
  sub.latest_invoice.lines = F.abertura({ ...sub, latest_invoice: null })
  tabelas = { profiles: [{ id: U, email: usuario.email, plan: plano, is_pro: true, has_paid: true, video_credits: cota - usou + recarga, credit_rule: null, stripe_customer_id: 'cus_teste', stripe_subscription_id: 'sub_teste', paypal_subscription_id: null, paddle_subscription_id: null, created_at: '2026-11-01T00:00:00Z' }],
    credit_debits: usou ? [{ render_id: 'cinematic-1', user_id: U, kind: 'video', amount: usou, credit_rule: null, refunded_at: null, created_at: new Date((inicio + DIA) * 1000).toISOString() }] : [], season_charges: [], events: [], stripe_events: [] }
  if (teste) { sub.status = 'trialing'; sub.trial_end = agora() + 4 * DIA; Object.assign(tabelas.profiles[0], { plan: 'basic_trial', video_credits: 80 }); tabelas.credit_debits = [] }
  if (saldo !== null) tabelas.profiles[0].video_credits = saldo
  if (livre) Object.assign(tabelas.profiles[0], { plan: 'free', is_pro: false, has_paid: false, video_credits: saldo ?? 0, stripe_customer_id: null, stripe_subscription_id: null, trial_status: 'downgraded', trial_ends_at: '2026-12-10T00:00:00Z', trial_credits_used: 10, trial_credits_granted: 10, avatar_credits: 0 }), tabelas.credit_debits = []
  tabelas.videos = Array.from({ length: filmes }, (_, i) => ({ id: '22222222-2222-4222-8222-22222222222' + i, user_id: U, status: 'completed', title: 'The lighthouse', topic: 'A lighthouse keeper', prompt: 'A lighthouse keeper lights the lamp.', script: 'A lighthouse keeper lights the lamp.', video_url: null, thumbnail_url: null, duration: 60, quality: 'cinematic_ai', engine: 'seedance', created_at: '2026-12-20T00:00:00Z' }))
}
pessoa()
const le = (req) => new Promise((ok) => { let t = ''; req.on('data', (d) => (t += d)); req.on('end', () => ok(t)) })
const valor = (l, c) => { const [col, ...j] = c.split(/->>?/); return j.reduce((v, k) => v?.[k], l[col]) ?? null }
const bate = (l, c, f) => { const nao = f.startsWith('not.'), g = nao ? f.slice(4) : f, i = g.indexOf('.'), op = g.slice(0, i), v = g.slice(i + 1), x = valor(l, c); const r = op === 'eq' ? String(x) === v : op === 'neq' ? String(x) !== v : op === 'is' ? (v === 'null' ? x === null : String(x) === v) : op === 'gte' ? String(x) >= v : op === 'gt' ? String(x) > v : op === 'lt' ? String(x) < v : op === 'lte' ? String(x) <= v : op === 'in' ? v.slice(1, -1).split(',').map((s) => s.replace(/^"|"$/g, '')).includes(String(x)) : op === 'like' || op === 'ilike' ? new RegExp('^' + v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%|\\\*/g, '.*') + '$', 'i').test(String(x)) : true; return nao ? !r : r }
const FORA = new Set(['select', 'order', 'limit', 'offset', 'or', 'and', 'columns', 'on_conflict'])
http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x'), corpo = await le(req), manda = (status, o, h = {}) => { res.writeHead(status, { 'content-type': 'application/json', 'access-control-allow-origin': req.headers.origin ?? '*', 'access-control-allow-headers': req.headers['access-control-request-headers'] ?? '*', 'access-control-allow-methods': '*', 'access-control-allow-credentials': 'true', 'access-control-expose-headers': '*', ...h }); res.end(req.method === 'HEAD' || status === 204 ? undefined : JSON.stringify(o)) }
  if (req.method === 'OPTIONS') return manda(204)
  if (url.pathname === '/__pessoa') { pessoa(JSON.parse(corpo || '{}')); return manda(200, { ok: true }) }
  if (url.pathname === '/__stripe') { const o = JSON.parse(corpo || '{}'); demora = o.demora ?? 0; adianta = o.adianta ?? 0; return manda(200, { ok: true }) }
  if (url.pathname === '/__grava') { semGravar = false; return manda(200, { ok: true }) }
  if (url.pathname === '/__estado') return manda(200, { perfil: tabelas.profiles[0], sub, esperando: F.esperando, faturas: F.faturas })
  if (url.pathname === '/auth/v1/user') return req.headers.authorization?.includes('.') ? manda(200, usuario) : manda(401, { code: 401, msg: 'no user' })
  if (url.pathname.startsWith('/auth/v1/')) return manda(200, {})
  if (url.pathname.startsWith('/rest/v1/rpc/')) {
    const nome = url.pathname.split('/').pop(), a = JSON.parse(corpo || '{}'); anota({ banco: 'rpc', nome, a }); if (nome !== 'grant_purchase_2612') return manda(200, null)
    if (semGravar) return manda(500, { message: 'timeout' })
    const p = tabelas.profiles[0], antes = p.video_credits, marca = 'checkout_fulfilled:' + a.p_session; if (tabelas.stripe_events.some((l) => l.id === marca)) return manda(200, { state: 'already', before: antes, after: antes }); Object.assign(p, { plan: a.p_plan, video_credits: antes + a.p_credits }); tabelas.stripe_events.push({ id: marca }); return manda(200, { state: 'granted', before: antes, after: p.video_credits })
  }
  const nome = url.pathname.replace('/rest/v1/', ''), linhas = (tabelas[nome] ??= []), filtros = [...url.searchParams].filter(([k]) => !FORA.has(k)), acha = () => linhas.filter((l) => filtros.every(([c, f]) => bate(l, c, f))), um = req.headers.accept?.includes('vnd.pgrst.object'), sai = (l) => (um ? (l.length === 1 ? manda(200, l[0]) : manda(406, { code: 'PGRST116', message: 'no rows', details: `Results contain ${l.length} rows` })) : manda(200, l, { 'content-range': l.length ? `0-${l.length - 1}/${l.length}` : '*/0' }))
  if (req.method === 'GET' || req.method === 'HEAD') return sai(acha())
  if (req.method === 'POST') { const novas = [].concat(JSON.parse(corpo || '[]')); if (nome === 'stripe_events' && novas.some((n) => linhas.some((l) => l.id === n.id))) return manda(409, { code: '23505', message: 'duplicate key' }); linhas.push(...novas.map((n) => ({ received_at: new Date().toISOString(), created_at: new Date().toISOString(), ...n }))); return req.headers.prefer?.includes('return=representation') ? sai(novas) : manda(201, null) }
  if (req.method === 'PATCH') { const l = acha(); for (const x of l) Object.assign(x, JSON.parse(corpo)); return req.headers.prefer?.includes('return=representation') ? sai(l) : manda(204) }
  if (req.method === 'DELETE') { const l = acha(); tabelas[nome] = linhas.filter((x) => !l.includes(x)); return manda(204) }
  manda(405, {})
}).listen(54321, () => console.log('banco de mentira em 54321'))

/** items[0][price_data][currency]=usd → objeto. Número inteiro vira número. */
const formulario = (t) => { const o = {}; for (const [k, v] of new URLSearchParams(t)) { const partes = k.replace(/\]/g, '').split('['), fim = partes.pop(); let x = o; for (const p of partes) x = x[p] ??= {}; x[fim] = /^-?\d+$/.test(v) ? Number(v) : v } const lista = (x) => { if (!x || typeof x !== 'object') return x; const ks = Object.keys(x); for (const k of ks) x[k] = lista(x[k]); return ks.length && ks.every((k, i) => k === String(i)) ? ks.map((k) => x[k]) : x }; return lista(o) }
http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x'), corpo = await le(req), p = formulario(corpo), manda = (o, status = 200) => { res.writeHead(status, { 'content-type': 'application/json', 'request-id': 'req_teste' }); res.end(JSON.stringify(o)) }
  anota({ stripe: req.method + ' ' + url.pathname, versao: req.headers['stripe-version'], chave: req.headers['idempotency-key'], ...(corpo ? { corpo: decodeURIComponent(corpo.replace(/\+/g, ' ')) } : { pergunta: decodeURIComponent(url.search) }) })
  if (url.pathname === '/v1/products/search') return manda({ object: 'search_result', has_more: false, url: '/v1/products/search', data: [{ id: 'prod_' + /kineo_tier'\]:'([^']+)'/.exec(url.searchParams.get('query'))[1], object: 'product', active: true }] })
  if (url.pathname.startsWith('/v1/products/')) return manda({ id: url.pathname.split('/').pop(), object: 'product', active: true })
  if (url.pathname === '/v1/invoices/create_preview') { const c = await F.previa({ sub_teste: sub })(p); if (adianta) for (const l of c.lines.data) if (l.period) l.period = { start: l.period.start + adianta, end: l.period.end + adianta }; if (demora) await new Promise((r) => setTimeout(r, demora)); return manda({ id: 'upcoming_in_teste', object: 'invoice', status: 'draft', currency: 'usd', ...c, lines: { object: 'list', has_more: false, data: c.lines.data } }) }
  if (url.pathname === '/v1/invoices') return manda({ object: 'list', has_more: false, url: '/v1/invoices', data: (await F.lista({ subscription: url.searchParams.get('subscription') })).data })
  if (url.pathname === '/v1/invoiceitems') return manda({ object: 'list', has_more: false, url: '/v1/invoiceitems', data: (await F.itens.list({ pending: true })).data })
  if (url.pathname === '/v1/subscriptions/sub_teste' && req.method === 'GET') return manda({ ...sub, latest_invoice: url.search.includes('latest_invoice') ? sub.latest_invoice : sub.latest_invoice.id })
  if (url.pathname === '/v1/subscriptions/sub_teste') { const c = F.conta(sub, p, F.avulsas(p.add_invoice_items)); Object.assign(sub.metadata, p.metadata); sub.items.data[0].price.unit_amount = p.items[0].price_data.unit_amount; if (c.mesNovo) Object.assign(sub, { current_period_start: agora(), current_period_end: c.fim }); F.leva(sub); sub.latest_invoice = { id: 'in_troca', object: 'invoice', status: 'paid', billing_reason: 'subscription_update', subscription: sub.id, currency: 'usd', amount_paid: c.total, total: c.total, created: agora(), subscription_details: { metadata: { ...sub.metadata } }, lines: { object: 'list', has_more: false, data: c.linhas } }; F.faturas.push(sub.latest_invoice); return manda(sub) }
  manda({ error: { type: 'invalid_request_error', message: 'rota que a Stripe de mentira não conhece: ' + req.method + ' ' + url.pathname } }, 404)
}).listen(54322, () => console.log('Stripe de mentira em 54322'))
