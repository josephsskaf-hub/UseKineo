'use client'

import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { TAKE2_ASSINANTE_0201, categories, changeText, FULL, limit, type TakeState } from '@/lib/freeRedo/take2'

const House = createContext(false)
export function Take2House({ internal, children }: { internal: boolean; children: React.ReactNode }) {
  return <House.Provider value={internal}>{children}</House.Provider>
}

export default function Take2({ video }: { video: string }) {
  const internal = useContext(House)
  if (TAKE2_ASSINANTE_0201 === 'off' || (TAKE2_ASSINANTE_0201 === 'internal' && !internal)) return null
  return <TakeOffer key={video} video={video} />
}

function TakeOffer({ video }: { video: string }) {
  const [info, set] = useState<TakeState>({ state: 'hidden' })
  const [now, tick] = useState(Date.now)
  const [open, toggle] = useState(false)
  const [draft, write] = useState('')
  const [category, choose] = useState<string | null>(null)
  const [sending, busy] = useState(false)
  const box = useRef<HTMLTextAreaElement>(null)
  const shown = useRef(false)
  const view = useRef<HTMLElement>(null)
  const url = '/api/take2?video=' + encodeURIComponent(video)
  const post = (body: object) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  useEffect(() => {
    let active = true
    let timer: number
    const read = async () => {
      try {
        const res = await fetch(url,{ cache:'no-store' })
        if (!res.ok) throw Error()
        const next = await res.json()
        if (!active) return
        tick(Date.now())
        set(next)
        if (next.state !== 'working') return
      } catch { if (!active || info.state !== 'working') return }
      timer = window.setTimeout(read, 8000)
    }
    if (!sending && (info.state === 'hidden' || info.state === 'working')) void read()
    return () => { active = false; window.clearTimeout(timer) }
  },[url,info.state,sending])
  useEffect(() => {
    if (!info.until) return
    const id = window.setInterval(() => tick(Date.now()),1000)
    const observer = new IntersectionObserver(entries => {
      if (entries.some(e=>e.isIntersecting) && !shown.current && info.state !== 'full' && !sending) {
        shown.current = true
        void post({ action:'shown' }).catch(() => {})
      }
    })
    if (view.current) observer.observe(view.current)
    return () => { window.clearInterval(id); observer.disconnect() }
  },[info.until,info.state,sending])
  async function send() {
    if (sending || !changeText(draft)) return
    busy(true)
    try {
      const r = await post({ category, change: draft })
      if (!r.ok) throw Error()
      set(await r.json())
    } catch { set({ state:'working' }) }
    finally { busy(false) }
  }
  if (info.state === 'hidden') return null
  const minutes = Math.ceil(((info.until ?? 0) - now) / 60000)
  if (info.until && minutes <= 0 && !sending) return null
  return <TakePanel view={view} info={info} minutes={minutes} open={open} draft={draft} category={category} sending={sending}
    input={box} write={write} send={send} select={choose} toggle={() => {
      if (!open) void post({action:'opened'}).catch(() => {})
      toggle(!open)
    }} />
}

export function TakePanel({view,info,minutes,open,draft,category,sending,input,write,send,select,toggle}: {
  view?: React.RefObject<HTMLElement>; info: TakeState; minutes: number; open: boolean; draft: string; category: string | null; sending: boolean
  input: React.RefObject<HTMLTextAreaElement>; write: (s:string)=>void; send: ()=>void; select: (s:string)=>void; toggle: ()=>void
}) {
  const primary = { background:'var(--acao, #f3b66a)', color:'var(--kl-action-ink, #0a0d0f)', borderColor:'transparent' }
  const button = { minHeight:44, padding:'6px 14px', borderRadius:24, border:'1px solid var(--set-night-rule, #596068)', background:'var(--kl-elevated, #1a2024)', color:'inherit', fontFamily:'inherit', fontWeight:600, fontSize:14, cursor:'pointer' }
  const waiting = sending || info.state === 'working'
  return <section ref={view} aria-label="Take 2" style={{ width:'100%', maxWidth:500, boxSizing:'border-box', minWidth:0, margin:'16px 0', padding:16, borderRadius:18, background:'var(--kl-surface, #12171a)', color:'var(--kl-text, #eef1f3)', border:'1px solid var(--fio, rgba(255,255,255,.16))', textAlign:'start', fontSize:14, lineHeight:1.5, gridColumn:'1 / -1', overflowWrap:'anywhere' }}>
    {info.state === 'version' ? <strong style={{padding:'4px 10px', borderRadius:12, ...primary}}>Take 2</strong>
    : info.state === 'ready' ? <a style={{color:'inherit'}} href={'/studio/film-ready?v='+info.video}>Watch Take 2 →</a>
    : waiting ? <span role="status">Making your Take 2. Both films will be in your Library.</span>
    : info.state === 'limit' && info.opens ? <span>Next Take 2 available <time dateTime={new Date(info.opens).toISOString()}>{new Date(info.opens).toLocaleString('en', { dateStyle:'medium', timeStyle:'short' })}</time></span>
    : info.state === 'full' ? <span role="status">{FULL}</span>
    : <>
      <button type="button" style={button} aria-expanded={open} onClick={toggle}>Not right? Take 2</button>
      <div style={{marginTop:6}}>We remake it free within 24 hours. {info.left} of {info.total} left this month.</div>
      <div style={{fontSize:13, color:'var(--set-night-muted, #aeb3b8)'}}>{Math.floor(minutes/60)}h {minutes%60}m left</div>
      {info.state === 'failed' && <div role="status">We couldn’t make this version. Your Take 2 is still available.</div>}
      {open && <div style={{marginTop:14}}>
        <strong>What should change?</strong>
        <div style={{display:'flex', gap:6, flexWrap:'wrap', margin:'8px 0'}}>
          {categories.map(c => <button type="button" key={c} aria-pressed={category===c} style={{...button,...(category===c ? primary : {})}}
            onClick={() => { select(c); const rest = draft.replace(new RegExp('^(' + categories.join('|') + '): '),'')
              write(Array.from(c + ': ' + rest).slice(0,limit).join('')); input.current?.focus() }}>{c}</button>)}
        </div>
        <textarea autoFocus aria-label="What should change?" ref={input} value={draft} rows={4} onChange={e=>write(Array.from(e.target.value).slice(0,limit).join(''))}
          style={{width:'100%',boxSizing:'border-box',padding:12,borderRadius:12,fontSize:16,color:'inherit',background:'var(--kl-bg, #050607)',border:button.border, fontFamily:'inherit'}} />
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8,flexWrap:'wrap'}}>
          <small>{Array.from(draft).length}/{limit}</small>
          <button type="button" disabled={!changeText(draft)} style={{...button,...primary, cursor:changeText(draft)?'pointer':'not-allowed'}} onClick={send}>Make Take 2 · 0 credits</button>
        </div>
      </div>}
    </>}
  </section>
}
