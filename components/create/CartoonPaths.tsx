'use client'

import type { KidsCharacter, KidsCharacterId } from '@/lib/kidsCartoon/kidsCartoon'
import { CARTOON_WORLDS, type CartoonWorld } from '@/lib/create/cartoonWorld'
import './cartoon-paths.css'

const teasers = {
  lumi: ['One light goes out', 'A library in an oak', 'A moon made of smoke'],
  fynn: ['A candle to light', 'A cloud needs ears', 'A song in the sky'],
  tico: ['A shadow show', 'Sail on an umbrella', 'One scarf for two'],
  pipa: ['A sleepy stowaway', 'A flower in a hat', 'Stars in the trees'],
  nori: ['A squeak becomes a song', 'A trail in the snow', 'A tiny snowstorm'],
} as const

type CastProps = {
  cast: readonly KidsCharacter[]
  selected: KidsCharacterId
  busy: boolean
  choose: (character: KidsCharacterId) => void
}

export function CartoonCast({ cast, selected, busy, choose }: CastProps) {
  return <div className="toon-cast" role="group" aria-label="Choose the lead character">
    {CARTOON_WORLDS.map(world => {
      const actor = cast.find(c => c.id === world.id)
      if (!actor) return null
      return <button key={actor.id} type="button" aria-pressed={actor.id === selected} disabled={busy}
        data-cartoon-actor={actor.id} onClick={() => choose(actor.id)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img alt="" width="44" height="44" src={actor.portrait} />
        {actor.name}
      </button>
    })}
  </div>
}

export function CartoonPaths({ world, cast, idea, busy, choose, revert }: {
  world: CartoonWorld
  cast: readonly KidsCharacter[]
  idea: string
  busy: boolean
  choose: (idea: string) => void
  revert?: () => void
}) {
  const active = world.paths.find(path => path.idea === idea)
  return <div className="toon-paths">
    <div className="toon-path-heading">
      <span>Choose what happens next</span>
      {revert && <button type="button" disabled={busy} data-cartoon-revert="" onClick={revert}>Restore my idea</button>}
    </div>
    <div className="toon-path-options" role="group" aria-label="Story ideas">
      {world.paths.map((path, i) => {
        const friend = path.friend && cast.find(c => c.id === path.friend)
        return <button key={path.label} type="button" data-cartoon-path={i + 1} aria-pressed={path === active}
          onClick={() => choose(path.idea)} disabled={busy}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {friend && <img alt="" width="23" height="23" src={friend.portrait} data-cartoon-friend={friend.id} />}
          <span>{path.label}<small>{teasers[world.id][i]}</small></span>
        </button>
      })}
    </div>
    {active?.friend && <p className="toon-path-note">The friend is part of the idea. Their look may vary.</p>}
  </div>
}
