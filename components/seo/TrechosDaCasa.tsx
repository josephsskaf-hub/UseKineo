'use client'

import { useEffect, useRef } from 'react'
import { useEmCena, useMovimento } from '@/components/homeZero/emCena'

export type TrechoDaCasa = { id: string; title: string; poster: string; trecho: string }

function Trecho({ filme }: { filme: TrechoDaCasa }) {
  const caixa = useRef<HTMLElement>(null), video = useRef<HTMLVideoElement>(null)
  const naTela = useEmCena(caixa), movimento = useMovimento()
  const toca = naTela && movimento
  useEffect(() => {
    const v = video.current
    if (!v) return
    if (!toca) { v.pause(); return }
    if (!v.getAttribute('src')) v.src = filme.trecho
    void v.play().catch(() => {})
  }, [toca, filme.trecho])
  return <figure ref={caixa}>
    <video ref={video} poster={filme.poster} muted loop playsInline preload="none" tabIndex={-1} aria-hidden="true" />
    <figcaption>{filme.title}</figcaption>
  </figure>
}

/** Uma fileira de filmes da casa, em pé e sem caixa. O servidor manda só a capa; cada um toca enquanto está na tela. */
export default function TrechosDaCasa({ filmes }: { filmes: readonly TrechoDaCasa[] }) {
  return <div className="cena-trechos">{filmes.map(f => <Trecho key={f.id} filme={f} />)}</div>
}
