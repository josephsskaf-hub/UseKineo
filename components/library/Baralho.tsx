'use client'

import type { CSSProperties, ReactNode } from 'react'
import { CartaMidia } from './cartaViva'

export type CartaDoBaralho = { id: string; nome: string; capa: string | null; src: string | null }

/** Os filmes em profundidade: o da frente se mexe, os de trás esperam a vez. Tocar num de trás traz ele para a frente. */
export default function Baralho({ cartas, frente, vivo, abrir, escolher, rotulo, rotuloDaFrente, aviso, aoAcabar }: {
  cartas: readonly CartaDoBaralho[]; frente: string; vivo: boolean; rotulo?: string; rotuloDaFrente?: (nome: string) => string
  abrir?: (id: string) => void; escolher?: (id: string) => void; aviso?: ReactNode
  /** O da frente terminou: sem isto ele recomeça. */
  aoAcabar?: () => void
}) {
  const primeira = Math.max(0, cartas.findIndex(c => c.id === frente)), total = cartas.length
  return <div className="la-baralho" role={rotulo ? 'group' : undefined} aria-label={rotulo} aria-hidden={rotulo ? undefined : true} data-so={total === 1 || undefined}>
    {cartas.map((c, i) => {
      const lugar = (i - primeira + total) % total, naFrente = lugar === 0
      const midia = <><CartaMidia src={c.src} capa={c.capa} viva={vivo && naFrente} aoAcabar={naFrente ? aoAcabar : undefined} />{naFrente && aviso}</>
      const dados = { className: 'la-folha', 'data-frente': naFrente || undefined, style: { '--i': lugar, zIndex: total - lugar } as CSSProperties }
      return abrir && escolher
        ? <button key={c.id} type="button" {...dados} aria-label={naFrente ? rotuloDaFrente?.(c.nome) ?? c.nome : c.nome} onClick={() => (naFrente ? abrir : escolher)(c.id)}>{midia}</button>
        : <span key={c.id} {...dados}>{midia}</span>
    })}
  </div>
}
