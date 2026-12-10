'use client'
import { useEffect, useRef } from 'react'
import { trackEvent } from '@/lib/analytics'
import { abrirProximoEpisodio, proximoEpisodioOcupado, ROTULO_ESPERANDO, useProximoEpisodioEmVoo } from '@/lib/proximoEpisodioCliente'
import { duracaoDoStudio, linkDoProximoEpisodio, motorDoStudio } from '@/lib/proximoEpisodioLink'
import { NEXT_STEP_CLICKED, NEXT_STEP_SHOWN, relatedFilmHref, type NextStepKind, type NextStepSurface } from '@/lib/growth/filmNextSteps'
import './filmNextSteps.css'
import type { CompletedParent } from '@/lib/offers/continuationEpisodeChoice'

type Props = { videoId: string; title: string; surface: NextStepSurface; engine?: string | null; duration?: number | null
  language?: string; episode?: { title: string; script: string } | null; useFast?: boolean; completedParent?: CompletedParent | null
  showContinue?: boolean; showPlans?: boolean }

export default function FilmNextSteps({videoId, title, surface, engine, duration, language, episode, useFast, completedParent,
  showContinue = true, showPlans = false}: Props) {
  const root = useRef<HTMLDivElement>(null)
  const seen = useRef(new Set<string>())
  const busy = useProximoEpisodioEmVoo()
  useEffect(() => {
    if (!root.current || typeof IntersectionObserver === 'undefined') return
    const targets = Array.from(root.current.querySelectorAll<HTMLAnchorElement>('a[data-suggestion]'))
    const observer = new IntersectionObserver(entries => {
      if (document.visibilityState !== 'visible') return
      for (const entry of entries) {
        if (!entry.isIntersecting || entry.intersectionRatio < 0.5) continue
        const kind = (entry.target as HTMLElement).dataset.suggestion
        const key = [videoId,surface,kind].join('/')
        if (!seen.current.has(key)) {
          seen.current.add(key)
          void trackEvent(NEXT_STEP_SHOWN, { video_id: videoId, surface, suggestion: kind })
        }
        observer.unobserve(entry.target)
      }
    }, {threshold: 0.5})
    const observe = () => { if (document.visibilityState === 'visible') for (const node of targets) { observer.unobserve(node); observer.observe(node) } }
    observe()
    document.addEventListener('visibilitychange',observe)
    return () => { observer.disconnect(); document.removeEventListener('visibilitychange',observe) }
  }, [videoId,surface,showContinue,showPlans])
  const motor = useFast ? 'fast' : motorDoStudio(engine)
  const next = linkDoProximoEpisodio({ prompt: `Continue the story of “${title}”. What happens next?`, parentVideoId: videoId,
    engine: motor, duration: duracaoDoStudio(motor,duration), language })!
  const click = (suggestion: NextStepKind) => void trackEvent(NEXT_STEP_CLICKED, {video_id: videoId, surface, suggestion})
  return <div className="film-next" ref={root}>
    <h3>What’s next?</h3>
    {showContinue && <a data-suggestion="continue" href={next} aria-disabled={busy ? true : undefined} onClick={event => {
      if (proximoEpisodioOcupado()) { event.preventDefault(); return }
      click('continue')
      if (!useFast) void abrirProximoEpisodio({surface:surface === 'library' ? 'library_card' : 'done_screen_top', videoId, fallbackHref:next,
        engine, durationSeconds:duration, durationIsTarget:surface === 'delivery', language, episodio:episode, completedParent},event)
    }}><span><strong>{busy === videoId ? ROTULO_ESPERANDO : 'Continue this story'}</strong><small>{episode?.title || `What happens after ${title}?`}</small></span><span aria-hidden="true">→</span></a>}
    {showContinue && <a data-suggestion="related" href={relatedFilmHref(title)} onClick={() => click('related')}><span><strong>Try a related idea</strong><small>{title} · A different point of view</small></span><span aria-hidden="true">→</span></a>}
    {showPlans && <a data-suggestion="plans" href="/pricing#plans" onClick={() => click('plans')}><strong>See plans</strong><span aria-hidden="true">→</span></a>}
    {surface === 'delivery' && <a className="film-next-library" href="/library">Open Library →</a>}
  </div>
}
