// KINEO-CREDITO-POR-SEGUNDO-2612 — o que a página de confirmação do checkout diz sobre os créditos do plano, depois da virada. Quem chega por link, sem JavaScript, ou de
// uma aba que mostrava outra conta lê aqui o que o plano dá hoje, e o botão segue com a conta que esta página mostrou. Na versão de antes da virada: nada, a página de sempre.
import { INDIVIDUAL_PLAN_NAMES, type CheckoutPlanTier } from '../checkoutPricing'
import { filmesPorTamanho } from '../contaDeFilmes'
import { creditosDoPlano, regraDeQuemChega, regraNoCaixa } from '../credits/regraDoCredito2701'
import { filmCompleteOfferTier } from './filmComplete'

/** Dodo e PayPal não têm página de confirmação: sem a prova da conta que a pessoa viu, ela volta aos planos, que mostram a de hoje, e o botão de lá traz a prova. */
export const CREDITOS_DE_HOJE_PRIMEIRO = 'Plan credits changed on January 1, 2027. See what each plan gives now, then choose yours.'
/** A conta não pôde ser lida agora: sem saber por qual conta de créditos ela compra, nada é cobrado. */
export const CONTA_SEM_LEITURA = 'We could not read your account just now. Nothing was charged. Please try again.'

const NOMES: Record<CheckoutPlanTier, string> = { ...INDIVIDUAL_PLAN_NAMES, business: 'Business', autopilot: 'Autopilot', autopilot_lite: 'Autopilot Lite' }

/** O plano de um pedido de checkout que não diz qual: na Versão Completa, o da oferta dela; nos outros, o Creator de sempre. A rota vende por aqui, e a página de confirmação mostra o mesmo. */
export const planoSemNome = (query: URLSearchParams): 'starter' | 'basic' => (query.has('film_complete') ? filmCompleteOfferTier() : 'basic')

/** `linha` = créditos por mês e quantos filmes Standard de 15 s e de 1 min; `endereco` = o mesmo pedido, com a conta mostrada. Pacote e temporada não mudam com a conta. */
export function contaNaConfirmacao(query: URLSearchParams, agoraMs: number = Date.now()): { linha: string; endereco: string } | undefined {
  if (query.get('pack') || regraDeQuemChega(agoraMs) === 'filme') return undefined
  const regra = regraNoCaixa(agoraMs, query.get('cr')) ?? 'segundo'
  const pedido = query.get('tier') ?? planoSemNome(query), tier = Object.hasOwn(NOMES, pedido) ? (pedido as CheckoutPlanTier) : 'basic' // o mesmo padrão da rota
  const creditos = creditosDoPlano(tier, regra), curtos = filmesPorTamanho(creditos, 15, regra), longos = filmesPorTamanho(creditos, 60, regra), destino = new URLSearchParams(query)
  destino.set('cr', regra)
  return {
    linha: `${NOMES[tier]} gives you ${creditos} credits every month: ${curtos} standard ${curtos === 1 ? 'film' : 'films'} of 15 seconds, or ${longos} of 1 minute.`,
    endereco: `?${destino.toString().replace(/&/g, '&amp;')}`,
  }
}
