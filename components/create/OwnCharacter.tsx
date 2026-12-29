'use client'

import { useCampoDaAba } from '@/lib/create/useTextoPublico'
import { useState } from 'react'
import { useAccountActor } from '@/components/AccountActorContext'
import { useUiCopy } from '@/components/InterfaceLanguage'
import { characterBrief, ownCastLink, cleanCast, castLimits, type OwnCast } from '@/lib/create/ownCast'
import AccountDrafts from './AccountDrafts'
import StoryFile from './StoryFile'

const labels = { name:'Name', look:'Appearance and outfit', anchor:'Place or object', story:'What happens?' }
const samples = { name:'Sol', look:'A little red panda in a yellow raincoat', anchor:'A brass key under the old oak', story:'Sol finds a door between the roots.' }
export default function OwnCharacter({ busy }: { busy:boolean }) {
  const actor = useAccountActor()
  const t = useUiCopy()
  return <CharacterForm key={actor ?? 'guest'} owner={actor} busy={busy} t={t}/>
}

function CharacterForm({owner,busy,t}:{owner:string|null|undefined;busy:boolean;t:(label:string)=>string}) {
  const [data,set] = useCampoDaAba<OwnCast>('own-cast', { name:'', look:'', anchor:'', story:'' }, v => characterBrief(v) ?? v.story)
  const [error,showError] = useState(false)
  const [fileVersion,openedFile] = useState(0)
  const valid = cleanCast(data)
  function start() {
    if (owner === undefined || busy) return
    try {
      const href = ownCastLink(data, owner, sessionStorage)
      if (href) { window.location.assign(href); return }
    } catch { /* Keep the text available. */ }
    showError(true)
  }
  return <details className="own-lead">
    <summary><b aria-hidden="true">✦</b> {t('Make your own character')}</summary>
    <div className="own-fields">
      {(Object.keys(labels) as (keyof OwnCast)[]).map(key =>
        <label key={key}>{t(labels[key])}{key==='anchor' && ' · '+t('Optional')}
          <textarea rows={key==='story'?3:2} data-own={key} placeholder={t(samples[key])} maxLength={castLimits[key]}
            value={data[key]} onChange={e=>{showError(false);set({...data,[key]:e.target.value})}}/>
        </label>)}
    </div>
    <AccountDrafts key={fileVersion} kind="character" owner={owner} value={valid} onOpen={value => {
      const next = cleanCast(value)
      if (next) { set(next); showError(false) }
    }} />
    <StoryFile kind="character" value={valid} receive={value=>{
      const next=cleanCast(value)
      if (!next) return false
      if (Object.values(data).some(Boolean) && !window.confirm(t('Replace this draft?'))) return true
      set(next);openedFile(v=>v+1);showError(false);return true
    }} error={()=>showError(true)} />
    {error && <p role="alert">{t('Could not open or save this draft.')}</p>}
    <button className="own-start" type="button" disabled={!valid?.story || busy || owner===undefined} onClick={start}>{t('Open in Film')} →</button>
    <small>{t('Editable 3D cartoon idea. Appearance may vary.')}</small>
  </details>
}
