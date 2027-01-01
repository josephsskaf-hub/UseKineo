// Render the checkout and run the actual verification route. Only external services and the clock are simulated.
import React from 'react'
import { loader } from './recreate-loader-2912.mjs'
import { abrir } from './tela-viva-2312.mjs'
const h=React.createElement, P=loader()('lib/checkoutPricing')
const native = { setTimeout, clearTimeout }
export const sessionId = 'cs_live_0123456789ABC'
// A rota de verificação e a montagem do recibo são as reais. Só as fronteiras externas são simuladas.
async function verify(url, profile) {
  const purchase = { id: sessionId, livemode: true, metadata: { supabase_user_id: 'u1' }, status: 'complete',
    payment_status: 'paid', mode: profile.mode ?? 'subscription', subscription: 'sub_fixture', currency: 'usd',
    amount_total: P.getTierPrice('basic', 'usd'), success_url: 'https://offline.invalid/checkout/success?' + (profile.returnQuery ?? ''), ...profile.stripe }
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
export async function checkout(page, query, replies, saved = [], offer = {}, options = {}) {
  const tab = abrir({ caminho: '/checkout/' + page, fontes: options.sources, sessao: options.storage ?? new Map(saved), conta: () => 'u1', comoNoNavegador: true })
  const params = new URLSearchParams(query), requests = [], timers = new Map(), launches = [], replaces = []
  if (page === 'success' && !params.has('session_id') && !options.semNumero) params.set('session_id', sessionId)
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
  Object.assign(window, options.sdk)
  window.location.reload = () => requests.push('reload')
  window.location.replace = href => replaces.push(href)
  window.setTimeout = setTimeout
  window.clearTimeout = clearTimeout
  window.fetch = globalThis.fetch = async url => {
    requests.push(url)
    if (url.startsWith('/api/paypal/receipt?')) return { ok: true, status: 200, json: async () => ({ paid: options.paypalReceipt === true }) }
    const data = replies.length > 1 ? replies.shift() : replies[0]
    if (page === 'success' && url !== '/api/credits') {
      const response = await verify(url, data)
      if (!options.alter) return response
      const result = await response.json()
      return { ...response, json: async () => options.alter(result) }
    }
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
