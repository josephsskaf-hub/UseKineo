// Check the assembled Standard timeline, without fetching media or retaining text or URLs.
// Only exact timings on our linear tracks can justify changing the render instructions.
type Element = { type?: unknown; track?: unknown; time?: unknown; duration?: unknown; source?: unknown; text?: unknown }
type Source = { duration?: unknown; elements?: unknown }
const finite = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x)
const interval = (e: Element): e is Element & { time: number; duration: number } =>
  finite(e.time) && e.time >= 0 && finite(e.duration) && e.duration > 0

import { isStandardDuration } from '@/lib/standardDurations'
export function reviewDuration(requested: unknown, actual: unknown) {
  if (!isStandardDuration(requested) || !finite(actual) || actual <= 0) return 'unknown'
  // Generated scenes are trimmed on assembly. Compare to the signed order, never the rounded library value.
  return actual < requested * 0.9 ? 'short' : 'within_floor'
}

// Only new signed Standard orders opt in. Past library items and unmeasured cuts
// must not be rejected on a later poll or on the basis of a rounded player value.
export function shortStandardCut(order: Record<string, unknown> | null | undefined, seconds: unknown): boolean {
  return order?.standard_timing_v1 === true && reviewDuration(order.duration, seconds) === 'short'
}

export function reviewTimeline(source: Source, requested: unknown) {
  const end = source.duration
  const duration = reviewDuration(requested, end)
  if (duration === 'unknown' || !finite(end) || !Array.isArray(source.elements)) return null
  const items: Element[] = source.elements.filter(e => e && typeof e === 'object')
  const layer = items.filter(e => e.track === 2)
  const clips = layer.filter(interval).sort((a,b) => a.time - b.time)
  const measurable = clips.length > 0 && clips.length === layer.length &&
    clips.every(e => (e.type === 'video' || e.type === 'image') && typeof e.source === 'string' && e.source.trim())
  let cursor = 0
  let longestGap = 0
  if (measurable) {
    for (const clip of clips) {
      longestGap = Math.max(longestGap, Math.min(end,clip.time) - cursor)
      cursor = Math.max(cursor, clip.time + clip.duration)
    }
    longestGap = Math.max(longestGap, end - cursor)
  }
  let clipped = 0
  let outside = 0
  // Keep captions on their own clock. Never move a word earlier or change the text,
  // title, watermark, music, speech, scene length or requested caption setting.
  for (const item of items) {
    if (item.type !== 'text' || (item.track !== 5 && item.track !== 7) || !interval(item)) continue
    if (item.time >= end) { outside++; continue }
    if (item.time + item.duration > end + 0.001) {
      const remaining = Math.round((end - item.time) * 1000) / 1000
      if (remaining >= 0.1) { item.duration = remaining; clipped++ }
      else outside++
    }
  }
  return { duration, gapMs: measurable ? Math.round(longestGap * 1000) : null, clipped, outside }
}
