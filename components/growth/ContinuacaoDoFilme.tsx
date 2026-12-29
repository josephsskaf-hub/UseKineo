'use client'

import { useEffect, useState } from 'react'
import type { ContinuacaoCopy } from '@/lib/growth/continuacaoCopy2412'
import { usePortaDaConta } from './PortaDaConta2912'
export { default as PortaDoFilme } from './PortaDoFilme2912'

export type EstadoDaContinuacao = { state: 'none' | 'writing' | 'ready'; scenes: string[] }
const NADA: EstadoDaContinuacao = { state: 'none', scenes: [] }
/** Longer free films leave too little to add; the server applies the same limit. */
export const FILME_CURTO_MAX_S = 20

/** The next scenes of this film, already saved for the paid version. 'none' keeps the card exactly as it was. */
export function useContinuacao(videoId: string | null, freeSeconds: number | null, enabled: boolean, actor: string) {
  const porta = usePortaDaConta(actor)
  const curto = enabled && typeof freeSeconds === 'number' && freeSeconds > 0 && Math.round(freeSeconds) <= FILME_CURTO_MAX_S
  const [lido, setLido] = useState<EstadoDaContinuacao & { videoId: string | null; actor?: string }>({ ...NADA, videoId: null })
  useEffect(() => {
    if (!videoId || !curto) return
    const inicio = Date.now()
    let vivo = true, pedidos = 0, espera: ReturnType<typeof setTimeout> | undefined
    setLido({ state: 'writing', scenes: [], videoId, actor })
    const pedir = async () => {
      pedidos++
      const r = await fetch('/api/film-complete/preview', { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'same-origin', cache: 'no-store', body: JSON.stringify({ videoId, ...(pedidos > 1 ? { waitMs: Date.now() - inicio } : {}) }) })
        .then(x => x.ok ? x.json() : null).catch(() => null) as { state?: string; scenes?: unknown; retryUntilLeaseEnds?: boolean } | null
      if (!vivo) return
      const scenes = Array.isArray(r?.scenes) ? r.scenes.filter((s): s is string => typeof s === 'string' && !!s.trim()) : []
      if (r?.state === 'ready' && scenes.length === 3) return setLido({ state: 'ready', scenes, videoId, actor })
      // Another tab is writing this same film: ask again instead of writing twice.
      if (r?.state === 'writing' && pedidos < (r.retryUntilLeaseEnds ? 16 : 11)) { espera = setTimeout(() => { void pedir() }, 5_000); return }
      setLido({ ...NADA, videoId, actor })
    }
    void pedir()
    return () => { vivo = false; if (espera) clearTimeout(espera) }
  }, [videoId, curto, actor])
  const texto = lido.videoId === videoId && lido.actor === actor && curto ? lido : NADA
  return { ...texto, porta }
}

/** What they have, what is missing, and the three scenes that fill it. */
export default function ContinuacaoDoFilme({ texto, copy, freeSeconds, targetSeconds }: { texto: EstadoDaContinuacao; copy: ContinuacaoCopy; freeSeconds: number; targetSeconds: number }) {
  const parte = `${Math.round(freeSeconds / targetSeconds * 1000) / 10}%`
  return (
    <div data-kineo="film15-continuation" data-state={texto.state}>
      <div className="fc-tempo" aria-hidden="true"><i style={{ width: parte }} /></div>
      <div className="fc-marcas"><span style={{ width: parte }}>{copy.have}</span><span>{copy.total}</span></div>
      {texto.state === 'ready'
        ? <ol>{texto.scenes.map((cena, i) => <li key={i}><small>{i === 0 ? copy.next : i === texto.scenes.length - 1 ? copy.end : copy.then}</small><span dir="auto" className="fc-cena">{cena}</span></li>)}</ol>
        : <ol aria-busy="true" aria-label={copy.writing}>{[copy.next, copy.then, copy.end].map((nome, i) => <li key={i}><small>{nome}</small><span className="fc-espera" /><span className="fc-espera" /></li>)}</ol>}
    </div>
  )
}
