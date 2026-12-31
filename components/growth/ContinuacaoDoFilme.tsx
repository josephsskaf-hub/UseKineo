'use client'

import { useEffect, useState } from 'react'
import { FILM_COMPLETE_TARGET_SECONDS } from '@/lib/growth/filmComplete'
import type { ContinuacaoCopy } from '@/lib/growth/continuacaoCopy2412'
import { usePortaDaConta } from './PortaDaConta2912'
export { default as PortaDoFilme } from './PortaDoFilme2912'

export type EstadoDaContinuacao = { state: 'none' | 'writing' | 'ready'; scenes: string[]; retry?: () => void }
const NADA: EstadoDaContinuacao = { state: 'none', scenes: [] }

/** The next scenes of this film, already saved for the paid version. 'none' keeps the card exactly as it was. */
export function useContinuacao(videoId: string | null, freeSeconds: number | null, enabled: boolean, actor: string) {
  const porta = usePortaDaConta(actor)
  const segundos = Math.round(freeSeconds ?? 0), curto = enabled && segundos > 0 && segundos < FILM_COMPLETE_TARGET_SECONDS
  const [lido, setLido] = useState<EstadoDaContinuacao & { videoId: string | null; actor?: string }>({ ...NADA, videoId: null })
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    if (!videoId || !curto) return
    const inicio = Date.now()
    const controller = new AbortController()
    let vivo = true, pedidos = 0, espera: ReturnType<typeof setTimeout> | undefined
    setLido({ state: 'writing', scenes: [], videoId, actor })
    // One deadline for the request, reading its body and any subsequent polls.
    const stop = () => {
      vivo = false
      clearTimeout(espera)
      clearTimeout(deadline)
      controller.abort()
    }
    const failed = () => {
      stop()
      setLido({ ...NADA, videoId, actor, retry: () => setAttempt(n => n + 1) })
    }
    // The writer answers in 18 to 30 s, so giving up at 12 s hid the scenes from everyone on the first visit.
    // Worst case: a writing that died frees the film at 70 s and the next one has 52 s. Price and payment never wait.
    const deadline = setTimeout(failed, 130_000)
    const pedir = async () => {
      pedidos++
      const r = await fetch('/api/film-complete/preview', { method: 'POST', signal: controller.signal, headers: { 'content-type': 'application/json' }, credentials: 'same-origin', cache: 'no-store', body: JSON.stringify({ videoId, ...(pedidos > 1 ? { waitMs: Date.now() - inicio } : {}) }) })
        .then(x => x.ok ? x.json() : null).catch(() => null) as { state?: string; scenes?: unknown } | null
      if (!vivo) return
      const scenes = Array.isArray(r?.scenes) ? r.scenes.filter((s): s is string => typeof s === 'string' && !!s.trim()) : []
      if (r?.state === 'ready' && scenes.length === 3) {
        stop()
        return setLido({ state: 'ready', scenes, videoId, actor })
      }
      // Another tab is writing this same film: ask again instead of writing twice.
      if (r?.state === 'writing') { espera = setTimeout(() => { void pedir() }, 5_000); return }
      failed()
    }
    void pedir()
    return stop
  }, [videoId, curto, actor, attempt])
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
