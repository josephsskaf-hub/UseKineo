// Sem rede nem checkout. Renderiza os quatro pais, a fronteira e a janela reais.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import React from 'react'
import * as runtime from 'react/jsx-runtime'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const { create, act } = createRequire(import.meta.url)(process.env.KINEO_CITATION_TEST_RENDERER || 'react-test-renderer')
const tick = () => new Promise(resolve => setImmediate(resolve))
const entradas = [
  ['pricing/PricingCreditsBlock', '/pricing', null],
  ['pricing/PricingAccountCredits', '/pricing', null],
  ['billing/SubscriberUpgradeNudge', '/create/film', 'recarga-assinante-more'],
  ['billing/BuyCreditsEntry', '/create/film', 'buy-credits-entry'],
]
async function caso([nome, pathname, id], travado) {
  let pedidos = 0
  const location = { pathname, search: '', href: 'https://tela.invalid' + pathname }
  const sessionStorage = { getItem: () => null, setItem() {}, removeItem() {} }
  const arquivo = 'components/' + nome + '.tsx'
  const load = createOfflineLoader({
    source(file, src) {
      if (file === 'components/billing/RecargaSobDemanda.tsx') return src.replace("() => import('@/components/CreditsTopupModal')", "() => pedirModal()")
      // O bloco antigo de preços só tem o botão quando a venda antiga está aberta. Apenas nesta simulação.
      if (nome === 'pricing/PricingCreditsBlock' && ['lib/checkoutPricing.ts', 'lib/growth/topupEligibility.ts'].includes(file))
        return src.replace(/(TOPUPS_LIVE|TOPUP_SALES_OPEN) = false as boolean/, '$1 = true as boolean')
      if (travado && file === arquivo) return src.replace('mudar(n => n + 1)', 'mudar(1)')
      return src
    },
    globals: {
      location, sessionStorage, navigator: { onLine: false },
      window: Object.assign(new EventTarget(), { location, sessionStorage }),
      document: Object.assign(new EventTarget(), { documentElement: { lang: 'en' }, body: {} }),
      requestAnimationFrame: () => 1, cancelAnimationFrame() {}, setTimeout, clearTimeout,
      async pedirModal() {
        if (++pedidos <= 2) throw new Error('falha simulada do arquivo')
        return load('components/CreditsTopupModal.tsx')
      },
      async fetch(url) {
        const body = url === '/api/credits' ? { plan: 'pro', credits: 0 }
          : url === '/api/geo' ? { country: 'US' }
          : url.startsWith('/api/billing/recarga-assinante?') ? { show: true, go: '/test?x=1', qa: false, button: false, price: 'mock', credits: 60 }
          : assert.fail(url)
        return { ok: true, status: 200, json: async () => body }
      },
    },
    mocks: {
      react: React, 'react/jsx-runtime': runtime, 'react-dom': { createPortal: x => x },
      'next/link': 'a',
      '@/components/AccountMenuScope': { useAccountMenuScope: () => ({}) },
      '@/components/billing/useVisibleAccountOffer': {
        useVisibleAccountOffer: (_, signedIn) => signedIn ? { show: true, go: '/test?x=1', qa: false } : null,
        useAccountOfferImpression() {},
      },
      '@/components/InterfaceLanguage': { UiLabel: ({ children }) => children, useUiCopy: () => s => s, useInterfaceLanguage: () => 'en' },
      '@/lib/analytics': { trackEvent() {}, trackClosedEvent() {} },
      '@/lib/growth/visitorCreditsGuard': { shouldFetchCreditsForBrowser: () => true },
      '@/components/pricing/TrocaDePlano2712': () => null,
      './useReciboDeRecarga': { useReciboDeRecarga: () => null },
      '@/lib/growth/planSwitch': { PLAN_SWITCH_EMPTY: { subscribed: false }, fetchPlanSwitchState: async () => ({ subscribed: false }) },
      '@/lib/growth/openFilmCheckout2312': { openFilmCheckout: assert.fail },
      '@/lib/checkoutTelemetry': { useCheckoutLaunch: () => ({ pending: null, launch: assert.fail }) },
      '@/lib/credits/regraNaTela2701': { useCustoDoFilme: () => () => 10 },
      '@/components/KineoBolt': () => null, '@/components/CreditMinutesSummary': () => null,
      '@/lib/visitPage': { visitPage: () => null },
    },
  })
  const Pai = load(arquivo).default
  let tela
  const props = nome === 'pricing/PricingAccountCredits' ? { signedIn: true, soCompra: true } : { surface: 'studio_clip_402' }
  await act(async () => { tela = create(React.createElement(Pai, props)); await tick() })
  const botao = id ? tela.root.findByProps({ 'data-kineo': id }) : tela.root.findByType('button')
  const toque = () => act(async () => { botao.props.onClick(); await tick() })
  const janelas = () => tela.root.findAllByProps({ role: 'dialog' }).length
  assert.equal(pedidos, 0)
  await toque()
  assert.equal(pedidos, 2)
  assert.equal(janelas(), 0)
  const aviso = tela.root.findByProps({ role: 'alert' })
  assert.equal(aviso.findByType('button').children.join(''), 'Try again')
  assert.deepEqual(aviso.findAllByType('a').map(a => a.props.href), pathname === '/pricing' ? [] : ['/pricing'])
  await toque()
  assert.equal(janelas(), travado ? 0 : 1, nome)
  assert.equal(pedidos, travado ? 2 : 3, nome)
  if (!travado) assert.equal(tela.root.findAllByProps({ role: 'alert' }).length, 0)
  await act(async () => tela.unmount())
}
for (const entrada of entradas) {
  await caso(entrada, true)
  await caso(entrada, false)
  console.log(entrada[0], 'OK: falhou, segundo toque abriu. Mantendo aberto=1, continuou travado.')
}
