'use client'

// KINEO-CARTOON-IGUAL-FILM-0812 — o /create/cartoon: o editor de sempre (KidsCartoonTemplate: estado, pedido, débito, Cora, visitante, retomada)
// desenhado na caixa nova do Film (CaixaNovaDoCartoon). Mesmo padrão do StudioNaMoldura: o componente de cliente liga a lógica à casca, porque a
// página (servidor) não pode passar função a um componente de cliente.
import type { ComponentProps } from 'react'
import KidsCartoonTemplate from '@/components/kidsCartoon/KidsCartoonTemplate'
import { cartoonArrival } from '@/lib/create/cartoonWorld'
import CaixaNovaDoCartoon from './CaixaNovaDoCartoon'
import CartoonNoFluxo from '@/components/fluxoA/CartoonNoFluxo'
import { DESENHO_NUMA_TELA_2512 } from '@/lib/create/desenhoNumaTela2512'

type Props = Omit<ComponentProps<typeof KidsCartoonTemplate>, 'moldura'> & { prompt?: string; showRecreate: boolean; showClip: boolean; fluxoA?: boolean; /** VOZ-NO-DESENHO-2512: a chave da fala vem do servidor. */ falaNoDesenho?: boolean }

export default function KidsCartoonNaCaixa({ prompt, showRecreate, showClip, fluxoA = false, falaNoDesenho = false, ...editor }: Props) {
  const Casca = fluxoA ? CartoonNoFluxo : CaixaNovaDoCartoon
  const start = cartoonArrival(editor.personagemInicial, prompt ?? editor.ideiaInicial)
  // Na tela única o personagem aparece na caixa: sem escolha, ele é o da cena que está atrás.
  const padrao = fluxoA && DESENHO_NUMA_TELA_2512 === 'public' ? 'lumi' : undefined
  return <KidsCartoonTemplate {...editor} {...start} personagemPadrao={padrao} fluxoA={fluxoA} moldura={k => <Casca k={k} showRecreate={showRecreate} showClip={showClip} initialSample={prompt ? undefined : start.ideiaInicial} {...(fluxoA ? { falaNoDesenho } : {})} />} />
}
