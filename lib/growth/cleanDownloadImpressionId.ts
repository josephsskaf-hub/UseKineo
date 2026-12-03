import { createHash } from 'node:crypto'

/** Stable per-account, per-film ID for idempotent clean-download impressions. */
export function deliveryImpressionId(userId: string, videoId: string): string {
  const hex = createHash('sha256').update(['kineo:clean-download-view:v1', userId, videoId].join(':')).digest('hex')
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20, 32)].join('-')
}
