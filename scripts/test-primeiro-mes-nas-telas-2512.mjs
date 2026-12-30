// The first-month price is the same on every screen that sells a monthly plan: cancelled payment, drawing plans and account. Offline, with the real components.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const { loader } = require('../docs/recreate-0911/test-recreate.cjs')
const read = f => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const h = React.createElement
const BACK = 'app/checkout/cancelled/page.tsx', PLANS = 'lib/kidsCartoon/cartoonPlans.ts', DIALOG = 'components/kidsCartoon/CartoonPlanDialog.tsx', COPY = 'lib/kidsCartoon/cartoonPlanCopy.ts', ACCOUNT = 'app/(dashboard)/account/AccountClient.tsx', HOOK = 'components/pricing/usePrimeiroMes.ts'
const none = { __esModule: true, default: () => null }
const text = html => html.replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ')

// `percent` = what the server answered for this person: 30 as usual, 50 in January 2027. Every screen follows it.
function check(overrides = {}, percent = 30) {
  const load = loader({}, overrides), src = f => overrides[f] ?? read(f)
  const P = load('lib/checkoutPricing'), O = load('lib/billing/monthlyFirstMonthOffer'), S = load('lib/settlementCurrency')
  const full = t => P.formatCheckoutMoney('usd', P.getTierPrice(t, 'usd')), first = t => P.formatCheckoutMoney('usd', O.monthlyFirstMonthMinor(P.getTierPrice(t, 'usd'), percent))
  // React with one state moved forward, as after the server answered.
  const answered = (from, to) => ({ ...React, useState: init => React.useState(typeof init !== 'function' && JSON.stringify(init) === JSON.stringify(from) ? to : init) })
  const screen = (query, open) => text(renderToStaticMarkup(h(loader({
    react: answered({ resolved: false, reason: null }, { resolved: true, reason: 'no_trial' }),
    'next/navigation': { useSearchParams: () => new URLSearchParams(query), usePathname: () => '/checkout/cancelled', useRouter: () => ({ push() {}, refresh() {} }) },
    'next/link': { __esModule: true, default: p => h('a', { href: p.href }, p.children) },
    '@/components/pricing/usePrimeiroMes': { useOfertasDaVolta: () => ({ primeiroMes: open ? percent : 0, anual: null, parceiro: false, estado: 'lido' }) },
    '@/components/Studio50OfferBanner': none, '@/components/Offer290RescueCard': none, '@/components/kidsCartoon/CartoonCheckoutBack': none, '@/components/checkout/PerguntaSaidaCheckout': none, './CheckoutCancelObjectionTelemetry': none, './StarterRetryTerms': none,
    '@/components/checkout/SavedPlanActions': { __esModule: true, default: () => null, shouldPrioritizeSavedPlan: () => false, useSavedPlanRelease: () => false },
    '@/components/studio/useEpisodeReturn': { useEpisodeReturn: () => ({ resolved: true }) }, '@/lib/checkoutTelemetry': { useCheckoutLaunch: () => ({ pending: null, error: null, launch: async () => true }) },
  }, overrides)(BACK).default)))

  // VOLTA-DOS-PLANOS-2512 — the ordinary return: what the card pays now and what comes after. Every link of the plans page carries intro=1 and the payment still applies the first month (checkout_started: intro_requested and monthly_first_month_3h_applied together).
  for (const q of ['tier=basic&billing=monthly', 'tier=basic&billing=monthly&intro=1']) for (const line of [`Creator ${first('basic')} for your first month, then ${full('basic')} a month`, 'Continue with Creator', 'Starter instead']) assert.ok(screen(q, true).includes(line), q + ' ' + line)
  assert.ok(screen('tier=basic&billing=monthly&intro=1', false).includes(`Creator ${full('basic')} a month`)); assert.doesNotMatch(screen('tier=basic&billing=monthly', false) + screen('tier=pro&billing=annual', true), /for your first month/)
  assert.ok(screen('tier=pro&billing=annual', true).includes(`Studio ${P.formatCheckoutMoney('usd', P.getAnnualPrice('pro', 'usd'))} a year`))
  // Watermark removal keeps the other Stripe screen: the smaller plan and the saved one say the same two prices.
  assert.doesNotMatch(screen('tier=basic&billing=monthly&rail=dodo&currency=usd', true), /first month|Keep Creator|Start Starter/)
  const creator = screen('tier=basic&billing=monthly&return=wm', true)
  for (const line of [`Starter — ${first('starter')} for your first month`, `Then ${full('starter')}/month.`, `Start Starter — ${first('starter')} first month →`, `Keep Creator — ${first('basic')} for your first month`]) assert.ok(creator.includes(line), line)
  const list = screen('tier=basic&billing=monthly&return=wm', false)
  for (const line of [`Starter — ${full('starter')}/month`, `Start Starter — ${full('starter')}/month →`, `Keep Creator — ${full('basic')}/month`]) assert.ok(list.includes(line), line)
  assert.doesNotMatch(list, /first month/, 'without the yes of the server the list price stays')
  const reais = minor => S.formatSettlementMoney('brl', minor), creatorReais = S.planSettlementAmountMinor('basic', 'monthly', 'brl', 0)
  assert.match(src(BACK), /settleBrlFirst = settleBrl && primeiroMes\n/)
  assert.notEqual(reais(O.monthlyFirstMonthMinor(creatorReais, percent)), reais(creatorReais))
  // Another offer that came back in the link, the annual and the paid trial never mix with this one.
  for (const [q, name] of [['tier=pro&billing=annual&return=wm', 'Studio'], ['tier=basic&billing=monthly&promo=OTHER20', 'Creator'], ['tier=basic&billing=monthly&promo=KINEO5-AB', 'Creator'], ['tier=basic&billing=monthly&trial=1', 'Creator'], ['tier=business', 'Business']]) {
    if (q.includes('promo=KINEO5-')) {
      const privateReturn = screen(q, true)
      assert.ok(privateReturn.includes('Keep Creator') && !privateReturn.includes('Keep Creator —'), 'a private coupon is only verified at checkout')
      assert.doesNotMatch(privateReturn, /Creator — (?:US)?\$/)
      assert.ok(privateReturn.includes(`Renews at ${full('basic')}/month`), 'the known renewal remains visible')
      continue
    }
    const saved = screen(q, true).match(new RegExp(name + ' — (?:US)?\\$[\\d.,]+[^·]{0,24}'))?.[0]
    assert.ok(saved && !saved.includes('for your first month'), `${q}: ${saved}`)
  }

  // Drawing plans: both amounts come from the price table, in dollars and in reais.
  const { cartoonPlans } = load(PLANS)
  for (const row of cartoonPlans(30, 'usd', 'filme', percent)) assert.deepEqual([row.price, row.firstMonth], [full(row.tier), first(row.tier)])
  for (const row of cartoonPlans(30, 'brl', 'filme', percent)) {
    const minor = S.planSettlementAmountMinor(row.tier, 'monthly', 'brl', P.getTierPrice(row.tier, 'usd'))
    assert.deepEqual([row.price, row.firstMonth], [S.formatSettlementMoney('brl', minor), S.formatSettlementMoney('brl', O.monthlyFirstMonthMinor(minor, percent))])
  }
  const { cartoonPlanCopy } = load(COPY), { menuLanguages } = load('lib/ui/interfaceLanguage'), en = cartoonPlanCopy('en')
  const dialog = (code, open) => text(renderToStaticMarkup(h(loader({
    react: answered('loading', 'usd'), '@/components/pricing/usePrimeiroMes': { usePrimeiroMes: () => (open ? percent : 0), usePlanPercent: regular => () => regular }, '@/components/InterfaceLanguage': { useInterfaceLanguage: () => code },
    '@/components/AccountActorContext': { useAccountActor: () => 'a' }, '@/lib/checkoutTelemetry': { useCheckoutLaunch: () => ({ pending: null, error: null, launch: async () => true }) },
  }, overrides)(DIALOG).default, { previousChoice: null, rememberChoice() {}, character: { id: 'x', name: 'Fox', portrait: '/a.webp' }, duration: 30, story: '', compareHref: '/pricing', freeFilm: null, prepare: () => true, dismiss() {}, onActivated() {}, onSessionExpired: () => true })))
  for (const { code } of menuLanguages()) {
    const t = cartoonPlanCopy(code), now = dialog(code, true)
    if (code !== 'en') assert.ok(t.firstMonth !== en.firstMonth && t.then !== en.then, code)
    for (const tier of ['starter', 'basic', 'pro']) assert.ok(code === 'en' ? now.includes(`${first(tier)} today, then ${full(tier)}/month`) : now.includes(`${first(tier)} / ${t.firstMonth}`.replace(' / ', ' /')) && now.includes(`${t.then} ${full(tier)}/${t.month}`), `${code} ${tier}`)
    assert.ok(now.includes(`· ${first('basic')}/${t.firstMonth}`), code + ': the button says the same')
  }
  const listed = dialog('en', false); assert.ok(listed.includes(`· ${full('basic')}/mo`) && !listed.includes('first month'))

  // Account: same table, every language of the menu.
  assert.ok(src(ACCOUNT).includes("? c('Upgrade, from {price} the first month', { price: formatCheckoutMoney('usd', monthlyFirstMonthMinor(TIER_PRICES.starter.usd, primeiroMes)) })"))
  const said = JSON.parse(read('lib/ui/contaCopy.json'))
  for (const { code } of menuLanguages()) if (code !== 'en') assert.match(said[code]?.['Upgrade, from {price} the first month'] ?? '', /\{price\}/, code)
  assert.match(src(HOOK), /const descontoDe = \(\{ deadlineMs, percentOff \}: MonthlyOfferState\): number => \(deadlineMs !== null \? percentOff : 0\)[\s\S]*return descontoDe\(useWelcomeOffers\(ativo\)\.monthly\)/, 'the same reading as the home and the plans page')
}
for (const percent of [30, 50]) check({}, percent)

const mutants = [
  ['smaller plan at list price', BACK, 'primeiroMesAberto ? primeiroMesDe(cheaperTier) : null', 'null'],
  ['saved plan at list price', BACK, "primeiroMesAberto && billing === 'monthly' && !promo", 'false && !promo'],
  ['offer without the server', BACK, 'const primeiroMesAberto = ofertas.primeiroMes > 0', 'const primeiroMesAberto = true'],
  ['two offers at once', BACK, "&& !promo && !introAntigo && !cardTrial && !isAutopilotReturn", ''],
  ['drawing plans keep the full price', DIALOG, 'percent(plan.tier) ? <>{plan.firstMonth}', 'false ? <>{plan.firstMonth}'],
  ['button says another price', DIALOG, "percent(current.tier) ? current.firstMonth + '/' + t.firstMonth : ", ''],
  ['reais without the discount', PLANS, "formatSettlementMoney('brl', first(planSettlementAmountMinor(tier, 'monthly', currency, usd)))", "formatSettlementMoney('brl', planSettlementAmountMinor(tier, 'monthly', currency, usd))"],
  ['price typed by hand', ACCOUNT, 'monthlyFirstMonthMinor(TIER_PRICES.starter.usd, primeiroMes)', '630'],
  ['the page keeps its own thirty', BACK, 'checkoutCurrency, priceRegion), ofertas.primeiroMes)', 'checkoutCurrency, priceRegion), 30)'],
  ['the drawing plans keep their own thirty', PLANS, "monthlyFirstMonthMinor(minor, typeof percentOff === 'function' ? percentOff(tier) : percentOff)", 'monthlyFirstMonthMinor(minor, 30)'],
  ['words missing', COPY, "firstMonth: 'erster Monat'", "firstMonth: 'first month'"],
]
for (const [name, file, from, to] of mutants) {
  const source = read(file); assert.equal(source.split(from).length, 2, `${name}: anchor`)
  assert.throws(() => { for (const percent of [30, 50]) check({ [file]: source.replace(from, () => to) }, percent) }, undefined, 'mutant survived: ' + name)
}
console.log(`PASS first month on the cancelled payment, the drawing plans and the account; ${mutants.length} mutants rejected`)
