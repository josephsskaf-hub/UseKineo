import type { NextFetchEvent, NextRequest } from 'next/server'
import { acquisitionSource, internalSurfaceLabel, isContentLandingPath, sanitizeAcquisitionReferrer } from '../acquisitionSource'
import { adsArrivalSupported, cartoonArrivalSupported, filmParamsSupported } from '../create/entry'
import { deviceClass } from '../deviceClass'
import { linkPreviewAgent } from '../gptHandoffPreview'
import { PUBLIC_ENTRY_PAGES } from '../visitPage'
import { botFamily, clientIp, hashIp } from '../requestIdentityCore'
import { deterministicEventId, sha256Hex } from '../seo/aiFetchLog'
import { isDeclaredPrefetch } from './checkoutRobotGate'
import { shouldRecordLandingSession } from './landingSessionEligibility'
import { allowedArrivalUtmSource, sanitizarUtmPouso } from './landingUtmAllowlist'
import { PAID_CLICK_ID_TYPES } from './paidClickAttribution'

const CLICK_IDS = [...PAID_CLICK_ID_TYPES, 'fbclid']
const AUTOMATED_CLIENT = /facebookcatalog|pinterest|go-http-client|okhttp|axios|scrapy/i

// NextResponse.next() precedes rendering. The report checks actual visits
// to each path so the middleware needn't load the page catalogs.
function entryPage(path: string, params: URLSearchParams): boolean {
  // Exclude known downstream redirects and order-specific returns.
  if (path === '/pricing' && params.has('film_complete')) return false
  if (path === '/create/clip' && params.has('effect')) return false
  if (path === '/create/film' && !filmParamsSupported(params, { arrival: true })) return false
  if (path === '/create/cartoon' && !cartoonArrivalSupported(params, true)) return false
  if (path === '/create/ads' && !adsArrivalSupported(params)) return false
  if (PUBLIC_ENTRY_PAGES.has(path)) return true
  if (!/^\/[a-z0-9-]+(?:\/[a-z0-9-]+)*$/.test(path) || !isContentLandingPath(path)) return false
  return !/^\/(compare|effects|free-shorts-generator|guides|ai-faceless-video-generator|omni-flash-vs-sora)$/.test(path)
}

// Same country as paisDaVisita, without loading free-film eligibility and engines.
function arrivalCountry(headers: Headers): string | null {
  const raw = headers.get('x-vercel-ip-country')?.trim()
  return raw && /^[A-Za-z]{2}$/.test(raw) && raw.toUpperCase() !== 'XX' ? raw.toUpperCase() : null
}

function isReload({ headers, url }: NextRequest, hadVisitor: boolean): boolean {
  if (headers.get('sec-fetch-site') === 'same-origin') return true
  if (!hadVisitor || !/(?:^|,)\s*(?:max-age\s*=\s*0|no-cache)\s*(?:,|$)/i.test(headers.get('cache-control') ?? '')) return false
  const referer = headers.get('referer')
  return !!referer && referer.split('#', 1)[0] === url.split('#', 1)[0]
}

function documentRequest(request: NextRequest, hadVisitor: boolean): boolean {
  const { method, headers, nextUrl } = request
  if (method !== 'GET' || isReload(request, hadVisitor)) return false
  const { pathname, searchParams } = nextUrl
  if (!shouldRecordLandingSession(pathname) || !entryPage(pathname, searchParams)) return false
  if (/preview/i.test(headers.get('sec-purpose') ?? '')) return false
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
  const channel = referrer ? acquisitionSource({ referrer }) : null
  // acquisitionSource falls back to a raw hostname. Never persist that fallback.
  const referrerHost = channel && !/^[0-9.]+$|^\[/.test(channel)
    ? allowedArrivalUtmSource(channel) ?? 'other_site' : null
  const raw = params.get('utm_source')
  const surface = internalSurfaceLabel(raw)
  const utm = surface ? null : allowedArrivalUtmSource(raw)
  const landing = {
    surface, referrer_host: referrerHost, utm_source: utm,
    source: referrerHost ?? utm,
    utm_medium: params.get('utm_medium'), utm_campaign: params.get('utm_campaign'),
  }
  // Same closed lists and complete Business Agent pair as /api/events.
  sanitizarUtmPouso('landing_session_started', landing)
  // A click ID is evidence of arrival, not a source label in SourceCapture.
  if (!landing.source && !CLICK_IDS.some(key => params.get(key)?.trim())) return null
  const { source, utm_medium, utm_campaign } = landing
  return { source, utm_medium, utm_campaign }
}

export function recordArrival(request: NextRequest, event: NextFetchEvent, hostname: string, hadVisitor: boolean): void {
  try {
    if (process.env.ARRIVAL_SEEN_LOG?.trim().toLowerCase() === 'off') return
    if (hostname !== 'www.usekineo.com' && hostname !== 'usekineo.com') return
    if (process.env.VERCEL_ENV === 'preview' || !documentRequest(request, hadVisitor)) return
    const { headers, nextUrl } = request
    const ua = headers.get('user-agent')
    if (!ua?.trim() || botFamily(ua) !== 'nenhum' || linkPreviewAgent(ua) || AUTOMATED_CLIENT.test(ua)) return
    const origin = externalSource(nextUrl.searchParams, headers.get('referer'), hostname)
    if (!origin) return
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!url || !key) return
    const now = new Date()
    const path = nextUrl.pathname
    const bucket = Math.floor(now.getTime() / 300_000)
    const work = async () => {
      const ip_hash = await hashIp(clientIp(headers), sha256Hex)
      const id = await deterministicEventId(['arrival_seen', ip_hash, path, origin.source, bucket].join('|'))
      await fetch(`${url}/rest/v1/events?on_conflict=id`, {
        method: 'POST', redirect: 'error',
        headers: {
          apikey: key, Authorization: `Bearer ${key}`,
          'Content-Type': 'application/json', Prefer: 'resolution=ignore-duplicates,return=minimal',
        },
        body: JSON.stringify({
          id, name: 'arrival_seen', created_at: now.toISOString(), path,
          session_id: null, user_id: null,
          metadata: { ...origin, country: arrivalCountry(headers), device: deviceClass(ua), ip_hash },
        }),
        signal: AbortSignal.timeout(4000),
      })
    }
    event.waitUntil(work().catch(() => undefined))
  } catch {
    // An unavailable collector must never affect the document.
  }
}
