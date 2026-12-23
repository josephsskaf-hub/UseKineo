'use client'

import { useRef, useState } from 'react'
import { useUiCopy } from '@/components/InterfaceLanguage'
import type { KidsCharacter } from '@/lib/kidsCartoon/kidsCartoon'
import { CARTOON_IDEA_MAX_CHARS } from '@/lib/create/tabs'
import styles from './StoryGuests.module.css'

const bulldogs = ['amora','preta','guilhermina']

// Suggestions edit only the visible idea. No implicit relationship, generation or change of lead.
export default function StoryGuests({ lead, cast, idea, language, busy, onChange }: {
  lead: KidsCharacter; cast: readonly KidsCharacter[]; idea: string; language: string
  busy: boolean; onChange: (text: string) => void
}) {
  const t = useUiCopy()
  const galeria = useRef<HTMLDialogElement>(null)
  const [aberta, setAberta] = useState(false)
  const [last, setLast] = useState<{ before: string; after: string }>()
  const dogs = bulldogs.includes(lead.id)
  const choices = cast.filter(c => c.id !== lead.id && (dogs ? bulldogs.includes(c.id) : c.id !== 'cora'))
  const lang = language === 'pt' || language === 'es' ? language : 'en'
  const names = new Set(idea.match(/[\p{L}\p{M}]+/gu) ?? [])
  const undo = last && last.after === idea
  const group = dogs ? choices : choices.slice(0,3)
  const make = (guests: readonly KidsCharacter[]) => {
    const added = guests.filter(c => !names.has(c.name)).map(c => c.name)
    if (!added.length) return ''
    if (!idea.trim() && dogs) return {
      pt: 'Amora, na cadeirinha rosa, acha um apito. Preta ouve um assobio. Guilhermina segue o som até o portão e as três encontram um amigo.',
      es: 'Amora, en su silla de ruedas rosa, encuentra un silbato. Preta oye un silbido. Guilhermina sigue el sonido y las tres encuentran a un amigo.',
      en: 'Amora finds a whistle from her pink wheelchair. Preta hears a whistle in reply. Guilhermina follows the sound to the gate and all three find a friend.',
    }[lang]
    const together = [lead.name,...added].join(' & ')
    const line = {pt:'Uma aventura com ',es:'Una aventura con ',en:'An adventure with '}[lang] + together + '.'
    return idea.trim() ? idea + '\n' + line : line
  }
  const together = make(group)
  const apply = (text: string) => {
    if (!text || busy || text.length > CARTOON_IDEA_MAX_CHARS) return
    setLast({before:idea,after:text})
    onChange(text)
  }
  const portraits = (people: readonly KidsCharacter[]) => <span className={styles.faces}>
    {people.map(c => <img key={c.id} src={c.portrait} width={28} height={28} alt="" />)}
  </span>
  if (dogs && group.length !== 2) return null
  return <div className={styles.row}>
    {dogs ? <button type="button" disabled={busy || !together || together.length > CARTOON_IDEA_MAX_CHARS}
      data-story-trio="" onClick={() => apply(together)}>
      {portraits([lead,...group])} {t(together ? 'Bring all three together' : 'All three in the story')}
    </button> : <>
      <button type="button" disabled={busy} aria-haspopup="dialog" data-story-guest="" onClick={() => { setAberta(true); galeria.current?.showModal() }}>{portraits(group)} {t('Add a guest character')} ＋</button>
      <dialog ref={galeria} className="toon-gallery" aria-label={t('Add a guest character')} onClose={() => setAberta(false)}
        onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close() }}>
        <header><h2>{t('Add a guest character')}</h2><button type="button" aria-label={t('Close')} onClick={() => galeria.current?.close()}>×</button></header>
        {aberta && <div className="toon-grid-scroll"><div className={'toon-grid ' + styles.guests}>{choices.map(c => {
          const text = make([c])
          return <button key={c.id} type="button" data-guest-choice={c.id} disabled={busy || !text || text.length > CARTOON_IDEA_MAX_CHARS}
            onClick={() => { apply(text); galeria.current?.close() }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={c.portrait} width={136} height={136} alt="" loading="lazy" /><strong>{c.name}</strong>
          </button>
        })}</div></div>}
      </dialog>
    </>}
    {undo && <button type="button" disabled={busy} onClick={() => { onChange(last.before); setLast(undefined) }}>{t('Undo')}</button>}
  </div>
}
