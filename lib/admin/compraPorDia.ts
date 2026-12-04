import { paisDaListaConfirmado } from '@/lib/freeFilmPolicy'
import type { CheckoutEntrySurface } from '@/lib/growth/checkoutEntrySurface'
import { COPIA_SAIDA, EVENTOS_SAIDA, MOTIVOS_DE_SAIDA, diaDeBrasilia, telaDeRetorno } from '@/lib/growth/checkoutSaida3011'
import { checkoutTaps } from '@/lib/growth/purchasePath0312'
import { COUNTRY_START, dayRange, type Landing } from './fluxoPaisComprador'

export const purchaseEventNames = ['home_plans_button_shown', 'home_plans_button_clicked', 'checkout_started',
  'checkout_cancelled', EVENTOS_SAIDA.perguntaVista, EVENTOS_SAIDA.motivo]

const surfaceLabels: Record<CheckoutEntrySurface, string> = {
  home: 'Home', pricing: 'Preços', checkout_cancelled: 'Retorno do checkout', apos_download: 'Após download',
  signup: 'Cadastro', login: 'Login', dashboard_home: 'Painel', studio: 'Studio', studio_create: 'Criação',
  history: 'Histórico', account: 'Conta', dashboard_tool: 'Ferramenta', public_landing: 'Página pública',
  cross_origin: 'Site externo', missing: 'Desconhecida', invalid: 'Desconhecida',
}

export type PurchaseEvent = {
  name: string; created_at: string; path: string | null; session_id: string | null; user_id: string | null
  country: string | null; is_bot: string | null; ua_class: string | null; prefetch: string | null
  stripe: string | null; surface: string | null; taps: string | null; tap_origin: string | null
  variant: string | null; origin: string | null; question_surface: string | null; reason: string | null; receipt: string | null
}

function counters() {
  return { shown: new Set<string>(), clicked: new Set<string>(), returned: new Set<string>(), answered: new Set<string>(),
    surfaces: new Map<string, number>(), reasons: new Map<string, Set<string>>(), taps: [] as number[], checkouts: 0 }
}
function summarize(c: ReturnType<typeof counters>) {
  const ordered = c.taps.sort((a,b) => a-b)
  const mid = Math.floor(ordered.length / 2)
  const median = ordered.length ? (ordered[mid] + ordered[Math.floor((ordered.length - 1) / 2)]) / 2 : null
  return { shown:c.shown.size, clicked:c.clicked.size, returned:c.returned.size, answered:c.answered.size,
    checkouts:c.checkouts, median, measured:ordered.length, surfaces:Object.fromEntries([...c.surfaces.entries()].sort()),
    reasons:Object.fromEntries([...c.reasons].map(([label,sessions]) => [label,sessions.size])) }
}

export type PurchaseDay = ReturnType<typeof purchaseDays>[number]
export function purchaseDays(cutoff: number, landings: Landing[], house: Set<string>, blocked: Set<string>, events: PurchaseEvent[]) {
  const days = new Map(dayRange(cutoff).map(time => [diaDeBrasilia(new Date(time)), {
    all:counters(), buyer:counters(), unknown:counters(),
  }] as const))
  const firstLanding = new Map<string, Landing>()
  for (const l of landings) {
    if (!l.session_id || blocked.has(l.session_id) || (l.user_id && house.has(l.user_id)) ||
        l.is_bot !== 'false' || !Number.isFinite(Date.parse(l.created_at)) || /^\/(?:admin|api)(?:\/|$)/.test(l.path ?? '')) continue
    const prev = firstLanding.get(l.session_id)
    if (!prev || Date.parse(l.created_at) < Date.parse(prev.created_at)) firstLanding.set(l.session_id, l)
  }
  const seenCheckout = new Set<string>()
  for (const e of [...events].sort((a,b) => Date.parse(a.created_at) - Date.parse(b.created_at))) {
    const time = Date.parse(e.created_at)
    if (!Number.isFinite(time) || time > cutoff || (e.user_id && house.has(e.user_id)) ||
        (e.session_id && blocked.has(e.session_id)) || e.is_bot === 'true' || e.ua_class === 'bot' || e.prefetch === 'true') continue
    const row = days.get(diaDeBrasilia(new Date(time)))
    if (!row) continue
    const sid = e.session_id, landing = sid ? firstLanding.get(sid) : undefined
    const homeButton = e.name === 'home_plans_button_shown' || e.name === 'home_plans_button_clicked'
    const landed = landing ? Date.parse(landing.created_at) : NaN
    const country = landed >= COUNTRY_START && landed <= time ? landing?.country : undefined
    const code = country?.toUpperCase() || (homeButton && time >= COUNTRY_START ? e.country?.toUpperCase() : null)
    const groups = [row.all]
    if (!code || !/^[A-Z]{2}$/.test(code) || code === 'XX') groups.push(row.unknown)
    else if (paisDaListaConfirmado(code)) groups.push(row.buyer)

    if (e.name === 'checkout_started') {
      if (!e.stripe || e.path !== '/api/stripe/checkout' || seenCheckout.has(e.stripe)) continue
      seenCheckout.add(e.stripe)
      const label = e.surface && Object.hasOwn(surfaceLabels,e.surface) ? surfaceLabels[e.surface as CheckoutEntrySurface] : 'Desconhecida'
      const taps = checkoutTaps(e.taps, 'on')
      const validOrigin = e.tap_origin === 'pricing' || (e.tap_origin === 'cancelled' && taps === 1)
      for (const c of groups) {
        c.checkouts++
        c.surfaces.set(label,(c.surfaces.get(label) ?? 0) + 1)
        if (taps !== null && validOrigin) c.taps.push(taps)
      }
      continue
    }
    if (!sid || e.is_bot !== 'false') continue
    if (homeButton && e.path === '/' && e.variant === 'home_plans') {
      for (const c of groups) (e.name === 'home_plans_button_clicked' ? c.clicked : c.shown).add(sid)
      continue
    }
    const cancelled = e.path === '/checkout/cancelled'
    const returnSurface = cancelled ? e.question_surface === 'checkout_cancelled' : telaDeRetorno(e.path) && e.question_surface === e.path
    if ((e.name === 'checkout_cancelled' && cancelled) || (e.name === EVENTOS_SAIDA.perguntaVista && returnSurface)) {
      for (const c of groups) c.returned.add(sid)
    } else if (e.name === EVENTOS_SAIDA.motivo && returnSurface && e.origin === (cancelled ? 'volta' : 'retorno') &&
      e.receipt && /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i.test(e.receipt) &&
      MOTIVOS_DE_SAIDA.some(reason => reason === e.reason)) {
      const label = COPIA_SAIDA.pt.motivos[e.reason as typeof MOTIVOS_DE_SAIDA[number]]
      for (const c of groups) {
        c.returned.add(sid)
        c.answered.add(sid)
        const sessions = c.reasons.get(label) ?? new Set<string>()
        sessions.add(sid)
        c.reasons.set(label,sessions)
      }
    }
  }
  const firstCountryDay = diaDeBrasilia(new Date(COUNTRY_START))
  return [...days].map(([day,row]) => ({ day, countryUnavailable:day < firstCountryDay, partial:day === firstCountryDay,
    all:summarize(row.all), buyer:summarize(row.buyer), unknown:summarize(row.unknown) }))
}
