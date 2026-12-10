// The CEO enables both surfaces together after the visual review.
export const LIBRARY_NEXT_STEPS_0412 = false

export type NextStepKind = 'continue' | 'related' | 'plans'
export type NextStepSurface = 'library' | 'delivery'
export const NEXT_STEP_SHOWN = 'film_next_step_shown'
export const NEXT_STEP_CLICKED = 'film_next_step_clicked'

export function relatedFilmIdea(title: string) {
  return `Tell the story of “${title}” from the point of view of someone who saw it happen. What did they notice that everyone else missed?`
}

export function relatedFilmHref(title: string) {
  const query = new URLSearchParams({ ideia: relatedFilmIdea(title), intent_campaign: 'related_film' })
  return '/create/film?' + query
}
