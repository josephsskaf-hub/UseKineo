'use client'

import { useEffect, useRef } from 'react'
import { acompanharMenu } from '@/lib/ui/primeiraPosicao'

/** A barra da home nas páginas de busca: some quando a pessoa desce e volta, sólida, quando ela sobe. É a mesma regra de
 *  useMenuSobreOFilme (components/homeZero/HomeZero.tsx), sem trazer a home inteira para o pacote da página.
 *  O marcador leva a classe `hz` porque é ela que liga, em homeZero.css, o desenho da barra. */
export default function MenuDaCena() {
  const marca = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const topo = marca.current
    const menu = topo?.parentElement?.querySelector<HTMLElement>(':scope > nav')
    if (!topo || !menu) return
    return acompanharMenu(topo, menu)
  }, [])
  return <div ref={marca} className="hz" aria-hidden="true" />
}
