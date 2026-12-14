// New video submissions only. Never use this predicate to filter stored results.
export function retiredVideoModel(raw: unknown): boolean {
  if (typeof raw !== 'string') return false
  const key = raw.trim().toLowerCase()
  return /(?:^|[/_.-])(?:minimax|hailuo)/.test(key) ||
    /^(?:cinematic[_-])?h3(?:max|turbo|[_./-]|$)/.test(key)
}

export const unavailableFilm = {
  error: 'No compatible Gemini or Kling engine for this request. Try Standard in 9:16 with narration. No credits charged.',
  reason: 'film_engine_unavailable',
  retryable: false, charged: false, refunded: false,
} as const

export function standardFilmSupported(input: {
  seconds: number
  aspect: string
  shortEligible: boolean
  multiEligible: boolean
  star: boolean
}) {
  if (input.star || !['9:16', '16:9'].includes(input.aspect)) return false
  if (input.seconds === 15) return input.shortEligible
  return input.multiEligible && Number.isInteger(input.seconds) && input.seconds > 15 && input.seconds <= 60
}
