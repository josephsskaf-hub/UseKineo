'use client'

import { useEffect, useRef } from 'react'

/** A barra da home nas páginas de busca: some quando a pessoa desce e volta, sólida, quando ela sobe. É a mesma regra de
 *  useMenuSobreOFilme (components/homeZero/HomeZero.tsx), sem trazer a home inteira para o pacote da página.
 *  O marcador leva a classe `hz` porque é ela que liga, em homeZero.css, o desenho da barra. */
export default function MenuDaCena() {
  const marca = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const topo = marca.current
    const menu = topo?.parentElement?.querySelector<HTMLElement>(':scope > nav')
    if (!topo || !menu) return
    let antes = 0, pedido = 0
    const mede = () => {
      pedido = 0
      const agora = -topo.getBoundingClientRect().top
      if (agora < window.innerHeight * .5) delete menu.dataset.hz
      else if (Math.abs(agora - antes) > 6) menu.dataset.hz = agora > antes ? 'desce' : 'volta'
      if (Math.abs(agora - antes) > 6) antes = agora
    }
    const pede = () => { if (!pedido) pedido = requestAnimationFrame(mede) }
    mede()
    // No celular quem rola é o body: a escuta é na captura.
    window.addEventListener('scroll', pede, { passive: true, capture: true })
    return () => { cancelAnimationFrame(pedido); window.removeEventListener('scroll', pede, true); delete menu.dataset.hz }
  }, [])
  return <div ref={marca} className="hz" aria-hidden="true" />
}
