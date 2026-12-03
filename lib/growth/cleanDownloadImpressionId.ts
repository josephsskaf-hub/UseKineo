import { createHash } from 'node:crypto'

/** Stable per-account, per-film, per-event ID for idempotent delivery offer observations. */
export function deliveryImpressionId(name: string, userId: string, videoId: string): string {
  const hex = createHash('sha256').update(['kineo:delivery-offer-view:v1', name, userId, videoId].join(':')).digest('hex')
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20, 32)].join('-')
}
