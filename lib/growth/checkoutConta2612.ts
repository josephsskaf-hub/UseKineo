// KINEO-CREDITO-POR-SEGUNDO-2612 — o que a página de confirmação do checkout diz sobre os créditos do plano, depois da virada. Quem chega por link, sem JavaScript, ou de
// uma aba que mostrava outra conta lê aqui o que o plano dá hoje, e o botão segue com a conta que esta página mostrou. Na versão de antes da virada: nada, a página de sempre.
import { INDIVIDUAL_PLAN_NAMES, type CheckoutPlanTier } from '../checkoutPricing'
import { creditCostForDuration } from '../credits/engineCost'
import { creditosDoPlano, regraDeQuemChega, regraNoCaixa } from '../credits/regraDoCredito2701'

/** Dodo e PayPal não têm página de confirmação: sem a prova da conta que a pessoa viu, ela volta aos planos, que mostram a de hoje, e o botão de lá traz a prova. */
export const CREDITOS_DE_HOJE_PRIMEIRO = 'Plan credits changed on January 1, 2027. See what each plan gives now, then choose yours.'

const NOMES: Record<CheckoutPlanTier, string> = { ...INDIVIDUAL_PLAN_NAMES, business: 'Business', autopilot: 'Autopilot', autopilot_lite: 'Autopilot Lite' }

/** `linha` = créditos por mês e quantos filmes Standard de 15 s e de 1 min; `endereco` = o mesmo pedido, com a conta mostrada. Pacote e temporada não mudam com a conta. */
export function contaNaConfirmacao(query: URLSearchParams, agoraMs: number = Date.now()): { linha: string; endereco: string } | undefined {
  if (query.get('pack') || regraDeQuemChega(agoraMs) === 'filme') return undefined
  const regra = regraNoCaixa(agoraMs, query.get('cr')) ?? 'segundo'
  const pedido = query.get('tier') ?? '', tier = Object.hasOwn(NOMES, pedido) ? (pedido as CheckoutPlanTier) : 'basic' // o mesmo padrão da rota
  const creditos = creditosDoPlano(tier, regra), filmes = (segundos: number) => Math.floor(creditos / creditCostForDuration('cinematic_ai', true, segundos, regra))
  const curtos = filmes(15), longos = filmes(60), destino = new URLSearchParams(query)
  destino.set('cr', regra)
  return {
    linha: `${NOMES[tier]} gives you ${creditos} credits every month: ${curtos} standard ${curtos === 1 ? 'film' : 'films'} of 15 seconds, or ${longos} of 1 minute.`,
    endereco: `?${destino.toString().replace(/&/g, '&amp;')}`,
  }
}
