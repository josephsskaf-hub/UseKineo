import type { NextFetchEvent, NextRequest } from 'next/server'
import { acquisitionSource, internalSurfaceLabel, sanitizeAcquisitionReferrer } from '../acquisitionSource'
import { deviceClass } from '../deviceClass'
import { clientIp, hashIp, isLikelyBot } from '../requestIdentityCore'
import { classifyAiFetcher, sha256Hex } from '../seo/aiFetchLog'
import { isDeclaredPrefetch } from './checkoutRobotGate'
import { shouldRecordLandingSession } from './landingSessionEligibility'
import { allowedArrivalUtmSource, sanitizarUtmPouso } from './landingUtmAllowlist'
import { carimbarPaisDaVisita, EVENTO_POUSO } from './paisDaVisita'
import { PAID_CLICK_ID_TYPES } from './paidClickAttribution'

// Route handlers and token links are not React landings. Never copy arbitrary
// text, encoded URLs, filenames or query strings into the path column.
const CLICK_IDS = [...PAID_CLICK_ID_TYPES, 'fbclid']
const NOT_PAGE = /^\/(?:api|_next|_vercel|auth|a|s|go|revive|dev|make|free|share-to-kineo|app-launch|ai-faceless-video-generator|shopify\/(?:app|open))(?:\/|$)/i

function documentRequest({ method, headers, nextUrl }: NextRequest): boolean {
  if (method !== 'GET') return false
  const { pathname, searchParams } = nextUrl
  if (!/^\/[a-zA-Z0-9_/-]*$/.test(pathname) || NOT_PAGE.test(pathname) || !shouldRecordLandingSession(pathname)) return false
  if (isDeclaredPrefetch(headers) || headers.has('purpose') || headers.has('next-router-prefetch') ||
      headers.has('next-router-segment-prefetch') || headers.has('x-middleware-prefetch')) return false
  const accept = headers.get('accept') ?? ''
  if (headers.has('rsc') || headers.has('next-router-state-tree') || headers.has('x-nextjs-data') ||
      searchParams.has('_rsc') || /text\/x-component/i.test(accept)) return false
  const dest = headers.get('sec-fetch-dest')
  return dest === null ? /(?:^|,)\s*text\/html\s*(?:[,;]|$)/i.test(accept) : dest === 'document'
}

function externalSource(params: URLSearchParams, referer: string | null, hostname: string) {
  const referrer = sanitizeAcquisitionReferrer(referer, hostname)
  const channel = referrer ? acquisitionSource({ referrer }).slice(0, 120) : null
  // A literal IP or a single arbitrary hostname must not become a visitor label.
  const referrerHost = channel && !/^[0-9.]+$|^\[/.test(channel) &&
    (channel.includes('.') || allowedArrivalUtmSource(channel)) ? channel : null
  const raw = params.get('utm_source')
  const surface = internalSurfaceLabel(raw)
  const utm = surface ? null : allowedArrivalUtmSource(raw)
  const landing = {
    surface, referrer_host: referrerHost, utm_source: utm,
    source: referrerHost ?? utm,
    utm_medium: params.get('utm_medium'), utm_campaign: params.get('utm_campaign'),
  }
  // Same closed lists and complete Business Agent pair as /api/events.
  sanitizarUtmPouso(EVENTO_POUSO, landing)
  // A click ID is evidence of arrival, not a source label in SourceCapture.
  if (!landing.source && !CLICK_IDS.some(key => params.get(key)?.trim())) return null
  const { source, utm_medium, utm_campaign } = landing
  return { source, utm_medium, utm_campaign }
}

export function recordArrival(request: NextRequest, event: NextFetchEvent, hostname: string): void {
  try {
    if (hostname !== 'www.usekineo.com' && hostname !== 'usekineo.com') return
    if (process.env.VERCEL_ENV === 'preview' || !documentRequest(request)) return
    const { headers, nextUrl } = request
    const ua = headers.get('user-agent')
    if (!ua?.trim() || isLikelyBot(ua) || classifyAiFetcher(ua)) return
    const origin = externalSource(nextUrl.searchParams, headers.get('referer'), hostname)
    if (!origin) return
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!url || !key) return
    const created_at = new Date().toISOString()
    const work = async () => {
      const ip_hash = await hashIp(clientIp(headers), sha256Hex)
      const geo: { country?: string } = {}
      carimbarPaisDaVisita(geo, headers)
      await fetch(`${url}/rest/v1/events`, {
        method: 'POST', redirect: 'error',
        headers: {
          apikey: key, Authorization: `Bearer ${key}`,
          'Content-Type': 'application/json', Prefer: 'return=minimal',
        },
        body: JSON.stringify({
          name: 'arrival_seen', created_at, path: nextUrl.pathname.slice(0, 256),
          session_id: null, user_id: null,
          metadata: { ...origin, country: geo.country ?? null, device: deviceClass(ua), ip_hash },
        }),
        signal: AbortSignal.timeout(4000),
      })
    }
    event.waitUntil(work().catch(() => undefined))
  } catch {
    // An unavailable collector must never affect the document.
  }
}
