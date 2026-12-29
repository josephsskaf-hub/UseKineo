'use client'

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { capaZero, cenaZero } from '@/lib/home/homeZeroCenas'
import { useTextoZero } from '@/lib/home/homeZeroTexto'
import { celular, useEmCena } from './emCena'

const cena = (nome: string) => cenaZero(nome)!
const FUNDOS = [cena('tigre'), cena('raposinha'), cena('astronauta')]
const TEXTOS = ['A narrated film from one idea or script', 'Turn one character into a series', 'Make films from the chat']

/** Tudo que se cria aqui. A palavra acesa troca a imagem do fundo. */
export default function Criar({ links }: { links: readonly [ReactNode, ReactNode, ReactNode] }) {
  const t = useTextoZero()
  const secao = useRef<HTMLElement>(null)
  const chegando = useEmCena(secao, '40% 0px')
  const naTela = useEmCena(secao)
  const [montada, setMontada] = useState(false)
  const [aceso, setAceso] = useState(0)
  useEffect(() => { if (chegando) setMontada(true) }, [chegando])
  // No celular não há ponteiro: acende a palavra mais perto do meio da tela.
  useEffect(() => {
    if (!naTela || !celular()) return
    let pedido = 0
    const mede = () => {
      pedido = 0
      const linhas = [...(secao.current?.querySelectorAll('li') ?? [])], meio = window.innerHeight * .46
      const longe = linhas.map(li => { const r = li.getBoundingClientRect(); return Math.abs(r.top + r.height / 2 - meio) })
      setAceso(longe.indexOf(Math.min(...longe)))
    }
    const pede = () => { if (!pedido) pedido = requestAnimationFrame(mede) }
    window.addEventListener('scroll', pede, { passive: true, capture: true })
    return () => { cancelAnimationFrame(pedido); window.removeEventListener('scroll', pede, true) }
  }, [naTela])
  return <section ref={secao} className="hz-criar" aria-labelledby="hz-criar-titulo" style={{ '--acesa': FUNDOS[aceso].cor } as CSSProperties}>
    <div className="hz-fundos" aria-hidden="true">
      {montada && FUNDOS.map((c, i) => <picture key={c.nome} className={i === aceso ? 'acesa' : ''} style={{ '--foco': c.foco, '--foco-p': c.focoCelular } as CSSProperties}>
        <source media="(max-width: 860px)" srcSet={capaZero(c.nome, true)} width={720} height={1160} />
        {/* eslint-disable-next-line @next/next/no-img-element -- a mesma capa da abertura, já em cache */}
        <img src={capaZero(c.nome)} width={1920} height={1080} alt="" loading="lazy" decoding="async" />
      </picture>)}
    </div>
    <h2 className="hz-leitor" id="hz-criar-titulo">{t('Create with Kineo')}</h2>
    <ul role="list">{links.map((link, i) => <li key={i} className={i === aceso ? 'acesa' : ''} onPointerEnter={() => setAceso(i)} onFocus={() => setAceso(i)}>{link}<span>{t(TEXTOS[i])}</span></li>)}</ul>
  </section>
}
