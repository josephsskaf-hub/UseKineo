'use client'

import { useEffect, useRef, useState } from 'react'
import { useAccountActor } from '@/components/AccountActorContext'
import { saveGuestFilmDraft } from '@/lib/create/publicEditor'
import { TRIAL_FREE_FILM_SECONDS } from '@/lib/freeTierOffer'
import { saveCartoonReturn } from '@/lib/kidsCartoon/cartoonReturnDraft'
import { KIDS_CARTOON_DEFAULT_DURATION } from '@/lib/kidsCartoon/kidsCartoon'
import { sameChoices, tally, viewerIdea, type Story, type HostScreening, type Screening } from '@/lib/originals/story'
import { StoryExport } from './StoryExport'
import { Header, Icon, RoomLayout, Choices } from './Screening'

async function request<T>(body:Record<string,unknown>, signal?:AbortSignal):Promise<T> {
  const result = await fetch('/api/originals',{method:'POST',headers:{'Content-Type':'application/json'},
    cache:'no-store',body:JSON.stringify(body),signal})
  if (!result.ok) throw new Error(String(result.status))
  return result.json()
}

type Invitation = {room:HostScreening|null}
type Props = {film:string; name:string; story:Story; src:string; poster?:string; edit:(index:number)=>void}

function Host({film,name,story,src,poster,edit,close}:Props & {close:()=>void}) {
  const [room,setRoom] = useState<HostScreening|null>()
  const [title,setTitle] = useState(name.length<=60 ? name : '')
  const [mark,setMark] = useState(-1)
  const [inspect,setInspect] = useState(-1)
  const [error,setError] = useState('')
  const [busy,setBusy] = useState(false)
  const [remove,setRemove] = useState(false)
  const [copied,setCopied] = useState<'yes'|'manual'|''>('')
  const [reload,setReload] = useState(0)
  const serial = useRef(0)
  const id = room?.id
  useEffect(()=>{
    const controller = new AbortController()
    async function refresh() {
      if (document.hidden) return
      const n=++serial.current
      try {
        const response=await request<Invitation>({action:'status',film},controller.signal)
        if (controller.signal.aborted || n!==serial.current) return
        if (id && id!==response.room?.id) { setMark(-1);setCopied('');setRemove(false) }
        setRoom(response.room)
        setError(old=>old.startsWith('Could not load')?'':old)
      } catch {
        if (!controller.signal.aborted && n===serial.current) setError('Could not load the latest votes. Check your connection.')
      }
    }
    if (busy) return
    void refresh()
    const timer=id ? window.setInterval(refresh,15000) : undefined
    document.addEventListener('visibilitychange',refresh)
    return ()=>{controller.abort();window.clearInterval(timer);document.removeEventListener('visibilitychange',refresh)}
  },[film,id,reload,busy])

  async function change(action:'start'|'remove') {
    ++serial.current
    setBusy(true);setError('')
    try {
      const data = await request<Invitation>(action==='start'
        ? {action,film,story,title:title.trim(),consent:true}
        : {action,film,id})
      setRoom(data.room);setCopied('');setRemove(false);setMark(-1)
    } catch {
      setError(action==='start'?'Could not confirm the invite. Check this film in Library.':'Could not confirm removal. Check the link before sharing.')
    } finally {setBusy(false)}
  }
  const url=room ? location.origin+'/originals#'+room.token : ''
  const {total,leader}=tally(room?.totals ?? [])
  const pick=mark<0?leader:mark
  const matches=!!room && sameChoices(story,room)
  async function copy() {
    try {await navigator.clipboard.writeText(url);setCopied('yes')}
    catch {setCopied('manual')}
  }
  async function share() {
    try {await navigator.share({title:room?.title,text:'What happens next? Watch and vote.',url})}
    catch(e) {if ((e as Error)?.name!=='AbortError') setCopied('manual')}
  }

  return <RoomLayout title={room?.title ?? title} story={room ?? story} src={src} poster={poster} onClose={close}>
    {room===undefined ? <p role="status">{error?<button type="button" className="ko-main" onClick={()=>setReload(s=>s+1)}>Try again</button>:'Checking invitations…'}</p>
    : room===null ? <>
      <p className="ko-kicker"><Icon name="people"/> Your screening</p>
      <h1>Let friends <em>choose.</em></h1>
      <label className="ko-field">Episode title
        <input dir="auto" value={title} maxLength={60} placeholder="Name this episode" onChange={e=>setTitle(e.target.value)}/>
      </label>
      <Choices story={story} selected={inspect} source={src} choose={setInspect} compact/>
      <p className="ko-notice"><Icon name="lock"/>Anyone with the link can watch and vote for 7 days. Your script stays private.</p>
      <button type="button" className="ko-main" disabled={busy || !title.trim()} onClick={()=>change('start')}>{busy?'Creating…':'Create unlisted link'} <Icon name="arrow"/></button>
    </> : remove ? <>
      <h1>Remove the <em>invite?</em></h1>
      <p className="ko-intro">This link will stop working and its votes will be deleted. Your episode stays in Library.</p>
      <button type="button" disabled={busy} className="ko-main" onClick={()=>change('remove')}>Remove link and votes</button>
      <button type="button" disabled={busy} className="ko-link" onClick={()=>setRemove(false)}>Keep invite</button>
    </> : <>
      <p className="ko-kicker"><Icon name="poll"/> {total ? total+' '+(total===1?'vote':'votes') : 'Invite ready'}</p>
      <h1>{total ? <>Your audience <em>voted.</em></> : <>Send the <em>invite.</em></>}</h1>
      <p className="ko-intro">{total ? leader<0?'It’s a tie. Pick the path you want to edit.':<>“{room.paths[leader].title}” leads. You have the final say.</> : 'Share the link. Friends can watch and vote without an account.'}</p>
      <Choices story={room} selected={pick} source={src} counts={total ? room.totals : undefined} compact={!total} choose={matches && total ? setMark : undefined}/>
      {matches && total>0 && <button type="button" className="ko-main" disabled={pick<0 || !!error} onClick={()=>{close();edit(pick)}}>Edit next episode <Icon name="arrow"/></button>}
      {matches && total>0 && pick>=0 && <p className="ko-resume">Opens “{room.paths[pick].title}” as a draft. No credits used.</p>}
      {!matches && <p role="status">The story choices changed. Create a new invite to vote on the latest paths.</p>}
      <div className="ko-actions">
        <button type="button" className={!total?'ko-main':'ko-link'} onClick={copy}><Icon name={copied==='yes'?'check':'copy'}/>{copied==='yes'?'Link copied':'Copy invite'}</button>
        {typeof navigator.share==='function' && <button type="button" className="ko-link" onClick={share}><Icon name="share"/>Share</button>}
        <StoryExport key={room.id} title={room.title} story={room} src={src}/>
      </div>
      {copied==='manual' && <input className="ko-copy" aria-label="Invite link" value={url} readOnly onFocus={e=>e.target.select()}/>}
      <p className="ko-fine">Unlisted · Expires {new Date(room.expires).toLocaleDateString('en',{month:'short',day:'numeric'})}<button type="button" className="ko-remove" onClick={()=>setRemove(true)}>Remove link</button></p>
    </>}
    {error && <p className="ko-error" role="alert">{error}</p>}
  </RoomLayout>
}

export function Invite({film,name,story,src,poster,edit}:Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const [opened,setOpened]=useState(false)
  const [count,setCount]=useState<number>()
  useEffect(()=>{
    if (opened) return
    const controller=new AbortController()
    const sync=async()=>{
      if (document.hidden) return
      try {
        const {room}=await request<Invitation>({action:'status',film},controller.signal)
        if (!controller.signal.aborted) setCount(room ? tally(room.totals).total : undefined)
      } catch { /* Opening the dialog can retry without blocking the editor. */ }
    }
    void sync()
    document.addEventListener('visibilitychange',sync)
    return ()=>{controller.abort();document.removeEventListener('visibilitychange',sync)}
  },[film,opened])
  function close() { ref.current?.close(); setOpened(false) }
  useEffect(()=>{
    if (!opened) return
    const overflow=document.body.style.overflow
    document.body.style.overflow='hidden'
    const el=ref.current
    el?.showModal()
    return ()=>{document.body.style.overflow=overflow}
  },[opened])
  return <>
    <button type="button" className="ko-launch" onClick={()=>setOpened(true)}>
      <span className="ko-emblem"><Icon name={count?'poll':'people'}/></span><span><small>Kineo Originals</small><strong>{count===undefined?'Invite friends to vote':count ? 'View results · '+count+(count===1?' vote':' votes'):'Share your invite'}</strong></span><Icon name="arrow"/>
    </button>
    {opened && <dialog ref={ref} className="ko-modal" aria-label="Kineo Originals invitation" onClose={close}>
      <Host film={film} name={name} story={story} src={src} poster={poster} edit={edit} close={close}/>
    </dialog>}
  </>
}

// The new creator gets just the chosen public direction. No parent identifiers,
// private cast, source title or token enter the new draft, URL or analytics.
export function guestDraft(story:Story,index:number,actor:string|null|undefined) {
  const text = viewerIdea(story,index)
  let query:URLSearchParams
  if (story.kind==='film') {
    query = saveGuestFilmDraft({ text, duration:TRIAL_FREE_FILM_SECONDS,aspect:'9:16',language:'auto',engine:'seedance',verbatim:false,dialogue:null },sessionStorage)
  } else {
    const id=crypto.randomUUID()
    if (!saveCartoonReturn(id,actor,{idea:text,ideaId:null,character:'lumi',duration:KIDS_CARTOON_DEFAULT_DURATION,language:'en',captions:true,stage:'idle',script:'',caption:''})) throw new Error('Storage unavailable')
    query=new URLSearchParams({volta:'1',draft:id})
  }
  query.set('intent_campaign','originals_'+story.kind)
  return '/create/'+story.kind+'?'+query
}

export function GuestScreening() {
  const actor=useAccountActor()
  const [show,setShow]=useState<Screening>()
  const [choice,setChoice]=useState(-1)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const [gone,setGone]=useState(false)
  const [portable,setPortable]=useState(false)
  const [reload,setReload]=useState(0)
  const secret=useRef('')
  useEffect(()=>{
    const controller=new AbortController()
    const token=location.hash.slice(1)
    secret.current=token
    function swap(){ location.reload() }
    window.addEventListener('hashchange',swap)
    if (!/^[a-f0-9]{64}$/.test(token)) setGone(true)
    else {
      let pending=false
      async function check() {
        if (pending || controller.signal.aborted) return
        pending=true
        try {
          const latest=await request<Screening>({action:'watch',token},controller.signal)
          if (!controller.signal.aborted) {
            setShow(prev=>prev?.voted!==undefined && latest.voted===undefined ? prev : latest)
            setError(old=>old==='Could not refresh this invite.'?'':old)
          }
        } catch (e) {
          if (!controller.signal.aborted) {
            if ((e as Error).message==='404') setGone(true)
            else setError('Could not refresh this invite.')
          }
        } finally { pending=false }
      }
      void check()
      const timer=window.setInterval(()=>{if (!document.hidden) void check()},15000)
      document.addEventListener('visibilitychange',check)
      return ()=>{controller.abort();clearInterval(timer);window.removeEventListener('hashchange',swap);document.removeEventListener('visibilitychange',check)}
    }
    return ()=>window.removeEventListener('hashchange',swap)
  },[reload])
  if (gone || !show) return <main className="ko-room"><Header/><section className="ko-empty">
    <h1>{gone?'This invite has ended.':error?'Could not open invite.':'Opening your invite…'}</h1>
    {gone ? <p>Ask the creator for a new link.</p> : error && <button className="ko-main" onClick={()=>{setError('');setReload(n=>n+1)}}>Try again</button>}
  </section></main>
  const {total}=tally(show.totals ?? [])
  async function vote() {
    if (choice<0 || busy) return
    setBusy(true);setError('')
    try {
      setShow(await request<Screening>({action:'vote',token:secret.current,vote:choice}))
    } catch (e) {
      if ((e as Error).message==='404') setGone(true)
      else setError('Could not save your vote. Check your connection and allow cookies, then try again.')
    } finally {setBusy(false)}
  }
  function start() {
    if (!show || show.voted===undefined) return
    try { location.assign(guestDraft(show,show.voted,actor)) }
    catch {setPortable(true);setError('Your vote is saved. This browser blocked the draft. Copy your idea below.')}
  }
  return <RoomLayout story={show} title={show.title} src={'/api/originals?id='+show.id}>
    {show.voted===undefined ? <>
      <p className="ko-kicker"><Icon name="poll"/> Audience vote</p>
      <h1>What happens <em>next?</em></h1>
      <Choices story={show} source={'/api/originals?id='+show.id} selected={choice} choose={busy?undefined:setChoice}/>
      <button type="button" className="ko-main" disabled={busy || choice<0} onClick={vote}>{busy?'Saving…':'Cast my vote'} <Icon name="arrow"/></button>
      <p className="ko-fine">No sign-up · One vote per browser</p>
    </> : <>
      <p role="status" className="ko-kicker"><Icon name="check"/>Vote saved</p>
      <h1>The votes <em>so far.</em></h1>
      <p className="ko-intro">{total} {total===1?'vote':'votes'} · You chose “{show.paths[show.voted].title}”.</p>
      <Choices story={show} source={'/api/originals?id='+show.id} selected={show.voted} counts={show.totals}/>
      <p className="ko-summary"><span>Your own story</span>{viewerIdea(show,show.voted)}</p>
      <button type="button" className="ko-main" disabled={show.kind==='cartoon' && actor===undefined} onClick={start}><Icon name="spark"/>Make my own {show.kind==='film'?'film':'cartoon'} <Icon name="arrow"/></button>
      <p className="ko-fine">Edit your idea before generating.</p>
    </>}
    {error && <p className="ko-error" role="alert">{error}</p>}
    {portable && show.voted!==undefined && <textarea aria-label="Your story idea" rows={4}
      className="ko-copy" value={viewerIdea(show,show.voted)} readOnly onFocus={e=>e.currentTarget.select()}/>}
  </RoomLayout>
}
