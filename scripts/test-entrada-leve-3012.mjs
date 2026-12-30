// Uma aba simulada. Só o transporte, a sessão e o relógio são locais.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { abrir } from './test-support/tela-viva-2312.mjs'
import { loader } from './test-support/recreate-loader-2912.mjs'
import { resolveDynamic } from './test-support/dynamic-offline.mjs'
import { siteClient } from './test-support/site-client.mjs'

const read = f => readFileSync(f, 'utf8').replaceAll('\r', '')
const notices = 'components/AvisosDaEntrada.tsx'
const label = 'components/showcase/ShowcaseLabel.tsx'
const watch = 'components/home/WatchVisitorHome.tsx'
const film = 'components/video/ReturnFilm2912.tsx'
const hero = 'components/homeZero/Palco.tsx'
const seo = 'components/seo/AberturaDaPagina.tsx'
const site = 'components/SiteClient.tsx'
const line = 'lib/home/showcaseFreeLine.ts'
const layout = siteClient()
assert.ok(layout.includes('<VisitPageSignal /><VisitStaySignal /><SourceCapture /><NavClickTelemetry /><AccountMenuScopeProvider><Maestro>'))
assert.match(layout, /import \{ CheckoutResumeBanner, CreditBalanceNotice \} from '.\/AvisosDaEntrada'/)
assert.match(layout, /<ReturnFilm \/>\}\s*<CreditBalanceNotice \/>/)
assert.match(layout, /import ReturnFilm from '@\/components\/video\/ReturnFilm2912'/)

function labels(fontes) {
  let lang
  const m = loader({ '@/components/InterfaceLanguage': { useInterfaceLanguage: () => lang } }, fontes)
  const Label = m(label).default
  for (const [code, row] of Object.entries(m('lib/showcaseCopy').SHOWCASE_COPY)) {
    lang = code
    assert.equal(renderToStaticMarkup(React.createElement(Label)), row.showcase, code)
  }
}

function preview(fontes) {
  const source = fontes[watch] ?? read(watch)
  assert.match(source, /export default dynamic\(\(\) => import\('\.\/WatchVisitorHomeView'\)\)/)
  const m = loader({ react: React, 'next/link': { __esModule: true, default: ({ prefetch, ...props }) => React.createElement('a', props) },
    '@/components/SiteSettingsMenu': { __esModule: true, default: () => null },
    '@/components/InterfaceLanguage': { UiLabel: ({ children }) => children },
    '@/lib/analytics': { trackEvent: assert.fail } }, { [watch]: resolveDynamic(source) })
  assert.match(renderToStaticMarkup(React.createElement(m(watch).default, { preview: true })), /data-watch-card=/)
}

function free(fontes) {
  for (const f of [hero, seo]) {
    const src = fontes[f] ?? read(f)
    assert.match(src, /import \{ SHOWCASE_FREE_FILM_LINE \} from '@\/lib\/home\/showcaseFreeLine'/)
    assert.doesNotMatch(src, /^import (?!type).*twoDoorsShowcase/m)
  }
  const m = loader({}, fontes)
  const expected = !m('lib/entryPolicy').CARD_ENTRY_ONLY && m('lib/freeTierOffer').TRIAL_SEEDANCE15_FILMS >= 1
    ? '1st ' + m('lib/freeTierOffer').TRIAL_FREE_FILM_SECONDS + ' s film free' + m('lib/freeFilmPolicy').FREE_FILM_COUNTRY_CLAUSE + ' · No credit card' : null
  assert.equal(m(line).SHOWCASE_FREE_FILM_LINE, expected)
  assert.equal(m('lib/home/twoDoorsShowcase').SHOWCASE_FREE_FILM_LINE, expected)
}

const settle = async a => { for (let i = 0; i < 6; i++) await a.assentar() }
async function returns(fontes, rendering = false) {
  let path = '/', state = rendering ? 'rendering' : 'clear'
  const calls = [], timers = new Map()
  const a = abrir({ fontes, comoNoNavegador: true, conta: () => null, elemento: () => ({}) })
  a.m('next/navigation').usePathname = () => path
  a.m('components/Maestro2912').useTelaCoordenada = () => true
  a.m('@/lib/supabase/client').createClient = () => ({ auth: { getSession: async () => ({ data: { session: { user: { id: 'owner' } } } }) } })
  Object.assign(window, { setTimeout(fn, ms) { timers.set(fn, ms); return fn }, clearTimeout(fn) { timers.delete(fn) } })
  const url = '/api/stripe/checkout/resume'
  globalThis.fetch = async target => {
    calls.push(target)
    if (target === url) return { ok: true, json: async () => ({ available: true, resumeUrl: '/resume-test', planName: 'Test', tier: 'starter', billing: 'monthly', currency: 'usd', destinationKind: 'open_session' }) }
    if (target === '/api/compose/active') return { ok: true, json: async () => ({ state }) }
    if (target.startsWith('/api/billing/recarga-assinante?')) return { ok: true, json: async () => ({ show: true, qa: true, go: '/test', notice: { reason: 'zero', shortfall: null } }) }
    throw Error('Unexpected URL')
  }
  const { CheckoutResumeBanner, CreditBalanceNotice } = a.m(notices)
  const tree = React.createElement(React.Fragment, null, React.createElement(CheckoutResumeBanner), React.createElement(CreditBalanceNotice))
  document.cookie = ''
  await a.montar(tree)
  await settle(a)
  assert.deepEqual(calls, [])
  document.cookie = 'sb-test-auth-token=mock'
  path = rendering ? '/library' : '/create/film'
  await settle(a)
  assert.equal(calls.filter(x => x === url).length, 1, 'consulta do pagamento salvo')
  const links = () => a.achar(p => p.href === '/resume-test').length
  if (rendering) {
    assert.equal(links(), 0, 'filme em andamento tem prioridade')
    state = 'clear'
    for (const fn of [...timers.keys()]) fn()
    await settle(a)
  }
  assert.equal(links(), 1, 'pagamento volta após a entrega')
  const cards = a.achar(p => p['data-kineo'] === 'credit-balance-notice')
  assert.equal(cards.length, 1, 'saldo')
  const [card] = cards
  assert.equal(card.props.style.visibility, 'visible')
  assert.match(a.texto(card), /Buy credits/)
  await a.desmontar()
}

async function recovery(fontes) {
  const a = abrir({ fontes, comoNoNavegador: true })
  const listeners = new Map()
  window.addEventListener = (name, callback) => listeners.set(name, callback)
  window.removeEventListener = name => listeners.delete(name)
  const { pedidoLocal } = a.m('lib/ui/cargaLocal')
  const { useAvisoDaEntrada } = a.m('components/useAvisoDaEntrada')
  let calls = 0, needed = false
  const load = pedidoLocal(async () => {
    if (++calls <= 2) throw Error('offline')
    return 'ready'
  })
  function Notice() {
    const { modulo, aguardando } = useAvisoDaEntrada(load, needed)
    return React.createElement('span', { id: 'state' }, aguardando ? 'pending' : modulo ?? 'empty')
  }
  const state = () => a.texto(a.um(p => p.id === 'state', 'state'))
  await a.montar(React.createElement(Notice))
  assert.equal(calls, 0)
  needed = true
  await settle(a)
  assert.equal(calls, 2)
  assert.equal(state(), 'empty', 'erro libera a espera')
  assert.ok(listeners.has('online'))
  listeners.get('online')()
  await settle(a)
  assert.equal(state(), 'ready')
  assert.equal(listeners.size, 0)
  await a.desmontar()
}

async function click(fontes) {
  const src = fontes[site] ?? read(site)
  assert.match(src, /import CheckoutStalledCta from '@\/components\/CheckoutStalledCta'/)
  assert.match(src, /<CheckoutStalledCta \/>/)
  const a = abrir({ caminho: '/', fontes })
  const m = a.m('lib/checkoutTelemetry')
  const Cta = a.m('components/CheckoutStalledCta').default
  const url = '/api/stripe/checkout?tier=starter&billing=monthly'
  a.m('lib/growth/checkoutSubmit1012').submitCheckout1012 = () => true
  const real = globalThis.setTimeout, timers = new Map()
  globalThis.setTimeout = (fn, ms) => { timers.set(ms, fn); return fn }
  function Button() {
    const { launch } = m.useCheckoutLaunch('home')
    return React.createElement('button', { id: 'purchase', onClick: () => launch('starter', url) })
  }
  try {
    await a.montar(React.createElement(React.Fragment, null, React.createElement(Cta), React.createElement(Button)))
    await a.clicar(p => p.id === 'purchase', 'primeiro clique')
    assert.equal(a.achar(p => p.className === 'checkout-stalled-card').length, 0)
    assert.ok(timers.has(15000))
    timers.get(15000)()
    await a.assentar()
    assert.equal(a.achar(p => p.href === url).length, 1, 'link da mesma tentativa')
    await a.desmontar()
  } finally { globalThis.setTimeout = real }
}

async function prove(run, file, from, to) {
  await run({})
  const src = read(file)
  assert.ok(src.includes(from), from)
  await assert.rejects(async () => run({ [file]: src.replace(from, to) }), assert.AssertionError)
  console.log('Mutante detectado', file, from)
}
await prove(labels, label, 'Portfólio', 'X')
await prove(preview, watch, 'WatchVisitorHomeView', 'WrongView')
await prove(free, line, '1st ', 'X ')
await prove(returns, notices, 'temCookieDeSessao(document.cookie)', 'false')
await prove(returns, notices, 'useAvisoDaEntrada(saldo, precisa)', 'useAvisoDaEntrada(saldo, false)')
await prove(f => returns(f, true), 'components/CheckoutResumeBanner.tsx', "result.state === 'rendering'", 'false')
await prove(click, 'lib/checkoutTelemetry.ts', 'publishStalledCheckout({', 'void ({')
await prove(click, site, '<CheckoutStalledCta />', '')
await prove(recovery, 'components/useAvisoDaEntrada.ts', 'falha(true)', 'falha(false)')
assert.match(read(film), /useAvisoDaEntrada\(carregar, !!actor && eligible\)/)
