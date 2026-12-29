export const GUEST_FILM_DRAFT_KEY_PREFIX = 'kineo:guest-film:'

export const validFilmDraftId = (value: unknown): value is string =>
  typeof value === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value)

export const HOME_FILM_CALLBACK_COOKIE = 'kineo-film-draft-confirmed'
export function homeFilmDraftFromPath(path: string): string | undefined {
  if (!path.startsWith('/create/film?')) return
  const query = new URLSearchParams(path.slice('/create/film?'.length))
  const id = query.get('draft')
  const flags = [...query.getAll('resume'), ...query.getAll('volta')]
  if (flags.length === 1 && flags[0] === '1' && query.getAll('draft').length === 1 && validFilmDraftId(id)) return id
}

