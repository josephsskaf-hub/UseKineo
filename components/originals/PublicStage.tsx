'use client'

import { useUiCopy } from '@/components/InterfaceLanguage'

import { useState } from 'react'
import { useAccountActor } from '@/components/AccountActorContext'
import { cenaZero } from '@/lib/home/homeZeroCenas'
import { useTextoZero } from '@/lib/home/homeZeroTexto'
import { lumiStory, ottoStory, shipStory, ticoStory, tillyStory, viewerIdea, type Story } from '@/lib/originals/story'
import { Choices, Icon, RoomLayout } from './Screening'
import { guestDraft } from './guestDraft'

// Only Kineo's own stories, in the order of the tabs. A visitor makes an individual choice, never a
// pretend public vote. The URL contains only the title key and path number.
// The first four open on a scene of the home. Tico is the only episode to watch.
type Feature = { tab:string; title:string; story:Story; ask?:string; scene?:string; src?:string; poster?:string }
const features: Record<'cartoon'|'otto'|'tilly'|'film'|'tico',Feature> = {
  cartoon: { tab:'Lumi', title:'Lumi & the Paper Bird', scene:'raposinha', story:lumiStory },
  otto: { tab:'Otto', title:'Otto & the Last Leaf', scene:'robo', story:ottoStory, ask:'Who helps Otto?' },
  tilly: { tab:'Tilly', title:'Tilly & the Giant', scene:'menina', story:tillyStory, ask:'Who comes next?' },
  film: { tab:'Film', title:'The Empty Ship', scene:'capitao', story:shipStory },
  tico: { tab:'Tico', title:'Tico', src:'/previews/galeria/tico-originals.mp4', poster:'/home-zero/ideias/tico.webp', story:ticoStory },
}
const tabs = Object.keys(features) as (keyof typeof features)[]

// On a very narrow phone the tabs scroll sideways. Start with the open one in view.
function showOpenTab(bar:HTMLElement|null) {
  const tab = bar?.querySelector<HTMLElement>('[aria-current]')
  if (bar && tab) bar.scrollLeft = tab.offsetLeft+(tab.offsetWidth-bar.clientWidth)/2
}

// The last word carries the accent, whatever the language.
function Question({text}:{text:string}) {
  const accent = text.lastIndexOf(' ')
  return <h1>{text.slice(0,accent)} <em>{text.slice(accent+1)}</em></h1>
}

export function PublicStage({kind,initial}:{kind:keyof typeof features; initial:number}) {
  const t = useUiCopy()
  const sceneCopy = useTextoZero()
  const [choice,choose] = useState(initial)
  const [manual,setManual] = useState(false)
  const [copied,setCopied] = useState<'done'|'manual'|''>('')
  const actor = useAccountActor()
  const {title,story,ask,scene,src,poster} = features[kind]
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

  return <RoomLayout story={story} title={t(title)} src={src} poster={poster} scene={scene} line={sceneCopy(cenaZero(scene)?.frase ?? '')}
    nav={<nav ref={showOpenTab} className="ko-switch" aria-label="Originals">
      {tabs.map(key=><a key={key} href={'/originals?story='+key} aria-current={kind===key?'page':undefined}>{features[key].tab}</a>)}
    </nav>}>
    <p className="ko-kicker"><Icon name="spark"/> {t('Your turn to direct')}</p>
    {kind==='tico'
      ? <h1>{t('Who saves')} <em>Tico?</em></h1>
      : ask ? <Question text={t(ask)}/> : <h1>{t('What happens')} <em>{t('next?')}</em></h1>}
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
