export function awaitingVideoRow(completedAt: unknown, now = Date.now()) {
  const age = now - Date.parse(typeof completedAt === 'string' ? completedAt : '')
  return age >= 0 && age <= 120_000
}

export function recentFilm(timestamp: string) {
  const age = Date.now() - Date.parse(timestamp)
  return age >= 0 && age < 30 * 60_000
}
