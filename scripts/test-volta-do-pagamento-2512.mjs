// VOLTA-DO-PAGAMENTO-2512 — quem clica em "fazer o filme maior", vê a tela de pagamento e volta reencontra a mesma oferta (as próximas cenas, o preço do primeiro mês, o botão),
// e não uma despedida com o filme grátis. Offline: sem rede, sem conta e sem texto de cliente.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const require = createRequire(import.meta.url)
const React = require('react'), { renderToStaticMarkup } = require('react-dom/server')
const lf = (f) => readFileSync(f, 'utf8').replace(/\r/g, ''), puro = createOfflineLoader()
const PAGINA = 'app/film-complete/page.tsx', ESTADO = 'app/api/film-complete/status/route.ts', CARTAO = 'components/FilmReadyFullVersionUpsell.tsx', FAIXA = 'components/CheckoutResumeBanner.tsx', SAIDA = 'lib/growth/checkoutSaida3011.ts', TEXTO = 'lib/growth/voltaDoPagamento2512.ts'
const FILME = '11111111-1111-4111-8111-111111111111', PEDIDO = '33333333-3333-4333-8333-333333333333', DONO = '22222222-2222-4222-8222-222222222222'

/** O arquivo de verdade; só a borda (rede, conta, navegação) é de mentira. */
function modulo(texto, mocks) {
  mocks = { '@/lib/credits/regraNaTela2701': { useRegraDaCompra: () => 'filme' }, ...mocks } // KINEO-CREDITO-POR-SEGUNDO-2612
  const exports = {}, js = ts.transpileModule(texto, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText
  new Function('exports', 'require', js)(exports, (n) => { if (Object.hasOwn(mocks, n)) return mocks[n]; if (n.startsWith('@/lib/')) return puro(n.slice(2) + '.ts'); if (n.endsWith('.css')) return {}; throw new Error('import fora do teste: ' + n) })
  return exports
}
function pagina(f, { estado, busca = `intent=${PEDIDO}&cancelled=1`, lingua = 'en' }) {
  const cartoes = [], fila = [estado], texto = modulo(f(TEXTO), {})
  const m = modulo(f(PAGINA), {
    react: { ...React, useState: (v) => (fila.length ? [fila.shift(), () => {}] : React.useState(v)) }, 'react/jsx-runtime': require('react/jsx-runtime'),
    'next/link': { __esModule: true, default: ({ children, ...p }) => React.createElement('a', p, children) }, 'next/navigation': { useSearchParams: () => new URLSearchParams(busca) },
    '@/components/InterfaceLanguage': { useInterfaceLanguage: () => lingua, UiLabel: ({ children }) => children }, '@/lib/growth/useWelcome20Deadline': { useWelcome20OfferLive: () => false },
    '@/components/pricing/usePrimeiroMes': { useMetadeDeJaneiro: () => 0 }, // fora de janeiro: a mensalidade
    '@/components/FilmReadyFullVersionUpsell': { __esModule: true, default: (p) => { cartoes.push(p); return React.createElement('div', { 'data-cartao': '' }) } }, '@/lib/growth/voltaDoPagamento2512': texto,
    '@/components/growth/FilmPlanComparison0101': { __esModule: true, default: p => React.createElement('div', { 'data-comparison': p.videoId, 'data-order': p.intentId }) },
  })
  return { html: renderToStaticMarkup(React.createElement(m.default)), cartoes }
}
async function estadoDoServidor(f, { dono = DONO, status = 'awaiting_payment', duration = 15.4, conta = { plan: 'free', has_paid: false }, quebra = false } = {}) {
  const pedidos = []
  const banco = { from: (tabela) => { const p = { tabela, eq: {} }; pedidos.push(p); const q = { select: (c) => { p.select = c; return q }, eq: (k, v) => { p.eq[k] = v; return q }, maybeSingle: async () => { if (quebra) throw new Error('banco'); return { data: tabela === 'profiles' ? conta : duration === null ? null : { duration, title: 'Lamp', thumbnail_url: null, video_url: 'https://x.supabase.co/f.mp4' } } } }; return q } }
  const m = modulo(f(ESTADO), {
    'next/server': { NextResponse: { json: (corpo, r) => ({ corpo, status: r?.status ?? 200, headers: r?.headers }) } },
    '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: dono ? { id: dono } : null }, error: null }) } }) },
    '@/lib/filmComplete/server': { filmCompleteAdmin: () => banco, loadFilmCompleteIntent: async (_db, u, i) => (u === DONO && i === PEDIDO ? { id: PEDIDO, userId: DONO, sourceVideoId: FILME } : null), filmCompleteStatus: async () => ({ state: status, intentId: PEDIDO, sourceVideoId: FILME }) },
  })
  return { ...(await m.GET({ nextUrl: { searchParams: new URLSearchParams({ intent: PEDIDO }) } })), pedidos }
}
async function cartao(f, props) {
  const eventos = [], efeitos = [], abriu = []
  const m = modulo(f(CARTAO), {
    react: { ...React, useState: v => [v, () => {}], useRef: (v) => ({ current: v ?? {} }), useEffect: (g) => efeitos.push(g) }, 'react/jsx-runtime': require('react/jsx-runtime'),
    '@/components/pricing/StudioCheckoutPlanStep1012': { useStudioCheckoutPlanStep: () => ({ follow() {}, panel: null }) }, '@/lib/analytics': { trackEvent: (n, d) => { eventos.push([n, d]) } }, '@/lib/growth/openFilmCheckout2312': { openFilmCheckout: async (h) => { abriu.push(h) } },
    '@/components/InterfaceLanguage': { useInterfaceLanguage: () => 'en' }, '@/lib/growth/useWelcome20Deadline': { useWelcome20OfferLive: () => false }, '@/components/growth/useSameFilmQuote': { useSameFilmQuote: () => ({ currency: 'usd', region: 'standard', deadline: 1, percentOff: 30, january: false, remaining: () => 6 * 864e5 }) },
    '@/components/growth/ContinuacaoDoFilme': { __esModule: true, default: () => null, useContinuacao: () => ({ state: 'ready', scenes: ['a', 'b', 'c'] }) },
  })
  const el = m.default({ videoId: FILME, actor: DONO, umaOferta: true, freeFilmSeconds: 15, ...props })
  const antes = [globalThis.IntersectionObserver, globalThis.window]; globalThis.IntersectionObserver = class { constructor(g) { this.g = g } observe() { this.g([{ isIntersecting: true, intersectionRatio: 1 }]) } disconnect() {} }; globalThis.window = { setTimeout: () => 0 }
  try {
    for (const g of efeitos) g()
    const acha = (n) => { if (!n || typeof n !== 'object') return null; if (Array.isArray(n)) { for (const x of n) { const r = acha(x); if (r) return r } return null } if (n.props && 'data-cta-primario' in n.props) return n; return acha(n.props?.children) }
    acha(el).props.onClick({ button: 0, preventDefault() {}, currentTarget: { setAttribute() {}, removeAttribute() {}, style: { setProperty() {}, removeProperty() {} } } })
    await new Promise((r) => setImmediate(r)) // o botão se solta depois que o pagamento abriu
  } finally { [globalThis.IntersectionObserver, globalThis.window] = antes }
  return { eventos, abriu }
}

async function suite(troca = {}) {
  const f = (x) => troca[x] ?? lf(x), base = { state: 'awaiting_payment', intentId: PEDIDO, sourceVideoId: FILME, sourceVideoUrl: 'https://x.supabase.co/f.mp4', actor: DONO, sourceSeconds: 15.4 }
  // Cancellation shows the film and one comparison. A bare order keeps the original card.
  let r = pagina(f, { estado: base })
  assert.equal(r.cartoes.length, 0)
  assert.match(r.html, /<video[^>]+src="https:\/\/x.supabase.co\/f.mp4"/)
  assert.ok(r.html.includes('data-comparison="' + FILME + '" data-order="' + PEDIDO + '"'))
  assert.doesNotMatch(r.html, /film-volta-planos|Continue with/)
  r = pagina(f, { estado: base, busca: 'intent=' + PEDIDO })
  assert.equal(r.cartoes.length, 1); assert.deepEqual(r.cartoes[0], { videoId: FILME, actor: DONO, umaOferta: true, freeFilmSeconds: 15.4, depoisDoPagamento: true })
  assert.match(r.html, /<h1[^>]*>Your story is saved\.<\/h1>/); assert.ok(r.html.indexOf('data-cartao') < r.html.indexOf('Only want this one film?')); assert.ok(r.html.indexOf('Only want this one film?') < r.html.indexOf('Download my free film'))
  assert.doesNotMatch(r.html, /Your film is saved|<video|Continue with/); assert.match(r.html, /href="\/library"/); assert.match(r.html, /mailto:support@usekineo\.com/)
  assert.ok(r.html.includes('href="/pricing?from=post_film&amp;intent_campaign=film15_after_payment&amp;billing=monthly&amp;film_complete=' + PEDIDO + '#plans"'))
  assert.match(r.html, /data-kineo="film-volta-planos"[^>]*>View plans<\/a>/)
  assert.match(pagina(f, { estado: base, lingua: 'de', busca: 'intent=' + PEDIDO }).html, /lang="de" dir="ltr"[\s\S]*Deine Geschichte ist gespeichert/); assert.match(pagina(f, { estado: base, lingua: 'ar' }).html, /lang="ar" dir="rtl"/)
  // 2. sem a conta, sem o filme, no teste antigo do Creator ou fora da volta: a tela de antes, inteira
  for (const [estado, busca] of [[{ ...base, actor: undefined }], [{ ...base, sourceVideoId: undefined }], [base, `intent=${PEDIDO}&cancelled=1&offer=${puro('lib/growth/filmComplete.ts').FILM_READY_CREATOR_VERSION}`]]) { r = pagina(f, { estado, busca }); assert.equal(r.cartoes.length, 0); assert.match(r.html, /Your film is saved/); assert.match(r.html, /Continue with/) }
  r = pagina(f, { estado: base, busca: `intent=${PEDIDO}` }); assert.equal(r.cartoes.length, 1); assert.doesNotMatch(r.html, /Confirming your payment/)
  r = pagina(f, { estado: base, busca: `intent=${PEDIDO}&session_id=cs_test_fixture` }); assert.equal(r.cartoes.length, 0); assert.match(r.html, /Your film is saved/); assert.doesNotMatch(r.html, /Confirming your payment|data-volta|Continue with/)
  for (const state of ['processing', 'completed', 'failed', 'starting', 'waiting_entitlement']) { r = pagina(f, { estado: { ...base, state, videoUrl: 'https://x.supabase.co/g.mp4' } }); assert.equal(r.cartoes.length, 0, state); assert.doesNotMatch(r.html, /data-volta/, state) }
  // 3. o servidor só diz à própria pessoa quem ela é e quanto dura o filme dela, e só antes de pagar
  let s = await estadoDoServidor(f); assert.deepEqual(s.corpo, { ...base, sourceTitle: 'Lamp', sourcePoster: null }); assert.deepEqual(s.pedidos, [{ tabela: 'videos', eq: { status: 'completed', id: FILME, user_id: DONO }, select: 'duration, title, thumbnail_url, video_url' }, { tabela: 'profiles', eq: { id: DONO }, select: 'plan, has_paid' }])
  // quem já paga (ou cuja conta não se leu) nunca vê o convite a pagar de novo: a tela de antes
  for (const conta of [{ plan: 'starter', has_paid: true }, { plan: 'free', has_paid: true }, { plan: 'pro', has_paid: false }, { plan: null, has_paid: null }, null]) { s = await estadoDoServidor(f, { conta }); assert.deepEqual(s.corpo, { state: 'awaiting_payment', intentId: PEDIDO, sourceVideoId: FILME }, JSON.stringify(conta)) }
  const deleted = await estadoDoServidor(f, { duration: null })
  assert.equal(deleted.status, 404)
  assert.deepEqual(deleted.corpo, { state: 'unavailable' })
  assert.doesNotMatch(pagina(f, { estado: { ...deleted.corpo, intentId: PEDIDO } }).html, /data-comparison|data-cartao|<video|Continue with/)
  assert.equal((await estadoDoServidor(f, { duration: 0 })).corpo.sourceSeconds, null)
  for (const status of ['processing', 'completed', 'failed']) { s = await estadoDoServidor(f, { status }); assert.deepEqual(s.corpo, { state: status, intentId: PEDIDO, sourceVideoId: FILME }); assert.equal(s.pedidos.length, 0) }
  assert.equal((await estadoDoServidor(f, { dono: '44444444-4444-4444-8444-444444444444' })).status, 404); assert.equal((await estadoDoServidor(f, { dono: null })).status, 401); assert.equal((await estadoDoServidor(f, { quebra: true })).status, 503)
  // 4. os dois eventos dizem que a oferta foi vista depois do pagamento; nas outras telas nada muda; o botão abre o mesmo caminho de compra
  let c = await cartao(f, { depoisDoPagamento: true }); assert.deepEqual(c.eventos.map((e) => [e[0], e[1].after_checkout, e[1].first_month ?? null]), [['film15_full_offer_viewed', true, null], ['film15_full_offer_clicked', true, true]])
  assert.equal(c.abriu.length, 1); const abriu = c.abriu[0]; c = await cartao(f, {}); assert.equal(c.abriu[0], abriu); assert.equal(c.eventos.length, 2); for (const e of c.eventos) assert.ok(!('after_checkout' in e[1]), e[0])
  // 5. uma oferta só na tela: a faixa de retomada e a pergunta de saída não aparecem por cima
  assert.match(f(FAIXA).match(/const HIDDEN_PATHS = \[[\s\S]*?\n\]/)[0], /\n {2}'\/film-complete',\n/); const saida = modulo(f(SAIDA), {}); assert.equal(saida.telaDeRetorno('/film-complete'), false); for (const p of ['/', '/pricing', '/studio/create', '/library']) assert.equal(saida.telaDeRetorno(p), true, p)
  // 6. as 16 línguas têm as três frases, sem preço nem prazo escrito à mão
  const { voltaCopy } = modulo(f(TEXTO), {}), en = voltaCopy('en'), linguas = puro('lib/ui/interfaceLanguage.ts').INTERFACE_LANGUAGES ?? ['en', 'pt', 'es', 'fr', 'de', 'it', 'nl', 'pl', 'tr', 'ru', 'uk', 'ar', 'ur', 'hi', 'id', 'vi']
  for (const l of linguas.map((x) => (typeof x === 'string' ? x : x.code ?? x.value ?? x.id))) { const t = voltaCopy(l); assert.doesNotMatch(voltaCopy('en').only, /keep|yours/i); assert.doesNotMatch(voltaCopy('en').title, /charg|paid|pay/i); for (const k of ['title', 'only', 'download']) { assert.ok(t[k] && t[k].length > 8, l + ' ' + k); if (l !== 'en') assert.notEqual(t[k], en[k], l + ' ' + k); assert.doesNotMatch(t[k], /[$€£]|\d|[—]/, l + ' ' + k) } }
  assert.equal(voltaCopy('xx').title, en.title)
}
await suite()
const muda = (x, de, para) => { const t = lf(x); assert.equal(t.split(de).length, 2, 'contraprova sem alvo único: ' + de.slice(0, 80)); return { [x]: t.replace(de, () => para) } }
const MUTANTES = [
  muda(PAGINA, 'src={sourceUrl} />', 'src="/another" />'),
  muda(PAGINA, 'key={oferta.intentId} {...oferta}', 'key={oferta.intentId} {...oferta} videoId="another"'),
  muda(ESTADO, "if (!film || typeof film.video_url", "if (!film) return reply(status)\n    if (typeof film.video_url"),
  muda(PAGINA, 'const oferta = saved && !resumeExperiment &&', 'const oferta = false && saved && !resumeExperiment &&'),
  muda(PAGINA, 'const oferta = saved && !resumeExperiment &&', 'const oferta = saved &&'),
  muda(PAGINA, 'const oferta = saved && !resumeExperiment &&', 'const oferta = cancelled && !resumeExperiment &&'),
  muda(PAGINA, ' && currentStatus.actor ? {', ' ? {'),
  muda(PAGINA, 'freeFilmSeconds={currentStatus?.sourceSeconds ?? null} depoisDoPagamento />', 'freeFilmSeconds={currentStatus?.sourceSeconds ?? null} />'),
  muda(PAGINA, 'freeFilmSeconds={currentStatus?.sourceSeconds ?? null}', 'freeFilmSeconds={35}'), muda(PAGINA, '&film_complete=', '&lost='),
  muda(ESTADO, "if (status.state !== 'awaiting_payment') return reply(status)", ''),
  muda(ESTADO, ".eq('user_id', user.id).maybeSingle()", '.maybeSingle()'), muda(ESTADO, 'if (!conta || !isNonPayingAccount({ plan: conta.plan, hasPaid: conta.has_paid })) return reply(status)\n', ''), muda(ESTADO, 'if (!conta || !isNonPayingAccount', 'if (conta && !isNonPayingAccount'),
  muda(ESTADO, 'actor: user.id,', 'actor: intent.id,'),
  muda(CARTAO, 'depoisDoPagamento ? { after_checkout: true } : {}', '{ after_checkout: true }'),
  muda(CARTAO, 'continuation: continuacaoAgora.current, ...volta,', 'continuation: continuacaoAgora.current,'),
  muda(CARTAO, 'continuation: continuacao.state, ...volta,', 'continuation: continuacao.state,'),
  muda(FAIXA, "  '/film-complete',\n", ''), muda(SAIDA, ", '/film-complete',", ','),
  muda(TEXTO, "title: 'Deine Geschichte ist gespeichert.'", "title: 'Your story is saved.'"), muda(TEXTO, "title: 'Your story is saved.'", "title: 'Nothing was charged. Your story is saved.'"),
  muda(TEXTO, 'Take one month, download it', 'Take one month for $6.30, download it'), muda(TEXTO, 'and cancel in your account before it renews.', 'and cancel in your account. You keep the film.'),
]
for (const [i, m] of MUTANTES.entries()) await assert.rejects(() => suite(m), undefined, 'contraprova sobreviveu: ' + (i + 1))
console.log(`ok: volta do pagamento (${MUTANTES.length}/${MUTANTES.length} contraprovas reprovadas)`)
