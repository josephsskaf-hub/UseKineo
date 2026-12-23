'use client'

import { useTextoZero } from '@/lib/home/homeZeroTexto'

/** Um texto desta home, no idioma da tela, para quem monta a página no servidor. */
export default function RotuloZero({ children }: { children: string }) {
  return <>{useTextoZero()(children)}</>
}
