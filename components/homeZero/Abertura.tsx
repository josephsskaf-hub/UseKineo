'use client'

import HomeIdeaBox from '@/components/home/HomeIdeaBox'
import { cenasDaHome } from '@/lib/home/homeZeroCenas'
import type { ShowcaseExample } from '@/lib/home/twoDoorsShowcase'
import { usePalco } from './Palco'

const CENAS = cenasDaHome()

/** A primeira tela da home: o palco com a caixa, o envio e as entradas de HomeIdeaBox. */
export default function Abertura({ signedIn, openingOwner, play }: {
  signedIn: boolean
  openingOwner?: string | null
  play: (item: ShowcaseExample, position: number, button: HTMLButtonElement) => void
}) {
  const { ativo, frase, desenha } = usePalco({ signedIn, play, donoDaHome: openingOwner ?? null, lista: CENAS })
  return <HomeIdeaBox signedIn={signedIn} openingOwner={openingOwner ?? null} stage={{ head: null, story: null, rail: null, active: ativo }} exampleIdea={frase} opening={desenha} />
}
