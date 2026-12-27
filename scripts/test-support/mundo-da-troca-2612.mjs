// O mundo de mentira da troca de plano: a rota de verdade (app/api/stripe/change-plan) com a conta, a Stripe e o banco em memória. Usado por scripts/test-troca-de-plano-saldo-2612.mjs e
// scripts/test-troca-sobe-e-desce-2612.mjs. `troca` = [nome, arquivo, de, para]: a linha que uma contraprova estraga.
import assert from 'node:assert/strict'
import { avisa, banco } from './aviso-da-stripe-2612.mjs'
import { createOfflineLoader } from './offline-ts-loader.mjs'
export const ROTA = 'app/api/stripe/change-plan/route.ts', LIDO = 'lib/payments/sobreOLido.ts', RESERVA = 'lib/billing/reservaDaTroca2612.ts', TEXTOS = 'lib/growth/planSwitch.ts', U = 'u1', copia = (x) => JSON.parse(JSON.stringify(x)), MIN = 60_000, MES = 30 * 86_400

/** Um mundo: a conta, a Stripe (que aplica o pedido e chama `naStripe` antes de responder) e o banco (que chama `aoLer` e `aoGravar`). `hora` = o relógio, em ms, que só anda quando a cena manda.
 *  `vira` = o período acaba e a Stripe ainda não cobrou o novo; `cobra` = ela cobra, e o webhook dá a cota pelas funções de verdade. `avisos` = as faturas pagas de subida que a Stripe ainda não
 *  avisou, e `avisa(fatura, id)` entrega uma ao webhook de verdade. */
export function mundo({ conta = {}, trial = false, naStripe = () => {}, aoLer = () => {}, aoGravar = () => {}, aoReservar = () => null, aoSoltar = () => null, noMeioDaStripe = () => {}, aoGravarNoAviso = () => null, assinatura = {}, troca } = {}) {
  const perfil = { id: U, plan: 'starter', is_pro: true, stripe_subscription_id: 'sub_1', paypal_subscription_id: null, video_credits: 60, credit_rule: null, ...conta }, eventos = [], pedidos = [], reservas = [], caminho = [], agendado = [], avisos = [], linhas = { profiles: [perfil], events: [], stripe_events: [] }
  let leituras = 0, gravacoes = 0; const hora = { agora: Date.parse('2026-12-26T21:00:00Z') }
  class Relogio extends Date { constructor(...a) { if (a.length) super(...a); else super(hora.agora) } static now() { return hora.agora } }
  const tabelaDeReservas = () => { let op = null, linha = null; const filtros = [], b = { insert: (l) => { op = 'insert'; linha = copia(l); return b }, delete: () => { op = 'delete'; return b }, eq: (k, v) => { filtros.push((l) => l[k] === v); return b }, lt: (k, v) => { filtros.push((l) => l[k] < v); return b },
    then: (ok, ruim) => Promise.resolve().then(() => {
      if (op === 'insert') { const erro = aoReservar(); if (erro) return { error: erro }; if (reservas.some((l) => l.id === linha.id)) return { error: { code: '23505', message: 'duplicate key' } }; reservas.push(linha); caminho.push('reserva'); return { error: null } }
      const erro = aoSoltar(); if (erro) return { error: erro }; for (let i = reservas.length - 1; i >= 0; i--) if (filtros.every((f) => f(reservas[i]))) { reservas.splice(i, 1); caminho.push('solta') } return { error: null }
    }).then(ok, ruim) }; return b }
  const db = { from: (t) => { if (t === 'stripe_events') return tabelaDeReservas(); assert.equal(t, 'profiles'); let patch = null; const filtros = [], b = { select: () => b, update: (p) => { patch = p; return b }, eq: (k, v) => { filtros.push([k, v]); return b }, is: (k, v) => { filtros.push([k, v]); return b }, then: (ok, ruim) => b.maybeSingle().then(ok, ruim),
    maybeSingle: async () => {
      if (!patch) { const erro = aoLer(++leituras, perfil); return erro ? { data: null, error: erro } : { data: copia(perfil), error: null } }
      const erro = aoGravar(++gravacoes, perfil, patch); if (erro) return { data: null, error: erro }
      if (!filtros.every(([k, v]) => (perfil[k] ?? null) === (v ?? null))) return { data: null, error: null }
      Object.assign(perfil, copia(patch)); caminho.push('conta ' + patch.plan); return { data: { id: U }, error: null }
    } }; return b } }
  const sub = { id: 'sub_1', status: trial ? 'trialing' : 'active', schedule: null, metadata: { supabase_user_id: U, tier: String(perfil.plan).replace(/_trial$/, ''), outra: 'fica' }, items: { data: [{ id: 'si_1', price: { id: 'price_1', currency: 'usd', recurring: { interval: 'month' } } }] },
    collection_method: 'charge_automatically', customer: 'cus_1', current_period_start: 1_798_000_000, current_period_end: 1_798_000_000 + MES, latest_invoice: { id: 'in_1', status: 'paid', billing_reason: 'subscription_create' }, ...assinatura }
  const subs = { sub_1: sub }, stripe = { subscriptions: { retrieve: async (id, o) => { caminho.push('lê a Stripe'); const lida = copia(subs[id]); if (!o?.expand?.includes('latest_invoice')) lida.latest_invoice = lida.latest_invoice?.id ?? null; return lida }, update: async (id, p) => { const sub = subs[id]; pedidos.push(copia({ id, ...p })); for (const [k, v] of Object.entries(copia(p.metadata))) if (v === '') delete sub.metadata[k]; else sub.metadata[k] = v
    const preco = sub.items.data[0].price, novo = p.items[0].price_data, mudouDePreco = preco.unit_amount !== novo.unit_amount; Object.assign(preco, { currency: novo.currency, unit_amount: novo.unit_amount })
    caminho.push('Stripe ' + p.metadata.tier); if (p.proration_behavior === 'always_invoice') { const total = mudouDePreco ? 5000 : 0; sub.latest_invoice = { id: 'in_up' + pedidos.length, status: 'paid', billing_reason: 'subscription_update', subscription: id, currency: novo.currency, amount_paid: total, total, created: Math.floor(hora.agora / 1000), subscription_details: { metadata: copia(sub.metadata) } }; avisos.push(copia(sub.latest_invoice)) } await naStripe(perfil, pedidos.length, p.metadata.tier); return copia(sub) } },
    products: { search: async () => { noMeioDaStripe(); return { data: [{ id: 'prod' }] } } }, invoices: { createPreview: async () => ({ amount_due: 5000 }) }, subscriptionSchedules: { create: async () => ({ id: 'sched', phases: [] }), update: async (id, p) => { agendado.push(copia(p)); return { id } } } }
  const source = (a, t) => { if (!troca || troca[1] !== a) return t; assert.equal(t.split(troca[2]).length, 2, `contraprova "${troca[0]}" sem âncora única`); return t.replace(troca[2], () => troca[3]) }
  const L = createOfflineLoader({ source, globals: { Date: Relogio, setTimeout: (f) => setTimeout(f, 0) }, env: { NEXT_PUBLIC_SUPABASE_URL: 'x', SUPABASE_SERVICE_ROLE_KEY: 'y' }, mocks: { 'next/server': { NextResponse: { json: (body, i) => ({ status: i?.status ?? 200, body }) } }, '@supabase/supabase-js': { createClient: () => db },
    '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: { id: U } } }) }, from: db.from }) }, '@/lib/stripe': { stripe }, '@/lib/serverEvents': { writeServerEvent: async (e) => { eventos.push(copia(e)) } } } })
  sub.items.data[0].price.unit_amount ??= L('lib/checkoutPricing.ts').TIER_PRICES[sub.metadata.tier]?.usd
  const R = L(ROTA), clica = async (tier, mais = {}) => copia(await R.POST({ json: async () => ({ tier, ...mais }) }))
  const vira = () => { sub.current_period_start = sub.current_period_end; sub.current_period_end += MES; sub.latest_invoice = { id: 'in_' + sub.current_period_end, status: 'draft', billing_reason: 'subscription_cycle' }; sub.status = 'active' }
  const cobra = () => { sub.latest_invoice.status = 'paid'; const tier = sub.metadata.tier, cota = L('lib/billing/cotaDaRenovacao2612.ts').cotaDaRenovacao(tier, sub).creditos; // RENOVACAO-PELO-PLANO-2612 — o total cobrado não conta
    Object.assign(perfil, { plan: tier, video_credits: L('lib/credits/renewalBalance.ts').renewalBalance(perfil.video_credits, cota).balance }) }
  /** A descida agendada começa a valer na Stripe: a fase dela troca a metadata e o preço da assinatura. */
  const desce = () => { const f = agendado.at(-1).phases[1]; Object.assign(sub.metadata, copia(f.metadata)); sub.items.data[0].price.unit_amount = f.items[0].price_data.unit_amount }
  /** Outra compra passa a ser a assinatura da conta. A de antes continua viva na Stripe. */
  const entraOutra = (id = 'sub_2', conta = { plan: 'starter', video_credits: 60 }) => { subs[id] = { ...copia(sub), id, metadata: { supabase_user_id: U, tier: conta.plan } }; Object.assign(perfil, { stripe_subscription_id: id, ...conta }); return subs[id] }
  const m = { perfil, eventos, pedidos, reservas, caminho, agendado, avisos, linhas, sub, hora, troca, banco: banco(linhas, aoGravarNoAviso), avisa: (fatura, id) => avisa(m, 'invoice.payment_succeeded', fatura, id), R, L, C: L('lib/checkoutPricing.ts').TIER_CREDITS, clica, previa: (tier) => clica(tier, { preview: true }), vira, cobra, desce, entraOutra, subs, estado: async () => copia(await R.GET()), fim: () => [perfil.plan, perfil.video_credits, sub.metadata.tier] }; return m
}
export const registro = (m) => { const e = m.eventos.at(-1); return [e.name, e.metadata.ok, e.metadata.from, e.metadata.to, e.metadata.credits_before, e.metadata.credits_delta, e.metadata.profile_updated] }
/** Uma porta que abre quando a cena manda. */
export const porta = () => { let abre; const p = new Promise((r) => { abre = r }); return { p, abre } }, respira = () => new Promise((r) => setTimeout(r, 5))
