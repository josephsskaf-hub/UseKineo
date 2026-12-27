'use client'
import { useEffect, useState } from 'react'
import '@/components/create/fluxo-filme.css'
import CinemaHero from '@/components/library/CinemaHero'
import SceneRedoPanel from '@/components/video/SceneRedoPanel'
import FirstFilmRedoHint from '@/components/video/FirstFilmRedoHint'
import { useRedoJump2712, RedoDestination2712 } from '@/components/video/RedoDestination2712'
import Before from './before'

const videoId = '00000000-0000-4000-8000-000000000001'
export default function Prova() {
  const [before, setBefore] = useState<boolean | null>(null)
  const [open, setOpen] = useState(false)
  const redo = useRedoJump2712(videoId, setOpen)
  useEffect(() => { setBefore(new URLSearchParams(location.search).get('before') === '1') }, [])
  if (before === null) return null
  return <main data-um-quadro="" className="fluxo-filme done-workspace" data-fluxo-a-filme="ready">
    <section className="done-result" style={{background:'var(--card)',color:'var(--text)'}}>
      <div className="done-result-heading" data-cinema-delivery=""><div className="kc-delivery">
        <CinemaHero title="Morning ritual" label="Film · 15s" actions={<button type="button">Download MP4</button>}>
          <div className="done-result-preview"><video muted playsInline poster="/ads-exemplos/caneca.webp" src="/ads-exemplos/caneca.mp4" /></div>
        </CinemaHero>
        {!before && <FirstFilmRedoHint videoId={videoId} onPick={redo.open} />}
      </div></div>
      <div className="done-result-heading">
        {before && <Before videoId={videoId}/>}
        <details data-ff-mais="" ref={redo.details} className="ff-mais" onToggle={e=>redo.toggle(e.currentTarget.open)}>
          <summary>More</summary>
          {open && (before ? <SceneRedoPanel videoId={videoId}/> : <RedoDestination2712 click={redo.click}><SceneRedoPanel videoId={videoId}/></RedoDestination2712>)}
        </details>
      </div>
    </section>
  </main>
}
