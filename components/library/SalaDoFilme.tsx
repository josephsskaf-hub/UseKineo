'use client'

import { useEffect, useRef, type ReactNode, type Ref, useImperativeHandle } from 'react'

/** O filme aberto, por cima da Library. A parede fica parada onde estava, e fechar (×, Escape ou o voltar do aparelho) devolve a pessoa a ela. */
export default function SalaDoFilme({ rotulo, fechar, aoFechar, preso, topo, children }: {
  rotulo: string; fechar: string; aoFechar: () => void
  /** Há outra folha por cima (partilhar): Escape e Tab são dela. */
  preso: boolean; topo?: Ref<() => void>; children: ReactNode
}) {
  const sala = useRef<HTMLDivElement>(null), botao = useRef<HTMLButtonElement>(null)
  const sai = useRef(aoFechar)
  sai.current = aoFechar
  const livre = useRef(!preso)
  livre.current = !preso
  const fechaJa = useRef(() => {})
  const entrou = useRef(false)
  const reserva = useRef(0)
  useImperativeHandle(topo, () => () => { if (sala.current) sala.current.scrollTop = 0 })

  useEffect(() => {
    // Uma volta a mais no histórico: o "voltar" do celular fecha o filme e não a Library.
    if (!entrou.current) { entrou.current = true; window.history.pushState(window.history.state, '') }
    const voltou = () => sai.current()
    // No documento e na descida: vale mesmo se o foco se perdeu, e antes de a folha de partilha ouvir a mesma tecla.
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && livre.current && !sala.current?.querySelector('dialog[open]')) {
        e.stopPropagation()
        fechaJa.current()
      }
    }
    window.addEventListener('popstate', voltou)
    document.addEventListener('keydown', tecla, true)
    if (!sala.current?.contains(document.activeElement)) botao.current?.focus({ preventScroll: true })
    // Já fechou: a reserva não pode fechar o próximo filme aberto.
    return () => { window.clearTimeout(reserva.current); window.removeEventListener('popstate', voltou); document.removeEventListener('keydown', tecla, true) }
  }, [])

  const saindo = useRef(false)
  function fecha() {
    if (saindo.current) return
    saindo.current = true
    window.history.back()
    reserva.current = window.setTimeout(() => sai.current(), 300)
  }

  fechaJa.current = fecha

  return <div ref={sala} className="la-sala" role="dialog" aria-modal="true" aria-label={rotulo} data-la-sala=""
    onKeyDown={e => {
      if (preso) return
      if (e.key !== 'Tab' || !sala.current || sala.current.querySelector('dialog[open]')) return
      const alvos = Array.from(sala.current.querySelectorAll<HTMLElement>('a[href],button:not(:disabled),video[controls],summary,input')).filter(a => a.offsetParent !== null || a === botao.current)
      const [primeiro, ultimo] = [alvos[0], alvos[alvos.length - 1]]
      if (e.shiftKey && document.activeElement === primeiro) { e.preventDefault(); ultimo?.focus() }
      else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primeiro?.focus() }
    }}>
    <button ref={botao} type="button" className="la-sair" aria-label={fechar} onClick={fecha}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 5 14 14M19 5 5 19" /></svg>
    </button>
    {children}
  </div>
}
