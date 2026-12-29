// Prova offline. As telas, os efeitos, a leitura do pedido e os preços são os do produto.
import assert from 'node:assert/strict'
import React from 'react'
import { createRequire } from 'node:module'
import { renderToStaticMarkup } from 'react-dom/server'
import { abrir } from './test-support/tela-viva-2312.mjs'
import { tela, pessoa, gerador, GERADOR, ESCRITOR, ANALISE, FILMES } from './test-support/pessoa-na-tela-2712.mjs'

const { loader } = createRequire(import.meta.url)('../docs/recreate-0911/test-recreate.cjs')
const h = React.createElement, load = loader()
const D = load('lib/growth/cardEntryResumeDraft'), P = load('lib/checkoutPricing'), S = load('lib/settlementCurrency')
const { depoisDePagar } = load('lib/ui/interface/depoisDePagar')
const idea = 'A red paper boat crosses the ocean under a silver moon.'
const account = { plan: 'basic', hasPaid: true, entitlementsResolved: true, credits: 87 }
const draft = (props = {}) => [D.CARD_ENTRY_DRAFT_KEY, D.serializeCardEntryDraft({
  prompt: idea, ownerId: 'u1', mode: 'cinematic_ai', quality: 'cinematic_ai', engine: 'seedance',
  duration: 35, scriptMode: 'verbatim', aspect: '16:9', language: 'pt', look: 'animated3d', at: Date.now(), ...props,
})]
const native = { setTimeout, clearTimeout }
const sessionId = 'cs_live_0123456789ABC'
const queryOf = path => new URL(path, 'https://offline.invalid').searchParams
// A rota de verificação e a montagem do recibo são as reais. Só as fronteiras externas são simuladas.
async function verify(url, profile) {
  const purchase = { id: sessionId, livemode: true, metadata: { supabase_user_id: 'u1' }, status: 'complete',
    payment_status: 'paid', mode: profile.mode ?? 'subscription', subscription: 'sub_fixture', currency: 'usd',
    amount_total: P.getTierPrice('basic', 'usd'), success_url: 'https://offline.invalid/checkout/success?' + (profile.returnQuery ?? '') }
  const db = { from: table => ({ select: () => ({ eq: (key, value) => ({
    maybeSingle: async () => ({ data: table === 'stripe_events' && key === 'id' && value === 'checkout_fulfilled:' + sessionId &&
      profile.entitlementsResolved ? { id: value } : null }),
    single: async () => ({ data: table === 'profiles' && key === 'id' && value === 'u1' ? {
      plan: profile.plan, stripe_subscription_id: 'sub_fixture', has_paid: profile.hasPaid, video_credits: profile.credits,
    } : null }),
  }) }) }) }
  const server = loader({
    'next/server': { NextResponse: { json: (data, { status }) => ({ ok: status === 200, status, json: async () => data }) } },
    '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: { id: 'u1' } } }) } }) },
    '@/lib/internalAccounts': { isInternalEmail: () => false },
    '@/lib/stripe': { stripe: { checkout: { sessions: { retrieve: async () => purchase } } } },
    '@supabase/supabase-js': { createClient: () => db },
  })
  const env = process.env
  try {
    process.env = { STRIPE_SECRET_KEY: 'offline-only', NEXT_PUBLIC_SUPABASE_URL: 'https://offline.invalid', SUPABASE_SERVICE_ROLE_KEY: 'offline-only' }
    return await server('app/api/stripe/checkout/verify/route').GET({ nextUrl: new URL(url, 'https://offline.invalid') })
  } finally { process.env = env }
}
async function checkout(page, query, replies, saved = [], offer = {}) {
  const tab = abrir({ caminho: '/checkout/' + page, sessao: new Map(saved), conta: () => 'u1', comoNoNavegador: true })
  const params = new URLSearchParams(query), requests = [], timers = new Map(), launches = [], replaces = []
  if (page === 'success' && !params.has('session_id')) params.set('session_id', sessionId)
  let id = 0, time = 0
  const main = () => tab.achar((_, type) => type === 'main')[0]
  const text = () => tab.texto(main())
  const links = () => tab.achar((p, type) => type === 'a' && p.href !== '/').map(a => a.props.href)
  const advance = async duration => {
    const until = time + duration
    for (;;) {
      const next = [...timers.values()].sort((a, b) => a.time - b.time)[0]
      if (!next || next.time > until) break
      timers.delete(next.id)
      time = next.time
      await next.fn()
      await tab.assentar()
    }
    time = until
  }
  const stop = async () => { await tab.desmontar(); Object.assign(globalThis, native) }
  globalThis.setTimeout = (fn, ms) => { timers.set(++id, { id, fn, time: time + ms }); return id }
  globalThis.clearTimeout = k => timers.delete(k)
  document.getElementById = () => null
  window.location.origin = 'https://offline.invalid'
  window.location.search = '?' + params
  window.location.replace = href => replaces.push(href)
  window.setTimeout = setTimeout
  window.clearTimeout = clearTimeout
  window.fetch = globalThis.fetch = async url => {
    requests.push(url)
    const data = replies.length > 1 ? replies.shift() : replies[0]
    if (page === 'success') return verify(url, data)
    return { ok: !!data, status: data ? 200 : 503, json: async () => data }
  }
  tab.m('next/link').default = ({ children, replace, ...props }) => h('a', { ...props, 'data-replace': replace }, children)
  const router = tab.m('next/navigation').useRouter()
  router.replace = window.location.replace
  tab.m('next/navigation').useRouter = () => router
  tab.m('next/navigation').useSearchParams = () => params
  tab.m('components/pricing/usePrimeiroMes').useOfertasDaVolta = () => ({ primeiroMes: false, anual: null, parceiro: false, estado: 'lido', ...offer })
  tab.m('lib/checkoutTelemetry').useCheckoutLaunch = () => ({ pending: null, launch: (_, href) => { launches.push(href); return true } })
  await tab.montar(h(tab.m('app/checkout/' + page + '/page').default))
  await tab.assentar()
  return { tab, main, text, links, advance, stop, requests, launches, replaces }
}

function filmRequest(e, url) {
  assert.match(url, /^\/studio\/create\?studio=1&autoanalyze=1&pedido=[\da-f-]+$/)
  const id = queryOf(url).get('pedido')
  const { readFilmRequest } = e.aba.m('lib/create/pedidoNaAba2912')
  assert.equal(readFilmRequest('other', id), null)
  const saved = readFilmRequest('u1', id)
  assert.ok(saved)
  return saved.query
}
async function generator(url, saved, balance = 150, storageFailure) {
  const id = queryOf(url).get('pedido')
  const t = await tela(pessoa(balance), id ? 'app/(dashboard)/studio/create/PedidoLocal.tsx' : GERADOR, { id, initialViralPrompt: '', initialUserId: 'u1', initialChipSeed: .5,
    refusalNotice: null, kineo1Visible: false, fluxoA: true, seedance15: true }, url,
    path => path === '/api/compose/active' ? [{ state: 'none' }] : null, storageFailure, saved)
  t.fala()
  return t
}
async function editor(url, saved, balance = 150) {
  const q = Object.fromEntries(new URL(url, 'https://example.test').searchParams)
  const entry = load('lib/create/publicEditor').filmEntry(q, false, false)
  const t = await tela(pessoa(balance), 'components/create/StudioNaMoldura.tsx', { entry, caixaNova: true, fluxoA: true,
    showFilmStyle: true, showRecreate: false, showClip: false, motor: 'seedance', campanha: q.intent_campaign ?? 'create_film', ideiaInicial: entry.text },
    url, () => null, undefined, saved)
  t.fala()
  return t
}
const item = { id: 'v1', created_at: new Date().toISOString(), topic: idea, credits_used: 10, quality_mode: 'cinematic_ai', status: 'failed', render_id: 'film1' }
const compose = load('lib/composeClaim'), cinema = load('lib/cinematic/claim')
const generation = 'film-fixture', authorityKey = 'offline-only'
function claim(renderId = item.render_id, userId = 'u1', generationId = generation) {
  const id = compose.composeClaimId(userId, generationId)
  const input = { claimId: id, userId, generationId, status: 'done', renderId, quality: 'cinematic_ai', cost: 10 }
  return { id, user_id: userId, session_id: generationId, path: compose.COMPOSE_CLAIM_PATH, name: compose.COMPOSE_CLAIM_EVENT,
    metadata: { render_id: renderId, generation_id: generationId, status: input.status, quality: input.quality, cost: input.cost,
      authority: compose.signComposeClaim(authorityKey, input) } }
}
async function history(debits, video = item, claims = []) {
  const db = { auth: { getUser: async () => ({ data: { user: { id: 'u1' } } }) }, from(table) {
    const rows = table === 'videos' ? [video] : table === 'credit_debits' ? debits : table === 'events' ? claims : []
    const column = (d, k) => k.startsWith('metadata->>') ? d.metadata[k.slice(11)] : d[k]
    const q = { data: rows, select: () => q, order: () => q, limit: () => q, maybeSingle: () => ({ data: null }),
      eq(k, v) { if (['credit_debits', 'events'].includes(table)) q.data = q.data.filter(d => column(d, k) === v); return q },
      in(k, list) { q.data = q.data.filter(d => list.includes(column(d, k))); return q }, not: () => q }
    return q
  } }
  const server = loader({ '@supabase/supabase-js': { createClient: () => db }, '@/lib/supabase/server': { createClient: () => db },
    'next/navigation': { useRouter: () => ({}), usePathname: () => '/history', useSearchParams: () => new URLSearchParams() },
    'next/link': { __esModule: true, default: ({ children, prefetch, ...props }) => h('a', props, children) } })
  const env = process.env
  let node
  try {
    process.env = { NEXT_PUBLIC_SUPABASE_URL: 'https://offline.invalid', SUPABASE_SERVICE_ROLE_KEY: authorityKey }
    node = await server('components/library/VideoCollection').default()
  } finally { process.env = env }
  assert.equal('render_id' in node.props.videos[0], false)
  return renderToStaticMarkup(node)
}
const refund = { kind: 'video', user_id: 'u1', render_id: 'film1', amount: 10, refunded_at: new Date().toISOString() }
// Opcional para a montagem das fotos. Reutiliza a tela já aberta na prova e os mesmos dados sintéticos.
function markup(node, key = 0) {
  if (Array.isArray(node)) return node.map(markup)
  if (!node || typeof node !== 'object') return node
  const { children, ref, ...props } = node.props ?? {}
  return h(typeof node.type === 'string' ? node.type : React.Fragment,
    typeof node.type === 'string' ? { ...props, key } : { key }, markup(children))
}

const shots = {}
const capture = (key, c) => {
  if (process.argv.includes('--capturas')) shots[key] = renderToStaticMarkup(markup(c.main()))
}
const box = e => e.aba.um(p => p.id === 'cx-ideia', 'ideia').props
const session = t => [...t.aba.log.sessao]
const events = (t, name) => t.aba.log.events.filter(([n]) => n === name).map(([, data]) => data)
const tabIdea = (text, change = {}) => ['kineo:ideia-da-aba', JSON.stringify({ texto: text, dono: 'u1', tela: 'film', em: Date.now(), ...change })]
const edited = idea + ' A fox waves from the shore.'
const write = async (t, text) => { box(t).onChange({ target: { value: text } }); await t.assenta() }
const go = e => e.clica(e.acha(p => p['data-testid'] === 'studio-simple-generate')[0])
const quiet = t => {
  assert.equal(t.de(ESCRITOR).length + t.de(ANALISE).length + t.de(FILMES).length, 0)
  assert.equal(events(t, 'card_entry_resume_confirmed').length, 0)
}

async function suite() {
  const langs = [...load('lib/ui/interfaceLanguage').INTERFACE_LANGUAGE_OPTIONS.map(o => o.code), 'he']
  assert.equal(new Set(langs).size, 17)
  for (const lang of langs) {
    const copy = depoisDePagar(lang)
    for (const [key, en] of Object.entries(depoisDePagar('en'))) {
      assert.ok(copy[key]?.trim(), lang + ' ' + key)
      if (lang !== 'en') assert.notEqual(copy[key], en, lang + ' ' + key)
    }
    assert.ok(copy.redirect.includes('{s}'))
  }

  const waiting = await checkout('success', 'success=true&plan=pro&amount=900', [
    { ...account, entitlementsResolved: false }, { ...account, hasPaid: false },
    { ...account, plan: 'free' }, { ...account, credits: null }, account,
  ])
  for (const step of [0, 2000, 3000, 5000, 9000]) {
    await waiting.advance(step)
    assert.match(waiting.text(), /Confirming your payment/)
    if (step === 0) {
      assert.equal(waiting.tab.achar(p => p.className === 'fa-carta').length, 4)
      capture('confirmando', waiting)
    }
    assert.doesNotMatch(waiting.text(), /active|complete|Creator|87|Welcome/)
    assert.ok(!waiting.links().some(link => /studio|film/.test(link)))
  }
  assert.match(waiting.text(), /Don’t pay again/)
  assert.ok(waiting.links().includes('/account') && waiting.links().includes('mailto:support@usekineo.com'))
  assert.deepEqual(waiting.tab.log.pushes, [])
  assert.deepEqual(waiting.replaces, [])
  await waiting.advance(1000)
  assert.deepEqual(waiting.requests, Array(5).fill('/api/stripe/checkout/verify?session_id=' + sessionId + '&receipt=1'))
  assert.match(waiting.text(), /Your plan is active.*Creator.*87/)
  assert.ok(waiting.links()[0].startsWith('/create/film'), 'o botão não espera a importação das cartas')
  await waiting.tab.assentar()
  assert.doesNotMatch(waiting.text(), /connect the YouTube channel|Back to your cartoon|Back to your clip|Make the 60-second version/)
  assert.equal(waiting.tab.achar(p => p.className === 'fa-carta').length, 4)
  capture('sem-pedido', waiting)
  const empty = waiting.links()[0]
  assert.match(empty, /^\/create\/film\?intent_campaign=checkout_empty$/)
  assert.equal(waiting.tab.um(p => p.href === empty, 'continuar').props['data-replace'], true)
  await waiting.advance(15000)
  assert.deepEqual(waiting.replaces, [empty])
  assert.deepEqual(waiting.tab.log.pushes, [])
  await waiting.stop()

  // Sem a referência na sessão paga, um rascunho avulso não identifica o pedido.
  const ok = await checkout('success', '', [{ ...account, credits: 0 }], [draft()])
  await ok.advance(0)
  assert.match(ok.text(), /Creator0 Available credits/)
  assert.equal(ok.links()[0], empty)
  assert.doesNotMatch(ok.text(), /Continue editing/)
  await ok.advance(15000)
  assert.deepEqual(ok.replaces, [empty])
  assert.deepEqual(ok.tab.log.pushes, [])
  await ok.stop()

  const missing = await checkout('success', 'session_id=&plan=pro&pack=starter', [account], [draft()])
  await missing.advance(45_000)
  assert.deepEqual(missing.requests, [])
  assert.deepEqual(missing.replaces, [])
  assert.match(missing.text(), /Confirming your payment.*Don’t pay again/)
  assert.doesNotMatch(missing.text(), /active|Your balance|87/)
  await missing.stop()

  const other = await checkout('success', '', [account], [draft({ ownerId: 'other' })])
  await other.advance(0)
  assert.equal(other.links()[0], empty)
  await other.stop()
  const pack = await checkout('success', 'pack=starter', [{ ...account, mode: 'payment', plan: 'free' }])
  await pack.advance(0)
  assert.match(pack.text(), /Your balance.*87/)
  assert.doesNotMatch(pack.text(), /plan is active/)
  await pack.stop()

  // 7. O endereço parcial vem da resposta, nunca da URL.
  const guest = await checkout('guest', 'session_id=cs_test_0123456789ABC&email_hint=wrong', [{ state: 'pending', email_hint: 'a•••@example.test' }, { state: 'check_email', reason: 'existing_account' }])
  assert.match(guest.text(), /Confirming your payment.*a•••@example.test/)
  assert.doesNotMatch(guest.text(), /wrong/)
  capture('visitante', guest)
  assert.doesNotMatch(guest.text(), /received|confirmed|safe|active/i)
  await guest.advance(1500)
  assert.match(guest.text(), /Checkout confirmed/)
  assert.doesNotMatch(guest.text(), /If you paid|Confirming your payment/)
  await guest.stop()
  const signed = await checkout('guest', 'session_id=cs_test_0123456789ABC', [{ state: 'signed_in' }])
  assert.match(signed.text(), /Checkout confirmed/)
  assert.match(signed.replaces[0], /^\/checkout\/success/)
  assert.equal(queryOf(signed.replaces[0]).get('session_id'), 'cs_test_0123456789ABC')
  assert.deepEqual(signed.tab.log.pushes, [])
  await signed.stop()
  const bad = await checkout('guest', 'session_id=invalid', [{ state: 'signed_in' }])
  assert.doesNotMatch(bad.text(), /received|confirmed|active|a•••/i)
  assert.match(bad.text(), /If you paid, your plan is safe.*Don’t pay again.*Sign in with the email you used/)
  assert.ok(bad.links().includes('mailto:support@usekineo.com'))
  assert.deepEqual(bad.requests, [])
  await bad.stop()
  const slow = await checkout('guest', 'session_id=cs_test_synthetic12345', [{ state: 'pending', email_hint: 'a•••@example.test' }])
  await slow.advance(240_000)
  assert.match(slow.text(), /a•••@example.test.*Don’t pay again/)
  assert.doesNotMatch(slow.text(), /Checkout confirmed/)
  await slow.stop()

  // 8. O plano ativo preserva o destino de cada compra.
  const autopilot = await checkout('success', 'tier=autopilot', [{ ...account, entitlementsResolved: false }, { ...account, plan: 'autopilot' }], [draft()])
  await autopilot.advance(0)
  assert.match(autopilot.text(), /Next: connect the YouTube channel.*posting time and visibility/)
  assert.equal(autopilot.links().length, 0)
  await autopilot.advance(2000)
  assert.match(autopilot.links()[0], /^\/autopilot\?/)
  assert.doesNotMatch(autopilot.text(), /Continue editing|Open editor/)
  await autopilot.stop()
  const id = '11111111-2222-4333-8444-555555555555', ref = '66666666-7777-4888-8999-000000000000'
  for (const surface of ['cartoon', 'clip']) {
    const ticket = actor => ['kineo:editor-attempts:1912', JSON.stringify([{ actor, id, surface, draft: ref, at: Date.now() }])]
    const cartoon = ['kineo:cartoon:return:' + JSON.stringify(['u1', ref]), JSON.stringify({ expires: Date.now() + 60_000,
      draft: { idea, script: '', caption: '', captions: false, stage: 'idle' } })]
    for (const actor of ['u1', 'other']) {
      const page = await checkout('success', 'editor_attempt=' + id, [{ ...account, returnQuery: 'editor_attempt=' + id }], [ticket(actor), cartoon])
      await page.advance(0)
      if (actor === 'u1') {
        assert.ok(page.text().includes('Back to your ' + surface))
        assert.equal(page.links()[0], load('lib/create/editorCheckoutReturn1112').editorDraftPath(surface, ref))
      } else {
        assert.equal(page.links()[0], '/library')
        assert.doesNotMatch(page.text(), /Back to your/)
      }
      await page.stop()
    }
  }

  for (const currency of ['usd', 'brl']) for (const tier of ['starter', 'basic', 'pro']) {
    for (const billing of ['monthly', 'annual']) {
      const page = await checkout('cancelled', 'currency=usd&settle=' + currency + '&tier=' + tier + '&billing=' + billing, [{ reason: 'no_trial' }])
      const usd = billing === 'annual' ? P.getAnnualPrice(tier, 'usd') : P.getTierPrice(tier, 'usd')
      const amount = S.planSettlementAmountMinor(tier, billing, currency, usd)
      assert.equal(page.main().props['data-volta'], 'plano')
      assert.ok(page.text().includes(P.INDIVIDUAL_PLAN_NAMES[tier]))
      assert.ok(page.text().includes(currency === 'brl' ? S.formatSettlementMoney(currency, amount) : P.formatCheckoutMoney(currency, amount)), page.text())
      await page.tab.clicar(p => p['data-kineo'] === 'volta-continuar', 'retry')
      assert.equal(page.launches.length, 1)
      const params = new URL(page.launches[0], 'https://example.test').searchParams
      assert.deepEqual(['tier', 'billing', 'currency'].map(k => params.get(k)), [tier, billing, currency])
      await page.stop()
    }
  }
  const sale = await checkout('cancelled', 'tier=basic&settle=brl', [{ reason: 'no_trial' }], [], { primeiroMes: true })
  const brl = S.planSettlementAmountMinor('basic', 'monthly', 'brl', 0)
  for (const price of [brl, load('lib/billing/monthlyFirstMonthOffer').monthlyFirstMonthMinor(brl)]) assert.ok(sale.text().includes(S.formatSettlementMoney('brl', price)))
  await sale.stop()
  const inr = await checkout('cancelled', 'tier=basic&rail=dodo&billing=monthly&currency=inr', [{ plan: 'free' }])
  assert.ok(inr.text().includes(P.formatInrMinor(P.INDIA_PRICES_INR_MINOR.basic)))
  assert.equal(inr.links()[0], '/api/dodo/checkout?price=india&tier=basic')
  // 10. O preço e o botão continuam iguais. A marca não oferece outra compra.
  assert.deepEqual(inr.requests, ['/api/me/plan'])
  assert.doesNotMatch(inr.text(), /Previous price/)
  assert.equal(inr.tab.achar(p => p.className === 'kineo-bolt').length, 1)
  capture('rupia', inr)
  await inr.stop()
  const subscribed = await checkout('cancelled', 'tier=basic&rail=dodo&billing=monthly&currency=inr', [account])
  assert.deepEqual(subscribed.requests, ['/api/me/plan'])
  assert.ok(subscribed.links().some(link => link.startsWith('/account')))
  assert.ok(!subscribed.links().some(link => link.includes('/checkout')))
  assert.deepEqual(subscribed.launches, [])
  await subscribed.stop()
  const unsupported = await checkout('cancelled', 'tier=basic&rail=dodo&billing=monthly&currency=brl', [{ plan: 'free' }])
  assert.deepEqual(unsupported.links(), ['/pricing?billing=monthly#plans'])
  assert.doesNotMatch(unsupported.text(), /UPI|Previous price/)
  await unsupported.stop()
  for (const tier of ['starter', 'basic', 'pro']) {
    const special = await checkout('cancelled', 'tier=' + tier + '&promo=SPECIAL', [{ reason: 'no_trial' }])
    assert.equal(special.main().props['data-volta'], 'especial')
    assert.equal(special.main().props.className, 'pc vp')
    assert.doesNotMatch(special.text(), /free Fast|3 Fast|free Short/)
    assert.match(special.text(), /Payment was not completed/)
    assert.ok(special.links().includes('mailto:support@usekineo.com'))
    assert.ok(special.links().some(href => href.startsWith('/pricing?billing=monthly')))
    if (tier === 'basic' && process.argv.includes('--capturas')) {
      shots.incerto = await history([])
    }
    assert.equal(special.launches.length, 0)
    if (tier !== 'starter') {
      assert.match(special.text(), /Start smaller.*Keep (Creator|Studio).*7-day money-back guarantee/s)
      await special.tab.clicar((p, tag) => tag === 'a' && p.className === 'vp-botao', 'smaller plan')
      const smaller = new URL(special.launches[0], 'https://example.test').searchParams
      assert.equal(smaller.get('tier'), tier === 'basic' ? 'starter' : 'basic')
      assert.equal(smaller.has('promo'), false)
    }
    const keep = tier === 'starter' ? 'vp-botao' : 'vp-calmo'
    await special.tab.clicar((p, tag) => tag === 'a' && p.className === keep, 'saved plan')
    const retry = new URL(special.launches.at(-1), 'https://example.test')
    assert.equal(retry.pathname, '/api/stripe/checkout')
    assert.equal(retry.searchParams.get('tier'), tier)
    assert.equal(retry.searchParams.get('promo'), 'SPECIAL')
    assert.equal(special.launches.length, tier === 'starter' ? 1 : 2)
    await special.stop()
  }

  // 6. Um estorno cinematográfico exige o vínculo com a montagem e a devolução do débito desta conta.
  const debit = { ...refund, render_id: 'cinematic-' + cinema.cinematicClaimId('u1', generation) }
  const record = claim()
  const returned = await history([debit], item, [record])
  assert.match(returned, /Your credits were returned/)
  assert.doesNotMatch(returned, /couldn|cinematic-|authority/)
  for (const claims of [[], [claim('another')], [claim(item.render_id, 'other')], [claim(item.render_id, 'u1', 'other-film')],
    [{ ...record, metadata: { ...record.metadata, authority: '' } }], [record, claim(item.render_id, 'u1', 'other-film')]]) {
    assert.doesNotMatch(await history([debit], item, claims), /credits were returned/)
  }
  for (const rows of [[], [{ ...debit, user_id: 'other' }], [{ ...debit, refunded_at: null }]]) {
    assert.match(await history(rows, item, [record]), /confirm a refund here/)
  }
  assert.match(await history([], { ...item, credits_used: 0, render_id: null }), /confirm a refund here/)
  for (const rows of [[refund], [{ ...refund, render_id: 'legacy-film1' }]]) assert.match(await history(rows), /Your credits were returned/)
  assert.match(await history([refund], { ...item, credits_used: 0 }), /Your credits were returned/)
  for (const partial of [{ kind: 'avatar' }, { amount: 15 }, { amount: 0 }, { amount: 5 }, { user_id: 'other' }, { render_id: 'other' }, { refunded_at: null }, { refunded_at: 'invalid' }]) {
    const html = await history([{ ...refund, ...partial }])
    assert.doesNotMatch(html, /credits were returned/)
    assert.match(html, /We couldn(?:&#x27;|')t confirm a refund here\..*href="\/account".*View account/s)
    assert.doesNotMatch(html, /Credit return unconfirmed/)
  }
  assert.match(await history([], { ...item, status: 'cancelled' }), /cancelled.*confirm a refund here/s)
  assert.match(await history([], { ...item, status: 'processing', created_at: new Date(0).toISOString() }), /No final status yet.*confirm a refund here/s)
  console.log('ok · acesso, espera, atraso, visitante, moedas, volta com cupom, devolução e 17 idiomas')

  // Os caminhos legados ainda precisam abrir o editor, mesmo sem ser o destino dos novos recibos.
  const href = load('lib/growth/wallV1').checkoutSuccessResumeHref()
  assert.ok(!href.includes('prompt=') && !href.includes('create_intent'))
  for (const [url, saved, restored] of [
    [href, [draft()], true], ['/studio/create?resume=card_entry', [draft()], true],
    [href, [], false], [href, [draft({ ownerId: 'other' })], false],
    ['/studio/create?resume=card_entry&autoanalyze=1&prompt=other', [draft({ at: Date.now() - 50 * 60_000 })], true],
  ]) {
    const t = await generator(url, saved)
    assert.equal(t.idas.length, 1, url)
    assert.match(t.idas[0], restored ? /^\/create\/film\?checkout_return=[\da-f-]+$/ : /^\/create\/film\?intent_campaign=checkout_empty$/)
    quiet(t)
    if (url.includes('resume=card_entry') && saved.length) {
      const info = events(t, 'card_entry_resume_restored')[0]
      assert.equal(info.fresh, !url.includes('autoanalyze'))
      if (!info.fresh) assert.equal(info.armed, false)
    }
    if (restored) assert.equal(t.sessao.getItem(D.CARD_ENTRY_DRAFT_KEY), null)
    else if (saved.length) assert.equal(t.sessao.getItem(D.CARD_ENTRY_DRAFT_KEY), saved[0][1])
    assert.doesNotMatch(t.texto(t.acha((_, type) => type === 'main')), /Choose a category|Start my film/)
    await t.aba.desmontar()
    const e = await editor(t.idas[0], [...t.aba.log.sessao])
    assert.equal(e.acha(p => p.id === 'cx-ideia')[0].props.value, restored ? idea : '')
    assert.equal(e.aba.log.pushes.length, 0)
    quiet(e)
    if (restored) {
      await e.clica(e.acha(p => p['data-testid'] === 'studio-simple-generate')[0])
      assert.equal(e.aba.log.pushes.length, 1)
      assert.equal(events(e, 'card_entry_resume_confirmed').length, 1)
      assert.equal(events(e, 'card_entry_resume_confirmed')[0].duration, 35)
      const params = filmRequest(e, e.aba.log.pushes[0])
      assert.deepEqual(['prompt', 'duration', 'engine', 'script_mode', 'language', 'aspect', 'look'].map(k => params.get(k)), [idea, '35', 'seedance', 'verbatim', 'pt', '16:9', 'animated3d'])
    }
    await e.aba.desmontar()
  }
  // 1. O texto da aba é da pessoa que escreveu. Uma caixa sem pedido continua vazia.
  const regular = '/create/film'
  for (const [url, state, expected] of [
    [regular, [tabIdea(idea, { tela: 'home' })], idea], [regular, [tabIdea(idea)], idea], [empty, [], ''],
    [regular, [tabIdea(idea, { dono: 'other' })], ''], [regular, [tabIdea(idea, { em: 1 })], ''],
    [empty, [tabIdea(idea)], ''], [empty, [tabIdea(idea, { tela: 'home' })], ''],
  ]) {
    const e = await editor(url, state)
    assert.equal(box(e).value, expected)
    quiet(e)
    await e.aba.desmontar()
  }
  const first = await editor(empty + '&duration=60', [], 5)
  await write(first, edited)
  const reload = session(first), afterTyping = location.pathname + location.search
  await go(first)
  const request = first.aba.log.pushes.at(-1), sent = session(first)
  const submitted = filmRequest(first, request)
  assert.equal(submitted.get('duration'), '60')
  assert.equal(submitted.get('prompt'), edited)
  assert.equal(events(first, 'card_entry_resume_confirmed').length, 0)
  await first.aba.desmontar()
  const low = await generator(request, sent, 5)
  // A página de planos substituiu a janela. Voltar no navegador abre o pedido editável.
  await low.ate(() => low.idas.length, 'planos')
  assert.equal(low.idas.length, 1)
  assert.equal(new URL(low.idas[0], location.origin).pathname, '/pricing')
  assert.equal(low.acha(p => p['aria-labelledby'] === 'upgrade-modal-title' || p['data-conversion-upgrade'] !== undefined).length, 0)
  const browserBack = location.pathname + location.search
  assert.equal(location.pathname, regular)
  assert.doesNotMatch(browserBack, /prompt=|idea=/)
  assert.equal(low.de(FILMES).length, 0)
  const closed = session(low)
  await low.aba.desmontar()
  for (const [url, state] of [[afterTyping, reload], [afterTyping, sent], [browserBack, closed]]) {
    const e = await editor(url, state, 5)
    assert.equal(box(e).value, edited)
    quiet(e)
    await e.aba.desmontar()
  }
  const revision = await gerador(pessoa(150), { texto: edited, mais: { intent_campaign: 'checkout_empty' } })
  revision.fala()
  const change = () => revision.botao(/change my idea|edit my idea|change idea/i)
  await revision.ate(change, 'Change my idea')
  await revision.clica(change())
  const back = revision.idas.at(-1), editing = session(revision)
  assert.ok(queryOf(back).get('checkout_return'))
  assert.doesNotMatch(back, /prompt=|idea=/)
  await revision.aba.desmontar()
  const changed = await editor(back, editing)
  assert.equal(box(changed).value, edited)
  await changed.aba.desmontar()

  // 3, 4 e 9. Vencido não autoriza filme. Depois da entrega, voltar não restaura o texto antigo.
  const expired = draft({ at: Date.now() - 50 * 60_000 })
  const old = await checkout('success', '', [account], [expired])
  await old.advance(0)
  assert.equal(old.links()[0], empty)
  assert.doesNotMatch(old.text(), /Continue editing/)
  assert.equal(old.tab.log.events.some(([n]) => n === 'checkout_success_resume_offered'), false)
  await old.stop()
  const reused = await generator(href + '&autoanalyze=1&create_intent=fast&prompt=x', [expired])
  quiet(reused)
  assert.equal(events(reused, 'wall_v1_resume_restored')[0].fresh, false)
  assert.equal(reused.sessao.getItem(D.CARD_ENTRY_DRAFT_KEY), null)
  await reused.aba.desmontar()
  const returnedEditor = await editor(reused.idas[0], session(reused))
  assert.equal(box(returnedEditor).value, idea)
  await write(returnedEditor, edited)
  const later = session(returnedEditor), editedPath = location.pathname + location.search
  await returnedEditor.aba.desmontar()
  const again = await checkout('success', '', [account], later)
  await again.advance(16000)
  assert.deepEqual(again.replaces, [empty])
  assert.deepEqual(again.tab.log.pushes, [])
  await again.stop()
  for (const [url, expected] of [[empty, ''], [editedPath, edited]]) {
    const e = await editor(url, later)
    assert.equal(box(e).value, expected)
    quiet(e)
    await e.aba.desmontar()
  }
  const foreign = await checkout('success', '', [account], [draft({ ownerId: 'other', at: 1 })])
  await foreign.advance(0)
  assert.equal(foreign.links()[0], empty)
  await foreign.stop()

  // O navegador não salvou o recibo. O texto original permanece recuperável na mesma conta.
  const blocked = await generator(href, [expired], 150, ['gravação bloqueada', 'lib/create/libraryFilmDraft.ts',
    'storage.setItem(destination, value)', '/* gravação ignorada pelo navegador */'])
  assert.equal(blocked.sessao.getItem(D.CARD_ENTRY_DRAFT_KEY), expired[1])
  quiet(blocked)
  await blocked.aba.desmontar()

  // 5. Escolhas incompatíveis e textos acima do limite de envio continuam editáveis.
  for (const opts of [{ duration: 30, engine: 'seedance' }, { voiceMode: 'characters', duration: 60 },
    { prompt: 'word '.repeat(1200).trim() }, { prompt: 'word '.repeat(4200).trim(), scriptMode: 'ai' }]) {
    const t = await generator(href, [draft(opts)])
    quiet(t)
    assert.match(t.idas[0], /^\/create\/film\?checkout_return=/)
    await t.aba.desmontar()
    const e = await editor(t.idas[0], session(t))
    assert.equal(box(e).value, opts.prompt ?? idea)
    quiet(e)
    await e.aba.desmontar()
  }
  // Uma escolha que já não vale sai sozinha: duração, formato e língua da pessoa ficam, e o preço não sobe calado.
  for (const [opts, fica] of [
    [{ duration: 30, engine: 'seedance' }, [30, '16:9', 'pt']], [{ voiceMode: 'characters', duration: 15, language: 'pt' }, [15, '16:9', 'pt']],
    [{ duration: 15 }, [15, '16:9', 'pt']], [{ duration: 77 }, [60, '16:9', 'pt']], [{ duration: 15, language: 'xx' }, [15, '16:9', 'auto']],
  ]) {
    const t = await generator(href, [draft(opts)]), r = load('lib/create/libraryFilmDraft').takeLibraryFilmDraft('u1', t.idas[0].split('=')[1])
    assert.deepEqual([r.duration, r.aspect, r.language], fica, JSON.stringify(opts))
    assert.equal(r.text, idea)
    await t.aba.desmontar()
  }
  // A ideia escrita depois do rascunho vence; o mesmo texto, uma ideia mais velha ou de outra conta não mudam nada.
  for (const [aba, texto] of [[tabIdea(edited, { tela: 'home' }), edited], [tabIdea(idea), idea], [tabIdea(edited, { em: Date.now() - 20 * 60_000 }), idea], [tabIdea(edited, { dono: 'other' }), idea]]) {
    const t = await generator(href, [draft({ at: Date.now() - 10 * 60_000 }), aba])
    assert.match(t.idas[0], texto === edited ? /^\/create\/film$/ : /checkout_return=/)
    quiet(t)
    const e = await editor(t.idas[0], session(t))
    assert.equal(box(e).value, texto)
    quiet(e)
    await e.aba.desmontar(); await t.aba.desmontar()
  }
  const region = load('lib/growth/regiaoFilme199').REGIAO_FILME_199_SUCCESS_PATH
  for (const voiceMode of [undefined, 'characters']) {
    const t = await generator(region, [draft({ duration: 15, language: undefined, aspect: undefined, voiceMode, scriptMode: undefined })])
    assert.match(t.idas[0], /^\/create\/film\?checkout_return=/)
    const receipt = load('lib/create/libraryFilmDraft').takeLibraryFilmDraft('u1', t.idas[0].split('=')[1])
    assert.equal(receipt.text, idea)
    assert.equal(receipt.duration, 15)
    assert.equal(receipt.verbatim, true)
    assert.equal(!!receipt.dialogue, !!voiceMode)
    assert.equal(t.de(FILMES).length, 0)
    await t.aba.desmontar()
  }
  const film = load('lib/growth/filmReady60sHandoff')
  // O título sem titular e o outro checkout da mesma aba não têm autoridade sobre esta compra.
  const stale = [[film.FILM60_HANDOFF_KEY, film.serializeFilm60Handoff({ prompt: 'Old title', at: Date.now() })]]
  const sending = abrir({ sessao: new Map(stale), conta: () => 'u1' })
  const { checkoutForLongFilm } = sending.m('lib/create/editorAttemptClient')
  const attempt = text => queryOf(checkoutForLongFilm('/api/stripe/checkout?tier=basic&billing=monthly', 'u1', text)).get('editor_attempt')
  const paidId = attempt(idea), unrelated = attempt('Another film')
  assert.ok(paidId && unrelated && paidId !== unrelated)
  const saved = [...sending.log.sessao]
  await sending.desmontar()
  const tampered = 'editor_attempt=' + unrelated
  const loose = await checkout('success', tampered, [account], saved)
  await loose.advance(0)
  assert.equal(loose.links()[0], empty)
  assert.doesNotMatch(loose.text(), /Continue editing|Make the 60-second version/)
  await loose.stop()
  const purchased = { ...account, returnQuery: 'editor_attempt=' + paidId }
  const page = await checkout('success', tampered, [purchased], saved)
  await page.advance(0)
  const target = page.links()[0]
  assert.match(page.text(), /Continue editing/)
  assert.match(target, /^\/create\/film\?checkout_return=[\da-f-]+$/)
  assert.equal(page.tab.um(p => p.href === target, 'retomar compra').props['data-replace'], true)
  const linked = page.tab.m('lib/create/libraryFilmDraft').peekFilmDraft('u1', queryOf(target).get('checkout_return'))
  assert.deepEqual([linked.text, linked.duration], [idea, 60])
  assert.equal(page.tab.log.events.filter(([n]) => n === 'checkout_success_resume_offered').length, 1)
  capture('ativo', page)
  await page.advance(15000)
  assert.deepEqual(page.replaces, [target])
  assert.deepEqual(page.tab.log.pushes, [])
  await page.stop()
  const staleTickets = saved.map(([k, v]) => k === 'kineo:editor-attempts:1912'
    ? [k, JSON.stringify(JSON.parse(v).map(ticket => ({ ...ticket, at: Date.now() - 46 * 60_000 })))] : [k, v])
  const timedOut = await checkout('success', tampered, [purchased], staleTickets)
  await timedOut.advance(0)
  assert.equal(timedOut.links()[0], '/library')
  assert.doesNotMatch(timedOut.text(), /Continue editing/)
  await timedOut.stop()
  const revisited = await editor(target, saved)
  assert.equal(revisited.acha(p => p.id === 'cx-ideia')[0].props.value, idea)
  assert.equal(revisited.aba.log.pushes.length, 0)
  quiet(revisited)
  // 2 e 9. O recibo da conta já foi consumido. F5 recupera a edição sem reler o título global.
  assert.equal(revisited.aba.m('lib/create/libraryFilmDraft').peekFilmDraft('u1', queryOf(target).get('checkout_return')), null)
  assert.equal(events(revisited, film.FILM60_ARRIVED_EVENT).length, 0)
  await write(revisited, edited)
  const updated = session(revisited), editedFilmPath = location.pathname + location.search
  await revisited.aba.desmontar()
  for (const data of [updated, [...updated, [film.FILM60_HANDOFF_KEY, 'broken']], [...updated, [film.FILM60_HANDOFF_KEY, film.serializeFilm60Handoff({ prompt: idea, at: 1 })]]]) {
    const e = await editor(editedFilmPath, data)
    assert.equal(box(e).value, edited)
    assert.equal(events(e, film.FILM60_ARRIVED_EVENT).length, 0)
    await e.aba.desmontar()
  }
  const note = { dono: 'u1', motivo: 'analyze_not_ok', idioma: 'en', assinante: true, aviso: 'Review the text.',
    rascunho: { text: edited, duration: 35, language: 'en', aspect: '9:16', engine: 'seedance', verbatim: false, dialogue: null } }
  for (const url of [regular, regular + '?duration=60']) {
    const e = await editor(url, [...stale, ['kineo:parada-editor:2812', JSON.stringify({ ...note, em: Date.now(), destino: url })]])
    assert.equal(box(e).value, edited)
    assert.equal(events(e, film.FILM60_ARRIVED_EVENT).length, 0)
    assert.equal(e.sessao.getItem('kineo:parada-editor:2812'), null)
    assert.ok(e.acha(p => p.role === 'alert').some(n => e.texto(n).includes(note.aviso)))
    await e.aba.desmontar()
  }
  if (process.argv.includes('--capturas')) console.log(JSON.stringify(shots))
  console.log('ok · um pedido, um clique, sem disparo automático')
}
suite().then(() => process.exit(0), error => { process.stderr.write(error.stack + '\n'); process.exitCode = 1; native.setTimeout(() => process.exit(1), 100) })

