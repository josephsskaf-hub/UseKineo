import { clipeNovoPoster, clipeNovoVideo } from '@/lib/clipesNos2Lugares'
import { watchExample, WATCH_FEATURED_FILMS } from '@/lib/home/watchEntry'
import { watchPreviewSrc } from '@/lib/home/watchMedia'
import type { FilmReference } from './filmReference'

/** Resolução no servidor. Os links avulsos não fazem parte dos catálogos. */
export function exampleFilm(id: unknown, starter: string): FilmReference | undefined {
  if (typeof id !== 'string') return
  if (id === 'baleia-que-salta' || id === 'jardim-na-lua') {
    const title = id === 'baleia-que-salta' ? 'How does a whale jump?' : 'A tiny astronaut who finds a garden on the moon'
    const base = '/previews/filmes-no-link/' + id
    return { id, title, fromExample: true, originalPrompt: true, poster: base + '.jpg', src: base + '-trecho.mp4', full: base + '.mp4' }
  }
  if (!starter) return
  const clip = watchExample(id, 'film')
  if (clip) return { id, title: starter, fromExample: true, originalPrompt: false, poster: clipeNovoPoster(clip), src: clipeNovoVideo(clip) }
  const film = WATCH_FEATURED_FILMS.find(item => 'home-' + item.id === id)
  if (film?.posterUrl && film.previewUrl) {
    return { id, title: starter, fromExample: true, originalPrompt: false, poster: film.posterUrl, src: watchPreviewSrc(film.previewUrl) }
  }
}
