// JANEIRO-50-3012 — a prova: o que cada tela mostra e o que o caixa cobra, na mesma hora. Quem chama: scripts/test-janeiro-50-3012.mjs.
// O caixa é a rota de verdade (POST da porta de compra), sobre o banco e a Stripe de mentira de scripts/test-compra-sem-login-2026-10-06.mjs.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import React from 'react'
import { ACABA, DIA, HORA, PLANOS, REGRA, TELAS, VIRA, aba, dentro, relogio, servidor, valores } from './janeiro-50-3012.mjs'
import { aparelho, contraprovasDaRevisao, detalhes, fatos, guarda, guardado, lugares, pedeRetomada, quemJaPagou, telasDaRevisao, voltas, voltou } from './janeiro-50-revisao-3012.mjs'

const ROTA = 'app/api/stripe/checkout/route.ts', CUPOM = 'lib/billing/monthlyFirstMonthCoupon.ts', API = 'app/api/offers/annual-welcome/route.ts', PLANOS_TSX = 'app/pricing/PricingClient.tsx', GANCHO = 'components/pricing/AnnualOfferCountdown.tsx'
const NOME = { starter: 'Starter', basic: 'Creator', pro: 'Studio', business: 'Business' }
const ler = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const HORAS = [
  ['30/12 agora', Date.parse('2026-12-30T09:00:00.000Z')], ['1/1 05:00Z −1 ms', VIRA - 1], ['1/1 05:00Z', VIRA], ['15/1', Date.parse('2027-01-15T15:00:00.000Z')],
  ['1/2 05:00Z −1 ms', ACABA - 1], ['1/2 05:00Z', ACABA], ['10/2', Date.parse('2027-02-10T15:00:00.000Z')],
]
const emJaneiro = (t) => t >= VIRA && t < ACABA
const JAN = 'KINEO_JANUARY_2027_50', FIM = 'KINEO_HOLIDAY_2026_30', TRES = 'KINEO_MONTHLY_3H_30', PARCEIRO = 'KINEO_AFFILIATE_50'

export async function testJaneiro(h) {
  const fala = console.log, calado = { warn: console.warn, info: console.info, error: console.error }
  Object.assign(console, { warn() {}, info() {}, error() {} })
  try { await tudo(h, fala) } finally { Object.assign(console, calado) }
}

async function tudo(h, fala) {
  const args = process.argv.slice(process.argv.indexOf('--janeiro-50-3012') + 1), so = args.find((x) => !x.startsWith('--'))
  const quer = (parte) => !so || so === parte

  /** Todo o mundo com estas fontes no lugar das do disco (contraprova, interruptor desligado ou a base de verdade). */
  async function comFontes(fontes, f) {
    const antes = new Map(Object.keys(fontes).map((k) => [k, h.sources.get(k)]))
    for (const [k, v] of Object.entries(fontes)) h.sources.set(k, v)
    try { return await f() } finally { for (const [k, v] of antes) v === undefined ? h.sources.delete(k) : h.sources.set(k, v) }
  }

  /** O caixa de verdade: o navegador desta pessoa aperta o botão do plano agora. Devolve o que a Stripe cobraria hoje. */
  async function cobra({ pessoa, parceiro, moeda = 'usd', stripe: mexe, conta: preparaConta }, tier, { anual = false, promo = null, mais = '', antesDePagar } = {}) {
    const env = h.makeEnv({ live: true, welcomeLive: true, checkoutPostMode: 'release' }), b = h.newBrowser(), DateMundo = globalThis.Date, agora = DateMundo.now()
    env.stripe.seedWelcome()
    const codigos = env.stripe.promotionCodes.list // a Stripe de verdade filtra pelo cupom pedido; a de mentira devolvia todos
    env.stripe.promotionCodes.list = async (p) => { const r = await codigos(p); return p?.coupon ? { data: r.data.filter((x) => x.coupon?.id === p.coupon) } : r }
    const consulta = env.db.from('events').constructor.prototype // o banco de verdade tem estas duas; o de mentira não tinha
    consulta.abortSignal ??= function () { return this }; consulta.not ??= function (campo, op, v) { this.filters.push((r) => (op === 'is' ? (r[campo] ?? null) !== v : true)); return this }
    mexe?.(env)
    if (parceiro) {
      env.db.rows('affiliates').push({ id: 'af1', code: 'ABCDEFGH', name: 'Ana', user_id: 'dono', status: 'active', commission_rate: 0.4, coupon_code: null })
      env.db.rows('affiliate_clicks').push({ id: '11111111-1111-4111-8111-111111111111', affiliate_id: 'af1', created_at: new DateMundo(agora - HORA).toISOString() })
      Object.assign(b.cookies, { sf_aff: 'ABCDEFGH', sf_aff_click: '11111111-1111-4111-8111-111111111111' })
    }
    if (pessoa) {
      const u = env.db.seedUser({ email: 'pessoa@exemplo.test', createdAt: pessoa.criada, profile: { ...pessoa.perfil } })
      b.userId = u.id
      mais += preparaConta?.(env, u) ?? '' // o que esta conta já tinha guardado, e o que isso põe no link
      if (pessoa.perfil?.stripe_customer_id) {
        env.stripe.customerStore.set(pessoa.perfil.stripe_customer_id, { id: pessoa.perfil.stripe_customer_id, object: 'customer', email: u.email, metadata: { supabase_user_id: u.id } })
        for (const [i, s] of (pessoa.assinaturas ?? []).entries()) env.stripe.subscriptionStore.set('sub_' + i, { id: 'sub_' + i, object: 'subscription', customer: pessoa.perfil.stripe_customer_id, items: { data: [] }, ...s })
      }
    }
    const q = `tier=${tier}&billing=${anual ? 'annual' : 'monthly'}${promo ? '&promo=' + promo : ''}&cr=${agora >= VIRA ? 'segundo' : 'filme'}&kc=1${mais}`
    await antesDePagar?.(env, b, q)
    const deNovo = () => aperta(h, env, b, q, moeda === 'brl' ? 'BR' : 'US'), r = await deNovo()
    const sessao = h.lastCreate(env)?.params ?? null, vai = r.headers.get('location') ?? '', criada = [...env.stripe.sessionStore.values()].at(-1)
    if (!sessao || !criada) return { sessao: null, vai, env, percent: null, /** a mesma pessoa aperta o mesmo botão, no mesmo servidor */ deNovo }
    const cheio = sessao.line_items[0].price_data.unit_amount, d = sessao.discounts?.[0]
    return { sessao, vai, env, deNovo, q, navegador: b, id: criada.id, cheio, hoje: criada.amount_total, moeda: criada.currency, percent: Math.round((1 - criada.amount_total / cheio) * 1000) / 10,
      cupom: d ? d.coupon ?? env.stripe.promoStore.find((p) => p.id === d.promotion_code)?.code : null, texto: sessao.custom_text?.submit?.message ?? '', volta: new URL(sessao.success_url.replace('{CHECKOUT_SESSION_ID}', 'x')).searchParams, criou: env.stripe.calls.filter((c) => c.op === 'coupons.create').map((c) => c.params) }
  }

  const conta = (idade, mais = {}) => (agora) => ({ id: 'u1', criada: new Date(agora - idade).toISOString(), ...mais })
  const carimbada = { status: 'canceled', metadata: { monthly_first_month_3h: '1' } }
  /** Quem chega, e o que se espera do caixa: [percentual, cupom] por plano. `telas` = quais telas valem para esta pessoa fora de janeiro (em janeiro, todas). */
  const GENTE = {
    'visitante sem conta': { quem: () => null },
    'conta de 1 h, nunca pagou': { quem: conta(HORA) },
    'conta de 4 h, nunca pagou': { quem: conta(4 * HORA) },
    'conta antiga, nunca pagou': { quem: conta(60 * DIA) },
    'já pagou uma vez': { quem: conta(60 * DIA, { perfil: { has_paid: true, stripe_customer_id: 'cus_1' }, assinaturas: [{ status: 'canceled', metadata: {} }] }), nunca: true },
    'já usou a oferta': { quem: conta(20 * DIA, { perfil: { has_paid: true, stripe_customer_id: 'cus_1' }, assinaturas: [carimbada] }), nunca: true },
    'usou e perdeu a marca de pago': { quem: conta(20 * DIA, { perfil: { has_paid: false, stripe_customer_id: 'cus_1' }, assinaturas: [carimbada] }), nunca: true, soJaneiro: true },
    'link de parceiro': { quem: () => null, parceiro: true, telas: ['planos (/pricing)', 'volta do pagamento'] },
    'paga em reais (Brasil)': { quem: conta(60 * DIA), moeda: 'brl', telas: ['planos (/pricing)', 'volta do pagamento', 'planos do desenho', 'volta com o filme', 'porta do filme pronto', 'baixar sem marca', 'versão completa, em reais'] },
  }
  function esperado(nome, tier, agora) {
    const g = GENTE[nome]
    if (g.nunca) return [0, null]
    if (g.parceiro && tier !== 'starter') return [50, PARCEIRO]
    if (emJaneiro(agora)) return [50, JAN]
    if (agora < VIRA) return [30, FIM]
    return nome === 'conta de 1 h, nunca pagou' ? [30, TRES] : [0, null]
  }

  const { getTierPrice, formatCheckoutMoney } = servidor({}).carrega('lib/checkoutPricing'), { planSettlementAmountMinor } = servidor({}).carrega('lib/settlementCurrency')
  const lista = (tier, moeda) => (moeda === 'brl' ? planSettlementAmountMinor(tier, 'monthly', 'brl', getTierPrice(tier, 'usd')) : getTierPrice(tier, 'usd'))

  /** O que cada tela mostra a esta pessoa agora: { tela: { plano: percentual } }. Quem escreve preço e percentual tem de concordar consigo. */
  async function mostra(nome, agora, { fontes = {}, telas = Object.keys(TELAS), promo, anual, guarda, aparelho = 0 } = {}) {
    const g = GENTE[nome], fora = {}
    for (const t of telas) {
      const tela = TELAS[t]
      if ((tela.so === 'conta' && !g.quem(agora)) || (tela.so === 'visita' && g.quem(agora)) || (g.moeda === 'brl' && g.telas && !g.telas.includes(t)) || (tela.soMoeda && tela.soMoeda !== (g.moeda ?? 'usd'))) continue
      const c = relogio(agora, { aparelho })
      try {
        const srv = servidor({ pessoa: g.quem(agora), parceiro: g.parceiro, moeda: g.moeda, fontes }), r = await tela.le(srv, { fontes, promo, anual, moeda: g.moeda, relogio: c })
        guarda?.(t, srv, r)
        if (!r) continue
        fora[t] = { textos: r }
        for (const plano of r.todos || r.inicial ? PLANOS : PLANOS.filter((p) => r[p])) {
          for (const v of r.todos || r.inicial ? [r.todos, r.inicial].filter(Boolean) : [r[plano]]) {
            const cheio = lista(plano, tela.so !== 'visita' && g.moeda === 'brl' ? 'brl' : 'usd'), p = v.hoje === null ? v.fala : Math.round((1 - v.hoje / cheio) * 1000) / 10
            assert.ok(Number.isFinite(p), `${t} · ${nome} · ${NOME[plano]}: não li o preço em "${v.texto}"`)
            if (v.fala !== null && v.hoje !== null) assert.equal(p, v.fala, `${t} · ${nome} · ${NOME[plano]}: o preço e o percentual da mesma tela não batem: "${v.texto}"`)
            assert.ok(fora[t][plano] === undefined || fora[t][plano] === p, `${t} · ${nome}: a tela diz dois descontos`)
            fora[t][plano] = p
          }
        }
      } finally { c.para() }
    }
    return fora
  }
  const naHora = async (agora, f) => { const c = relogio(agora); try { return await f(c) } finally { c.para() } }
  const caixa = (nome, tier, agora, o) => naHora(agora, () => cobra({ pessoa: GENTE[nome].quem(agora), parceiro: GENTE[nome].parceiro, moeda: GENTE[nome].moeda }, tier, o))
  const curto = { [JAN]: 'jan50', [FIM]: 'fim30', [TRES]: '3h30', [PARCEIRO]: 'parc50', WELCOME20: 'wel20' }
  const ctx = { h, fala, comFontes, cobra, caixa, mostra, naHora, GENTE, esperado, lista, conta, curto, formatCheckoutMoney }

  if (so === 'preco-igual') return (await import('./preco-igual-3012.mjs')).prova(ctx, args.slice(1))
  if (args.includes('--base')) return base(ctx, args[args.indexOf('--base') + 1])
  if (quer('tabela')) await tabela(ctx)
  if (quer('regra')) { regra(); fala('ok · a regra: horas, quem entra, prazo e percentual do aviso') }
  if (quer('virada')) await virada(ctx)
  if (quer('caixa')) await cenasDoCaixa(ctx)
  if (quer('app')) await foraDoApp(ctx)
  if (quer('aparelho')) await aparelho(ctx)
  if (quer('voltou')) await voltou(ctx)
  if (quer('revisao')) { await telasDaRevisao(ctx); await voltas(ctx) }
  if (quer('lugares')) await lugares(ctx)
  if (quer('fatos')) await fatos(ctx)
  if (quer('ja-pagou')) await quemJaPagou(ctx)
  if (quer('detalhes')) await detalhes(ctx)
  if (quer('guardado')) await guardado(ctx)
  if (quer('desligado')) await desligado(ctx)
  if (quer('contraprovas')) await contraprovas(ctx)
}

/** O botão do plano como o navegador o aperta: a porta entrega o cookie, o POST abre o pagamento. */
async function aperta(h, env, b, q, pais) {
  const u = h.ORIGIN + '/api/stripe/checkout?' + q
  const pede = (method) => Object.assign(new Request(u, { method, headers: { origin: h.ORIGIN, referer: h.ORIGIN + '/pricing', 'content-type': 'application/x-www-form-urlencoded', 'x-vercel-ip-country': pais, 'accept-language': pais === 'BR' ? 'pt-BR' : 'en-US' }, body: method === 'POST' ? 'checkout_confirm=1' : undefined }), { nextUrl: new URL(u), cookies: h.fakeReq(u, { cookies: b.cookies }).cookies })
  const porta = await h.requestBrowser.run(b, () => env.checkout.GET(pede('HEAD'))), cookie = /kineo_guest_checkout=([^;]+)/.exec(porta.headers.get('set-cookie') ?? '')
  if (cookie) b.cookies.kineo_guest_checkout = cookie[1]
  return h.requestBrowser.run(b, () => env.checkout.POST(pede('POST')))
}

// ═══ 1. a tabela: situação × hora ═══
async function tabela({ fala, mostra, caixa, GENTE, esperado, lista, curto, formatCheckoutMoney, naHora, cobra }) {
  const linhas = [], porTela = {}, idade = { 'conta de 1 h, nunca pagou': 1, 'conta de 4 h, nunca pagou': 1 }
  let telas = 0, compras = 0
  for (const nome of Object.keys(GENTE)) for (const tier of PLANOS) linhas.push([nome, tier, []])
  for (const [hora, agora] of HORAS) for (const nome of Object.keys(GENTE)) {
    const g = GENTE[nome], jan = emJaneiro(agora), vistas = await mostra(nome, agora, !jan && g.telas ? { telas: g.telas } : {})
    for (const tier of PLANOS) {
      const c = await caixa(nome, tier, agora), [percent, cupom] = esperado(nome, tier, agora), onde = nome + ' · ' + NOME[tier] + ' · ' + hora
      compras++
      assert.ok(c.sessao, onde + ': o pagamento não abriu, foi para ' + c.vai)
      assert.deepEqual([c.percent, c.cupom], [percent, cupom], onde + ': o caixa')
      assert.equal(c.cheio, lista(tier, g.moeda), onde + ': a mensalidade da assinatura é a de lista, então a 2ª fatura sai cheia')
      assert.equal(Number(c.volta.get('amount')), c.hoje, onde + ': a volta do pagamento informa o que foi cobrado')
      const doMes = percent > 0 && cupom !== PARCEIRO, frase = percent + '% off your first month, then '
      assert.equal(/\d+% off your first month, then/.test(c.texto), doMes, onde + ': a página da Stripe: ' + c.texto)
      if (doMes) { assert.ok(c.texto.startsWith(frase), onde + ': ' + c.texto); assert.equal(valores(c.texto)[0], c.cheio, onde + ': o preço de depois, na página da Stripe'); assert.equal(c.sessao.metadata.monthly_first_month_3h, '1'); assert.equal(c.sessao.subscription_data.metadata.monthly_first_month_3h, '1'); assert.equal(c.sessao.after_expiration.recovery.enabled, false) }
      assert.equal(c.sessao.discounts?.length ?? 0, percent > 0 ? 1 : 0, onde + ': um desconto só')
      const vis = []
      for (const [tela, r] of Object.entries(vistas)) {
        if (r[tier] === undefined) continue
        telas++
        const calada = !jan && TELAS[tela].soJaneiro && r[tier] === 0, base = !jan && g.soJaneiro // como já é hoje: só a mensalidade cheia, ou a conta que perdeu a marca
        if (!calada && !base) assert.equal(r[tier], percent, onde + ' · ' + tela + ': a tela mostra ' + r[tier] + '% e o caixa cobra ' + percent + '%')
        if (jan) assert.equal(r[tier], percent, onde + ' · ' + tela)
        vis.push(calada ? null : r[tier]);
        ((porTela[tela] ??= {})[nome] ??= {})[hora] = r[tier]
      }
      const ditos = [...new Set(vis.filter((x) => x !== null))]
      linhas.find(([n, p]) => n === nome && p === tier)[2].push((ditos.length ? ditos.map((x) => (x ? x + '%' : 'cheio')).join('/') : '·') + ' = ' + (percent ? percent + '% ' + curto[cupom] : 'cheio'))
    }
  }
  const larga = (x, n) => String(x).padEnd(n)
  fala('\nO QUE A TELA MOSTRA = O QUE O CAIXA COBRA, por situação e hora (todas as telas daquela pessoa dizem o mesmo número)')
  fala('cupons: jan50 = ' + JAN + ' · fim30 = ' + FIM + ' · 3h30 = ' + TRES + ' · parc50 = ' + PARCEIRO + ' · cheio = sem desconto\n')
  fala(larga('situação', 32) + larga('plano', 9) + HORAS.map(([n]) => larga(n, 21)).join(''))
  for (const [nome, tier, celulas] of linhas) fala(larga(nome, 32) + larga(NOME[tier], 9) + celulas.map((c) => larga(c, 21)).join(''))
  // código pedido, anual e Business: o 1º mês não entra, e a página de planos não o mostra
  fala('')
  for (const [rotulo, tier, o] of [['código WELCOME20 no link', 'basic', { promo: 'WELCOME20' }], ['código WELCOME20 no link', 'pro', { promo: 'WELCOME20' }], ['anual', 'starter', { anual: true }], ['anual', 'basic', { anual: true }], ['anual', 'pro', { anual: true }], ['Business', 'business', {}]]) {
    const celulas = []
    for (const [hora, agora] of HORAS) for (const nome of ['conta antiga, nunca pagou']) {
      const c = await caixa(nome, tier, agora, o), onde = [rotulo, NOME[tier], hora].join(' · ')
      compras++
      assert.ok(c.sessao, onde + ': ' + c.vai); assert.deepEqual([c.percent, c.cupom], o.promo ? [20, 'WELCOME20'] : [0, null], onde); assert.ok(!('monthly_first_month_3h' in c.sessao.metadata), onde)
      if (tier !== 'business') {
        const r = (await mostra(nome, agora, { ...o, telas: ['planos (/pricing)'] }))['planos (/pricing)']
        assert.doesNotMatch(r.textos[tier].texto, /off your first month|first month, then/, onde + ': ' + r.textos[tier].texto); assert.equal(r.textos.relogio, '', onde)
      }
      celulas.push('cheio = ' + (c.percent ? c.percent + '% wel20' : 'cheio'))
    }
    fala(larga(rotulo, 32) + larga(NOME[tier], 9) + celulas.map((c) => larga(c, 21)).join(''))
  }
  fala('(com código no link, a página mostra a mensalidade e diz que o código entra no pagamento: é assim hoje, e não mudou)')
  fala('\nCADA TELA, para a conta antiga que nunca pagou (Starter; Creator no botão das páginas; visitante no Claude/ChatGPT; conta de 1 h na barra do topo)')
  fala(larga('', 34) + HORAS.map(([n]) => larga(n, 19)).join(''))
  for (const [tela, gente] of Object.entries(porTela)) {
    const nome = tela === 'barra do topo' ? 'conta de 1 h, nunca pagou' : TELAS[tela].so === 'visita' ? 'visitante sem conta' : 'conta antiga, nunca pagou'
    fala(larga(tela, 34) + HORAS.map(([hora]) => larga(gente[nome]?.[hora] === undefined ? '·' : gente[nome][hora] ? gente[nome][hora] + '%' : 'cheio', 19)).join(''))
  }
  fala('\nok · tabela: ' + compras + ' compras abertas na rota de verdade, ' + telas + ' preços lidos em ' + Object.keys(porTela).length + ' telas de verdade; mostrado = cobrado')
}

// ═══ 2. a regra: a hora, quem entra, até quando, e o percentual do aviso de fim ═══
function regra(fontes = {}) {
  const R = servidor({ fontes }).carrega(REGRA.slice(0, -3)), NY = (t) => new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', dateStyle: 'short', timeStyle: 'medium' }).format(t)
  assert.equal(R.JANUARY_2027_LIVE, true); assert.equal(R.JANUARY_2027_STARTS_AT, R.HOLIDAY_2026_ENDS_AT, 'janeiro emenda na oferta de fim de ano')
  assert.deepEqual([NY(Date.parse(R.JANUARY_2027_STARTS_AT)), NY(Date.parse(R.JANUARY_2027_ENDS_AT))], ['1/1/27, 12:00:00 AM', '2/1/27, 12:00:00 AM'])
  const mil = 1000, velha = new Date(VIRA - 60 * DIA).toISOString(), base = { live: true, tier: 'starter', isAnnual: false, signedIn: true, accountCreatedAt: velha, hasPaid: false }
  const d = (nowMs, o = {}) => R.monthlyFirstMonthDecision({ ...base, nowMs, ...o }), criada = (t) => new Date(t).toISOString(), fim = (x) => [x.apply, x.reason, x.percentOff, x.endsAtMs === null ? null : x.endsAtMs]
  // o percentual é função da hora, e só dela
  for (const [t, p, c] of [[VIRA - 1, 30, 'holiday'], [VIRA, 50, 'january'], [VIRA + 15 * DIA, 50, 'january'], [ACABA - 1, 50, 'january'], [ACABA, 30, null], [ACABA + DIA, 30, null], [Date.parse('2026-12-23T04:59:59Z'), 30, null]]) assert.deepEqual([R.monthlyFirstMonthPercentAt(t), R.monthlyFirstMonthCampaignAt(t)], [p, c], NY(t))
  assert.deepEqual([R.january2027Open(VIRA, false), R.january2027Open(VIRA)], [false, true])
  // até quando: janeiro acaba para todos no mesmo instante; o de 30% não passa do começo de janeiro
  assert.deepEqual(fim(d(VIRA + 5 * DIA)), [true, 'applied', 50, ACABA]); assert.deepEqual(fim(d(VIRA + 5 * DIA, { signedIn: false, hasPaid: null, accountCreatedAt: null })), [true, 'applied', 50, ACABA])
  assert.deepEqual(fim(d(VIRA - 1)), [true, 'applied', 30, VIRA]); assert.deepEqual(fim(d(VIRA - HORA, { accountCreatedAt: criada(VIRA - 2 * HORA) })), [true, 'applied', 30, VIRA], 'as 3 h da conta passariam de 1/1: o de 30% acaba ali e começa o de 50%')
  assert.deepEqual(fim(d(ACABA - mil, { accountCreatedAt: criada(ACABA - HORA) })), [true, 'applied', 50, ACABA]); assert.deepEqual(fim(d(ACABA, { accountCreatedAt: criada(ACABA - HORA) })), [true, 'applied', 30, ACABA + 2 * HORA], 'a conta de 1 h segue com 30% até completar 3 h')
  assert.deepEqual(fim(d(ACABA + 2 * HORA, { accountCreatedAt: criada(ACABA - HORA) })), [false, 'window_closed', 30, ACABA + 2 * HORA])
  // o aviso de que acabou: 1 h, com o percentual que acabou
  assert.deepEqual(fim(d(ACABA + 60 * mil)), [false, 'window_closed', 50, ACABA]); assert.ok(R.monthlyFirstMonthJustEnded(d(ACABA + 60 * mil), ACABA + 60 * mil)); assert.ok(!R.monthlyFirstMonthJustEnded(d(ACABA + HORA), ACABA + HORA))
  assert.match(R.monthlyFirstMonthEndedNotice(d(ACABA + 60 * mil).percentOff), /^Your 50% off the first month has ended/)
  assert.equal(d(ACABA + 1, { signedIn: false, hasPaid: null, accountCreatedAt: null }).reason, 'signed_out')
  // quem não entra, também em janeiro
  for (const [o, r] of [[{ hasPaid: true }, 'already_paid'], [{ isAnnual: true }, 'plan_shape'], [{ tier: 'business' }, 'plan_shape'], [{ tier: 'autopilot' }, 'plan_shape'], [{ tier: 'autopilot_lite' }, 'plan_shape'], [{ live: false }, 'switch_off'], [{ wantsTrial: true }, 'card_trial'], [{ privatePromo: true }, 'private_promo'], [{ affiliateOfferWins: true }, 'affiliate_offer'], [{ otherDiscount: true }, 'other_discount'], [{ usedBefore: true }, 'used_before']]) assert.deepEqual([d(VIRA + DIA, o).apply, d(VIRA + DIA, o).reason], [false, r])
  // a conta: metade, ao centavo, nas duas moedas
  assert.deepEqual([900, 1900, 3900, 4490, 9490, 19490].map((x) => R.monthlyFirstMonthMinor(x, 50)), [450, 950, 1950, 2245, 4745, 9745]); assert.deepEqual([900, 1900, 3900].map((x) => R.monthlyFirstMonthMinor(x, 30)), [630, 1330, 2730])
  const certo = { valid: true, percent_off: 50, duration: 'once' }
  assert.ok(R.monthlyFirstMonthCouponAccepts(certo, 50)); for (const torto of [{ percent_off: 30 }, { duration: 'forever' }, { duration: 'repeating' }, { valid: false }, { amount_off: 100 }, { deleted: true }, { applies_to: { products: ['p'] } }]) assert.ok(!R.monthlyFirstMonthCouponAccepts({ ...certo, ...torto }, 50), JSON.stringify(torto))
  // a tela acredita só no que o servidor respondeu
  const resposta = { nowMs: 1, monthlyOffer: 'first_month_3h', monthlyEndsAtMs: 2 }
  assert.deepEqual(R.monthlyFirstMonthAnswer(resposta), { nowMs: 1, endsAtMs: 2, percentOff: 30, january: false }); assert.deepEqual(R.monthlyFirstMonthAnswer({ ...resposta, monthlyPercentOff: 50, monthlyCampaign: 'january' }), { nowMs: 1, endsAtMs: 2, percentOff: 50, january: true })
  for (const x of [null, undefined, {}, { ...resposta, monthlyOffer: null }, { ...resposta, monthlyEndsAtMs: null }]) assert.equal(R.monthlyFirstMonthAnswer(x), null)
}

// ═══ 3. a virada com a página aberta: ninguém recarrega ═══
async function virada({ GENTE, fala }, { fontes = {}, so } = {}) {
  const feitas = []
  const cena = async (nome, quem, agora, f, pane) => {
    if (so && so !== nome) return
    const c = relogio(agora)
    try { await f(c, servidor({ pessoa: quem, fontes, rede: pane }), feitas) } finally { c.para() }
    feitas.push(nome)
  }
  const antiga = GENTE['conta antiga, nunca pagou'].quem, conta1h = (t) => ({ id: 'u1', criada: new Date(t - HORA).toISOString() })
  const planos = async (srv) => {
    const { a } = await TELAS['planos (/pricing)'].le(srv, { fontes, vivo: true })
    const le = () => { const c = a.achar((p, t) => t === 'article' && p['data-tier'] === 'basic')[0], um = (id) => a.texto(a.achar((p) => p['data-testid'] === id)[0] ?? '').replace(/\s+/g, ' ').trim(); return { preco: valores(a.texto(dentro(c, (_p, x) => x === 'strong')[0]))[0], linha: um('monthly-first-month-basic'), relogio: um('monthly-first-month-countdown'), fim: um('monthly-first-month-ended') } }
    return { a, le }
  }
  await cena('começo de janeiro nos planos', null, VIRA - 20_000, async (c, srv) => {
    const { a, le } = await planos(srv)
    assert.equal(le().preco, 1330); assert.match(le().relogio, /^Holiday offer: 30% off the first month ends in 0:00:\d\d$/)
    await c.anda(19_000, a.assenta); assert.equal(le().preco, 1330)
    await c.anda(3_000, a.assenta)
    assert.deepEqual([le().preco, le().fim], [950, '']); assert.match(le().linha, /^50% off your first month/); assert.match(le().relogio, /^January offer: 50% off the first month ends in 30d 23h$/)
    // o mês inteiro com a aba aberta: o fim é o de verdade, sem estourar o limite do setTimeout
    await c.anda(20 * DIA, async () => {}); await a.assenta(); assert.equal(le().preco, 950)
    await c.anda(ACABA - c.agora() - 1_000, async () => {}); await a.assenta(); assert.equal(le().preco, 950)
    await c.anda(3_000, a.assenta); assert.deepEqual([le().preco, le().linha, le().relogio], [1900, '', '']); assert.match(le().fim, /^Your 50% off the first month has ended — this is the regular price\.$/)
    await a.fecha()
  })
  await cena('computador fechado na virada', antiga(VIRA), VIRA - 2 * HORA, async (c, srv) => {
    const { a, le } = await planos(srv); assert.equal(le().preco, 1330)
    c.dorme(10 * HORA); await c.anda(61_000, a.assenta)
    assert.equal(le().preco, 950, 'acordou em janeiro: a página se corrige em até um minuto'); await a.fecha()
  })
  await cena('fim de janeiro com conta de 1 h', conta1h(ACABA), ACABA - 5_000, async (c, srv) => {
    const { a, le } = await planos(srv); assert.equal(le().preco, 950)
    await c.anda(8_000, a.assenta); assert.equal(le().preco, 1330); assert.match(le().relogio, /^Your 30% off the first month ends in 1:59:\d\d$/); await a.fecha()
  })
  await cena('a releitura da virada falha e volta', null, VIRA - 5_000, async (c, srv) => {
    const { a, le } = await planos(srv); await c.anda(8_000, a.assenta)
    assert.deepEqual([le().preco, le().linha, le().fim], [1900, '', ''], 'sem resposta: o preço cheio, sem dizer que acabou'); await c.anda(16_000, a.assenta); assert.equal(le().preco, 950); await a.fecha()
  }, (url, pedidos) => (url.startsWith('/api/offers/annual-welcome') && pedidos.filter((p) => p.startsWith('/api/offers/annual-welcome')).length === 2 ? 'cai' : null))
  await cena('barra do topo na virada', conta1h(VIRA), VIRA - 5_000, async (c, srv) => {
    const { a, le } = await TELAS['barra do topo'].le(srv, { fontes, vivo: true }), vistas = []
    assert.match(le().texto, /^Holiday offer: 30% off the first month ends in 0:00:0\d →/)
    await c.anda(8_000, async () => { await a.assenta(); vistas.push(le()?.texto ?? 'SUMIU') })
    assert.ok(!vistas.includes('SUMIU'), 'a barra não some e volta (a página não pula)'); assert.match(le().texto, /^January offer: 50% off the first month ends in 30d 23h →/); await a.fecha()
  })
  await cena('barra do topo no fim de janeiro', conta1h(ACABA), ACABA - 5_000, async (c, srv) => {
    const { a, le } = await TELAS['barra do topo'].le(srv, { fontes, vivo: true }); assert.match(le().texto, /^January offer: 50%/)
    await c.anda(8_000, a.assenta); assert.match(le().texto, /^Your 30% off the first month ends in 1:59:\d\d →/); await a.fecha()
  })
  await cena('porta do filme na virada', antiga(VIRA), VIRA - 5_000, async (c, srv) => {
    const { a, le } = await TELAS['porta do filme pronto'].le(srv, { fontes, vivo: true }); assert.equal(valores(le())[0], 630)
    await c.anda(8_000, a.assenta); assert.equal(valores(le())[0], 450); await a.fecha()
  })
  await cena('porta do filme no fim de janeiro', antiga(ACABA), ACABA - 5_000, async (c, srv) => {
    const { a, le } = await TELAS['porta do filme pronto'].le(srv, { fontes, vivo: true }); assert.equal(valores(le())[0], 450)
    await c.anda(8_000, a.assenta); assert.equal(valores(le())[0], 900); await a.fecha()
  })
  if (!so) fala('ok · a virada com a página aberta: ' + feitas.length + ' cenas (' + feitas.join(', ') + ')')
}

// ═══ 4. o caixa: o cupom, a falta dele, a 2ª vez, o crédito e o prazo da página ═══
async function cenasDoCaixa({ caixa, cobra, naHora, conta, h, GENTE, fala }, so) {
  const JANEIRO = VIRA + 9 * DIA, quero = (n) => !so || so === n, agora = JANEIRO, antiga = GENTE['conta antiga, nunca pagou'].quem(agora)
  const com = (mexe, o = {}) => naHora(o.agora ?? agora, () => cobra({ pessoa: 'pessoa' in o ? o.pessoa : antiga, stripe: mexe }, o.tier ?? 'basic', o))
  const quebra = (ids) => (env) => { const le = env.stripe.coupons.retrieve; env.stripe.coupons.retrieve = async (id) => { if (ids.some((x) => id.startsWith(x))) throw new Error('down'); return le(id) } }
  if (quero('cupom')) {
    const c = await caixa('conta antiga, nunca pagou', 'basic', agora)
    assert.deepEqual(c.criou, [{ id: JAN, percent_off: 50, duration: 'once', name: 'January offer: 50% off first month' }], 'o caixa cria o cupom de janeiro na 1ª compra, uma vez e só a 1ª fatura')
    const pronto = await com((env) => env.stripe.couponStore.set(JAN, { id: JAN, valid: true, percent_off: 50, duration: 'once' })); assert.deepEqual([pronto.criou, pronto.cupom], [[], JAN], 'existe: só usa')
    const ocupado = await com((env) => env.stripe.couponStore.set(JAN, { id: JAN, valid: true, percent_off: 50, duration: 'forever' })); assert.deepEqual([ocupado.cupom, ocupado.percent], [JAN + '_B', 50], 'o nome já é de outra coisa na Stripe: um segundo igual, nunca "para sempre"')
  }
  if (quero('sem cupom')) {
    // sem cupom de janeiro, nada abre a preço cheio no lugar da metade
    for (const pessoa of [antiga, null]) {
      const c = await com(quebra([JAN]), { pessoa }), nome = pessoa ? 'com conta' : 'sem conta'
      // com ou sem conta: de volta aos planos, com o porquê. Criar conta não resolveria a falta do cupom
      assert.equal(c.sessao, null, nome + ': abriu a ' + c.hoje); assert.equal(new URL(c.vai).pathname, '/pricing', nome); assert.match(new URL(c.vai).searchParams.get('checkout_error') ?? '', /could not apply the January offer right now\. You have not been charged/)
      assert.deepEqual(c.env.db.events('checkout_failed').map((e) => e.metadata.monthly_first_month_3h_failure), ['coupon_unavailable'], nome); if (!pessoa) assert.equal(c.env.db.events('guest_checkout_fallback')[0]?.metadata.guest_fallback, 'first_month_unavailable')
    }
    // dez compras seguidas com a Stripe sem entregar o cupom: nenhuma sessão, nenhuma cobrança, dez falhas gravadas com o motivo, e a Stripe ouve só a primeira; 20 s depois, com ela de volta, a metade
    const dez = await naHora(agora, async (relogioDaVez) => {
      let fora = true, chamadas = 0; const c = await cobra({ pessoa: antiga, stripe: (env) => { const { retrieve, create } = env.stripe.coupons; Object.assign(env.stripe.coupons, { retrieve: async (id) => { if (fora) { chamadas++; throw Object.assign(new Error('No such coupon: ' + id), { code: 'resource_missing' }) } return retrieve(id) }, create: async (p) => { if (fora) { chamadas++; throw new Error('down') } return create(p) } }) } }, 'starter')
      for (let i = 0; i < 9; i++) await c.deNovo()
      const ouvidas = chamadas; await relogioDaVez.anda(21_000)
      const abertas = env => env.stripe.sessionStore.size, antes = abertas(c.env), falhas = c.env.db.events('checkout_failed').map((e) => e.metadata.monthly_first_month_3h_failure); fora = false; await c.deNovo()
      return { antes, ouvidas, falhas, depois: h.lastCreate(c.env)?.params.discounts }
    })
    assert.deepEqual(dez, { antes: 0, ouvidas: 6, falhas: Array(10).fill('coupon_unavailable'), depois: [{ coupon: JAN }] })
    // apagado à mão depois de conferido: a sessão ouve "No such coupon", o cupom nasce de novo e a compra abre na segunda tentativa, com outra chave. Se nem assim, de volta aos planos
    for (const pessoa of [antiga, null]) for (const volta of [true, false]) {
      const chaves = [], c = await com((env) => {
        const abre = env.stripe.checkout.sessions.create; let vezes = 0
        env.stripe.checkout.sessions.create = async (p, o) => { chaves.push(o.idempotencyKey); if (++vezes === 1 || !volta) { env.stripe.couponStore.delete(JAN); throw Object.assign(new Error("No such coupon: '" + p.discounts[0].coupon + "'"), { code: 'resource_missing', param: 'discounts[0][coupon]', type: 'StripeInvalidRequestError', statusCode: 400 }) } return abre(p, o) }
      }, { pessoa }), nome = (pessoa ? 'com' : 'sem') + ' conta, ' + (volta ? 'a segunda abre' : 'nem a segunda')
      assert.equal(chaves.length, 2, nome); assert.notEqual(chaves[0], chaves[1], nome)
      if (volta) { assert.ok(c.sessao, nome + ': não abriu'); assert.deepEqual([c.percent, c.cupom, c.criou.length], [50, JAN, 2], nome) }
      else { assert.equal(c.sessao, null, nome); assert.equal(new URL(c.vai).pathname, '/pricing', nome); assert.match(new URL(c.vai).searchParams.get('checkout_error') ?? '', /January offer/, nome) }
    }
    const antes = await com(quebra([FIM, TRES]), { agora: VIRA - DIA, pessoa: GENTE['conta antiga, nunca pagou'].quem(VIRA - DIA) }); assert.deepEqual([antes.percent, antes.cupom], [0, null], 'em dezembro continua como hoje')
  }
  if (quero('fim')) {
    const c = await caixa('conta antiga, nunca pagou', 'basic', ACABA + 60_000); assert.ok(c.texto.startsWith('Your 50% off the first month has ended — this is the regular price.'), c.texto)
    const perto = await caixa('visitante sem conta', 'starter', ACABA - 60_000), longe = await caixa('visitante sem conta', 'starter', JANEIRO)
    assert.ok(perto.sessao.expires_at <= ACABA / 1000 + 45 * 60, 'a página aberta no último minuto não leva a metade para fevereiro'); assert.ok(longe.sessao.expires_at - JANEIRO / 1000 > 20 * 3600)
    assert.equal(perto.sessao.metadata.monthly_first_month_3h_ends_at, '2027-02-01T05:00:00.000Z')
  }
  if (quero('crédito')) {
    // pagou a metade: recebe o crédito inteiro do plano, vira pagante, e a oferta não volta
    const cheios = {}
    for (const tier of PLANOS) await naHora(agora, async () => {
      const c = await cobra({ pessoa: antiga }, tier), pago = c.env.stripe.pay(c.id, { email: 'pessoa@exemplo.test' })
      assert.equal((await h.deliver(c.env, 'checkout.session.completed', pago)).res.status, 200)
      const eu = c.env.db.rows('profiles').find((p) => p.email === 'pessoa@exemplo.test'), nota = c.env.db.events('payment_success').at(-1)?.metadata
      const regras = c.env.world.load('lib/credits/regraDoCredito2701.ts'), cota = regras.creditosDoPlano(tier, regras.regraDeQuemChega(agora))
      assert.deepEqual([eu.has_paid, nota.credits_granted], [true, cota], tier + ': o crédito é o do plano, não o do valor pago'); cheios[tier] = cota
    })
    assert.deepEqual([cheios.basic, cheios.pro], [150, 320])
  }
  if (!so) fala('ok · o caixa: cria e reaproveita o cupom, nunca abre cheio no lugar da metade, avisa o fim, fecha com o mês e dá o crédito inteiro')
}

// ═══ 5. fora do alcance da oferta: o app do iPhone, os textos e as línguas ═══
async function foraDoApp({ naHora, fala }, fontes = {}) {
  // o app lê /api/me/credits e /api/facts, nunca /api/offers: os preços dele são os da Apple. Em /api/facts a oferta é um campo a mais, com as datas (parte `fatos`); os que ele já lia não mudam
  for (const f of ['app/api/me/credits/route.ts', 'lib/kineoFacts.ts']) assert.doesNotMatch(fontes[f] ?? ler(f), /monthlyFirstMonth|JANUARY_2027|annual-welcome/, f)
  const { APPLE_MONTHLY_PRICES_USD_MINOR: apple } = servidor({}).carrega('lib/checkoutPricing') ?? {}
  if (apple) assert.deepEqual({ ...apple }, { starter: 999, basic: 1999, pro: 3999 })
  // nenhuma tela escreve 30 por conta própria: a constante só vale como resposta que veio sem percentual
  const usam = execFileSync('git', ['grep', '-l', 'MONTHLY_FIRST_MONTH_PERCENT_OFF', '--', 'app', 'components', 'lib'], { encoding: 'utf8' }).trim().split('\n').sort()
  assert.deepEqual(usam, ['components/AnnualWelcomeBar.tsx', 'components/offers/StudioEpisodePayment.tsx', 'lib/billing/monthlyFirstMonthCoupon.ts', REGRA, 'lib/billing/sameFilmStarterQuote0712.ts'].sort())
  // as frases de janeiro nas línguas do menu
  for (const l of ['he', 'mais/de', 'mais/es', 'mais/fr', 'mais/it', 'mais/nl', 'mais/pl', 'mais/ru']) for (const frase of ["'January offer: {1}% off the first month ends in {2}d {3}h': '", "'January offer: {1}% off the first month ends in {2}:{3}:{4}': '", "'January only': '", "'{1}% off your first month': '"]) assert.ok((fontes['lib/ui/interface/' + l + '.ts'] ?? ler('lib/ui/interface/' + l + '.ts')).includes(frase), l + ' ' + frase)
  const { sameFilmCopy } = servidor({ fontes }).carrega('lib/growth/ofertaMesmoFilme0712'), nomes = new Set()
  for (const l of ['en', 'de', 'fr', 'es', 'it', 'ru', 'he', 'nl', 'pl', 'pt']) { const c = sameFilmCopy(l, 'standard', 'usd', 5 * DIA, 'filme', { percentOff: 50, january: true }); assert.match(c.welcome.terms, /50/, l); assert.doesNotMatch(c.welcome.terms, /30/, l); nomes.add(c.welcome.holiday) }
  assert.equal(nomes.size, 10)
  // "same price every month" não sai em janeiro, e volta em fevereiro
  const { samePriceEveryMonth: igual } = servidor({ fontes }).carrega(REGRA.slice(0, -3)); assert.deepEqual([VIRA - 1, VIRA, ACABA - 1, ACABA].map(igual), [true, false, false, true])
  for (const f of ['app/api/cron/send-reminders/route.ts', 'app/api/cron/send-cap-hit/route.ts', 'app/api/admin/send-free-upsell/route.ts']) for (const linha of (fontes[f] ?? ler(f)).split('\n').filter((x) => /same price every month/i.test(x) && !/^\s*(\/\/|\*)/.test(x))) assert.match(linha, /samePriceEveryMonth\(Date\.now\(\)\) \?/, f)
  fala?.('ok · o app do iPhone e as páginas fixas não falam da oferta; nenhum 30 solto nas telas; as frases de janeiro nas oito línguas; "same price every month" cala em janeiro')
}

// ═══ 6. desligado: janeiro vira um mês comum, sem nada da oferta em lugar nenhum ═══
const DESLIGA = (fonte = ler(REGRA)) => ({ [REGRA]: fonte.replace('JANUARY_2027_LIVE = true', 'JANUARY_2027_LIVE = false') })
async function desligado({ comFontes, cobra, mostra, naHora, GENTE, fala }, fontes = DESLIGA()) {
  assert.notEqual(fontes[REGRA], ler(REGRA)); const agora = VIRA + 14 * DIA
  await comFontes(fontes, async () => {
    for (const [nome, percent, cupom] of [['visitante sem conta', 0, null], ['conta antiga, nunca pagou', 0, null], ['conta de 1 h, nunca pagou', 30, TRES]]) {
      const c = await naHora(agora, () => cobra({ pessoa: GENTE[nome].quem(agora) }, 'starter')); assert.deepEqual([c.percent, c.cupom], [percent, cupom], 'desligado · ' + nome)
      const telas = await mostra(nome, agora, { fontes, telas: ['planos (/pricing)', 'botão das páginas de resposta', 'fim do teste'] }); for (const [t, r] of Object.entries(telas)) for (const p of PLANOS) if (r[p] !== undefined) assert.equal(r[p], TELAS[t].soJaneiro ? 0 : percent, 'desligado · ' + nome + ' · ' + t)
      const corpo = (await naHora(agora, () => servidor({ pessoa: GENTE[nome].quem(agora), fontes }).oferta())).corpo; assert.deepEqual(Object.keys(corpo).sort(), ['endsAtMs', 'monthlyEndsAtMs', 'monthlyOffer', 'nowMs', 'offer', 'welcomeEndsAtMs', 'welcomeOffer'], 'desligado: a resposta de sempre, sem campo novo')
    }
  })
  fala?.('ok · desligado: em janeiro, visitante e conta antiga pagam cheio, conta de 1 h tem os 30% das 3 h, e a resposta não ganha campo')
}

// ═══ 7. contraprovas: uma linha estragada de cada vez, e a prova tem de acusar ═══
async function contraprovas(ctx) {
  const { comFontes, mostra, cobra, naHora, GENTE, esperado, fala } = ctx, meio = VIRA + 14 * DIA
  /** Uma ou mais casas da tabela, com a fonte estragada: o caixa cobra o esperado e a tela mostra o que o caixa cobra. */
  const casas = (...lista) => async (fontes) => {
    for (const [nome, tier, agora, telas = []] of lista) {
      const c = await comFontes(fontes, () => naHora(agora, () => cobra({ pessoa: GENTE[nome].quem(agora), parceiro: GENTE[nome].parceiro, moeda: GENTE[nome].moeda }, tier))), [percent, cupom] = esperado(nome, tier, agora)
      assert.ok(c.sessao, 'não abriu'); assert.deepEqual([c.percent, c.cupom], [percent, cupom], 'o caixa')
      if (percent && cupom !== PARCEIRO) assert.ok(c.texto.startsWith(percent + '% off your first month, then '), 'a página da Stripe: ' + c.texto)
      assert.equal(Number(c.volta.get('amount')), c.hoje, 'a volta do pagamento')
      if (telas.length) for (const [t, r] of Object.entries(await mostra(nome, agora, { fontes, telas }))) if (r[tier] !== undefined) assert.equal(r[tier], c.percent, t + ' mostra ' + r[tier] + '% e o caixa cobra ' + c.percent + '%')
    }
  }
  const V = 'visitante sem conta', A = 'conta antiga, nunca pagou', N = 'conta de 1 h, nunca pagou', P = 'planos (/pricing)'
  const caixa = (so) => (fontes) => comFontes(fontes, () => cenasDoCaixa(ctx, so)), aberta = (so) => (fontes) => virada(ctx, { fontes, so }), pura = async (fontes) => regra(fontes)
  const lista = [
    ['janeiro começa uma hora antes', REGRA, "JANUARY_2027_STARTS_AT = '2027-01-01T05:00:00.000Z'", "JANUARY_2027_STARTS_AT = '2027-01-01T04:00:00.000Z'", casas([V, 'basic', VIRA - 1, [P]])],
    ['a meia-noite de Londres', REGRA, "JANUARY_2027_STARTS_AT = '2027-01-01T05:00:00.000Z'", "JANUARY_2027_STARTS_AT = '2027-01-01T00:00:00.000Z'", pura],
    ['o último instante ainda vale', REGRA, 'nowMs < Date.parse(JANUARY_2027_ENDS_AT)', 'nowMs <= Date.parse(JANUARY_2027_ENDS_AT)', casas([V, 'basic', ACABA, [P]])],
    ['janeiro acaba no dia 31', REGRA, "JANUARY_2027_ENDS_AT = '2027-02-01T05:00:00.000Z'", "JANUARY_2027_ENDS_AT = '2027-01-31T05:00:00.000Z'", casas([A, 'starter', ACABA - 1, [P]])],
    ['quem já pagou também ganha', REGRA, "  if (input.hasPaid === true) return nao('already_paid')\n", '', casas(['já pagou uma vez', 'basic', meio, [P]])],
    ['visitante fica de fora', REGRA, "if (input.signedIn !== true && !comData)", 'if (input.signedIn !== true)', casas([V, 'starter', meio, [P]])],
    ['a conta antiga fica de fora', REGRA, 'if (!comData && !annualWelcomeOpen({', 'if (!annualWelcomeOpen({', casas([A, 'starter', meio, [P]])],
    ['passa por cima do parceiro', ROTA, 'affiliateOfferWins: partnerEligible, otherDiscount: Boolean(ctx.welcomePromo && !ctx.welcomePromo.auto) || Boolean(params.discounts?.length),', 'affiliateOfferWins: false, otherDiscount: false,', casas(['link de parceiro', 'basic', meio, [P]])],
    ['o cupom de 30% no lugar do de janeiro', CUPOM, "if (campaign === 'january') {", "if (campaign === 'january' && false) {", casas([A, 'pro', meio, [P]])],
    ['o cupom de janeiro com 30%', CUPOM, '      percent_off: percentOff,\n', '      percent_off: MONTHLY_FIRST_MONTH_PERCENT_OFF,\n', casas([A, 'pro', meio])],
    ['cupom que vale para sempre', CUPOM, "      duration: 'once',\n", "      duration: 'forever',\n", caixa('cupom')],
    ['sem cupom, abre a preço cheio (com conta)', ROTA, "      if (monthlyFirstMonth.campaign === 'january') return isGet", "      if (false) return isGet", caixa('sem cupom')],
    ['sem cupom, o visitante vai criar conta à toa', ROTA, "if (guestFailure?.reason === 'first_month_unavailable') {", 'if (false) {', caixa('sem cupom')],
    ['dez cliques viram sessenta chamadas', CUPOM, 'semCupomAte.set(client, id ? 0 : Date.now() + COUPON_FAILED_MS)', 'semCupomAte.set(client, 0)', caixa('sem cupom')],
    ['a falha de janeiro fica guardada para sempre', CUPOM, 'COUPON_FAILED_MS = 20_000', 'COUPON_FAILED_MS = 20_000_000', caixa('sem cupom')],
    ['cupom apagado, e a compra não tenta de novo (com conta)', ROTA, 'const coupon = monthlyFirstMonthApplied && firstMonthCouponGone(error) ?', 'const coupon = false ?', caixa('sem cupom')],
    ['cupom apagado, e a compra não tenta de novo (sem conta)', ROTA, 'const coupon = firstMonthApplied && firstMonthCouponGone(error) ?', 'const coupon = false ?', caixa('sem cupom')],
    ['tenta de novo com a mesma chave', ROTA, "couponRetry = ':coupon'", "couponRetry = ''", caixa('sem cupom')],
    ['tenta de novo acreditando na memória', ROTA, 'monthlyFirstMonth.campaign, { recheck: true })', 'monthlyFirstMonth.campaign)', caixa('sem cupom')],
    ['sem cupom, abre a preço cheio (sem conta)', ROTA, "    if (!coupon && guestDecision.campaign === 'january') return", "    if (!coupon && false) return", caixa('sem cupom')],
    ['a página da Stripe diz 30%', ROTA, "formatCheckoutMoney('usd', chargeAmount), monthlyFirstMonth.percentOff)", "formatCheckoutMoney('usd', chargeAmount), 30)", casas([A, 'basic', meio])],
    ['a volta do pagamento informa outro valor', ROTA, 'amount: monthlyFirstMonthMinor(settlement.chargeAmount, guestDecision.percentOff),', 'amount: monthlyFirstMonthMinor(settlement.chargeAmount, 30),', casas([V, 'basic', meio])],
    ['a página aberta leva a metade para fevereiro', ROTA, 'params.expires_at = monthlyFirstMonthSessionExpiresAt({ defaultExpiresAtSec: Number(params.expires_at), endsAtMs: guestDecision.endsAtMs,', 'params.expires_at = monthlyFirstMonthSessionExpiresAt({ defaultExpiresAtSec: Number(params.expires_at), endsAtMs: guestDecision.endsAtMs + 86_400_000,', caixa('fim')],
    ['o servidor não diz o percentual', API, "monthlyPercentOff: monthly.percentOff, ", '', casas([V, 'basic', meio, [P]])],
    ['a tela mostra a oferta a quem já usou', API, "if (await firstMonthAlreadyUsed(conta.db, conta.id)) monthly = null", "if (false) monthly = null", casas(['usou e perdeu a marca de pago', 'basic', meio, [P]])],
    ['o cartão escreve 30% por conta própria', PLANOS_TSX, '<b>{monthlyOfferPercent}% off your first month</b>', '<b>30% off your first month</b>', casas([V, 'basic', meio, [P]])],
    ['o cartão calcula com 30%', PLANOS_TSX, 'getTierPrice(tier, resolvedCurrency, resolvedRegion), monthlyOfferPercent)', 'getTierPrice(tier, resolvedCurrency, resolvedRegion), 30)', casas([V, 'basic', meio, [P]])],
    ['em reais, a tela calcula com 30%', PLANOS_TSX, "getTierPrice(tier, 'usd')), monthlyOfferPercent)", "getTierPrice(tier, 'usd')), 30)", casas(['paga em reais (Brasil)', 'basic', meio, [P]])],
    ['a home mostra o preço cheio', 'components/homeZero/Planos.tsx', 'descontoDoMes = deadlineMs !== null ? percentOff : 0', 'descontoDoMes = 0', casas([V, 'basic', meio, ['planos da home']])],
    ['a porta do filme com 30%', 'components/growth/PortaDoFilme2912.tsx', 'discounted ? quote.percentOff : 0', 'discounted ? 30 : 0', casas([A, 'starter', meio, ['porta do filme pronto']])],
    ['a barra do topo com 30%', 'components/AnnualWelcomeBar.tsx', '{mensal.percentOff}% off the first month', '{30}% off the first month', casas([N, 'basic', meio, ['barra do topo']])],
    ['o primeiro desenho da barra com 30%', 'lib/billing/annualWelcomeBarServer.ts', 'percentOff: monthly.percentOff, january: true as const', 'january: true as const', casas([N, 'basic', meio, ['barra do topo']])],
    ['o Claude e o ChatGPT dizem 30%', 'lib/mcp/connectorFacts2512.ts', 'monthlyFirstMonthPercentAt(nowMs)', '30', casas([V, 'basic', meio, ['resposta do Claude e do ChatGPT']])],
    ['a página aberta não vira em 1/1', GANCHO, 'if (monthlyFirstMonthChangesAt(m.endsAtMs))', 'if (false)', aberta('começo de janeiro nos planos')],
    ['o relógio do mês acaba em 24 dias', GANCHO, '        if (falta > 0) { monthlyTimer = setTimeout(confere, Math.min(falta, CONFERE_O_FIM_MS)); return }\n', '        if (falta > 0 && deadlineMs - Date.now() > 2_147_000_000 - 1) { monthlyTimer = setTimeout(() => setMonthly({ deadlineMs: null, ended: true, ...oferta }), Math.min(falta, 1_700_000_000)); return }\n        if (falta > 0) { monthlyTimer = setTimeout(confere, Math.min(falta, CONFERE_O_FIM_MS)); return }\n', aberta('começo de janeiro nos planos')],
    ['a barra some na virada', 'components/AnnualWelcomeBar.tsx', '(msLeft > 0 || trocaRef.current)', 'msLeft > 0', aberta('barra do topo na virada')],
    ['a porta do filme não vira', 'components/growth/useSameFilmQuote.ts', 'if (left <= 0 && turns) {', 'if (false) {', aberta('porta do filme na virada')],
    ['o prazo do filme fica no de dezembro', 'components/growth/useSameFilmQuote.ts', "        setAttempt(n => n + 1)\n        return\n", "        return\n", aberta('porta do filme na virada')],
    ['o aviso de fim fala do outro percentual', REGRA, 'nowMs >= endsAtMs ? endsAtMs - 1 : nowMs', 'nowMs', pura],
    ['desligado continua ligado', REGRA, 'return live === true && nowMs >= Date.parse(JANUARY_2027_STARTS_AT)', 'return nowMs >= Date.parse(JANUARY_2027_STARTS_AT)', (fontes) => desligado({ ...ctx, fala: undefined }, DESLIGA(fontes[REGRA]))],
    ['o lembrete diário diz "same price every month"', 'app/api/cron/send-reminders/route.ts', "${samePriceEveryMonth(Date.now()) ? 'same price every month, ' : ''}", 'same price every month, ', (fontes) => foraDoApp({}, fontes)],
    ...contraprovasDaRevisao(ctx),
  ]
  const passaram = [], comecou = Date.now(), so = process.env.SO_CONTRAPROVA
  for (const [nome, arquivo, de, para, exame] of lista) {
    if (so && !nome.includes(so)) continue
    const fonte = ler(arquivo); assert.equal(fonte.split(de).length, 2, 'contraprova "' + nome + '" sem âncora única em ' + arquivo)
    let acusou = null
    try { await exame({ [arquivo]: fonte.replace(de, () => para) }) } catch (e) { if (e.code !== 'ERR_ASSERTION') throw new Error('contraprova "' + nome + '" quebrou em vez de ser acusada: ' + e.stack); acusou = e.message.split('\n')[0] }
    if (!acusou) passaram.push(nome)
    if (process.env.VER_CONTRAPROVAS) fala(((Date.now() - comecou) / 1000).toFixed(0) + ' s '+ (acusou ? '  acusada · ' : '  PASSOU · ') + nome + (acusou ? ' → ' + acusou.slice(0, 170) : ''))
  }
  assert.deepEqual(passaram, [], 'contraprovas que a prova não acusou')
  fala('ok · contraprovas: ' + lista.length + ' defeitos plantados, ' + lista.length + ' acusados (VER_CONTRAPROVAS=1 diz o que acusou cada um)')
}

// ═══ 8. a base: o código de antes, lido do git, ao lado deste ═══
// Só para a entrega: com outras mudanças por cima, as telas deixam de ser iguais por motivos que não são desta oferta.
async function base(ctx, commit) {
  const { comFontes, cobra, mostra, naHora, GENTE, fala } = ctx, git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1 << 27, stdio: ['ignore', 'pipe', 'ignore'] }).replace(/\r\n/g, '\n')
  // sem commit na linha de comando: o pai do commit que trouxe esta prova
  commit ??= git('rev-parse', git('log', '--diff-filter=A', '--format=%H', '--', 'scripts/test-janeiro-50-3012.mjs').trim().split('\n').at(-1) + '^').trim()
  const antes = {}
  for (const f of git('diff', '--name-only', commit, '--', 'app', 'components', 'lib').trim().split('\n').filter((x) => /\.tsx?$/.test(x))) { try { antes[f] = git('show', commit + ':' + f) } catch { /* arquivo novo: a base não o conhece nem o chama */ } }
  assert.ok(antes[REGRA] && !antes[REGRA].includes('JANUARY_2027'), 'a base é de antes desta oferta')
  const semSorte = (x) => JSON.stringify(x).replace(/[0-9a-f]{64}/g, '#').replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, '#').replace(/(cs_test_|cus_|sub_|promo_|guest_)[A-Za-z0-9]+/g, '$1#')
  /** Tudo o que esta pessoa recebe nesta hora: a resposta da oferta, o desenho inteiro de cada tela e a sessão que a Stripe recebe, com os eventos. */
  async function recebe(nome, agora, fontes) {
    const g = GENTE[nome], fora = {}, resposta = await naHora(agora, () => servidor({ pessoa: g.quem(agora), fontes }).oferta())
    fora['resposta da oferta'] = semSorte(resposta.corpo)
    await mostra(nome, agora, { fontes, telas: Object.keys(TELAS).filter((t) => !TELAS[t].nova), guarda: (t, srv, r) => { fora['tela · ' + t] = semSorte([srv.desenhos, r]) } })
    await comFontes(fontes, () => naHora(agora, async () => { for (const [tier, o] of [['starter', {}], ['basic', {}], ['pro', {}], ['basic', { anual: true }], ['basic', { promo: 'WELCOME20' }], ['business', {}]]) { const c = await cobra({ pessoa: g.quem(agora), parceiro: g.parceiro, moeda: g.moeda }, tier, o); fora['caixa · ' + tier + (o.anual ? ' anual' : o.promo ? ' ' + o.promo : '')] = semSorte([c.sessao, c.vai, c.criou, c.env.db.rows('events').map((e) => [e.name, e.metadata])]) } }))
    // o pagamento guardado: a página ainda aberta a preço cheio, e a recuperação de 30 dias
    if (g.quem(agora)) for (const [como, muda] of [['aberto', {}], ['recuperação', { status: 'expired', url: null, expires_at: Math.floor(agora / 1000) - 60, after_expiration: { recovery: { enabled: true, url: 'https://checkout.stripe.com/c/pay/r', expires_at: Math.floor(agora / 1000) + 86400 } } }]]) await comFontes(fontes, () => naHora(agora, async () => { const c = await cobra({ pessoa: g.quem(agora), moeda: g.moeda }, 'starter'); guarda(c, { amount_total: c.cheio, ...muda, metadata: { ...c.sessao.metadata, monthly_first_month_3h: undefined, monthly_first_month_3h_ends_at: undefined }, total_details: { amount_discount: 0 } }); const j = await pedeRetomada(ctx.h, c); fora['pagamento guardado · ' + como] = semSorte([j, j.available ? await pedeRetomada(ctx.h, c, j.resumeUrl) : null]) }))
    return fora
  }
  const HORAS_B = [...HORAS, ['23/12 à noite', Date.parse('2026-12-24T01:00:00Z')], ['31/12 à tarde', VIRA - 8 * HORA], ['1/1 05:30Z', VIRA + HORA / 2], ['1/1 08:00Z', VIRA + 3 * HORA], ['1/2 05:30Z', ACABA + HORA / 2]]
  let iguais = 0
  const compara = (a, b, onde) => { assert.deepEqual(Object.keys(a).sort(), Object.keys(b).sort(), onde); for (const k of Object.keys(a)) { if (a[k] !== b[k]) { let i = 0; while (a[k][i] === b[k][i]) i++; assert.fail(onde + ' · ' + k + ' mudou:\n  antes: …' + a[k].slice(Math.max(0, i - 120), i + 160) + '\n  agora: …' + b[k].slice(Math.max(0, i - 120), i + 160)) } iguais++ } }
  for (const [hora, agora] of HORAS_B) for (const nome of Object.keys(GENTE)) {
    const a = await recebe(nome, agora, antes)
    compara(a, await recebe(nome, agora, DESLIGA()), 'interruptor desligado · ' + hora + ' · ' + nome)
    // ligado, antes de 1/1: igual, menos a conta cujas 3 h passariam da virada (o prazo dela agora é a virada)
    if (agora < VIRA && !(nome === 'conta de 1 h, nunca pagou' && agora + 2 * HORA > VIRA)) compara(a, await recebe(nome, agora, {}), 'interruptor ligado · ' + hora + ' · ' + nome)
  }
  fala('ok · base ' + commit.slice(0, 9) + ': ' + iguais + ' saídas iguais byte a byte (respostas da oferta, desenhos inteiros das telas, sessões da Stripe e eventos), em ' + HORAS_B.length + ' horas e ' + Object.keys(GENTE).length + ' situações: desligado em toda hora, e ligado antes de janeiro')
}
