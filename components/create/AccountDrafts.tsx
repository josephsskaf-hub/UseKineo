'use client'

import { useEffect, useRef, useState } from 'react'
import { STORY_SYNC, shelfItem, type ShelfKind, type ShelfItem } from '@/lib/create/storyShelf'
import { useUiCopy } from '@/components/InterfaceLanguage'

type Props = { owner?:string|null; kind:ShelfKind; value:unknown; onOpen:(data:ShelfItem['payload'])=>void; coraAllowed?:boolean }

export default function AccountDrafts(props: Props) {
  if (!STORY_SYNC || !props.owner) return null
  return <Shelf key={props.owner + props.kind} {...props} owner={props.owner}/>
}

function Shelf({owner,kind,value,onOpen,coraAllowed}: Props & {owner:string}) {
  const t = useUiCopy()
  const [items,setItems] = useState<ShelfItem[]>([])
  const [selected,setSelected] = useState<ShelfItem>()
  const [message,show] = useState('')
  const [busy,saving] = useState(false)
  const [loaded,ready] = useState<boolean | undefined>()
  const [attempt,reload] = useState(0)
  const lock = useRef(false)
  const generation = useRef(0)
  const url = '/api/story-shelf?kind=' + kind
  const itemVersion = JSON.stringify(value)
  useEffect(() => { if (message) show('') }, [itemVersion])

  useEffect(() => {
    let active = true
    const controller = new AbortController()
    const refresh = async () => {
      if (!active || lock.current || document.visibilityState === 'hidden') return
      const ticket = ++generation.current
      try {
        const r = await fetch(url,{ headers:{'x-draft-owner':owner}, credentials:'same-origin',
          cache:'no-store', signal:controller.signal })
        if (!r.ok) throw Error()
        const { items } = await r.json()
        if (!Array.isArray(items)) throw Error()
        if (active && ticket === generation.current) {
          setItems(items.map(x => shelfItem(kind,x,coraAllowed)).filter((x): x is ShelfItem => !!x && x.revision > 0))
          ready(true)
        }
      } catch {
        if (active && ticket === generation.current) { ready(false); setItems([]) }
      }
    }
    void refresh()
    document.addEventListener('visibilitychange',refresh)
    return () => { active=false; controller.abort(); document.removeEventListener('visibilitychange',refresh) }
  },[owner,kind,coraAllowed,url,attempt])

  async function save(remove=false) {
    if (!loaded || lock.current || (!remove && !value)) return
    if (remove && (!selected || !window.confirm(t('Delete this account copy?')))) return
    const id = selected?.id ?? crypto.randomUUID()
    const payload = kind === 'series' ? { ...(value as object), id } : value
    const data = remove ? selected : shelfItem(kind,{ id, revision:selected?.revision ?? 0, payload },coraAllowed)
    if (!data) return show('Could not open or save this draft.')
    lock.current=true
    generation.current++
    saving(true)
    try {
      const result = await fetch(url,{method:remove?'DELETE':'PUT', cache:'no-store', credentials:'same-origin',
        headers:{'x-draft-owner':owner,'content-type':'application/json'},body:JSON.stringify(data)})
      if (result.status === 409) {
        setSelected(undefined)
        ready(undefined)
        reload(a=>a+1)
        show('A newer version exists. Reopen it or save a copy.')
        return
      }
      if (result.status === 422) return show('Draft limit reached. Delete an old copy first.')
      if (!result.ok) throw Error()
      const {revision} = await result.json()
      if (revision !== data.revision + 1) throw Error()
      const next = {...data,revision}
      setItems(list => [...(remove?[]:[next]), ...list.filter(row=>row.id!==id)])
      setSelected(remove ? undefined : next)
      show(remove ? 'Account copy deleted.' : 'Saved to your account.')
    } catch { show('Could not open or save this draft.') }
    finally { lock.current=false; saving(false) }
  }
  return <div className="account-drafts" style={{display:'grid',gap:8,minWidth:0,padding:12,borderRadius:14,border:'1px solid var(--border,#85858577)',margin:'8px 0'}}>
    {items.length>0 && <select style={{width:'100%',minHeight:44,fontSize:16}} disabled={busy} aria-label={t('Account drafts')}
      value={selected?.id ?? ''} onChange={e=>{
        const row=items.find(r=>r.id===e.target.value)
        if (row && !window.confirm(t('Open a copy? Unsaved edits will be lost.'))) return
        setSelected(row);show('')
        if (row) onOpen(row.payload)
      }}>
      <option value="">{t('Save as a new draft')}</option>
      {items.map(r=><option key={r.id} value={r.id}>{r.payload.name || t('Untitled story')}</option>)}
    </select>}
    <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
      <button style={{minHeight:44,flex:'1 1 auto',fontWeight:700,border:'1px solid currentColor',borderRadius:10,padding:'8px 12px'}} data-shelf-save={kind} disabled={!loaded || !value || busy} type="button" onClick={()=>void save()}>{t(selected ? 'Update account copy' : 'Save to account')}</button>
      {selected && <button type="button" style={{minHeight:44,padding:'8px 12px'}} disabled={!loaded || busy} onClick={()=>void save(true)}>{t('Delete account copy')}</button>}
    </div>
    <small role="status">{t(loaded === undefined ? 'Loading drafts…' : !loaded ? 'Account drafts unavailable. Use a file.' : message || 'Private to this account.')}</small>
  </div>
}
