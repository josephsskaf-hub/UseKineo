// The final cut can take several minutes to reach the Library. Until half an hour has passed, a missing row
// means the film is still being finished, never that it was removed.
// Two servers never share the exact same clock: a film stamped a moment ahead is new, not old.
const CLOCK_SKEW_MS = 60_000

export function awaitingVideoRow(completedAt: unknown, now = Date.now()) {
  const age = now - Date.parse(typeof completedAt === 'string' ? completedAt : '')
  return age >= -CLOCK_SKEW_MS && age <= 1_800_000
}

export function recentFilm(timestamp: string) {
  const age = Date.now() - Date.parse(timestamp)
  return age >= -CLOCK_SKEW_MS && age < 30 * 60_000
}
