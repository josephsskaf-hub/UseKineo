import { parseConsentCookie } from '@/lib/consent'

export const BUYER_RELATED_CLICK_EVENT = 'buyer_related_link_clicked'

export function mayCollectBuyerRelatedClick(cookie: string | null | undefined, gpc: boolean) {
  return !gpc && parseConsentCookie(cookie) !== 'denied'
}

const sessionIdPattern = /^(?:[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}|[0-9a-z]{7,12}-[0-9a-z]{1,16})$/i

export function isBuyerClickSessionId(value: string | null) {
  return value !== null && sessionIdPattern.test(value)
}
