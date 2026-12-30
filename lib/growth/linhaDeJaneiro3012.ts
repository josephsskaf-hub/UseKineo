// JANEIRO-50-3012 · a linha discreta com o preço de janeiro, onde o visitante sem conta decide: a home, as páginas de resposta e /create/film.
// Diz só o que o checkout cobra de quem compra sem conta, pela mesma regra e na mesma hora (lib/billing/monthlyFirstMonthOffer). Fora de janeiro não existe.
import { TIER_PRICES, formatCheckoutMoney } from '@/lib/checkoutPricing'
import { JANUARY_2027_ENDS_AT, JANUARY_2027_STARTS_AT, MONTHLY_FIRST_MONTH_3H_LIVE, monthlyFirstMonthMinor, monthlyFirstMonthWindow } from '@/lib/billing/monthlyFirstMonthOffer'

/** O clique, com o lugar e a página. Nunca o texto que a pessoa escreveu. */
export const LINHA_DE_JANEIRO_CLIQUE = 'january_plan_line_clicked'
export const LINHA_DE_JANEIRO_DESTINO = '/pricing?billing=monthly'
export type LugarDaLinha = 'home' | 'answer_top' | 'answer_end' | 'create_film'

/** O que uma página desenhada a cada pedido já sabe pela hora do servidor: quanto sai do 1º mês de quem não tem conta e quanto falta para acabar. null = sem linha. */
export type JaneiroDaPagina = { percentOff: number; msLeft: number } | null
export function janeiroParaVisitante(nowMs: number): JaneiroDaPagina {
  const w = monthlyFirstMonthWindow({ live: MONTHLY_FIRST_MONTH_3H_LIVE, signedIn: false, accountCreatedAt: null, hasPaid: null, nowMs })
  return w?.campaign === 'january' ? { percentOff: w.percentOff, msLeft: w.endsAtMs - nowMs } : null
}

/** O 1º mês do plano mais barato, na conta do checkout. */
export function precoDaLinha(percentOff: number): string {
  return formatCheckoutMoney('usd', monthlyFirstMonthMinor(TIER_PRICES.starter.usd, percentOff))
}

/** Página pronta de antemão (o mesmo HTML para todos): em janeiro, sem sessão neste navegador, guarda o lugar da linha antes do primeiro desenho. O texto só entra com a resposta do servidor.
 *  É o único ponto que olha a hora do aparelho, porque a do servidor ainda não chegou, e ele só decide um espaço vazio: com a hora errada, a linha entra sem o lugar guardado, ou o lugar some. Preço, nunca. */
export const GUARDA_O_LUGAR = `(function(p){var d=Date.now();if(d>=${Date.parse(JANUARY_2027_STARTS_AT)}&&d<${Date.parse(JANUARY_2027_ENDS_AT)}&&!/(^|; )sb-[^=]*auth-token/.test(document.cookie))p.hidden=false})(document.currentScript.previousElementSibling)`
