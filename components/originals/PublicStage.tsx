'use client'

import { useUiCopy } from '@/components/InterfaceLanguage'

import { useState } from 'react'
import { useAccountActor } from '@/components/AccountActorContext'
import { cartoonMemory } from '@/lib/kidsCartoon/cartoonSequel'
import { cartoonStory, filmStory, ticoStory, viewerIdea } from '@/lib/originals/story'
import { Choices, Icon, RoomLayout } from './Screening'
import { guestDraft } from './guestDraft'

// Only Kineo's own previews. A visitor makes an individual choice, never a
// pretend public vote. The URL contains only the title key and path number.
const lumi = cartoonMemory({character:'lumi', script:'Lumi crossed the woods. The lantern glowed in her paws.', duration:35, language:'en', captions:true})
if (!lumi) throw new Error('Missing Originals story')
const features = {
  tico: {
    title:'Tico', media:'galeria/tico-originals', story:ticoStory,
  },
  cartoon: {
    title:'Lumi & the Lantern', media:'galeria/raposa-lanterna',
    story:cartoonStory(lumi),
  },
  film: {
    title:'The Empty Ship', media:'site-novo-0812/navio-tempestade-ff52f3d4',
    story:filmStory('The Empty Ship'),
  },
}

export function PublicStage({kind,initial}:{kind:keyof typeof features; initial:number}) {
  const t = useUiCopy()
  const [choice,choose] = useState(initial)
  const [manual,setManual] = useState(false)
  const [copied,setCopied] = useState<'done'|'manual'|''>('')
  const actor = useAccountActor()
  const {title,media,story} = features[kind]
  const poster = kind==='tico' ? 'galeria/boneco-de-neve' : media
  const link = '/originals?story='+kind+(choice<0?'':'&path='+(choice+1))

  function create() {
    if (choice<0 || (story.kind==='cartoon' && actor===undefined)) return
    try { window.location.assign(guestDraft(story,choice,actor)) }
    catch { setManual(true) }
  }

  async function copy() {
    try { await navigator.clipboard.writeText(location.origin+link); setCopied('done') }
    catch { setCopied('manual') }
  }

  return <RoomLayout story={story} title={title} src={'/previews/'+media+'.mp4'} poster={'/posters/'+poster+'.webp'}
    nav={<nav className="ko-switch" aria-label="Originals">
      <a href="/originals?story=tico" aria-current={kind==='tico'?'page':undefined}>Tico</a>
      <a href="/originals?story=cartoon" aria-current={kind==='cartoon'?'page':undefined}>Lumi</a>
      <a href="/originals?story=film" aria-current={kind==='film'?'page':undefined}>Film</a>
    </nav>}>
    <p className="ko-kicker"><Icon name="spark"/> {t('Your turn to direct')}</p>
    {kind==='tico'
      ? <h1>{t('Who saves')} <em>Tico?</em></h1>
      : <h1>{t('What happens')} <em>{t('next?')}</em></h1>}
    <Choices story={story} selected={choice} choose={i=>{choose(i);setCopied('');setManual(false)}}/>
    <button type="button" className="ko-main" disabled={choice<0 || (story.kind==='cartoon' && actor===undefined)} onClick={create}>
      {t(choice<0?'Choose a scene':kind==='film'?'Make my own film':kind==='tico'?'Edit the next episode':'Make my own cartoon')} <Icon name="arrow"/>
    </button>
    <div className="ko-under"><span>{t('Edit before generating')}</span>
      <button type="button" onClick={copy}><Icon name={copied==='done'?'check':'copy'}/>{t(copied==='done'?'Link copied':'Copy link')}</button>
    </div>
    {copied==='manual' && <input aria-label="Copy story link" className="ko-copy" value={location.origin+link} readOnly onFocus={e=>e.currentTarget.select()}/>}
    {manual && choice>=0 && <>
      <p role="alert" className="ko-error">Couldn’t save this draft. Copy your idea, then <a href={'/create/'+story.kind}>open the editor</a>.</p>
      <textarea aria-label="Your story idea" className="ko-copy" rows={4} value={viewerIdea(story,choice)} readOnly onFocus={e=>e.currentTarget.select()}/>
    </>}
  </RoomLayout>
}
