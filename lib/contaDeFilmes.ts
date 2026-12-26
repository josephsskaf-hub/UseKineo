// KINEO-CARTAO-DUAS-CONTAS-0511 [fundador 05/11, "1 sim"] — o que os créditos do plano fazem, nas duas contas: filmes padrão de 60 s OU filmes Kling 4.0.
// Nenhum número digitado: sai dos créditos do plano e dos créditos por motor. Puro. Guardião: scripts/test-precos-0511.mjs.
import { creditCostForDuration } from '@/lib/credits/engineCost'
import { creditsPerReferenceVideo } from '@/lib/marketingPrice'
import { kling4PaidCredits } from '@/lib/kling4PaidPricing'
import type { RegraDoCredito } from '@/lib/credits/regraDoCredito2701' // KINEO-CREDITO-POR-SEGUNDO-2612

export interface ContaDeFilmes { padrao60: number; kling60: number; kling15: number }

export function contaDeFilmes(credits: number, regra?: RegraDoCredito): ContaDeFilmes {
  const n = Number.isFinite(credits) ? Math.max(0, credits) : 0
  return {
    padrao60: Math.floor(n / creditsPerReferenceVideo('cinematic_ai', regra)),
    kling60: Math.floor(n / kling4PaidCredits(60)),
    kling15: Math.floor(n / kling4PaidCredits(15)),
  }
}

// PLANOS-TAMANHO-2512 [dono 25/12: "deixar mais claro o que a pessoa leva ali comprando"] — "1 film a month" não dizia de quantos segundos. A pessoa escolhe
// o tamanho e a conta dos três planos muda na hora. A tela abre em 15 s: é o tamanho do filme grátis que ela acabou de ver.
export const TAMANHOS_DO_FILME = [15, 30, 60] as const
export type TamanhoDoFilme = (typeof TAMANHOS_DO_FILME)[number]
export const TAMANHO_DE_ENTRADA: TamanhoDoFilme = 15
export const TAMANHO_ESCOLHIDO_EVENTO = 'pricing_film_length_selected'

/** Quantos créditos custa um filme padrão deste tamanho: o mesmo número que o servidor cobra. */
export function creditosPorFilme(segundos: TamanhoDoFilme, regra?: RegraDoCredito): number {
  return creditCostForDuration('cinematic_ai', true, segundos, regra)
}
/** Quantos filmes padrão deste tamanho cabem nos créditos do mês. */
export function filmesPorTamanho(credits: number, segundos: TamanhoDoFilme, regra?: RegraDoCredito): number {
  const n = Number.isFinite(credits) ? Math.max(0, credits) : 0
  return Math.floor(n / creditosPorFilme(segundos, regra))
}
