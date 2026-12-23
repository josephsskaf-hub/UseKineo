'use client'

import { useEffect, useRef, useState, type ReactNode, type UIEvent } from 'react'
import { useMovimento } from '@/components/homeZero/emCena'
import { Trecho } from '@/components/homeZero/Parede'
import { useCelular } from './useCelular'
import { useFluxoCopy } from './useFluxoCopy'
import type { Atributos } from './Palco'

export type CartaDeIdeia = { id: string; titulo?: string; texto: string; /** Trecho da parede da home. */ filme?: string; imagem?: string; dados?: Atributos; usar: () => void }

const POR_FILA = 5

/** As ideias prontas em tela cheia: o filme que cada uma pede, com a frase que vai para a caixa. Escolher só preenche o texto. */
export default function Ideias({ cartas, fechar, children }: { cartas: readonly CartaDeIdeia[]; fechar: () => void; children?: ReactNode }) {
  const t = useFluxoCopy()
  const caixa = useRef<HTMLDialogElement>(null)
  const move = useMovimento(), celular = useCelular()
  const [acesa, setAcesa] = useState(0)
  useEffect(() => { const d = caixa.current; if (d && !d.open) d.showModal() }, [])
  // No celular não há ponteiro: toca a carta mais perto do meio da tela.
  function rolou(e: UIEvent<HTMLDialogElement>) {
    if (!celular) return
    const meio = window.innerHeight * .45
    const longe = [...e.currentTarget.querySelectorAll('.fa-ideias-grade>button')].map(b => { const r = b.getBoundingClientRect(); return Math.abs(r.top + r.height / 2 - meio) })
    setAcesa(longe.indexOf(Math.min(...longe)))
  }
  return <dialog ref={caixa} className="fa-ideias" aria-labelledby="fa-ideias-titulo" onClose={fechar} onScroll={rolou}>
    <header><h2 id="fa-ideias-titulo">{t('More ideas')}</h2><button type="button" aria-label={t('Close')} onClick={() => caixa.current?.close()}>×</button></header>
    <div className="fa-ideias-grade">
      {cartas.map((c, i) => <button key={c.id} type="button" {...c.dados} data-acesa={i === acesa || undefined} onPointerEnter={() => setAcesa(i)} onFocus={() => setAcesa(i)} onClick={c.usar}>
        {c.filme
          ? <Trecho id={c.filme} toca={move && (celular ? i === acesa : Math.floor(i / POR_FILA) === Math.floor(acesa / POR_FILA))} />
          // eslint-disable-next-line @next/next/no-img-element
          : c.imagem && <img src={c.imagem} alt="" loading="lazy" decoding="async" />}
        <span>{c.titulo && <b>{c.titulo}</b>}{c.texto}</span>
      </button>)}
    </div>
    {children}
  </dialog>
}
