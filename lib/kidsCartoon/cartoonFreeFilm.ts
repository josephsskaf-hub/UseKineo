/** The free film lives in Film, not in Cartoon. Carry the idea and the drawn look there instead of opening an empty box. */
export function cartoonFreeFilmHref(idea: string): string {
  const query = new URLSearchParams({ look: 'animated3d' })
  const text = idea.trim()
  if (text) query.set('prompt', text)
  return '/create/film?' + query
}
