// Exercita a rota da oferta e os trechos reais de /pricing e da criação de sessão.
// Sem SDK da Stripe, banco, credenciais ou rede.
const assert = require('node:assert/strict')
const React = require('react')

module.exports = async function portaStripe() {
  const { world, read, ts, USER, VIDEO, OTHER, CAMPAIGN } = await import('./test-support/upsell-filme15-harness-2610.mjs')
  const ctx = world()
  const site = 'https://www.usekineo.com'
  const bucket = 'https://kineo.invalid'
  const cover = bucket + '/storage/v1/object/public/renders/ficcao.jpg'
  const gate = 'lib/growth/portaDoFilme2912.ts'
  const route = 'app/api/film-complete/checkout/route.ts'
  const film = ctx.load('lib/growth/portaCheckout2912.ts')
  const internal = ctx.load('lib/internalAccounts.ts')
  const owner = { id: USER, email: internal.INTERNAL_EXACT_EMAILS.at(-1) }
  const checkout = ctx.load(route)
  ctx.user = owner
  const title = 'A rainstorm in a bottle'
  const selected = ctx.tables.videos[0]
  Object.assign(selected, { title, thumbnail_url: cover })
  ctx.tables.videos.unshift({ ...selected, id: OTHER, title: 'A different story', thumbnail_url: cover + '.png' })
  const plans = film.portaCheckoutHref(VIDEO, 'fr', true)
  const pay = film.portaCheckoutHref(VIDEO, 'fr')
  const req = path => ctx.request(site + path)
  const response = await checkout.GET(req(plans))
  const compared = new URL(response.headers.get('location'))
  const orderId = compared.searchParams.get('film_complete')
  assert.equal(compared.pathname, '/pricing')
  assert.equal(compared.searchParams.get('billing'), 'monthly')
  assert.equal(orderId, ctx.service.filmCompleteId(USER, VIDEO))
  assert.ok(!ctx.tables.events.some(e => e.name === 'film15_full_offer_clicked'), 'comparar planos não inicia a compra')
  const order = await ctx.service.loadFilmCompleteIntent(ctx.db, USER, orderId)
  // Checkout records its own click. Check it before the first allowed click can occupy the unique ID.
  const clicks = () => ctx.tables.events.filter(e => e.name === 'film15_full_offer_clicked')
  for (const headers of [{ 'sec-gpc': '1' }, { 'sec-gpc': '1', cookie: 'kineo_consent=v1.granted' }, { cookie: 'kineo_consent=v1.denied' }]) {
    for (const suffix of ['', '&respond=json']) {
      const result = await checkout.GET(ctx.request(site + pay + suffix, undefined, headers))
      const dest = new URL(suffix ? (await result.json()).url : result.headers.get('location'), site)
      assert.equal(dest.pathname, '/api/stripe/checkout')
      assert.equal(dest.searchParams.get('film_complete'), orderId)
      assert.equal(clicks().length, 0, 'a compra segue sem gravar o clique pelo servidor')
    }
  }
  const direct = await checkout.GET(req(pay + '&respond=json&title=forged&amount=1'))
  const next = new URL((await direct.json()).url, site)
  assert.equal(clicks().length, 1, 'controle sem recusa registra o clique do servidor')
  assert.equal(next.search, new URL((await checkout.GET(req(pay))).headers.get('location')).search)
  assert.equal(next.searchParams.get('door'), '2912')
  assert.equal(next.searchParams.get('film_complete'), orderId)
  assert.equal(next.searchParams.get('intent_campaign'), CAMPAIGN)
  assert.equal(next.searchParams.get('ui_lang'), 'fr')
  assert.equal(next.searchParams.get('tier'), 'starter')
  assert.ok(!next.searchParams.has('amount') && !next.searchParams.has('title'))
  assert.equal((await checkout.GET({ ...req(plans), headers: new Headers({ purpose: 'prefetch' }) })).status, 204)
  ctx.user = { id: OTHER, email: owner.email }
  assert.equal((await checkout.GET(req(plans))).status, 404)
  ctx.user = { id: USER, email: 'test-externo@example.invalid' }
  assert.equal(new URL((await checkout.GET(req(pay))).headers.get('location')).search, next.search, 'a customer keeps the door and its order')
  const closed = async (mode, user) => {
    const source = read(gate).replace("= 'all' as", "= '" + mode + "' as")
    assert.notEqual(source, read(gate))
    const w = world({ [gate]: source })
    w.user = user
    return new URL((await w.load(route).GET(w.request(site + pay))).headers.get('location'))
  }
  const ordinary = await closed('casa', ctx.user)
  assert.ok(!ordinary.searchParams.has('door') && !ordinary.searchParams.has('ui_lang'))
  assert.equal((await closed('off', owner)).search, ordinary.search)
  ctx.user = owner

  function section(file, from, to) {
    const source = read(file)
    const start = source.indexOf(from), end = source.indexOf(to, start)
    assert.ok(start >= 0 && end > start, file + ' · ' + from)
    return source.slice(start, end)
  }
  function run(fn, scope, name) {
    const js = ts.transpileModule(fn, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText
    return new Function(...Object.keys(scope), js + '\n return ' + name)(...Object.values(scope))
  }
  const page = 'app/pricing/page.tsx'
  const verify = run(section(page, 'async function PlanosDoFilme', 'async function ViewerPlanEntry'), {
    cloneElement: React.cloneElement,
    redirect: href => ({ redirect: href }),
    require: id => {
      if (id === '@/lib/filmComplete/server') return { ...ctx.service, filmCompleteAdmin: () => ctx.db }
      assert.equal(id, 'next/navigation')
      return { redirect: href => ({ redirect: href }) }
    },
  }, 'PlanosDoFilme')
  const props = { userId: USER, pedido: orderId, pagina: React.createElement('div') }
  const verified = await verify(props)
  assert.equal(verified.props.pedidoDoFilme, orderId)
  assert.equal((await verify({ ...props, userId: OTHER })).redirect, '/film-complete?intent=' + orderId + '&cancelled=1')
  const buy = section('app/pricing/PricingClient.tsx', 'function handleBuy(tier:', '// A suppressed duplicate click') + 'return started\n}'
  function plan(tier, billing, pedidoDoFilme = orderId) {
    const same = href => href
    const handler = run(buy, {
      planSwitch: { subscribed: false }, billing, pedidoDoFilme, menuLanguage: 'fr', episodeOwner: USER,
      welcomeOnCard: () => false, affiliateOnCard: () => false, restoredPromo: null,
      sanitizePricingIntentCampaign: () => null, MRR_CONVERSION_ENABLED: false, portaPlanCheckout: film.portaPlanCheckout,
      conversionCheckoutHref: same, editorCheckoutLink: same, episodeCheckoutHref: same,
      checkout: { launch: (_, href) => href },
    }, 'handleBuy')
    return new URL(handler(tier), site)
  }
  assert.equal(plan('starter', 'monthly').search, next.search)
  assert.equal(plan('basic', 'monthly').searchParams.get('film_complete'), orderId)
  assert.equal(plan('basic', 'monthly').searchParams.get('tier'), 'basic')
  assert.ok(!plan('starter', 'monthly').searchParams.has('intro'))
  for (const other of [plan('starter', 'annual'), plan('pro', 'monthly'), plan('basic', 'monthly', null)]) {
    assert.ok(!other.searchParams.has('door') && !other.searchParams.has('film_complete'))
  }

  const stripe = 'app/api/stripe/checkout/route.ts'
  const getFilm = section(stripe, 'const doorFilm =', 'checkoutMetadata = { ...checkoutMetadata, checkout_film_proof:')
  const apply = section(stripe, 'if (filmCompleteIntent) {', '// #481')
  const { portaStripeFilm, portaStripeCopy } = ctx.load('lib/filmComplete/portaStripe2912.ts')
  const { portaOferta } = ctx.load('lib/growth/portaOferta2912.ts')
  const { portaCopy } = ctx.load('lib/growth/portaCopy2912.ts')
  const { portaDoFilmeAtiva } = ctx.load(gate)
  const { resolveCheckoutFilmProof0912 } = ctx.load('lib/growth/checkoutFilmProof0912.ts')
  const scope = {
    appUrl: site, filmCompleteIntent: order, filmCompleteCheckoutMetadata: ctx.service.filmCompleteCheckoutMetadata,
    user: owner, supabase: ctx.db, process: { env: { NEXT_PUBLIC_SUPABASE_URL: bucket } },
    contaDaCasaExata: internal.contaDaCasaExata, portaDoFilmeAtiva, portaStripeFilm, portaStripeCopy,
    resolveCheckoutFilmProof0912, setTimeout: () => 0,
    FILM_READY_CREATOR_VERSION: ctx.load('lib/growth/filmComplete.ts').FILM_READY_CREATOR_VERSION,
    checkoutValueContext: { submitMessage: 'old' }, affiliateDiscountApplied: false,
  }
  const send = run('async function send(req, lineItem, sessionParams, chargeCurrency, chargeAmount, percentOff) {\n' +
    'const monthlyFirstMonthApplied = percentOff > 0, monthlyFirstMonth = { percentOff }\n' +
    'const discountApplied = monthlyFirstMonthApplied, checkoutMetadata = {}, tier = "starter"\n' +
    getFilm + apply + 'return checkoutFilmProof\n}', scope, 'send')
  for (const lang of ['en', 'es', 'de', 'fr', 'it', 'ru', 'he', 'nl', 'pl', 'pt', 'ar', 'ur', 'hi', 'uk', 'id', 'vi', 'tr']) {
    const t = portaCopy(lang)
    for (const currency of ['usd', 'brl']) for (const discount of [0, 30, 50]) {
      const offer = portaOferta(currency, 'standard', discount, 'filme')
      const item = { price_data: { product_data: { name: 'Starter', description: 'old' }, unit_amount: offer.monthly, currency, recurring: { interval: 'month' } } }
      const original = structuredClone(item)
      const params = { metadata: {}, subscription_data: { metadata: {} }, line_items: [item], custom_text: { submit: { message: 'old' } } }
      const request = req(film.portaPlanCheckout(orderId, 'starter', 'monthly', lang))
      const proof = await send(request, item, params, currency, offer.monthly, discount)
      assert.equal(proof.imageUrl, cover)
      assert.equal(params.locale, ['he','pt','ar','ur','hi','uk','id','vi','tr'].includes(lang) ? 'auto' : lang)
      assert.equal(params.line_items[0].price_data.product_data.description, title + ' · ' + t.film)
      const show = money => ['he','ar','ur'].includes(lang) ? '\u2066' + money + '\u2069' : money
      assert.ok(params.custom_text.submit.message.startsWith(t.today.replace('{price}', show(offer.today)) + ', ' + t.then.replace('{price}', show(offer.renewal))))
      assert.ok(params.custom_text.submit.message.includes(t.keep) && params.custom_text.submit.message.includes(t.refund))
      assert.deepEqual(params.metadata, ctx.service.filmCompleteCheckoutMetadata(order))
      assert.deepEqual(params.subscription_data.metadata, params.metadata)
      assert.equal(params.success_url, site + '/film-complete?intent=' + orderId + '&session_id={CHECKOUT_SESSION_ID}')
      assert.equal(params.cancel_url, site + '/film-complete?intent=' + orderId + '&cancelled=1')
      item.price_data.product_data.description = 'old'
      assert.deepEqual(item, original)
      params.custom_text.submit.message = 'old'
      delete params.locale
      await send({ nextUrl: ordinary }, item, params, currency, offer.monthly, discount)
      assert.equal(params.locale, undefined)
      assert.equal(params.custom_text.submit.message, 'old')
      assert.deepEqual(item, original)
    }
  }
  selected.thumbnail_url = 'https://fornecedor.invalid/private.png'
  const noImage = await portaStripeFilm(ctx.db, USER, VIDEO, 'en', bucket)
  assert.equal(noImage.proof, null)
  assert.equal(noImage.title, title)
  assert.equal((await portaStripeFilm(ctx.db, OTHER, VIDEO, 'en', bucket)).title, film.portaFilmTitle(null, 'en'))
  assert.match(read(stripe), /'checkout_started',\s+user.id,[\s\S]{0,250}doorFilm \? \{ film_door_2912: true \}/)
  assert.match(read(stripe), /const checkoutIdempotencyKeyFor[\s\S]*line_items: sessionParams.line_items,\s*custom_text: sessionParams.custom_text,/)
  assert.equal(ctx.requests.length, 0)
  console.log('ok · pedido ligado aos planos compatíveis, dono, off, textos e valores do Stripe em 17 idiomas e duas moedas')
}
