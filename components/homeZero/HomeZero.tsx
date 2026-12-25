'use client'

import { useEffect, useRef, type ReactNode, type RefObject } from 'react'
import { useTextoZero } from '@/lib/home/homeZeroTexto'
import type { ShowcaseExample, ShowcaseKind } from '@/lib/home/twoDoorsShowcase'
import Abertura from './Abertura'
import Criar from './Criar'
import Parede from './Parede'
import Passos from './Passos'
import './homeZero.css'

type Props = {
  signedIn: boolean
  openingOwner?: string | null
  play: (item: ShowcaseExample, position: number, button: HTMLButtonElement) => void
  editorLink: (kind: ShowcaseKind, className: string, label: string, position: number, item?: ShowcaseExample) => ReactNode
  /** Endereço da página de instalação do conector no chat. */
  chat: ReactNode
  /** O que o visitante precisa saber do filme grátis, em tamanho de leitura. */
  free: ReactNode
}

/** O menu some ao descer e volta ao subir; no topo fica transparente sobre o filme. */
export function useMenuSobreOFilme(raiz: RefObject<HTMLDivElement>) {
  useEffect(() => {
    const zero = raiz.current
    const menu = zero?.closest('main')?.querySelector<HTMLElement>(':scope > nav')
    if (!zero || !menu) return
    let antes = 0, pedido = 0
    const mede = () => {
      pedido = 0
      const agora = -zero.getBoundingClientRect().top
      if (agora < window.innerHeight * .5) delete menu.dataset.hz
      else if (Math.abs(agora - antes) > 6) menu.dataset.hz = agora > antes ? 'desce' : 'volta'
      if (Math.abs(agora - antes) > 6) antes = agora
    }
    const pede = () => { if (!pedido) pedido = requestAnimationFrame(mede) }
    // O menu do celular é uma caixa de marcar: Esc desmarca e devolve o foco ao botão.
    const fecha = (e: KeyboardEvent) => { const aberto = menu.querySelector<HTMLInputElement>('.nav-toggle-input:checked'); if (e.key === 'Escape' && aberto) { aberto.checked = false; aberto.focus() } }
    mede()
    window.addEventListener('scroll', pede, { passive: true, capture: true })
    document.addEventListener('keydown', fecha)
    return () => { cancelAnimationFrame(pedido); window.removeEventListener('scroll', pede, true); document.removeEventListener('keydown', fecha); delete menu.dataset.hz }
  }, [raiz])
}

/** O Create da barra é o mesmo botão da abertura: só aparece quando o grande saiu da tela. */
export function useCreateDepoisDaAbertura(raiz: RefObject<HTMLDivElement>) {
  useEffect(() => {
    const menu = raiz.current?.closest('main')?.querySelector<HTMLElement>(':scope > nav')
    const grande = raiz.current?.querySelector('.hz-vai')
    if (!menu || !grande) return
    if (typeof IntersectionObserver !== 'function') { menu.dataset.criar = ''; return }
    // A folga de cima é a altura da barra: escondido atrás dela, o botão grande já não conta.
    const olho = new IntersectionObserver(vistos => {
      if (vistos[vistos.length - 1].isIntersecting) delete menu.dataset.criar
      else menu.dataset.criar = ''
    }, { rootMargin: '-64px 0px 0px 0px' })
    olho.observe(grande)
    return () => { olho.disconnect(); delete menu.dataset.criar }
  }, [raiz])
}

export default function HomeZero({ signedIn, openingOwner, play, editorLink, chat, free }: Props) {
  const t = useTextoZero()
  const raiz = useRef<HTMLDivElement>(null)
  useMenuSobreOFilme(raiz)
  useCreateDepoisDaAbertura(raiz)
  return <div ref={raiz} className="hz">
    <Abertura signedIn={signedIn} openingOwner={openingOwner} play={play} />
    <Passos />
    <Parede play={play} action={item => editorLink(item.kind, 'hz-vidro', t(item.idea || item.example || item.character ? 'Use this idea' : 'Make a cartoon'), 20, item)} />
    <Criar links={[editorLink('film', '', t('Films'), 51), editorLink('cartoon', '', t('Cartoons'), 52), chat]} />
    {free && <div className="hz-livre">{free}</div>}
  </div>
}
