'use client'

import { Cartas } from '@/components/fluxoA/Palco'
import { cenaNaCarta, cenasDe } from '@/components/fluxoA/cenas'
import { useFluxoCopy } from '@/components/fluxoA/useFluxoCopy'

const capas = cenasDe('film').slice(0, 4).map(cena => ({ id: cena.nome, imagem: cenaNaCarta(cena).imagem }))

export default function Pilha() {
  const t = useFluxoCopy()
  return <Cartas rotulo={t('Scene')} formato="9:16" cartas={capas} />
}
