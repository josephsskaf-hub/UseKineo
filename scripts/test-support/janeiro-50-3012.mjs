// JANEIRO-50-3012 — as telas de verdade, com os efeitos vivos, sobre as rotas de verdade. Só a conta, a Stripe, o relógio e a rede são de mentira.
// Quem usa: scripts/test-janeiro-50-3012.mjs (a tabela situação × hora, a virada com a página aberta e as contraprovas).
import React from 'react'
import { AsyncLocalStorage } from 'node:async_hooks'
import { createRequire } from 'node:module'
import { abrir } from './tela-viva-2312.mjs'
import { maisTelas } from './janeiro-50-telas-3012.mjs'
const { loader } = createRequire(import.meta.url)('../../docs/recreate-0911/test-recreate.cjs')
const h = React.createElement

export const HORA = 3_600_000, DIA = 24 * HORA
export const VIRA = Date.parse('2027-01-01T05:00:00.000Z'), ACABA = Date.parse('2027-02-01T05:00:00.000Z')
const DateReal = globalThis.Date, nativos = { setTimeout, clearTimeout, setInterval, clearInterval, fetch: globalThis.fetch }
const ADMIN = { NEXT_PUBLIC_SUPABASE_URL: 'https://offline.invalid', SUPABASE_SERVICE_ROLE_KEY: 'offline-only' }

/** Quem está aqui dentro é o servidor: lê a hora certa, mesmo com o aparelho da pessoa errado. */
const casa = new AsyncLocalStorage(), noServidor = (f) => casa.run(true, f)
/** O relógio do mundo: Date, performance.now e os timers andam juntos, só quando o teste manda. `aparelho` = quanto o relógio do celular está errado, em ms (o do servidor está sempre certo).
 *  `dorme` = o computador fechado: a hora passa e nenhum timer toca; `parado`: nem o performance.now anda, como em alguns computadores. */
export function relogio(agora, { aparelho = 0 } = {}) {
  let t = agora, seq = 0, dormido = 0
  const hora = () => t + (casa.getStore() ? 0 : aparelho)
  const nasceu = agora, fila = new Map(), perf = globalThis.performance, now = perf.now
  const arma = (repete) => (fn, ms = 0) => { const id = ++seq; fila.set(id, { fn, quando: t + Math.max(0, Number(ms) || 0), cada: repete ? Math.max(1, Number(ms) || 1) : 0 }); return id }
  globalThis.Date = class extends DateReal { constructor(...a) { if (a.length) super(...a); else super(hora()) } static now() { return hora() } }
  perf.now = () => t - nasceu - dormido
  Object.assign(globalThis, { setTimeout: arma(false), setInterval: arma(true), clearTimeout: (id) => { fila.delete(id) }, clearInterval: (id) => { fila.delete(id) } })
  return {
    agora: () => t,
    /** Anda até `ms` à frente, tocando cada timer na hora dele. `entre` roda depois de cada um (a tela assenta). */
    async anda(ms, entre = async () => {}) {
      const ate = t + ms
      for (let i = 0; i < 20_000; i++) {
        const [id, prox] = [...fila].sort((a, b) => a[1].quando - b[1].quando || a[0] - b[0])[0] ?? []
        if (!prox || prox.quando > ate) break
        t = Math.max(t, prox.quando)
        if (prox.cada) prox.quando = t + prox.cada; else fila.delete(id)
        prox.fn(); await entre()
      }
      t = Math.max(t, ate); await entre()
    },
    /** Toca já os timers que faltavam até `ms`, sem a hora passar: a tela que espera alguns segundos para perguntar algo. */
    async toca(ms, entre = async () => {}) { for (const [id, x] of [...fila]) if (!x.cada && x.quando - t <= ms) { fila.delete(id); x.fn(); await entre() } },
    dorme(ms, { parado = false } = {}) { t += ms; if (parado) dormido += ms; for (const x of fila.values()) x.quando += ms },
    para() { globalThis.Date = DateReal; perf.now = now; Object.assign(globalThis, nativos) },
  }
}

export const REGRA = 'lib/billing/monthlyFirstMonthOffer.ts'
const missing = { name: 'AuthSessionMissingError', message: 'Auth session missing!' }

/** As rotas de verdade que as telas leem. `pessoa` = null (visitante) ou { id, criada, perfil, assinaturas }. */
export function servidor({ pessoa = null, parceiro = false, moeda = 'usd', upi = false, india = null, fontes = {}, rede: pane = null }) {
  const user = pessoa && { id: pessoa.id, email: 'pessoa@exemplo.test', created_at: pessoa.criada, app_metadata: {}, user_metadata: {} }
  const perfil = { plan: 'free', has_paid: false, is_pro: false, stripe_customer_id: null, stripe_subscription_id: null, paypal_subscription_id: null, paddle_subscription_id: null, trial_status: 'region_paid_only', video_credits: 0, signup_country: null, last_country: null, ...pessoa?.perfil }
  const cenas = [{ label: 'HOOK', text: 'A boat at night', image: ADMIN.NEXT_PUBLIC_SUPABASE_URL + '/storage/v1/object/public/x/1.jpg' }]
  const linhas = { profiles: [perfil], events: [] }
  const db = (tabela) => {
    const q = { filtros: [], select() { return q }, eq(k, v) { q.filtros.push([k, v]); return q }, in: () => q, gte: () => q, lte: () => q, order: () => q, limit: () => q, contains: () => q, not: () => q, is: () => q, insert: async () => ({ error: null }),
      async single() { return user && linhas[tabela]?.[0] ? { data: linhas[tabela][0], error: null } : { data: null, error: { message: 'none' } } }, maybeSingle: () => q.single(),
      then(ok, no) { const previa = tabela === 'events' && q.filtros.some(([k, v]) => k === 'name' && v === 'scene_preview_shown'); return Promise.resolve({ data: previa ? [{ metadata: { scenes: cenas, idea: 'A boat', script: 'A boat at night.', language: 'en' } }] : [], error: null, count: 0 }).then(ok, no) } }
    return q
  }
  const cliente = { auth: { getUser: async () => (user ? { data: { user }, error: null } : { data: { user: null }, error: missing }) }, from: db }
  const pedidos = []
  const stripe = {
    subscriptions: { list: async () => { pedidos.push('subscriptions.list'); return { data: pessoa?.assinaturas ?? [], has_more: false } } },
    customers: { retrieve: async (id) => ({ id, metadata: { supabase_user_id: user?.id } }) },
    coupons: { retrieve: async (id) => { pedidos.push('coupons.' + id); return { id, valid: true, percent_off: 30, duration: 'once' } } },
  }
  const Resposta = { json: (corpo, init = {}) => ({ ok: (init.status ?? 200) < 400, status: init.status ?? 200, corpo, json: async () => JSON.parse(JSON.stringify(corpo)) }) }
  const carrega = loader({
    'next/server': { NextResponse: Resposta }, 'next/headers': { cookies: () => ({ get: () => undefined }), headers: () => new Map() },
    '@/lib/supabase/server': { createClient: () => cliente }, '@supabase/supabase-js': { createClient: () => cliente }, '@/lib/stripe': { stripe },
    '@/lib/serverEvents': { writeServerEvent: async () => true }, '@/lib/internalAccounts': { contaDaCasaExata: () => false, isInternalEmail: () => false, INTERNAL_EXACT_EMAILS: [] },
  }, fontes)
  const env = (f) => noServidor(async () => { const antes = process.env; process.env = { ...antes, ...ADMIN }; try { return await f() } finally { process.env = antes } })
  const oferta = (url = '/api/offers/annual-welcome') => env(() => carrega('app/api/offers/annual-welcome/route').GET(new Request(new URL(url, 'https://www.usekineo.com'))))
  const achou = (corpo) => Resposta.json(corpo), nada = Resposta.json({}, { status: 404 })
  async function rede(url) {
    url = String(url)
    pedidos.push(url)
    const falha = pane?.(url, pedidos)
    if (falha) return falha === 'cai' ? Promise.reject(new TypeError('offline')) : falha
    if (url.startsWith('/api/offers/annual-welcome')) return oferta(url)
    if (url === '/api/affiliate/offer') return achou({ offer: parceiro ? { code: 'ABCDEFGH', partnerName: 'Ana' } : null })
    if (url === '/api/geo') return achou({ country: moeda === 'brl' ? 'BR' : upi ? 'IN' : 'US', currency: 'USD', region: 'standard', local_method: upi ? 'upi' : null, settlement_currency: moeda, first_film_country_eligible: !upi, india_offer: india })
    if (url === '/api/library/offer-currency') return user ? achou({ settlement_currency: moeda, region: 'standard' }) : nada
    if (url === '/api/credits') return user ? achou({ credits: 0, plan: 'free', hasPaid: perfil.has_paid, entitlementsResolved: true, isStarter: false, isCreator: false, isStudio: false, trialActive: false, trial: { showDowngradeModal: true, creditsGranted: 15, creditsUsedForDisplay: 15, phase: 'ended' } }) : nada
    if (url.startsWith('/api/videos?view=trial-ready-view')) return achou({ owner: user?.id, historyReliable: true, completedCount: 1, readyFilmId: filme })
    if (url === '/api/compose/active') return achou({ state: 'none', degraded: false })
    if (url.startsWith('/api/compose/clean-copy')) return achou({ video_id: new URL(url, 'https://x.test').searchParams.get('video_id'), status: 'stored', checkout_ready: true })
    if (url.startsWith('/api/scene-preview/pricing-strip')) return env(() => { const u = new URL(url, 'https://www.usekineo.com'); return carrega('app/api/scene-preview/pricing-strip/route').GET(Object.assign(new Request(u), { nextUrl: u })) })
    return nada
  }
  return { carrega, rede, oferta, env, pedidos, user, perfil, cliente, moeda, /** o que cada tela tinha desenhado quando fechou, com tags e atributos */ desenhos: [] }
}

/** Uma aba do navegador com a página montada, os efeitos vivos e a rede ligada ao servidor acima. */
export async function aba(srv, { fontes = {}, caminho = '/pricing', busca = '', sessao, prepara = () => {} } = {}) {
  const no = (tipo) => ({ tipo, open: false, showModal() { this.open = true }, close() { this.open = false }, focus() {}, pause() {}, load() {}, play: async () => {}, contains: () => false, querySelector: () => null, querySelectorAll: () => [], getBoundingClientRect: () => ({ top: 0, bottom: 10, left: 0, right: 10, width: 10, height: 10 }), setAttribute() {}, style: {}, scrollIntoView() {}, addEventListener() {}, removeEventListener() {} })
  const tab = abrir({ caminho, fontes, conta: () => srv.user?.id ?? null, comoNoNavegador: true, elemento: no, sessao })
  const ouvintes = new Map(), ouve = { addEventListener: (n, f) => (ouvintes.get(f) ?? ouvintes.set(f, new Set()).get(f)).add(n), removeEventListener: (n, f) => { ouvintes.get(f)?.delete(n) } }
  Object.assign(document, ouve, { visibilityState: 'visible', getElementById: () => null, body: { style: {}, appendChild() {} }, documentElement: { style: {}, lang: 'en', dataset: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, setAttribute() {}, removeAttribute() {}, getAttribute: () => null }, activeElement: null })
  Object.assign(window, ouve, { location: { search: busca, pathname: caminho, hash: '', origin: 'https://www.usekineo.com', href: 'https://www.usekineo.com' + caminho + busca, assign() {}, reload() {} }, innerHeight: 800, innerWidth: 390, setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout, setInterval: globalThis.setInterval, clearInterval: globalThis.clearInterval, dispatchEvent() {} })
  globalThis.HTMLElement ??= class {}
  window.fetch = globalThis.fetch = srv.rede
  const nav = tab.m('next/navigation')
  nav.useSearchParams = () => new URLSearchParams(busca)
  tab.m('next/link').default = ({ children, prefetch, scroll, replace, ...p }) => h('a', p, children)
  const sb = tab.m('@/lib/supabase/client')
  sb.createClient = () => ({ auth: { getUser: async () => ({ data: { user: srv.user } }), getSession: async () => ({ data: { session: srv.user && { user: srv.user } } }), onAuthStateChange: (f) => { queueMicrotask(() => f('INITIAL_SESSION', srv.user && { user: srv.user })); return { data: { subscription: { unsubscribe() {} } } } } }, from: srv.cliente.from, channel: () => ({ on() { return this }, subscribe() { return this } }), removeChannel() {} })
  tab.m('lib/checkoutTelemetry').useCheckoutLaunch = () => ({ pending: null, error: null, setError() {}, launch: () => true })
  prepara(tab)
  const assenta = async () => { for (let i = 0; i < 3; i++) await tab.assentar() }
  return {
    tab, assenta, m: tab.m,
    async monta(el) { await tab.montar(h('div', { 'data-raiz': 1 }, el)); await assenta() },
    texto: escrito,
    achar: tab.achar,
    /** A pessoa voltou para a aba. */
    async volta(como = ['visibilitychange', 'pageshow']) { for (const [f, ns] of [...ouvintes]) for (const n of [...ns]) if (como.includes(n)) f({ persisted: false }); await assenta() },
    /** O começo de um toque na página, antes de ele chegar a qualquer botão. */
    async encosta() { for (const [f, ns] of [...ouvintes]) if (ns.has('pointerdown')) f({ type: 'pointerdown' }); await assenta() },
    async fecha() { srv.desenhos.push(serie(tab.achar((p) => p['data-raiz'] === 1)[0])); await tab.desmontar() },
  }
}

/** O que o servidor escreve no HTML da home e do /create/film nesta hora: a mesma função e a mesma peça que as duas páginas usam (app/page.tsx e app/create/[tab]/page.tsx). */
export async function linhaNoServidor(fontes = {}, { comConta = false, lugar = 'home', children } = {}) {
  const { renderToStaticMarkup } = await import('react-dom/server')
  return noServidor(() => {
  const link = ({ children: c, prefetch, ...p }) => h('a', p, c)
  const l = loader({ 'next/link': { __esModule: true, default: link }, '@/components/InterfaceLanguage': { useUiCopy: () => (en) => en }, '@/lib/analytics': { trackEvent() { throw new Error('evento sem clique') } } }, fontes), L = l('components/growth/LinhaDeJaneiro')
  return renderToStaticMarkup(h(L.JaneiroNaPagina, { valor: comConta ? null : l('lib/growth/linhaDeJaneiro3012').janeiroParaVisitante(Date.now()) }, h(L.default, { lugar }, children)))
  })
}

const nada = () => null
/** O texto na ordem da tela, com um espaço em volta de cada peça: o relógio de uma linha não gruda no número da outra. */
const escrito = (no) => (no == null || typeof no === 'boolean' ? '' : Array.isArray(no) ? no.map(escrito).join('') : typeof no === 'object' ? ' ' + escrito(no.props?.children) + ' ' : String(no))
/** Um desenho inteiro em texto: etiquetas, atributos simples, estilos e palavras. É o que compara duas versões da mesma tela. */
const serie = (no) => (no == null || typeof no === 'boolean' ? '' : Array.isArray(no) ? no.map(serie).join('') : typeof no === 'object' ? '<' + String(no.type?.toString?.() ?? '') + Object.entries(no.props ?? {}).filter(([k, v]) => k !== 'children' && (['string', 'number', 'boolean'].includes(typeof v) || k === 'style')).map(([k, v]) => ' ' + k + '=' + (k === 'style' ? JSON.stringify(v) : v)).join('') + '>' + serie(no.props?.children) + '</>' : String(no))
const limpo = (t) => String(t).replace(/[\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim()
/** Todos os valores em dinheiro de um texto, na unidade mínima. */
export const valores = (t) => [...limpo(t).matchAll(/(R\$|\$)\s?([\d.,]*\d)/g)].map(([, moeda, n]) => Math.round(Number(moeda === 'R$' ? n.replace(/\./g, '').replace(',', '.') : n.replace(/,/g, '')) * 100))
const quanto = (hoje, cheio) => Math.round((1 - hoje / cheio) * 1000) / 10
export const PLANOS = ['starter', 'basic', 'pro']
const filme = '11111111-2222-3333-4444-555555555555'

/**
 * As telas. Cada uma diz, por plano, quanto o 1º mês custa hoje para esta pessoa: { [plano]: { hoje, fala } } em centavos, `fala` = o percentual escrito, quando ela
 * escreve um. Tela que não aparece para a pessoa = null. `cheio(plano)` = o preço de lista na moeda da compra.
 */
export const TELAS = {
  'planos (/pricing)': { async le(srv, o) {
    const a = await aba(srv, { ...o, caminho: '/pricing', busca: o.promo ? '?promo=' + o.promo : '', prepara: enxuta })
    await a.monta(h(a.m('app/pricing/PricingClient').default, { initialBilling: o.anual ? 'annual' : 'monthly', initialSignedIn: !!srv.user }))
    const r = {}
    for (const c of a.achar((p, t) => t === 'article' && PLANOS.includes(p['data-tier']))) {
      const t = limpo(a.texto(c)), forte = limpo(a.texto(dentro(c, (_p, x) => x === 'strong')[0]))
      const brl = /Charged in BRL: (R\$\s?[\d.,]+)( first month)?/.exec(t)
      r[c.props['data-tier']] = { hoje: brl && srv.moeda === 'brl' ? valores(brl[1])[0] : valores(forte)[0], fala: Number(/(\d+)% off your first month/.exec(t)?.[1]) || null, texto: t }
    }
    r.relogio = limpo(a.texto(a.achar((p) => p['data-testid'] === 'monthly-first-month-countdown')[0] ?? ''))
    r.fim = limpo(a.texto(a.achar((p) => p['data-testid'] === 'monthly-first-month-ended')[0] ?? ''))
    return o.vivo ? { a, r } : (await a.fecha(), r)
  } },
  'planos da home': { async le(srv, o) {
    const links = Object.fromEntries(PLANOS.map((p) => [p, { mensal: '/a', anual: '/b' }]))
    const a = await aba(srv, { ...o, caminho: '/', prepara: (tab) => Object.assign(tab.m('components/HomePricingCheckoutLink'), { default: ({ children, tier, ...p }) => h('a', p, children), HomePricingCheckoutGroup: ({ children }) => children }) }); await a.monta(h(a.m('components/homeZero/Planos').default, { signedIn: !!srv.user, links, incluido: {} }))
    const r = {}
    for (const c of a.achar((p, t) => t === 'article' && PLANOS.includes(p['data-tier']))) {
      const preco = dentro(c, (_p, x) => x === 'strong')[0], t = limpo(a.texto(c)), riscado = dentro(preco, (_p, x) => x === 's').length
      r[c.props['data-tier']] = { hoje: valores(a.texto(preco))[riscado], fala: Number(/(\d+)% off your first month/.exec(t)?.[1]) || null, texto: t }
    }
    return a.fecha().then(() => r)
  } },
  'botão das páginas de resposta': { soJaneiro: true, async le(srv, o) {
    const a = await aba(srv, { ...o, caminho: '/text-to-video-shorts' }); await a.monta(h(a.m('components/BuyCreatorCta').default, { page: 'x' }))
    const t = limpo(a.texto(a.achar((p) => p['data-kineo'] === 'buy-creator-cta')[0])), v = valores(t)
    return a.fecha().then(() => ({ basic: { hoje: /for the first month/.test(t) ? v[1] : v[0], fala: null, texto: t } }))
  } },
  'barra do topo': { so: 'conta', async le(srv, o) {
    const inicial = await srv.env(() => srv.carrega('lib/billing/annualWelcomeBarServer').readAnnualWelcomeBar(srv.cliente, srv.user))
    if (!inicial) return null
    const a = await aba(srv, { ...o, caminho: '/studio' }), le = () => { const t = limpo(a.texto(a.achar((p) => p['data-kineo'] === 'annual-welcome-bar')[0] ?? '')); return t ? { fala: Number(/(\d+)% off the first month/.exec(t)?.[1]) || null, texto: t } : null }
    let antes = null
    a.tab.m('components/Maestro2912').usePrimeiroHTML = () => true
    a.tab.m('components/Maestro2912').useMensagem = (_n, ativa) => { antes ??= inicial; return ativa === true }
    const primeiro = a.monta(h(a.m('components/AnnualWelcomeBar').default, { initial: inicial, placement: 'app' })); await primeiro
    const agora = le()
    return o.vivo ? { a, le, inicial } : (await a.fecha(), agora && { todos: { hoje: null, fala: agora.fala, texto: agora.texto }, inicial: { hoje: null, fala: inicial.percentOff ?? 30 } })
  } },
  'planos do desenho': { so: 'conta', async le(srv, o) {
    const a = await aba(srv, { ...o, caminho: '/create/cartoon' })
    await a.monta(h(a.m('components/kidsCartoon/CartoonPlanDialog').default, { previousChoice: null, rememberChoice() {}, character: { id: 'x', name: 'Fox', portrait: '/a.webp' }, duration: 30, story: '', compareHref: '/pricing', freeFilm: null, prepare: () => true, dismiss() {}, onActivated() {}, onSessionExpired: () => true }))
    const r = {}, botao = limpo(a.texto(a.achar((p) => 'data-cartoon-checkout' in p)[0]))
    a.achar((_p, x) => x === 'label').forEach((l, i) => { const v = valores(a.texto(l)); r[PLANOS[i]] = { hoje: v[0], fala: null, texto: limpo(a.texto(l)) } })
    if (valores(botao)[0] !== r.basic.hoje) r.basic.hoje = NaN // o botão tem de dizer o mesmo que o cartão
    return a.fecha().then(() => r)
  } },
  'conta (/account)': { so: 'conta', async le(srv, o) {
    const a = await aba(srv, { ...o, caminho: '/account', busca: '?tab=billing', prepara: (tab) => { tab.m('components/CargaLocal').default = () => nada; for (const p of ['billing/Month2AnnualOffer', 'billing/CancelSaveFlow', 'studio/QualityRefundNotice2712']) { try { tab.m('components/' + p).default = nada } catch { /* peça que esta tela não usa */ } } } })
    await a.monta(h(a.m('app/(dashboard)/account/AccountClient').default, { ownerId: srv.user.id, email: srv.user.email, isPro: false, hasPaid: srv.perfil.has_paid, generationsUsed: 1, hasStripeCustomer: false, createdAt: srv.user.created_at, planTier: 'free' }))
    const b = a.achar((p, x) => x === 'a' && p.href === '/pricing' && p.className === 'account-botao')[0], t = limpo(a.texto(b ?? ''))
    return a.fecha().then(() => (b ? { starter: { hoje: valores(t)[0], fala: null, texto: t } } : null))
  } },
  'volta do pagamento': { async le(srv, o) {
    const r = {}
    for (const tier of PLANOS) {
      const busca = '?tier=' + tier + '&billing=' + (o.anual ? 'annual' : 'monthly') + (o.moeda === 'brl' ? '&settle=brl' : '') + (o.promo ? '&promo=' + o.promo : '')
      const a = await aba(srv, { ...o, caminho: '/checkout/cancelled', busca, prepara: (tab) => { for (const p of ['Studio50OfferBanner', 'Offer290RescueCard', 'kidsCartoon/CartoonCheckoutBack', 'checkout/PerguntaSaidaCheckout']) tab.m('components/' + p).default = nada; tab.m('app/checkout/cancelled/CheckoutCancelObjectionTelemetry').default = nada; tab.m('components/checkout/SavedPlanActions').useSavedPlanRelease = () => false } })
      await a.monta(h(a.m('app/checkout/cancelled/page').default))
      const p = a.achar((x) => x.className === 'vp-preco')[0], t = limpo(a.texto(p ?? a.achar((_x, k) => k === 'main')[0]))
      r[tier] = { hoje: valores(t)[0], fala: null, texto: t.slice(0, 160) }
      await a.fecha()
    }
    return r
  } },
  'volta com o filme': { so: 'conta', async le(srv, o) {
    const a = await aba(srv, { ...o, caminho: '/checkout/cancelled' }); await a.monta(h(a.m('app/checkout/cancelled/StarterRetryTerms').default))
    const t = limpo(a.texto(a.achar((p) => 'data-starter-retry' in p)[0]))
    return a.fecha().then(() => ({ starter: { hoje: valores(t)[0], fala: Number(/(\d+)% off/.exec(t)?.[1]) || null, texto: t } }))
  } },
  'porta do filme pronto': { so: 'conta', async le(srv, o) {
    const a = await aba(srv, { ...o, caminho: '/studio/create' }), cotacao = a.m('components/growth/useSameFilmQuote').useSameFilmQuote, Porta = a.m('components/growth/PortaDoFilme2912').default
    const Tela = () => h(Porta, { videoId: filme, seconds: 15, texto: { state: 'none', scenes: [] }, quote: cotacao(srv.user.id), regra: 'filme', afterCheckout: false, title: 'T', button: 'B' })
    await a.monta(h(Tela))
    const le = () => limpo(a.texto(a.achar((p) => p.className === 'pf-terms')[0] ?? '')), t = le()
    return o.vivo ? { a, le } : (await a.fecha(), { starter: { hoje: valores(t)[0], fala: null, texto: t } })
  } },
  'versão completa': { so: 'conta', async le(srv, o) {
    const a = await aba(srv, { ...o, caminho: '/studio/create', prepara: (tab) => { tab.m('components/growth/ContinuacaoDoFilme').useContinuacao = () => ({ state: 'none', scenes: [], porta: false }) } })
    await a.monta(h(a.m('components/FilmReadyFullVersionUpsell').default, { videoId: filme, actor: srv.user.id, umaOferta: true, freeFilmSeconds: 15 }))
    const linha = a.achar((p) => p['data-kineo'] === 'film15-full-version-first-month')[0], t = limpo(a.texto(linha ?? a.achar((p) => p['data-kineo'] === 'film15-full-version-billing')[0]))
    return a.fecha().then(() => ({ starter: { hoje: valores(t)[0], fala: Number(/(\d+)% off/.exec(t)?.[1]) || null, texto: t } }))
  } },
  'baixar sem marca': { so: 'conta', async le(srv, o) {
    const a = await aba(srv, { ...o, caminho: '/studio/create' })
    await a.monta(h(a.m('components/growth/SameFilmDownloadOffer').SameFilmDownloadOffer, { actor: srv.user.id, film: filme, language: 'en', campaign: null, impression: { current: null } }))
    const t = limpo(a.texto(a.achar((p) => 'data-same-film-offer' in p)[0] ?? ''))
    return a.fecha().then(() => (t ? { starter: { hoje: valores(t)[0], fala: Number(/(\d+)% off/.exec(t)?.[1]) || null, texto: t } } : null))
  } },
  'caixa de presente': { so: 'conta', async le(srv, o) {
    const C = loader({}, o.fontes)('lib/ui/caixaPresente0511'), leituras = await C.lerCaixa(srv.rede), l = C.linhasDaCaixa(leituras, Date.now()).find((x) => x.id === 'anual')
    const m = /(\d+)% off your first month/.exec(l?.titulo ?? '')
    return m ? { todos: { hoje: null, fala: Number(m[1]), texto: l.titulo } } : null
  } },
  'janela de planos (parede)': { so: 'conta', async le(srv, o) {
    const a = await aba(srv, { ...o, caminho: '/studio/create', prepara: (tab) => { tab.m('components/checkout/ValorNoCheckout').FilmsMadeProof = nada; tab.m('components/offers/ConversionDialog').default = ({ children }) => h('div', null, children) } })
    await a.monta(h(a.m('components/offers/ConversionUpgrade').default, { currency: 'usd', region: 'standard', onClose() {}, onUpgrade() {}, onFilmPass: null, loading: false, error: null }))
    const r = {}
    a.achar((p, x) => x === 'button' && p['aria-pressed'] === undefined && /^(Starter|Creator|Studio)( plan, monthly)? · /.test(limpo(a.texto(p.children)))).forEach((b, i) => {
      const t = limpo(a.texto(b)), m = /(\d+)% off your first month · (\$[\d.]+) first month/.exec(t)
      r[PLANOS[i]] = { hoje: m ? valores(m[2])[0] : valores(t)[0], fala: m ? Number(m[1]) : null, texto: t.slice(0, 160) }
    })
    return a.fecha().then(() => r)
  } },
  'fim do teste': { so: 'conta', soJaneiro: true, async le(srv, o) {
    const a = await aba(srv, { ...o, caminho: '/library', prepara: (tab) => { tab.m('components/Maestro2912').useMensagem = (_n, v) => v === true; tab.m('lib/growth/umaSuperficie0912').podeMostrarAgora0912 = () => true } })
    await a.monta(h(a.m('components/TrialDowngradeModal').default, { userKey: 'k', actor: srv.user.id }))
    const b = a.achar((p) => 'data-trial-line' in p)[0], t = limpo(a.texto(b ?? ''))
    return a.fecha().then(() => (b ? { starter: { hoje: valores(t)[0], fala: null, texto: t } } : null))
  } },
  'faixa da prévia': { so: 'conta', soJaneiro: true, async le(srv, o) {
    const a = await aba(srv, { ...o, caminho: '/pricing', busca: '?from=scene_preview' }); await a.monta(h(a.m('components/PreviewPricingStrip').default, {}))
    const b = a.achar((p) => p['data-testid'] === 'region-preview-pricing-cta')[0], todo = limpo(a.texto(a.achar((p) => p['data-kineo'] === 'region-preview-pricing')[0] ?? '')), t = limpo(a.texto(b ?? ''))
    return a.fecha().then(() => (b ? { starter: { hoje: valores(t)[0], fala: null, texto: t, todo } } : null))
  } },
  'cartão depois de baixar': { so: 'conta', soJaneiro: true, async le(srv, o) {
    // HistoryClient e GenerateClient: o mesmo gancho e a mesma frase; o preço de cada um é conferido no texto deles, em test-janeiro-50-3012.
    const a = await aba(srv, { ...o, caminho: '/library' }), { useMetadeDeJaneiro = () => 0 } = a.m('components/pricing/usePrimeiroMes'), // o código de antes não tinha o gancho
      { cleanDownloadUpsellCopy } = a.m('lib/growth/downloadUpsell'), P = a.m('lib/checkoutPricing'), { monthlyFirstMonthMinor } = a.m(REGRA.slice(0, -3))
    const Tela = () => { const metade = useMetadeDeJaneiro(), cheio = P.getTierPrice('starter', 'usd'); return h('p', { 'data-x': 1 }, cleanDownloadUpsellCopy({ priceLabel: P.formatCheckoutMoney('usd', cheio), films: 2, guarantee: '', firstMonthLabel: metade > 0 ? P.formatCheckoutMoney('usd', monthlyFirstMonthMinor(cheio, metade)) : null }).button) }
    await a.monta(h(Tela)); const t = limpo(a.texto(a.achar((p) => p['data-x'] === 1)[0]))
    return a.fecha().then(() => ({ starter: { hoje: valores(t)[0], fala: null, texto: t } }))
  } },
  // A linha discreta: só para quem não tem conta, e só em janeiro. Diz o 1º mês do plano mais barato, o Starter. `nova` = a tela não existia antes desta oferta.
  'linha da home e do /create/film': { so: 'visita', nova: true, async le(_srv, o) {
    const t = await linhaNoServidor(o.fontes), v = valores(t)
    return v.length ? { starter: { hoje: v[0], fala: null, texto: t } } : null
  } },
  'linha das páginas de resposta': { so: 'visita', nova: true, async le(srv, o) {
    const a = await aba(srv, { ...o, caminho: '/how-much-do-youtube-shorts-pay' }); await a.monta(h(a.m('components/growth/LinhaDeJaneiro').default, { lugar: 'answer_top' }))
    const t = limpo(a.texto(a.achar((p) => p['data-linha-janeiro'] === 'answer_top')[0] ?? ''))
    return a.fecha().then(() => (t ? { starter: { hoje: valores(t)[0], fala: null, texto: t } } : null))
  } },
  'resposta do Claude e do ChatGPT': { so: 'visita', async le(srv, o) {
    const l = loader({}, o.fontes), F = noServidor(() => l('lib/mcp/connectorFacts2512').connectorFacts(l('lib/kineoFacts').getKineoFacts(), Date.now())), r = {}
    for (const p of F.plans) if (PLANOS.includes(p.id)) r[p.id] = { hoje: Math.round(Number(String(p.firstMonthOffer?.firstMonthUsd ?? p.monthlyUsd).replace(/[^\d.]/g, '')) * 100), fala: p.firstMonthOffer?.percentOff ?? null, texto: p.firstMonthOffer?.endsAt ?? '' }
    return r
  } },
}

Object.assign(TELAS, maisTelas({ aba, h, limpo, valores, dentro, filme, PLANOS }))

/** Dentro de um nó já desenhado. */
export function dentro(no, pred, fora = []) {
  if (Array.isArray(no)) no.forEach((n) => dentro(n, pred, fora))
  else if (no && typeof no === 'object') { if (typeof no.type === 'string' && pred(no.props, no.type)) fora.push(no); dentro(no.props?.children ?? null, pred, fora) }
  return fora
}

/** A página de planos sem as peças que não falam do preço dos três planos (menu, avisos de motor, tabela de motores, faixa do filme grátis): elas têm os testes delas. */
function enxuta(tab) {
  tab.m('components/CargaLocal').default = () => nada
  for (const p of ['PublicSiteHeader', 'pricing/ProximoFilmeNosPlanos', 'Kling4PaidNotice', 'Kling4TrialNotice', 'pricing/PricingIncludes0511', 'pricing/TrocaDePlano2712', 'pricing/PricingFilmeGratisTopo', 'pricing/PricingAccountCredits', 'studio/EpisodeReviewReturn', 'PricingSavedCheckout', 'Studio50OfferBanner', 'LiveStatsBadge']) tab.m('components/' + p).default = nada
  Object.assign(tab.m('components/pricing/TabelasDosPlanos'), { CreditosPorMotor: nada, ReferenciaDosPlanos: nada })
  tab.m('components/Kling4PaidNotice').useKling4PaidAvailability = () => null
}
