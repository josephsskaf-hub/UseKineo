export const kinds = ['sexual', 'minor', 'violence', 'hate', 'person', 'copyright', 'other'] as const
export type ReportKind = typeof kinds[number]
export const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i

export function parseReport(body: unknown) {
  if (!body || typeof body !== 'object') return null
  const { kind, film_id, details = '', from, app_version = null } = body as Record<string, unknown>
  if (!kinds.some(k => k === kind) || (from !== 'site' && from !== 'app')
    || (film_id !== null && (typeof film_id !== 'string' || !uuid.test(film_id)))
    || typeof details !== 'string' || details.includes('\0') || Array.from(details).length > 1000
    || (app_version !== null && (typeof app_version !== 'string' || app_version.length > 80 || /[\x00-\x1f]/.test(app_version)))) return null
  return { kind: kind as ReportKind, film_id: film_id?.toLowerCase() ?? null, details: details.trim(), from, app_version }
}
