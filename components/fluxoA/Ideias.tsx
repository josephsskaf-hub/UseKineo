'use client'

import { useEffect, useRef, useState, type ReactNode, type UIEvent } from 'react'
import { useMovimento } from '@/components/homeZero/emCena'
import { Trecho } from '@/components/homeZero/Parede'
import { capaDaIdeia, trechoDaIdeia } from './ideiasProntas'
import { useCelular } from './useCelular'
import { useFluxoCopy } from './useFluxoCopy'
import type { Atributos } from './Palco'

export type CartaDeIdeia = { id: string; titulo?: string; texto: string; /** Trecho de public/home-zero/ideias. */ filme?: string; imagem?: string; selo?: string; dados?: Atributos; usar: () => void }

/** Quantas cartas o CSS pôs em cada fila. */
const porFila = (grade: HTMLElement | null) => (grade && getComputedStyle(grade).gridTemplateColumns.split(' ').length) || 5

/** As ideias prontas em tela cheia: o filme que cada uma pede, com a frase que vai para a caixa. Escolher só preenche o texto. */
export default function Ideias({ cartas, fechar, children, protegerTexto }: { protegerTexto?: boolean; cartas: readonly CartaDeIdeia[]; fechar: () => void; children?: ReactNode }) {
  const t = useFluxoCopy()
  const caixa = useRef<HTMLDialogElement>(null), grade = useRef<HTMLDivElement>(null)
  const move = useMovimento(), celular = useCelular()
  const [confirmar, setConfirmar] = useState<string | null>(null)
  const [acesa, setAcesa] = useState(0), [fila, setFila] = useState(5)
  useEffect(() => { const d = caixa.current; if (d && !d.open) d.showModal() }, [])
  useEffect(() => {
    const mede = () => setFila(porFila(grade.current))
    mede()
    window.addEventListener('resize', mede)
    return () => window.removeEventListener('resize', mede)
  }, [])
  // No celular não há ponteiro: toca a carta mais perto do meio da tela.
  function rolou(e: UIEvent<HTMLDialogElement>) {
    if (!celular) return
    const meio = window.innerHeight * .45
    const longe = [...e.currentTarget.querySelectorAll('.fa-ideias-grade>button')].map(b => { const r = b.getBoundingClientRect(); return Math.abs(r.top + r.height / 2 - meio) })
    setAcesa(longe.indexOf(Math.min(...longe)))
  }
  return <dialog ref={caixa} className="fa-ideias" aria-labelledby="fa-ideias-titulo" onClose={fechar} onScroll={rolou}>
    <header>
      <button type="button" className="fa-ideias-volta" onClick={() => caixa.current?.close()}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>{t('Back')}</button>
      <h2 id="fa-ideias-titulo">{t('More ideas')}</h2>
    </header>
    <div className="fa-ideias-grade" ref={grade}>
      {cartas.map((c, i) => <button key={c.id} type="button" {...c.dados} data-acesa={i === acesa || undefined} onPointerEnter={() => setAcesa(i)} onFocus={() => setAcesa(i)} onClick={() => {
        if (protegerTexto && confirmar !== c.id) { setConfirmar(c.id); return }
        c.usar()
      }}>
        {c.filme
          ? <Trecho id={c.filme} capa={capaDaIdeia(c.filme)} filme={trechoDaIdeia(c.filme)} toca={move && (celular ? i === acesa : Math.floor(i / fila) === Math.floor(acesa / fila))} />
          // eslint-disable-next-line @next/next/no-img-element
          : c.imagem && <img src={c.imagem} alt="" loading="lazy" decoding="async" />}
        {c.selo && <small>{c.selo}</small>}
        <span aria-live="polite">{confirmar === c.id ? t('Replace your text?') : <>{c.titulo && <b>{c.titulo}</b>}{c.texto}</>}</span>
      </button>)}
    </div>
    {children}
  </dialog>
}
