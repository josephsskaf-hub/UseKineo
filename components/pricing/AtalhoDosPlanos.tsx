'use client'

// No celular os planos ficam um embaixo do outro. Esta barra, presa embaixo da tela enquanto eles passam, mostra os três
// nomes e preços e leva a cada um. Os números chegam prontos do cartão: aqui não se calcula nem se escreve preço.
import { useEffect, useState, type MouseEvent } from 'react'
import { trackEvent } from '@/lib/analytics'
import { useNaLingua } from '@/components/NaLingua'
import { useTextoZero } from '@/lib/home/homeZeroTexto'

export type PlanoDoAtalho = { id: string; tier: string; name: string; amount: string; was?: string }

export default function AtalhoDosPlanos({ planos, billing }: { planos: readonly PlanoDoAtalho[]; billing: string }) {
  const naLingua = useNaLingua()
  const t = useTextoZero()
  const [naVez, setNaVez] = useState(planos[0]?.id)
  const ids = planos.map(p => p.id).join(' ')
  useEffect(() => {
    if (typeof IntersectionObserver !== 'function') return
    // O plano da vez é o que cruza o meio da tela.
    const olho = new IntersectionObserver(vistos => { for (const v of vistos) if (v.isIntersecting) setNaVez(v.target.id) }, { rootMargin: '-45% 0px -45% 0px' })
    for (const id of ids.split(' ')) { const cartao = document.getElementById(id); if (cartao) olho.observe(cartao) }
    return () => olho.disconnect()
  }, [ids])
  const vai = (evento: MouseEvent, plano: PlanoDoAtalho) => {
    void trackEvent('pricing_plan_jump_clicked', { tier: plano.tier, billing })
    const cartao = document.getElementById(plano.id), botao = cartao?.querySelector<HTMLElement>('.pc-botao')
    if (!cartao || !botao) return
    evento.preventDefault()
    const barra = (evento.currentTarget as HTMLElement).closest('nav')?.offsetHeight ?? 0
    const cabe = botao.getBoundingClientRect().bottom - cartao.getBoundingClientRect().top + barra + 40 <= window.innerHeight
    const behavior: ScrollBehavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
    // Em tela baixa o que não pode ficar de fora é o preço com o botão de compra.
    if (cabe) cartao.scrollIntoView({ behavior, block: 'start' })
    else botao.scrollIntoView({ behavior, block: 'end' })
  }
  return naLingua(<nav className="pc-atalho" aria-label={t('Plans')}>
    {planos.map(p => <a key={p.id} href={`#${p.id}`} aria-current={p.id === naVez ? 'true' : undefined} onClick={evento => vai(evento, p)}>
      <span>{p.name}</span>
      <b key={p.amount + (p.was ?? '')}>{p.amount}{p.was ? <> <s>{p.was}</s></> : null}</b>
    </a>)}
  </nav>)
}
