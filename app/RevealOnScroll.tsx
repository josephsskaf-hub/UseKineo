'use client'

// KINEO-HIGGSFIELD-20D dia 5 (13/08) — fade-up das secoes ao rolar.
// Progressive enhancement de verdade: o HTML chega 100% visivel; este
// componente so esconde (classe .rv) o que esta ABAIXO da dobra no momento do
// primeiro aviso do navegador, e o IntersectionObserver revela (.rv-in) uma unica vez por secao.
// Sem JS, sem observer, com reduced-motion: nada muda, tudo visivel.
// So opacity/transform → CLS zero. Rollback: remover <RevealOnScroll /> do
// KineoLanding + 2 regras CSS.
import { useEffect } from 'react'
import { primeiraPosicao } from '@/lib/ui/primeiraPosicao'

const SELECTORS =
  '.klp .sec-h, .klp .steps, .klp .cmp, .klp .tools, .klp .price, .klp .snote, .klp .faq, .klp .final, .klp .ftr-row, .klp .bento, .klp .niches, .klp .fnote'

export default function RevealOnScroll() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (typeof IntersectionObserver !== 'function') return
    const els = document.querySelectorAll<HTMLElement>(SELECTORS)
    if (!els.length) return
    const ocultos = new Set<Element>()
    let ativo = true
    const io = new IntersectionObserver(entries => {
      if (!ativo) return
      for (const entry of entries) {
        const { target, rootBounds, boundingClientRect: rect } = entry
        if (ocultos.has(target)) {
          if (!entry.isIntersecting) continue
          target.classList.add('rv-in')
          ocultos.delete(target)
        } else if (!entry.isIntersecting && rootBounds && rect.top >= rootBounds.bottom) {
          // Nunca esconde uma seção já visível, nem uma que ficou acima da âncora.
          target.classList.add('rv')
          ocultos.add(target)
          continue
        }
        io.unobserve(target)
      }
    }, { threshold: 0.12 })
    els.forEach(el => io.observe(el))
    return () => {
      ativo = false
      io.disconnect()
      ocultos.forEach(el => el.classList.remove('rv'))
    }
  }, [])

  // ONDA HERO (15/08) — dois sinais de scroll baratos, um rAF só:
  // (a) --scroll-p alimenta a barra de progresso de 2px do topo;
  // (b) .scrolled no .klp apaga o scroll-cue apos o primeiro rolar.
  useEffect(() => {
    const root = document.querySelector<HTMLElement>('.klp')
    if (!root) return
    let pedido = 0
    const atualizar = (y: number, max: number) => {
      const p = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0
      root.style.setProperty('--scroll-p', p.toFixed(4))
      if (y > 40) root.classList.add('scrolled')
    }
    // O rodapé é irmão de main. html e body têm height:100%, portanto
    // a extensão inicial vai do início do documento ao fim do rodapé.
    const fim = document.querySelector('footer[data-home]') ?? root
    let inicio: number | undefined, fundo: number | undefined
    const restaurar = (altura: number) => {
      if (inicio !== undefined && inicio < 0 && fundo !== undefined) {
        atualizar(-inicio, fundo - inicio - altura)
      }
    }
    const pararInicio = primeiraPosicao(document.documentElement, (r, tela) => {
      inicio = r.top
      restaurar(tela.height)
    })
    const pararFim = primeiraPosicao(fim, (r, tela) => {
      fundo = r.bottom
      restaurar(tela.height)
    })
    const parar = () => { pararInicio(); pararFim() }
    const onScroll = () => {
      if (pedido) return
      parar()
      pedido = requestAnimationFrame(() => {
        pedido = 0
        const doc = document.documentElement
        atualizar(doc.scrollTop, doc.scrollHeight - doc.clientHeight)
      })
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      parar()
      cancelAnimationFrame(pedido)
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  // KINEO-HIGGSFIELD-20D dia 14 (13/08) — nav com estado ativo: o link
  // "Pricing" acende quando a secao #pricing esta na janela util da tela
  // (IntersectionObserver com rootMargin, nunca scroll listener).
  useEffect(() => {
    if (typeof IntersectionObserver !== 'function') return
    const pricing = document.querySelector('.klp #pricing')
    const link = document.querySelector('.klp .nav-links a[href="#pricing"]')
    if (!pricing || !link) return
    const io = new IntersectionObserver(
      ([entry]) => {
        link.classList.toggle('nav-on', entry.isIntersecting)
      },
      { rootMargin: '-35% 0px -45% 0px' },
    )
    io.observe(pricing)
    return () => io.disconnect()
  }, [])
  return null
}
