'use client'

import { useEffect, useState } from 'react'
import { useSiteNovoActive } from '@/lib/siteNovoContext'
import { readEpisodeChoice, type EpisodeChoice } from '@/lib/offers/continuationEpisodeChoice'
import { comPrimeiroQuadro } from '@/lib/videoPrimeiroQuadro'

export function useEpisodeHandoff(actor: string | null | undefined, parent: string | null, arrival: string | null) {
  const siteNovoActive = useSiteNovoActive()
  const [choice, setChoice] = useState<EpisodeChoice | null>(null)
  useEffect(() => {
    if (siteNovoActive) setChoice(actor && parent && arrival ? readEpisodeChoice(actor, parent, arrival, siteNovoActive) : null)
  }, [siteNovoActive, actor, parent, arrival])
  return siteNovoActive && choice && choice.film.owner === actor && choice.film.id === parent && choice.editorText.trim() === arrival?.trim() ? choice : null
}

export function EpisodeHandoff({ choice }: { choice: EpisodeChoice }) {
  return <section className="episode-parent" aria-label="From the previous film">
    <video src={comPrimeiroQuadro(choice.film.video)} poster={choice.film.poster ?? undefined} controls playsInline preload={choice.film.poster ? "none" : "metadata"} aria-label={choice.film.title} />
    <div><p className="edition-kicker">Your next episode · Draft</p><h2>{choice.episode.title}</h2>
      <p>From {choice.film.title}</p></div>
  </section>
}
