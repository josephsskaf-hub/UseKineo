'use client'

import { useAccountActor } from '@/components/AccountActorContext'
import TopoZero from '@/components/homeZero/TopoZero'

/** A mesma barra da home, sabendo quem entrou: para a tela estática que a pessoa também abre de dentro da conta. */
export default function TopoDaConta({ cadastro, cadastroCelular, filmCampaign }: { filmCampaign?: string; cadastro: string; cadastroCelular?: string }) {
  return <TopoZero filmCampaign={filmCampaign} signedIn={typeof useAccountActor() === 'string'} cadastro={cadastro} cadastroCelular={cadastroCelular} />
}
