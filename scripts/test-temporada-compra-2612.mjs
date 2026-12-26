// TEMPORADA-2612 (T3) — a compra da temporada, com a rota, a página da Stripe e o aviso de pagamento de verdade. Sem rede, sem banco e sem Stripe: cada um é um dublê.
// O que o banco garante (uma história para uma pessoa, um pedido por pagamento) é provado num Postgres: scripts/test-temporada-compra-banco-2612.mjs.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const ler = p => readFileSync(p, 'utf8').replace(/\r\n/g, '\n'), simples = x => JSON.parse(JSON.stringify(x))
const COMPRA = 'lib/temporada2612/compra.ts', CARRINHO = 'lib/temporada2612/carrinho.ts', ROTA = 'app/api/temporada/comprar/route.ts', PAGINA = 'lib/stripe/temporadaCheckout.ts', PRECOS = 'lib/checkoutPricing.ts', AVISO = 'app/api/stripe/webhook/route.ts'
const EU = '00000000-0000-4000-8000-00000000000a', CAR = '00000000-0000-4000-8000-0000000000c1', PED = '00000000-0000-4000-8000-0000000000d1', CASA = 'casa@usekineo.com', AGORA = Date.parse('2026-12-26T10:00:00Z')
const lugares = ['the pier', 'the bakery', 'the clock tower', 'the empty school', 'the night train', 'the greenhouse', 'the frozen lake', 'the attic', 'the radio room', 'the old bridge', 'the harbour', 'the theatre']
const feitos = ['opens a locked drawer and finds her own shoe', 'hears a piano play inside a sealed wall', 'reads tomorrow on the baker’s calendar', 'counts nine chairs for eight guests', 'pulls a wet coat from a dry well', 'finds the mayor asleep under the stage', 'follows red thread across the ice', 'lifts a lid and sees fresh bread', 'dials a number that rings in her pocket', 'meets a boy who knows her song', 'cuts the rope before the bell falls', 'turns the last key and walks out']
const biblia = (n, m = {}) => ({ nome: 'Four Minutes', resumo: 'A night operator gets a call from her own number.', segredo: '', elenco: [{ nome: 'June', papel: 'operator', idade: 29, aparencia: 'dark curls and green eyes', roupa: 'yellow raincoat' }], lugares: lugares.slice(0, 5).map(nome => ({ nome, descricao: 'quiet and cold' })), objetos: [],
  episodios: Array.from({ length: n }, (_, i) => ({ titulo: ['Dry Coat', 'Sealed Wall', 'Baker’s Date', 'Ninth Chair', 'Deep Well', 'Sleeping Mayor', 'Red Thread', 'Warm Loaf', 'Pocket Ring', 'Borrowed Song', 'Cut Rope', 'Last Key'][i], linha: 'June ' + feitos[i] + '.', acontece: 'June ' + feitos[i] + '. Nobody else saw it.', fim: 'June looks back.', pergunta: 'Who was there first?', quem: ['June'], lugar: lugares[i % 5] })), ...m })
const ESC = { visual: 'photoreal', historia: 'mystery', episodios: 8, voz: 'narrador', lingua: 'en', elenco: 'criado', final: 'gancho' }
const cart = (m = {}) => ({ id: CAR, user_id: EU, story_id: null, episodes: 8, price_minor: 4900, currency: 'usd', attempt: 1, opened_at: new Date(AGORA - 5_000).toISOString(), stripe_session_id: null, order_id: null, bible: { segredo: 'NEVER' }, ...m })

/** Um mundo por prova: rota, página e banco de mentira, com o que cada um respondeu anotado. */
function mundo(x = {}) {
  const pediu = [], eventos = [], sessoes = x.sessoes ?? {}, criadas = [], quem = x.quem === undefined ? { id: EU, email: CASA } : x.quem
  let carrinho = x.carrinho === undefined ? cart() : x.carrinho
  const db = {
    rpc: async (n, a) => { pediu.push([n, simples(a)]); if (x.rpc?.[n]) return x.rpc[n](a, carrinho, c => { carrinho = c })
      if (n === 'season_open_cart_2612') return { data: carrinho, error: null }
      if (n === 'season_retry_cart_2612') { if (carrinho.attempt === a.p_attempt) carrinho = { ...carrinho, attempt: carrinho.attempt + 1, stripe_session_id: null, price_minor: a.p_price, currency: a.p_currency, opened_at: new Date(AGORA).toISOString() }; return { data: carrinho, error: null } }
      if (n === 'season_cart_session_2612') { if (carrinho.attempt !== a.p_attempt || (carrinho.stripe_session_id && carrinho.stripe_session_id !== a.p_session)) return { data: false, error: null }; carrinho = { ...carrinho, stripe_session_id: a.p_session }; return { data: true, error: null } }
      return { data: PED, error: null } },
    from: t => { const f = {}; const q = { select: () => q, eq: (c, v) => { f[c] = v; return q }, maybeSingle: async () => {
      if (x.falha === t) return { data: null, error: { message: 'down' } }
      if (t === 'season_stories') return { data: x.historia === undefined ? { episodes: Array(8).fill({}) } : x.historia, error: null }
      if (t === 'season_carts') return { data: carrinho && f.id === carrinho.id && f.user_id === carrinho.user_id ? carrinho : null, error: null }
      return { data: { email: quem?.email, stripe_customer_id: x.cliente ?? null }, error: null } } }; return q },
  }
  const stripe = { checkout: { sessions: {
    retrieve: async id => { pediu.push(['le', id]); if (x.semLer) throw new Error('timeout'); return sessoes[id] },
    create: async (p, o) => { criadas.push([simples(p), o.idempotencyKey]); if (x.stripeCai?.(criadas.length)) throw new Error(x.stripeCai(criadas.length)); return sessoes['cs_' + criadas.length] = { id: 'cs_' + criadas.length, status: 'open', url: 'https://pay.test/cs_' + criadas.length } } } } }
  const resp = { json: (b, i = {}) => ({ status: i.status ?? 200, b: simples(b) }), redirect: u => ({ status: 307, para: String(u) }) }
  const carrega = createOfflineLoader({ env: x.env ?? { STRIPE_SECRET_KEY: 'offline', INTERNAL: '1' }, globals: { Date: class extends Date { static now() { return AGORA } } }, source: x.muda ?? null, mocks: {
    '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: quem }, error: null }) } }) }, '@/lib/temporada2612/banco': { bancoDaTemporada2612: () => x.semBanco ? null : db }, 'next/server': { NextResponse: resp }, '@/lib/stripe': { stripe },
    '@/lib/serverEvents': { writeServerEvent: async e => { eventos.push(simples(e)); return true } }, '@/lib/safety/topicModeration': { moderateTopic: async a => { pediu.push(['crivo', a.text]); return { ok: !x.barra?.(a.text) } } },
    '@/lib/temporada2612/release': { temporadaVisivel2612: e => e === CASA } } })
  const h = { get: k => ({ 'x-vercel-ip-country': x.pais ?? 'US', 'accept-language': 'en' })[k] ?? null }
  const deps = { recordCheckoutEvent: async (n, u, m) => { eventos.push({ name: n, userId: u, metadata: simples(m) }) }, browserSessionIdFrom: () => 'aba-12345678', checkoutFailureReason: m => m, oneTimeIdempotencyKey: () => 'nao-usa' }
  return { pediu, eventos, criadas, db, carrega, agora: () => carrinho,
    compra: async b => carrega(ROTA).POST({ json: async () => b, headers: h }),
    paga: async (q = `cart=${CAR}`) => { const u = new URL('https://www.usekineo.com/api/stripe/checkout?pack=season_2612&' + q); return carrega(PAGINA).abrirPagamentoDaTemporada({ nextUrl: u, headers: h }, deps, () => AGORA) } }
}

/** O aviso da Stripe: a função POST de verdade, com o resto do arquivo injetado. */
async function aviso(x, texto, muda) {
  const arv = ts.createSourceFile(AVISO, texto, ts.ScriptTarget.Latest, true), post = arv.statements.find(n => ts.isFunctionDeclaration(n) && n.name?.text === 'POST'), codigo = ts.transpileModule(post.getText(arv), { compilerOptions: { module: 1, target: 9 } }).outputText
  const feito = [], vistos = new Set(x.repetido ? ['evt_1'] : []), C = class extends Error {}, exports = {}, nada = async () => {}, M = mundo({ muda, rpc: { season_pay_cart_2612: async a => { feito.push(['paga', simples(a)]); return x.cai ? { data: null, error: { message: 'season_cart_missing' } } : { data: PED, error: null } }, season_release_cart_2612: async a => { feito.push(['solta', simples(a)]); return { data: true, error: null } } } })
  const s = { id: 'cs_9', mode: 'payment', payment_status: x.pendente ? 'unpaid' : 'paid', currency: 'usd', amount_total: 4900, client_reference_id: EU, metadata: { pack: 'season_2612', supabase_user_id: EU, season_cart: CAR, ...x.meta } }
  const db = { rpc: M.db.rpc, from: t => ({ insert: async l => { if (t === 'stripe_events') { if (vistos.has(l.id)) return { error: { code: '23505' } }; vistos.add(l.id) } return { error: null } }, delete: () => ({ eq: async (_c, id) => { vistos.delete(id); return { error: null } } }), update: () => { feito.push(['mexe', t]); return { eq: async () => ({ error: null }) } }, select: () => { feito.push(['le', t]); return { eq: () => ({ single: async () => ({ data: null, error: null }) }) } } }) }
  const K = M.carrega(CARRINHO), P = M.carrega(COMPRA)
  vm.runInNewContext(codigo, { exports, process: { env: { STRIPE_WEBHOOK_SECRET: 'offline' } }, console: { log() {}, warn() {}, error() {} }, NextResponse: { json: (b, o) => ({ b, status: o?.status ?? 200 }) }, stripe: { webhooks: { constructEvent: () => ({ id: 'evt_1', type: x.tipo ?? 'checkout.session.completed', data: { object: s } }) } }, getAdminClient: () => db,
    checkoutPaymentIsSettled: v => v === 'paid', recordAsyncCheckoutState: nada, recordPaymentSuccess: nada, writeServerEvent: async () => true, markTrialConverted: async () => { feito.push(['converteu']) }, recordAffiliateCommission: async (_d, a) => { feito.push(['comissao', a.externalId, a.amountGross, a.paymentKind]) },
    isOneTimeItemSession: () => false, isKidsPackSession: () => false, isDfyOrderSession: () => false, isDfyFilms3Session: () => false, ehCompraDaTemporada: P.ehCompraDaTemporada, pagarTemporada2612: K.pagarTemporada2612, soltarTemporada2612: K.soltarTemporada2612, RetryableEntitlementError: C, RetryableAffiliateLedgerError: C, RetryableCheckoutAnalyticsError: C }, { timeout: 5000 })
  const r = async () => { try { return await exports.POST({ text: async () => '{}', headers: { get: () => 'assinatura' } }) } catch (e) { return { status: 'lancou', b: String(e?.message ?? e).slice(0, 80) } } }
  const um = await r(); return { um, dois: x.outraVez ? await r() : null, feito }
}

class Caiu extends Error {}
/** `so` = os assuntos a conferir. Com um defeito plantado, a primeira prova que cai já basta. */
async function provas(muda = null, so = ['preco', 'rota', 'pagina', 'aviso']) {
  const r = [], c = (n, v) => { if (muda && !v) throw new Caiu(n); r.push([n, Boolean(v)]) }, M = x => mundo({ ...x, muda }), texto = (muda ?? ((_f, t) => t))(AVISO, ler(AVISO))
  if (so.includes('preco')) {
  const { precoDaTemporada2612: preco, ehCompraDaTemporada: eh } = M().carrega(COMPRA)
  c('29, 49 e 69 dólares, uma vez só', [4, 8, 12].map(n => preco(n)?.texto).join() === '$29,$49,$69' && [4, 8, 12].map(n => preco(n)?.centavos).join() === '2900,4900,6900'); c('outro tamanho não se vende', [0, 1, 5, 7, 10, 'length', 'constructor'].every(n => preco(n) === null))
  c('reconhece só pela marca, nunca pelo valor', eh({ mode: 'payment', metadata: { pack: 'season_2612' } }) && !eh({ mode: 'payment', metadata: { pack: 'kids_pack' }, amount_total: 4900 }) && !eh({ mode: 'subscription', metadata: { pack: 'season_2612' } }) && !eh({ mode: 'payment', metadata: null }) && !eh(null))
  }
  // guardar o que vai ser pago
  if (so.includes('rota')) {
  { const m = M(), z = await m.compra({ temporada: biblia(8), escolhas: ESC, piloto: PED, preco: 1, price: 1, currency: 'brl' }), a = m.pediu.find(p => p[0] === 'season_open_cart_2612')?.[1].p
    c('devolve o endereço da página, sem a história', z.status === 200 && z.b.url === '/api/stripe/checkout?pack=season_2612&cart=' + CAR && Object.keys(z.b).join() === 'url')
    c('o preço sai da tabela; o do navegador não conta', a?.price_minor === 4900 && a.currency === 'usd' && a.episodes === 8 && a.user_id === EU && a.face_video_id === PED && a.bible.episodios.length === 8 && a.language === 'en' && !('story_id' in a))
    c('o texto da pessoa não entra no evento', m.eventos.length === 1 && m.eventos[0].name === 'season_checkout_opened' && !/June|Four Minutes|pier/.test(JSON.stringify(m.eventos)))
    c('a história inteira passa no crivo antes', ['Four Minutes', 'yellow raincoat', 'Deep Well', 'Warm Loaf', 'the clock tower'].every(t => m.pediu.some(p => p[0] === 'crivo' && p[1].includes(t))) && m.pediu.findIndex(p => p[0] === 'crivo') < m.pediu.findIndex(p => p[0] === 'season_open_cart_2612')) }
  for (const [n, usd] of [[4, 2900], [12, 6900]]) { const m = M({ carrinho: cart({ episodes: n, price_minor: usd }) }); await m.compra({ temporada: biblia(n), escolhas: { ...ESC, episodios: n } }); c(n + ' episódios', m.pediu.find(p => p[0] === 'season_open_cart_2612')?.[1].p.price_minor === usd) }
  { const m = M({ pais: 'BR' }); await m.compra({ temporada: biblia(8), escolhas: ESC }); const a = m.pediu.find(p => p[0] === 'season_open_cart_2612')[1].p; c('no Brasil, em reais, pela conta da casa', a.currency === 'brl' && a.price_minor > 20_000 && a.price_minor < 30_000) }
  { const m = M(), z = await m.compra({ historia: 'four-minutes', temporada: biblia(4), escolhas: ESC, piloto: PED }), a = m.pediu.find(p => p[0] === 'season_open_cart_2612')[1].p; c('história pronta: só o nome dela', z.status === 200 && a.story_id === 'four-minutes' && !('bible' in a) && !('face_video_id' in a) && a.episodes === 8 && a.price_minor === 4900 && !m.pediu.some(p => p[0] === 'crivo')) }
  for (const [n, quem, st, mot] of [['visitante', null, 404, 'closed'], ['cliente, com a venda fechada', { id: EU, email: 'pessoa@example.com' }, 404, 'closed']]) { const m = M({ quem }), z = await m.compra({ historia: 'four-minutes' }); c(n + ' não compra', z.status === st && z.b.reason === mot && !m.pediu.length && !m.eventos.length) }
  const sem = async (n, x, b, mot, st, mais = {}) => { const m = M(x), z = await m.compra(b); c(n, z.b.reason === mot && z.status === st && !m.pediu.some(p => p[0] === 'season_open_cart_2612' && mot !== 'story_sold' && mot !== 'story_held' && mot !== 'face' && mot !== 'story_unavailable' && !x.rpc) && Object.entries(mais).every(([k, v]) => z.b[k] === v) && m.eventos.every(e => e.name === 'season_checkout_refused')) }
  await sem('sem história', {}, {}, 'season', 422); await sem('corpo que não é nada', {}, null, 'season', 422); await sem('cinco episódios', {}, { temporada: biblia(5), escolhas: ESC }, 'season', 422); await sem('personagens falando ainda não', {}, { temporada: biblia(8), escolhas: { ...ESC, voz: 'personagens' } }, 'voice', 422)
  await sem('episódio sem quem aparece: diz qual', {}, { temporada: biblia(8, { episodios: biblia(8).episodios.map((e, i) => i === 2 ? { ...e, quem: [] } : e) }), escolhas: ESC }, 'season', 422, { problema: 'vazio', episodio: 2 })
  await sem('gente famosa posta depois', {}, { temporada: biblia(8, { elenco: [{ nome: 'Taylor Swift', papel: 'operator', idade: 30, aparencia: 'blonde', roupa: 'coat' }], episodios: biblia(8).episodios.map(e => ({ ...e, quem: ['Taylor Swift'] })) }), escolhas: ESC }, 'famous', 422)
  await sem('texto que o crivo barra', { barra: t => t.includes('Warm Loaf') }, { temporada: biblia(8), escolhas: ESC }, 'not_allowed', 422)
  await sem('sem banco', { semBanco: true }, { historia: 'four-minutes' }, 'database', 503); await sem('sem ler a história pronta', { falha: 'season_stories' }, { historia: 'four-minutes' }, 'database', 503); await sem('história fora da lista', { historia: null }, { historia: 'four-minutes' }, 'story_unavailable', 409)
  for (const [m, mot, st] of [['season_story_sold: x', 'story_sold', 409], ['season_story_held: x', 'story_held', 409], ['season_face_not_yours: x', 'face', 422], ['season_pilot_not_ready: x', 'story_unavailable', 409], ['timeout', 'database', 503]]) await sem('o banco disse ' + m, { rpc: { season_open_cart_2612: async () => ({ data: null, error: { message: m } }) } }, { historia: 'four-minutes' }, mot, st)
  await sem('o banco respondeu um número que não é número', { rpc: { season_open_cart_2612: async () => ({ data: cart({ id: '../x' }), error: null }) } }, { historia: 'four-minutes' }, 'database', 503)
  await sem('o banco respondeu outra coisa', { rpc: { season_open_cart_2612: async () => ({ data: { id: 'x' }, error: null }) } }, { historia: 'four-minutes' }, 'database', 503)
  }
  // a página de pagamento
  if (so.includes('pagina')) {
  { const m = M(), z = await m.paga(`cart=${CAR}&price=1&amount=1`), [p, k] = m.criadas[0] ?? [], i = p?.line_items[0]
    c('abre a página da Stripe', z.para === 'https://pay.test/cs_1' && m.criadas.length === 1 && m.agora().stripe_session_id === 'cs_1'); c('um pagamento só, no valor guardado', p.mode === 'payment' && i.quantity === 1 && i.price_data.unit_amount === 4900 && i.price_data.currency === 'usd' && !('recurring' in i.price_data) && !('subscription_data' in p) && !('allow_promotion_codes' in p))
    c('a sessão leva o número do carrinho, não a história', JSON.stringify(p.metadata) === JSON.stringify({ pack: 'season_2612', supabase_user_id: EU, season_cart: CAR, season_episodes: '8' }) && JSON.stringify(p.payment_intent_data.metadata) === JSON.stringify(p.metadata) && !/NEVER|segredo/.test(JSON.stringify(p)))
    c('diz o que é e que não é mensalidade', /8 episodes/.test(i.price_data.product_data.name) && /30 seconds/.test(i.price_data.product_data.description) && /One payment, no subscription/.test(i.price_data.product_data.description)); c('só cartão', p.payment_method_types.join() === 'card')
    c('volta para a tela da temporada', p.success_url === 'https://www.usekineo.com/create/series?comprou={CHECKOUT_SESSION_ID}' && p.cancel_url === 'https://www.usekineo.com/create/series?compra=cancelada'); c('vale mais que o mínimo da Stripe', p.expires_at - AGORA / 1000 >= 30 * 60 && p.expires_at - AGORA / 1000 <= 41 * 60)
    c('a chave é a do carrinho e da tentativa', k === `kineo-season-v1:${CAR}:1`); c('sem cadastro na Stripe vai o e-mail', p.customer_email === CASA && !('customer' in p)); c('o começo fica registrado com a sessão', m.eventos.map(e => e.name).join() === 'checkout_attempted,checkout_started' && m.eventos[1].metadata.stripe_session_id === 'cs_1' && m.eventos[1].metadata.sku === 'season_2612') }
  { const m = M(), a = await m.paga(), b = await m.paga(); c('dois cliques: uma página só', a.para === b.para && m.criadas.length === 1); const x = M({ carrinho: cart({ stripe_session_id: 'cs_velha' }), sessoes: { cs_velha: { id: 'cs_velha', status: 'open', url: 'https://pay.test/velha' } } }), z = await x.paga(); c('clicar de novo cai na mesma página', z.para === 'https://pay.test/velha' && !x.criadas.length && !x.eventos.some(e => e.name === 'checkout_started')) }
  { const x = M({ carrinho: cart({ stripe_session_id: 'cs_paga' }), sessoes: { cs_paga: { id: 'cs_paga', status: 'complete', url: null } } }), z = await x.paga(); c('paga e o aviso a caminho: não cobra outra vez', z.para.endsWith('/create/series?comprou=cs_paga') && !x.criadas.length) }
  { const x = M({ carrinho: cart({ stripe_session_id: 'cs_paga', order_id: PED }) }), z = await x.paga(); c('já tem pedido: vai aos episódios', z.para.endsWith('/create/series?comprou=cs_paga') && !x.criadas.length && !x.pediu.length) }
  { const x = M({ carrinho: cart({ stripe_session_id: 'cs_velha' }), sessoes: { cs_velha: { id: 'cs_velha', status: 'expired', url: null } } }), z = await x.paga(); c('expirou: outra tentativa, outra chave', z.para === 'https://pay.test/cs_1' && x.criadas[0][1].endsWith(':2') && x.agora().attempt === 2) }
  { const x = M({ carrinho: cart({ opened_at: new Date(AGORA - 9 * 60_000).toISOString() }) }), z = await x.paga(), p = x.criadas[0][0]; c('carrinho antigo sem página: abre de novo, com prazo inteiro', z.status === 307 && x.agora().attempt === 2 && p.expires_at - AGORA / 1000 >= 30 * 60) }
  { const x = M({ carrinho: cart({ stripe_session_id: 'cs_velha' }), semLer: true }), z = await x.paga(); c('sem saber da página anterior, não abre outra', z.para.endsWith('?compra=payment') && !x.criadas.length) }
  { let vez = 0; const x = M({ sessoes: { cs_outra: { id: 'cs_outra', status: 'open', url: 'https://pay.test/outra' } }, rpc: { season_cart_session_2612: async (_a, k, poe) => { vez++; poe({ ...k, attempt: 2, stripe_session_id: 'cs_outra' }); return { data: false, error: null } } } }), z = await x.paga(); c('outra aba andou antes: segue pela dela', z.para === 'https://pay.test/outra' && vez === 1 && !x.eventos.some(e => e.name === 'checkout_started')) }
  { const x = M({ rpc: { season_cart_session_2612: async () => ({ data: false, error: null }) } }), z = await x.paga(); c('não anota nunca: para em três', z.para.endsWith('?compra=payment') && x.criadas.length === 3 && new Set(x.criadas.map(k => k[1])).size === 1) }
  { const x = M({ cliente: 'cus_1' }); await x.paga(); c('com cadastro na Stripe, usa ele', x.criadas[0][0].customer === 'cus_1' && !('customer_email' in x.criadas[0][0])); const y = M({ cliente: 'cus_1', stripeCai: n => n === 1 ? 'You cannot combine currencies on a single customer' : null }), z = await y.paga(); c('cadastro preso a outra moeda: a mesma compra, sem ele', z.para === 'https://pay.test/cs_2' && !('customer' in y.criadas[1][0]) && y.criadas[1][0].customer_email === CASA && y.criadas[1][1] === y.criadas[0][1] + ':email') }
  { const x = M({ stripeCai: () => 'card network down' }), z = await x.paga(); c('a Stripe caiu: volta com aviso', z.para.endsWith('?compra=payment') && x.eventos.at(-1).name === 'checkout_failed') }
  { const x = M({ quem: null }), z = await x.paga(); c('sem login: entra e volta para cá', z.para.startsWith('https://www.usekineo.com/login?reason=checkout&redirect=') && decodeURIComponent(z.para).includes(`cart=${CAR}&resumed=1`) && !x.criadas.length); c('voltou sem login: não fica em roda', (await M({ quem: null }).paga(`cart=${CAR}&resumed=1`)).para.endsWith('?compra=sign_in')) }
  c('venda fechada para cliente', (await M({ quem: { id: EU, email: 'pessoa@example.com' } }).paga()).para.endsWith('?compra=closed')); c('carrinho de outra pessoa', (await M({ carrinho: cart({ user_id: PED }) }).paga()).para.endsWith('?compra=season')); c('número que não é número', (await M().paga('cart=../x')).para.endsWith('?compra=season')); c('sem chave da Stripe', (await M({ env: {} }).paga()).para.endsWith('?compra=payment')); c('sem ler o carrinho', (await M({ falha: 'season_carts' }).paga()).para.endsWith('?compra=database'))
  }
  // o aviso do pagamento
  if (so.includes('aviso')) {
  { const z = await aviso({}, texto, muda), p = z.feito.find(f => f[0] === 'paga')?.[1]; c('pago: o pedido nasce com o que está guardado', z.um.status === 200 && JSON.stringify(p) === JSON.stringify({ p_cart: CAR, p_user: EU, p_session: 'cs_9', p_amount: 4900, p_currency: 'usd' })); c('nada vai para o saldo nem para o plano', !z.feito.some(f => f[0] === 'mexe')); c('a comissão do afiliado é de compra única', JSON.stringify(z.feito.find(f => f[0] === 'comissao')) === '["comissao","cs_9",4900,"one_time"]' && z.feito.some(f => f[0] === 'converteu')) }
  { const z = await aviso({ repetido: true }, texto, muda); c('aviso repetido refaz sem medo', z.um.status === 200 && z.feito.some(f => f[0] === 'paga')) }
  { const z = await aviso({ cai: true, outraVez: true }, texto, muda); c('sem gravar o pedido, a Stripe é chamada de novo', z.um.status === 500 && z.dois.status === 500 && !z.feito.some(f => f[0] === 'comissao')) }
  { const z = await aviso({ pendente: true }, texto, muda); c('pagamento pendente não cria pedido', z.um.status === 200 && !z.feito.some(f => f[0] === 'paga')) }
  { const z = await aviso({ meta: { season_cart: 'x' } }, texto, muda); c('sem carrinho que se entenda, erro e nada mais', z.um.status === 500 && !z.feito.length) }
  { const z = await aviso({ tipo: 'checkout.session.expired' }, texto, muda); c('expirou: solta a história, só com a sessão dela', JSON.stringify(z.feito.find(f => f[0] === 'solta')) === JSON.stringify(['solta', { p_cart: CAR, p_session: 'cs_9' }])); const y = await aviso({ tipo: 'checkout.session.expired', meta: { pack: 'kids_pack' } }, texto, muda); c('expirou outra compra: nada', !y.feito.some(f => f[0] === 'solta')) }
  // onde cada coisa está
  const rota = (muda ?? ((_f, t) => t))('app/api/stripe/checkout/route.ts', ler('app/api/stripe/checkout/route.ts')); c('a página da temporada vem antes do pacote de reserva', rota.includes('if (packParam === PACOTE_DA_TEMPORADA) return await abrirPagamentoDaTemporada(') && rota.indexOf('PACOTE_DA_TEMPORADA) return') < rota.indexOf('return await buildPackAndRedirect('))
  c('a compra é vista antes de qualquer leitura por valor', texto.indexOf('if (ehCompraDaTemporada(session))') > 0 && texto.indexOf('if (ehCompraDaTemporada(session))') < texto.indexOf('Path A: Legacy one-time'))
  }
  return r
}
let ok = 0; const falhas = []
for (const [n, v] of await provas()) if (v) ok++; else falhas.push(n)
const DEFEITOS = [['oito por quarenta', PRECOS, '8: 4900', '8: 4000'], ['qualquer tamanho', COMPRA, 'return c === null ? null :', 'return c === null ? { centavos: 1, texto: "$0" } :'], ['reconhece pelo tipo só', COMPRA, " && s.metadata?.pack === PACOTE_DA_TEMPORADA", ''], ['assinatura também', COMPRA, "s?.mode === 'payment' && s.metadata", 's?.metadata'],
  ['cliente compra fechado', ROTA, "if (!temporadaVisivel2612(user?.email)) return nao('closed')\n", ''], ['sem conferir o que foi mexido', ROTA, '.find(grave)', '.find(() => false)'], ['sem o crivo', ROTA, "check: 'temporada_compra_2612' } })).ok) return nao('not_allowed')", "check: 'temporada_compra_2612' } })).ok) continue"], ['história no evento', ROTA, 'ready_story: r.carrinho.story_id,', 'ready_story: r.carrinho.story_id, t: c,'],
  ['preço do navegador', CARRINHO, 'price_minor: q.valor,', 'price_minor: 1,'], ['dólar no Brasil', CARRINHO, 'valor: settlementAmountMinor(p.centavos, moeda)', 'valor: p.centavos'], ['erro do banco vira pedido', CARRINHO, "?? 'database' } }", "?? 'season' } }"], ['qualquer linha serve', CARRINHO, 'return c && ehNumero(c.id) &&', 'return c &&'], ['carrinho de qualquer um', CARRINHO, ".eq('id', id).eq('user_id', conta)", ".eq('id', id)"], ['aviso sem dono', CARRINHO, '|| !ehNumero(conta) || !ehNumero(carrinho)) return', ') return'],
  ['solta qualquer compra', CARRINHO, 'if (!ehCompraDaTemporada(s) || !ehNumero(s.metadata?.season_cart)) return\n', 'if (!s.metadata?.season_cart) return\n'], ['duas páginas', PAGINA, "if (s.status === 'open' && s.url) return NextResponse.redirect(s.url)\n", ''], ['cobra de novo o que está pago', PAGINA, "if (s.status !== 'expired') return pago(s.id)", "if (s.status === 'nunca') return pago(s.id)"], ['pedido pago volta à Stripe', PAGINA, 'if (c.order_id && c.stripe_session_id) return pago(c.stripe_session_id)\n', ''],
  ['não leu e abre outra', PAGINA, "e instanceof Error ? e.message : String(e)); return volta('payment') }\n      if (s.status", "e instanceof Error ? e.message : String(e)); s = { status: 'expired' } as never }\n      if (s.status"], ['prazo curto', PAGINA, 'PAGINA_VALE_S = 40 * 60', 'PAGINA_VALE_S = 20 * 60'], ['página nasce tarde', PAGINA, 'PARA_NASCER_MS = 8 * 60_000', 'PARA_NASCER_MS = 80 * 60_000'], ['mensalidade', PAGINA, "mode: 'payment', client_reference_id", "mode: 'subscription', client_reference_id"], ['chave igual em toda tentativa', PAGINA, ':${c.attempt}`', '`'],
  ['não anota a página', PAGINA, 'if (!await guardarSessao(db, c, s.id)) {', 'if (false) {'], ['boleto', PAGINA, "payment_method_types: ['card'],", "payment_method_types: ['card', 'boleto'],"], ['roda de login', PAGINA, "if (req.nextUrl.searchParams.get('resumed') === '1') return volta('sign_in')\n", ''], ['venda aberta na página', PAGINA, "if (!temporadaVisivel2612(user.email)) return volta('closed')\n", ''],
  ['pagou e ninguém gravou', AVISO, 'if (!temporada.ok) throw new RetryableEntitlementError(temporada.erro)', 'if (false) throw new RetryableEntitlementError("")'], ['aviso repetido se perde', AVISO, '!ehCompraDaTemporada(duplicateSession) /* TEMPORADA-2612: repetir devolve o mesmo pedido */ && ', ''], ['cai no pacote por valor', AVISO, 'if (ehCompraDaTemporada(session)) {', 'if (false) {'], ['não solta a história', AVISO, 'await soltarTemporada2612(supabase, expiredSession)', 'void 0'], ['sem comissão', AVISO, "type: 'initial', paymentKind: 'one_time', attributionSystem: session.metadata?.affiliate_system, session })\n          break\n        }\n\n        // ── Path A", "type: 'initial', paymentKind: 'subscription', attributionSystem: session.metadata?.affiliate_system, session })\n          break\n        }\n\n        // ── Path A"]]
let pegos = 0
const ASSUNTO = { [PRECOS]: ['preco'], [COMPRA]: ['preco'], [ROTA]: ['rota'], [CARRINHO]: ['rota', 'pagina', 'aviso'], [PAGINA]: ['pagina'], [AVISO]: ['aviso'] }
for (const [n, arq, de, para] of DEFEITOS) {
  if (!ler(arq).includes(de)) { falhas.push('sem alvo: ' + n); continue }
  let caiu = false; try { await provas((f, t) => f === arq ? t.replace(de, () => para) : t, ASSUNTO[arq]) } catch { caiu = true }
  if (caiu) pegos++; else falhas.push('contraprova sobreviveu: ' + n)
}
for (const f of falhas) console.log('  ✗ ' + f)
console.log(`test-temporada-compra-2612: ${ok} ok, ${pegos}/${DEFEITOS.length} contraprovas, ${falhas.length} falhas`); process.exit(falhas.length ? 1 : 0)
