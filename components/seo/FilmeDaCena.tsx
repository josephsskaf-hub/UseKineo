'use client'

import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { celular, useEmCena, useMovimento } from '@/components/homeZero/emCena'
import { capaZero, cenaZero, videoZero } from '@/lib/home/homeZeroCenas'

/** Um filme da abertura da home (1920 x 1080 deitado, 720 em pé) atrás de uma cena de página. O servidor manda só a capa;
 *  o filme é baixado quando a cena está na tela, toca só enquanto ela aparece e nunca com movimento reduzido. */
export default function FilmeDaCena({ nome, primeira = false, deitada = false }: {
  nome: string
  /** A cena que abre a página: a capa não espera a rolagem. */
  primeira?: boolean
  /** Moldura larga também no celular: o filme deitado em todas as telas. */
  deitada?: boolean
}) {
  const cena = cenaZero(nome)
  const caixa = useRef<HTMLDivElement>(null), video = useRef<HTMLVideoElement>(null)
  const naTela = useEmCena(caixa), movimento = useMovimento()
  const [arquivo, setArquivo] = useState('')
  const [visto, setVisto] = useState(false)
  const toca = naTela && movimento
  useEffect(() => { if (toca) setArquivo(atual => atual || videoZero(nome, !deitada && celular())) }, [toca, nome, deitada])
  useEffect(() => {
    const v = video.current
    if (!v || !arquivo) return
    if (toca) void v.play().catch(() => {})
    else v.pause()
  }, [toca, arquivo])
  return <div ref={caixa} className="cena-filme" aria-hidden="true" style={{ '--foco': cena?.foco, '--foco-p': cena?.focoCelular } as CSSProperties}>
    <picture>
      {!deitada && <source media="(max-width: 860px)" srcSet={capaZero(nome, true)} />}
      <img src={capaZero(nome)} alt="" width={1920} height={1080} loading={primeira ? 'eager' : 'lazy'} decoding="async" />
    </picture>
    <video ref={video} src={arquivo || undefined} muted loop playsInline preload="none" tabIndex={-1} className={visto ? 'visto' : undefined} onPlaying={() => setVisto(true)} />
  </div>
}
