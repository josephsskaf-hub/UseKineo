'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useAccountActor } from '@/components/AccountActorContext'
import { useUiCopy } from '@/components/InterfaceLanguage'
import { validFilmDraftId } from '@/lib/create/publicEditor'

// The draft holds only a parent ID. Resolve again on the signed-in account,
// including after a device change. Never substitute a catalog demo on failure.
export default function PreviousCartoon({ id, character, part }: { id: string; character: string; part?: number }) {
  const t = useUiCopy()
  const actor = useAccountActor()
  const [result, setResult] = useState<{ owner: string; id: string; character: string; src: string | null }>()
  useEffect(() => {
    if (!actor || !validFilmDraftId(id)) return
    const controller = new AbortController()
    const finish = (src: string | null) => {
      if (!controller.signal.aborted) setResult({ owner:actor, id, character, src })
    }
    const timer = window.setTimeout(() => { finish(null); controller.abort() }, 10000)
    void fetch('/api/library/cartoon-sequel?video=' + id + '&include=playback', {
      credentials:'same-origin', cache:'no-store', signal:controller.signal,
    }).then(res => res.ok ? res.json() : null).then(row => {
      finish(row?.owner === actor && row.id === id && row.cartoon?.character === character &&
        typeof row.source === 'string' && row.source.startsWith('https://') ? row.source : null)
    }).catch(() => finish(null)).finally(() => window.clearTimeout(timer))
    return () => { controller.abort(); window.clearTimeout(timer) }
  }, [actor, id, character])
  const replay = actor && result?.owner === actor && result.id === id && result.character === character ? result : undefined
  const label = t('Previous chapter') + (part ? ' · ' + (part - 1) : '')
  return <aside className="film-ref" data-playing="true" data-previous-chapter="" aria-label={label}
    style={{display:'grid', gridTemplateRows:'auto minmax(0,1fr)',background:'#080a0d',minHeight:'min(46svh,420px)'}}>
    <strong style={{padding:'12px 18px',fontSize:14,color:'#ffcc89'}}>{label}</strong>
    {replay?.src ? <video key={id} src={replay.src} aria-label={label} playsInline controls
      preload="metadata" onError={() => setResult({...replay,src:null})} /> :
    <div role="status" style={{padding:20,alignSelf:'center',textAlign:'center'}}>
      {!replay && actor !== null && validFilmDraftId(id) ? t('Loading your film…') :
        <Link href="/library" style={{color:'#ffcc89'}}>{t('Open in Library')} →</Link>}
    </div>}
  </aside>
}
