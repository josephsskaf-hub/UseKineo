'use client'

import { useRef, useState, type ReactNode } from 'react'
import type { Story } from '@/lib/originals/story'
import { tally } from '@/lib/originals/story'
import ChapterPrint from './ChapterPrint'
import './originals.css'

const paths = {
  lock:'M6 10h12a2 2 0 0 1 2 2v8H4v-8a2 2 0 0 1 2-2ZM8 10V7a4 4 0 1 1 8 0v3m-4 4v2',
  close:'M5 5l14 14M19 5 5 19',
  check:'m5 12 5 5L20 7',
  arrow:'M4 12h16m-6-6 6 6-6 6',
  back:'M4 12h16M10 6l-6 6 6 6',
  share:'M12 16V3m-5 5 5-5 5 5M5 12H3v9h18v-9h-2',
  people:'M13 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM2 20a7 6 0 0 1 14 0M16 4q6 4 0 8m2 3q4 1 4 5',
  copy:'M9 8h11v13H9zM5 16H3V3h11v2',
  poll:'M5 19v-7m7 7V4m7 15V9',
  edit:'M4 16 16 4l4 4L8 20H4ZM13 7l4 4',
  spark:'m10 4 2.6 6.4L19 13l-6.4 2.6L10 22l-2.6-6.4L1 13l6.4-2.6ZM19 2v6m-3-3h6',
}
export function Icon({name}:{name:keyof typeof paths}) {
  return <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]}/></svg>
}

export function Header({onClose}:{onClose?:()=>void}) {
  return <header className="ko-header">
    <div className="ko-logo">
      <svg aria-hidden="true" width="23" height="31" viewBox="0 0 23 31"><path fill="currentColor" d="M9 1h6L8 14h14L10 30h-2l6-12H1Z"/></svg>
      Kineo<span>Originals</span>
    </div>
    {onClose ? <button type="button" className="ko-round" aria-label="Close Originals" onClick={onClose}><Icon name="close"/></button> :
      <span className="ko-lock"><Icon name="lock"/> Unlisted</span>}
  </header>
}

function Cinema({src,poster,kind,title}:{src:string;poster?:string;kind:Story['kind'];title:string}) {
  const player = useRef<HTMLVideoElement>(null)
  const [watch,setWatch] = useState(false)
  const [failed,setFailed] = useState(false)
  const [length,setLength] = useState('')
  const [portrait,setPortrait] = useState(kind==='cartoon')
  function play() {
    if (!player.current) return
    setWatch(true)
    player.current.play().catch(()=>{ if (player.current?.error) setFailed(true) })
  }
  return <section className="ko-screen" data-playing={watch} data-tall={portrait} aria-label="Episode">
    <video ref={player} src={src+'#t=0.15'} playsInline preload="metadata" controls={watch}
      poster={poster} onPlay={()=>setWatch(true)} onEnded={event=>{ setWatch(false); event.currentTarget.currentTime=0.15 }}
      onLoadedMetadata={e=>{
        const v=e.currentTarget, s=Math.round(v.duration)
        setPortrait(v.videoHeight>v.videoWidth)
        if (s>0 && Number.isFinite(s)) setLength(Math.floor(s/60)+':'+String(s%60).padStart(2,'0'))
      }} onError={()=>{setFailed(true);setWatch(false)}}/>
    {!watch && <>
      <div className="ko-scrim"/>
      <div className="ko-format"><i/>{kind}</div>
      <div className="ko-caption">
        <h2 dir="auto" data-long={title.length>28}>{title || 'Untitled'}</h2>
        {failed ? <p role="alert">This video is unavailable.</p> :
          <button type="button" className="ko-play" onClick={play} aria-label="Play episode">
            <svg width="15" height="16" viewBox="0 0 15 16" aria-hidden="true"><path d="M2 1 14 8 2 15Z" fill="currentColor"/></svg>
            <span className="ko-play-label">Play</span>{length && <span>{length}</span>}
          </button>}
      </div>
    </>}
  </section>
}

export function RoomLayout({story,title,src,poster,onClose,children}:{
  story:Story; title:string; src:string; poster?:string; onClose?:()=>void; children:ReactNode
}) {
  return <div className="ko-room" data-kind={story.kind} data-host={!!onClose}>
    <Header onClose={onClose}/>
    <div className="ko-layout">
      <Cinema src={src} poster={poster} kind={story.kind} title={title}/>
      <section className="ko-panel">{children}</section>
    </div>
  </div>
}

export function Choices({story,counts,selected,choose}:{
  story:Story; counts?:number[]; selected:number; choose?:(n:number)=>void
}) {
  const {percent,total} = tally(counts ?? [])
  return <div className="ko-choices" role="group" aria-label={counts ? 'Voting results' : 'Story choices'}>
    {story.paths.map((p,i)=>{
      const active = selected===i
      const Tag = choose ? 'button' : 'div'
      return <Tag key={p.title} className="ko-option" data-active={active} data-result={!!counts}
        {...(choose ? {type:'button' as const,'aria-pressed':active,onClick:()=>choose(i)} : {})}>
        <ChapterPrint title={p.title} index={i}/>
        <span className="ko-idea">
          <span className="ko-path"><strong>{p.title}</strong>{counts && <b>{percent[i]}%</b>}</span>
          {counts ? <>
            <span className="ko-meter"><i style={{width:percent[i]+'%'}}/></span>
            <span className="ko-amount">{counts[i]} {counts[i]===1?'vote':'votes'}{!choose && active && ' · Your vote'}{choose && active && total>0 && ' · Selected'}</span>
          </> : <span>{p.hint}</span>}
        </span>
        {choose && <span className="ko-radio">{active && <Icon name="check"/>}</span>}
      </Tag>
    })}
  </div>
}
