'use client'

// KINEO-CARTOON-IGUAL-FILM-0812 — o /create/cartoon: o editor de sempre (KidsCartoonTemplate: estado, pedido, débito, Cora, visitante, retomada)
// desenhado na caixa nova do Film (CaixaNovaDoCartoon). Mesmo padrão do StudioNaMoldura: o componente de cliente liga a lógica à casca, porque a
// página (servidor) não pode passar função a um componente de cliente.
import type { ComponentProps } from 'react'
import KidsCartoonTemplate from '@/components/kidsCartoon/KidsCartoonTemplate'
import { cartoonArrival } from '@/lib/create/cartoonWorld'
import CaixaNovaDoCartoon from './CaixaNovaDoCartoon'

type Props = Omit<ComponentProps<typeof KidsCartoonTemplate>, 'moldura'> & { showRecreate: boolean; showClip: boolean }

export default function KidsCartoonNaCaixa({ showRecreate, showClip, ...editor }: Props) {
  const start = cartoonArrival(editor.personagemInicial, editor.ideiaInicial)
  return <KidsCartoonTemplate {...editor} {...start} moldura={k => <CaixaNovaDoCartoon k={k} showRecreate={showRecreate} showClip={showClip} />} />
}
