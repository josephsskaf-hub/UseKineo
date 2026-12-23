'use client'

import { useNaLingua } from '@/components/NaLingua'
import { useUiCopy } from '@/components/InterfaceLanguage'

import { useRef, useState } from 'react'
import type { KidsCharacter, KidsCharacterId } from '@/lib/kidsCartoon/kidsCartoon'
import { CARTOON_WORLDS, PORTRAIT_STORIES, type CartoonWorld, type PortraitStory } from '@/lib/create/cartoonWorld'
import './cartoon-paths.css'
import OwnCharacter from './OwnCharacter'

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
  /** O retrato grande, para quem tem um. */
  foto?: (character: KidsCharacterId) => string | undefined
}

export function CartoonCast({ cast, selected, busy, choose, foto }: CastProps) {
  const t = useUiCopy(), naLingua = useNaLingua()
  const dialog = useRef<HTMLDialogElement>(null)
  const [opened, setOpened] = useState(false)
  const featured = CARTOON_WORLDS.map(w => cast.find(c => c.id === w.id)).filter((c): c is KidsCharacter => !!c)
  const lead = cast.find(c => c.id === selected)
  // Keep the selected character visible even after leaving the gallery.
  if (lead && !featured.includes(lead)) featured[featured.length-1] = lead
  const newcomers = PORTRAIT_STORIES.map(w => cast.find(c => c.id === w.id)).filter((c): c is KidsCharacter => !!c)
  const others = cast.filter(c => !newcomers.includes(c))
  const tile = (actor: KidsCharacter) => <button key={actor.id} type="button" aria-pressed={actor.id === selected}
    disabled={busy} onClick={()=>{dialog.current?.close();choose(actor.id)}} data-cast-choice={actor.id}>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img alt="" loading="lazy" src={foto?.(actor.id) ?? actor.portrait} width={136} height={136}/>
    <strong>{actor.name}</strong>
  </button>
  return naLingua(<>
    <div className="toon-cast" role="group" aria-label="Choose the lead character">
      {featured.map(actor => <button key={actor.id} type="button" aria-pressed={actor.id === selected} disabled={busy}
        data-cartoon-actor={actor.id} onClick={() => choose(actor.id)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img alt="" width="44" height="44" src={foto?.(actor.id) ?? actor.portrait} />
        {actor.name}
      </button>)}
      <button type="button" className="toon-more" aria-haspopup="dialog" disabled={busy}
        aria-label={'All '+cast.length+' characters'} onClick={()=>{setOpened(true); dialog.current?.showModal()}}>
        <span aria-hidden="true"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
          {[3,14].flatMap(x=>[3,14].map(y=><rect key={x+'-'+y} x={x} y={y} width="7" height="7" rx="2"/>))}
        </svg></span>{t('All')} {cast.length}
      </button>
    </div>
    <dialog ref={dialog} className="toon-gallery" aria-label="Choose your character"
      onClose={()=>setOpened(false)} onClick={e=>{if(e.target===e.currentTarget)e.currentTarget.close()}}>
      <header><h2>{t('Choose your character')}</h2><button type="button" aria-label="Close characters" onClick={()=>dialog.current?.close()}>×</button></header>
      {opened && <div className="toon-grid-scroll">
        <OwnCharacter busy={busy}/>
        <h3>{t('New arrivals')}</h3>
        <div className="toon-grid">{newcomers.map(tile)}</div>
        <h3>{t('More characters')}</h3>
        <div className="toon-grid">{others.map(tile)}</div>
      </div>}
    </dialog>
  </>)
}

export function CartoonPaths({ world, cast, idea, busy, choose, revert }: {
  world: CartoonWorld | PortraitStory
  cast: readonly KidsCharacter[]
  idea: string
  busy: boolean
  choose: (idea: string) => void
  revert?: () => void
}) {
  const t = useUiCopy(), naLingua = useNaLingua()
  const active = world.paths.find(path => path.idea === idea)
  return naLingua(<div className="toon-paths">
    <div className="toon-path-heading">
      <span>{t('Choose what happens next')}</span>
      {revert && <button type="button" disabled={busy} data-cartoon-revert="" onClick={revert}>{t('Restore my idea')}</button>}
    </div>
    <div className="toon-path-options" role="group" aria-label="Story ideas">
      {world.paths.map((path, i) => {
        const friend = path.friend && cast.find(c => c.id === path.friend)
        return <button key={path.label} type="button" data-cartoon-path={i + 1} aria-pressed={path === active}
          onClick={() => choose(path.idea)} disabled={busy}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {friend && <img alt="" width="23" height="23" src={friend.portrait} data-cartoon-friend={friend.id} />}
          <span>{path.label}<small>{'example' in world ? teasers[world.id][i] : path.teaser}</small></span>
        </button>
      })}
    </div>
    {active?.friend && <p className="toon-path-note">The friend is part of the idea. Their look may vary.</p>}
  </div>)
}
