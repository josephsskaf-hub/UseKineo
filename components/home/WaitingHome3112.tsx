'use client'

// Entrada exclusiva da home, como CascaDaHome. O manifesto não deve pedir
// os arquivos do painel na página pública.
import ActiveRenderPill from '@/components/ActiveRenderPill'
import { Entrega3112 } from '@/components/video/Entrega3112'

export default function WaitingHome({ actor }: { actor: string }) {
  return <Entrega3112 actor={actor}><ActiveRenderPill /></Entrega3112>
}
