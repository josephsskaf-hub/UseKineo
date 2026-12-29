/** The email has only the film id; its script is read from the owner's saved film on the server. */
export function filmCompleteCheckoutHref(videoId: string, surface: 'film_ready' | 'email'): string {
  return `/api/film-complete/checkout?${new URLSearchParams({ v: videoId, surface }).toString()}`
}

