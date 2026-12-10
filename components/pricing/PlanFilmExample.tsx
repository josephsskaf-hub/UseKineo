'use client'

import { useState } from 'react'
import { TIER_CREDITS } from '@/lib/checkoutPricing'
import { contaDeFilmes } from '@/lib/contaDeFilmes'
import './planFilmExample.css'

type Tier = 'starter' | 'basic' | 'pro'
const EXAMPLES: Record<Tier, { name: string; asset: string }> = {
  starter: { name: 'The Door on Mars', asset: 'home-card-novo-film_mars_door' },
  basic: { name: 'Diver at a Lost Shipwreck', asset: 'home-card-novo-film_shipwreck' },
  pro: { name: 'Pompeii', asset: 'home-card-novo-film_pompeii' },
}

export function PlanStandardFilmCount({ tier }: { tier: Tier }) {
  const count = contaDeFilmes(TIER_CREDITS[tier]).padrao60
  return <p className="plan-standard-films"><strong>{count}</strong> standard {count === 1 ? 'film' : 'films'} per month · 60 s</p>
}

export default function PlanFilmExample({ tier }: { tier: Tier }) {
  const [playing, setPlaying] = useState(false)
  const { name, asset } = EXAMPLES[tier]
  const poster = `/posters/${asset}.webp`

  return <div className="plan-film-example" onClick={event => event.stopPropagation()}>
    {playing
      ? <video controls autoPlay playsInline aria-label={name} poster={poster} src={`/previews/${asset}.mp4`} />
      : <button type="button" onClick={() => setPlaying(true)} aria-label={`Play example: ${name}`}>
          <img src={poster} alt="" width={320} height={180} loading="lazy" />
          <span aria-hidden="true">▶</span>
        </button>}
    <p>Film example · {name}</p>
  </div>
}
