'use client'

import { useUiCopy } from '@/components/InterfaceLanguage'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Story } from '@/lib/originals/story'
import { tally, artFile, artwork } from '@/lib/originals/story'
import { useStoryStills } from '@/components/library/useStoryStills'
import FilmeDaCena from '@/components/seo/FilmeDaCena'
import ChapterPrint from './ChapterPrint'
import './originals.css'

const paths = {
  download:'M12 2v13m-5-5 5 5 5-5M4 15v6h16v-6',
  replay:'M4 4v6h6M4 10a9 9 0 1 1 1 8',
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

export function Header({onClose,nav}:{onClose?:()=>void; nav?:ReactNode}) {
  return <header className="ko-header">
    <div className="ko-logo">
      {nav && <a className="ko-home" href="/" aria-label="Kineo home"/>}
      <svg aria-hidden="true" width="23" height="31" viewBox="0 0 23 31"><path fill="currentColor" d="M9 1h6L8 14h14L10 30h-2l6-12H1Z"/></svg>
      Kineo<span>Originals</span>
    </div>
    {nav ?? (onClose ? <button type="button" className="ko-round" aria-label="Close Originals" onClick={onClose}><Icon name="close"/></button> :
      <span className="ko-lock"><Icon name="lock"/> Unlisted</span>)}
  </header>
}


function time(seconds:number) {
  return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
}

// The last word carries the accent. An episode can be named in any language.
function Title({name,dir}:{name:string; dir?:'auto'}) {
  const split=name.length>30 ? -1 : name.lastIndexOf(' ')
  return <h2 dir={dir} data-long={name.length>30}>{split<0?name:<>{name.slice(0,split)} <em>{name.slice(split+1)}</em></>}</h2>
}

// A scene of the home, short and silent. It loops behind the title, so there
// is no episode to watch: one line says what is happening instead.
function Scene({name,kind,title,line}:{name:string; kind:Story['kind']; title:string; line?:string}) {
  return <section className="ko-screen" data-scene={name} aria-label={title}>
    <FilmeDaCena nome={name} primeira deitada/>
    <div className="ko-scrim"/>
    <div className="ko-caption">
      <div className="ko-heading">
        <div className="ko-format"><i/>{kind}</div>
        <Title name={title}/>
      </div>
      <p className="ko-logline">{line}</p>
    </div>
  </section>
}

// Use the actual aspect ratio for viewing. A short muted cover can play once
// without changing the starting position or volume of the full episode.
function Cinema({src,poster,kind,title,watch,change,stillCover}:{
  src:string; poster?:string; kind:Story['kind']; title:string; watch:boolean; change:(value:boolean)=>void; stillCover?:boolean
}) {
  const t=useUiCopy()
  const player=useRef<HTMLVideoElement>(null)
  const ambient=useRef<HTMLCanvasElement>(null)
  const playButton=useRef<HTMLButtonElement>(null)
  const back=useRef<HTMLButtonElement>(null)
  const preview=useRef(false)
  const [failed,setFailed]=useState(false)
  const [length,setLength]=useState('')
  const [portrait,setPortrait]=useState(kind==='cartoon')
  const [viewed,setViewed]=useState(false)
  const [retry,setRetry]=useState(0)

  useEffect(()=>{
    const v=player.current
    if (!v) return
    const m=window.matchMedia('(prefers-reduced-motion: reduce)')
    const data=(navigator as Navigator & {connection?:{saveData?:boolean}}).connection?.saveData
    let started=false
    const stop=()=>{
      if (!preview.current) return
      preview.current=false
      v.pause()
      if (v.readyState>=1) v.currentTime=.1
    }
    const load=()=>{
      if (started) return
      started=true
      const layer=ambient.current
      if (layer) layer.getContext('2d')?.drawImage(v,0,0,layer.width,layer.height)
      if (stillCover || data || document.hidden || m.matches || v.controls || !v.muted) return
      preview.current=true
      void v.play().catch(()=>{preview.current=false})
    }
    const progress=()=>{ if (preview.current && v.currentTime>=Math.min(2.5,v.duration*.55)) stop() }
    const hide=()=>{ if (document.hidden) {stop();v.pause()} }
    const limit=()=>{if (m.matches) stop()}
    if (v.readyState>=2) load()
    v.addEventListener('loadeddata',load)
    v.addEventListener('timeupdate',progress)
    m.addEventListener('change',limit)
    document.addEventListener('visibilitychange',hide)
    return ()=>{
      v.removeEventListener('loadeddata',load)
      v.removeEventListener('timeupdate',progress)
      document.removeEventListener('visibilitychange',hide)
      m.removeEventListener('change',limit)
      preview.current=false
    }
  },[src,retry,stillCover])

  function leave(ended=false) {
    const v=player.current
    if (v) {
      v.pause()
      v.muted=true
      if (v.readyState>=1) v.currentTime=.1
    }
    change(false)
    if (ended) setViewed(true)
    requestAnimationFrame(()=>playButton.current?.focus({preventScroll:true}))
  }
  function play() {
    const v=player.current
    if (!v) return
    preview.current=false
    change(true)
    v.currentTime=0
    v.muted=false
    void v.play().catch((e:Error)=>{
      if (e.name!=='AbortError' && v.error) {setFailed(true);leave()}
    })
    requestAnimationFrame(()=>back.current?.focus({preventScroll:true}))
  }
  const name=title.trim() || 'Untitled'
  return <section className="ko-screen" data-playing={watch} data-tall={portrait}
    role={watch?'dialog':undefined} aria-modal={watch || undefined} aria-label="Episode"
    onKeyDown={e=>{if (watch && e.key==='Escape') {e.preventDefault();e.stopPropagation();leave()}}}>
    <canvas ref={ambient} width={60} height={60} className="ko-ambient" aria-hidden="true"/>
    <video key={retry} ref={player} src={src.split('#')[0]+'#t=0.1'} playsInline preload="metadata" controls={watch}
      muted={!watch} tabIndex={watch?0:-1} poster={poster} aria-label={name}
      onEnded={()=>{if (watch) leave(true);else if (player.current) {preview.current=false;player.current.currentTime=.1}}}
      onLoadedMetadata={e=>{
        const v=e.currentTarget, s=Math.round(v.duration)
        setPortrait(v.videoHeight>v.videoWidth)
        if (s>0 && Number.isFinite(s)) setLength(time(s))
      }} onError={()=>{setFailed(true);if(watch) leave()}}/>
    {watch ? <button ref={back} className="ko-round ko-exit" type="button" aria-label="Back to story" onClick={()=>leave()}><Icon name="close"/></button> :
      <>
        {stillCover && poster && <img className="ko-clean-cover" src={poster} alt="" />}
        <div className="ko-scrim"/>
        <div className="ko-caption">
          <div className="ko-heading">
            <div className="ko-format"><i/>{kind}{length && <><span/> {length}</>}</div>
            <Title name={name} dir="auto"/>
          </div>
          {failed ? <button type="button" className="ko-retry" onClick={()=>{setFailed(false);setRetry(n=>n+1)}}><Icon name="replay"/> Retry video</button> :
            <button ref={playButton} type="button" className="ko-play" onClick={play} aria-label={viewed?'Replay episode':'Play episode'}>
              <span>{viewed?<Icon name="replay"/>:<svg width="21" height="22" viewBox="0 0 21 22" aria-hidden="true"><path d="M4 2q0-2 2-1l14 9q1 1 0 2L6 21q-2 1-2-1Z" fill="currentColor"/></svg>}</span>
              <strong>{t(viewed?'Watch again':'Watch episode')}</strong>
            </button>}
        </div>
      </>}
  </section>
}

export function RoomLayout({story,title,src='',poster,scene,line,onClose,nav,children}:{
  story:Story; title:string; src?:string; poster?:string; scene?:string; line?:string; onClose?:()=>void; nav?:ReactNode; children:ReactNode
}) {
  const [watch,setWatch]=useState(false)
  useEffect(()=>{
    if (!watch) return
    const overflow=document.body.style.overflow
    document.body.style.overflow='hidden'
    return ()=>{document.body.style.overflow=overflow}
  },[watch])
  return <div className="ko-room" data-kind={story.kind} data-hero={story.hero} data-host={!!onClose} data-theatre={watch}>
    {!watch && <Header onClose={onClose} nav={nav}/>}
    <div className="ko-layout">
      {scene ? <Scene name={scene} kind={story.kind} title={title} line={line}/> :
        <Cinema src={src} poster={poster} kind={story.kind} title={title} watch={watch} change={setWatch} stillCover={story.hero==='tico' && !!poster}/>}
      <section className="ko-panel" style={watch?{visibility:'hidden'}:undefined}>{children}</section>
    </div>
  </div>
}

export function Choices({story,counts,selected,choose,source,compact=false}:{
  story:Story; counts?:number[]; selected:number; choose?:(n:number)=>void; source?:string; compact?:boolean
}) {
  const {percent} = tally(counts ?? [])
  const t=useUiCopy()
  const [peek,setPeek]=useState(-1)
  const art=artwork(story)
  const node=useRef<HTMLDivElement>(null)
  const stills=useStoryStills(node,art ? undefined : source)
  const show=peek<0?selected:peek
  return <>
    <div ref={node} className="ko-choices" role="group" aria-label={counts ? 'Voting results' : 'Story choices'} data-compact={compact} data-hero={story.hero}>
      {story.paths.map((p,i)=>{
        const active = selected===i
        const Tag = choose ? 'button' : 'div'
        return <Tag key={p.title} className="ko-option" data-active={active} data-result={!!counts}
          {...(choose ? {type:'button' as const,'aria-pressed':active,onClick:()=>{setPeek(-1);choose(i)},
            onMouseEnter:()=>setPeek(i),onMouseLeave:()=>setPeek(-1),onFocus:()=>setPeek(i),onBlur:()=>setPeek(-1)} : {})}>
          <span className="ko-art" aria-hidden="true">
            {p.art ? <img alt="" src={p.art} /> :
              art ? <span style={{backgroundImage:'url('+artFile+')',backgroundPosition:(i*50)+'% '+(art==='sea'?100:0)+'%'}}/> :
              stills[i] ? <img alt="" src={stills[i]} /> : <ChapterPrint title={p.title} index={i}/>}
          </span>
          <span className="ko-number" aria-hidden="true">{active?<Icon name="check"/>:String.fromCharCode(65+i)}</span>
          <span className="ko-idea">
            <strong>{t(p.title)}</strong>
            {counts ? <>
              <b>{percent[i]}%</b>
              <span className="ko-meter"><i style={{width:percent[i]+'%'}}/></span>
              <span className="ko-amount">{counts[i]} {counts[i]===1?'vote':'votes'}</span>
            </> : <span className="ko-description">{t(p.hint)}</span>}
          </span>
        </Tag>
      })}
    </div>
    {compact && choose && <p className="ko-detail" aria-live="polite">{show>=0 ? story.paths[show].hint : 'Select any path to preview it before sharing.'}</p>}
    {!counts && !compact && <p className="ko-line" aria-live="polite" data-active={show>=0}>
      {t(show>=0 ? story.paths[show].hint : 'Tap a scene to see where it leads.')}
    </p>}
  </>
}
