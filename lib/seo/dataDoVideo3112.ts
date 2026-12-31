export function dataDoVideo(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  const match = /^(\d{4}-\d{2}-\d{2})(?:T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d+)?)?(Z|[+-](?:(?:0\d|1[0-3]):[0-5]\d|14:00))?)?$/.exec(value)
  if (!match) return undefined
  const [, day, zone] = match
  // Rejeita dias que o calendário normalizaria para o mês seguinte.
  const date = new Date(day)
  if (day.startsWith('0000') || !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== day) return undefined
  if (value === day) return day + 'T00:00:00+00:00'
  return zone ? value : value + '+00:00'
}
