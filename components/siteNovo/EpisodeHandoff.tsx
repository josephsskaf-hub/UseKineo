'use client'

import { useEffect, useState } from 'react'
import { SITE_NOVO_SALVIA_0712 } from '@/lib/siteNovoSalvia0712'
import { readEpisodeChoice, type EpisodeChoice } from '@/lib/offers/continuationEpisodeChoice'

export function useEpisodeHandoff(actor: string | null | undefined, parent: string | null, arrival: string | null) {
  const [choice, setChoice] = useState<EpisodeChoice | null>(null)
  useEffect(() => {
    if (SITE_NOVO_SALVIA_0712) setChoice(actor && parent && arrival ? readEpisodeChoice(actor, parent, arrival) : null)
  }, [actor, parent, arrival])
  return SITE_NOVO_SALVIA_0712 && choice && choice.film.owner === actor && choice.film.id === parent && choice.editorText.trim() === arrival?.trim() ? choice : null
}

export function EpisodeHandoff({ choice }: { choice: EpisodeChoice }) {
  return <section className="episode-parent" aria-label="From the previous film">
    <video src={choice.film.video} poster={choice.film.poster ?? undefined} controls playsInline preload={choice.film.poster ? "none" : "metadata"} aria-label={choice.film.title} />
    <div><p className="edition-kicker">Your next episode · Draft</p><h2>{choice.episode.title}</h2>
      <p>From {choice.film.title}</p></div>
  </section>
}
