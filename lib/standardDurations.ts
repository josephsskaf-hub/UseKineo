// Durations offered for new Standard narrator films and episodes.
// Legacy 90 s, dialogue and Kling have separate eligibility rules.
export const STANDARD_DURATIONS = [15, 30, 35, 45, 60] as const
export type StandardDuration = (typeof STANDARD_DURATIONS)[number]

export function isStandardDuration(seconds: unknown): seconds is StandardDuration {
  return typeof seconds === 'number' && (STANDARD_DURATIONS as readonly number[]).includes(seconds)
}

export function isMultiBlockDuration(seconds: unknown): seconds is Exclude<StandardDuration, 15> {
  return isStandardDuration(seconds) && seconds !== 15
}

export function episodeDurations(engine: unknown): readonly number[] {
  if (engine === 'seedance') return STANDARD_DURATIONS
  if (engine === 'hollywood') return [15, 30, 60]
  return []
}
