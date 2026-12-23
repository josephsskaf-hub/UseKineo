'use client'

import { useTextoDaVitrine } from '@/lib/home/vitrineTexto'

/** Um texto da página Made with Kineo, no idioma da tela, para quem a monta no servidor. */
export default function RotuloDaVitrine({ children }: { children: string }) {
  return <>{useTextoDaVitrine()(children)}</>
}
