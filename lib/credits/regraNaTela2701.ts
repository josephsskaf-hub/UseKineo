'use client'

// KINEO-CREDITO-POR-SEGUNDO-2612 — a regra do crédito para as telas. O servidor decide uma vez por página (regrasNaTela, em regraNaTelaServer2701.ts) e
// entrega por aqui: o HTML do servidor e a tela do navegador mostram o mesmo número. Tela sem provedor em volta (página pública) = a regra de quem chega agora,
// lib/credits/regraDaVitrine2612.ts: a de hoje até a virada.
//   conta  = quanto um filme custa para esta pessoa agora: o botão do Studio e do desenho, o plano que ela já tem;
//   compra = o que passa a valer se ela assinar agora: cartões de plano e ofertas. Para quem já assina é a dela, porque trocar de plano não muda a regra.
import { createContext, createElement, useContext, type ReactNode } from 'react'
import { creditCostForDuration } from '@/lib/credits/engineCost'
import { REGRA_DA_VITRINE } from '@/lib/credits/regraDaVitrine2612' // KINEO-CREDITO-VITRINE-2612
import { creditosDosPlanos, type RegraDoCredito } from '@/lib/credits/regraDoCredito2701'

export interface RegrasNaTela { conta: RegraDoCredito; compra: RegraDoCredito }

const Regras = createContext<RegrasNaTela>({ conta: REGRA_DA_VITRINE, compra: REGRA_DA_VITRINE })

export function RegrasDoCredito({ valor, children }: { valor: RegrasNaTela; children: ReactNode }) {
  return createElement(Regras.Provider, { value: valor }, children)
}

export function useRegraDaConta(): RegraDoCredito { return useContext(Regras).conta }
export function useRegraDaCompra(): RegraDoCredito { return useContext(Regras).compra }

/** creditCostForDuration presa à regra desta conta: o número que o servidor cobra dela. */
export function useCustoDoFilme(): typeof creditCostForDuration {
  const regra = useRegraDaConta()
  return (quality, pago, segundos) => creditCostForDuration(quality, pago, segundos, regra)
}
/** TIER_CREDITS pela regra que vale na compra. */
export function useCreditosDosPlanos(): ReturnType<typeof creditosDosPlanos> { return creditosDosPlanos(useRegraDaCompra()) }
