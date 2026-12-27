// TROCA-BONITA-2712 — o que a caixa da troca de plano mostra (components/pricing/TrocaDePlano2712.tsx). Puro: recebe a pergunta com a prévia do servidor (PlanSwitchAsked) e devolve os textos prontos, na língua da
// pessoa. Nenhum valor nasce aqui: cada um é o da prévia, o mesmo da pergunta em texto (planSwitch.ts), que continua existindo e serve de reserva.
import { CARTAS } from '@/lib/cartasDosPlanos'
import { fillCopy } from '@/lib/billing/subscriberUpgrade'
import { PLANS } from '@/lib/pricing'
import { PLAN_SWITCH_COPY, switchDateLabel, switchMoneyLabel, switchOffReason, type PlanSwitchAsked, type PlanSwitchTier } from '@/lib/growth/planSwitch'

/** As frases novas da caixa. Cada uma é chave de lib/ui/refinementCopy.json (16 línguas) e de lib/ui/interface/he.ts. */
export const CAIXA_DA_TROCA_COPY = {
  today: 'today',
  newMonth: 'New month starts now',
  oneMonth: '{plan}, one month',
  unused: 'Unused part of {plan}',
  used: 'You used {used} of {quota} credits this month',
  daysLeft: 'The days left in your current month',
  added: 'Credits added now',
  have: 'You have {credits}',
  total: '{total} in total',
  next: 'Next payment: {price} on {date}. Cancel anytime.',
  pay: 'Pay {today} and switch',
  keep: 'Keep {plan}',
  paid: 'Already paid',
  nothingNow: 'Nothing is charged now',
  finish: 'Finish the switch',
  switchTo: 'Switch to {plan}',
  done: 'You’re on {plan}',
  ready: '{credits} credits ready to use',
  goOn: 'Continue my film',
} as const
/** As que o site já tinha, em todas as línguas dele. */
export const CAIXA_DA_TROCA_DE_SEMPRE = { switching: 'Switching…', notNow: 'Not now', close: 'Close', makeFilm: 'Make a film' } as const

type Lingua = (text: string) => string
type Pedaco = { texto: string; forte?: true }
/** Um texto com {chaves}, em pedaços: cada valor vem à parte, para a caixa escrever em destaque sem que a frase mude de ordem em nenhuma língua. */
export const emPedacos = (modelo: string, valores: Readonly<Record<string, string>>): Pedaco[] =>
  modelo.split(/(\{\w+\})/).filter(Boolean).map((p) => (p[0] === '{' && p.slice(1, -1) in valores ? { texto: valores[p.slice(1, -1)], forte: true } : { texto: p }))

export type CaixaDaTroca = {
  /** 'conta' = o valor de hoje e a conta dele; 'paga' = já foi paga, e só falta terminar; 'texto' = a pergunta de sempre, em texto. */
  jeito: 'conta' | 'paga' | 'texto'
  titulo: string
  de: string | null
  para: string
  /** O valor de hoje, inteiro e em partes ("$", "29", "50"), e o que vai ao lado dele. */
  hoje: { valor: string; partes: string[] | null; aoLado: string } | null
  linhas: { nome: string; porque?: string; valor: string; menos?: true }[]
  /** Usou tudo: por que não há o que tirar. */
  nada: string | null
  creditos: { mais: number; tem: number; total: number } | null
  proxima: Pedaco[] | null
  texto: string[]
  sim: Pedaco[]
  nao: string
}

export function caixaDaTroca({ from, to, planName, preview: p }: PlanSwitchAsked, texto: string, ui: Lingua): CaixaDaTroca {
  const C = CAIXA_DA_TROCA_COPY, de = from ? PLANS[from].name : null, plan = planName
  const dinheiro = (minor: number) => switchMoneyLabel(p?.currency ?? 'usd', minor), diz = (frase: string, valores: Record<string, string | number> = { plan }) => fillCopy(ui(frase), valores)
  const porque = p ? switchOffReason(p) : null, sai = porque && porque !== PLAN_SWITCH_COPY.offNone && p?.off ? p.off : null, sobe = p?.direction === 'upgrade'
  // A conta só vai para a tela quando fecha: o plano novo menos o que sai é o que será cobrado hoje. Com outra coisa na fatura (um cupom que ainda vale, um acerto à espera), quem explica é o texto.
  const fecha = sobe && de !== null && p.chargedNowMinor === p.monthlyMinor - (sai?.minor ?? 0)
  const jeito = p?.alreadyPaid ? 'paga' : fecha ? 'conta' : 'texto'
  const numeros = p && jeito !== 'texto' ? p : null, hoje = numeros ? dinheiro(numeros.chargedNowMinor) : null, total = numeros ? numeros.creditsTotal ?? numeros.creditsAfterPayment : 0
  return {
    jeito, de, para: plan, titulo: diz(C.switchTo),
    hoje: hoje ? { valor: hoje, partes: /^(\D+?)\s*(\d+)[.,](\d\d)$/.exec(hoje)?.slice(1) ?? null, aoLado: ui(jeito === 'paga' ? C.nothingNow : C.newMonth) } : null,
    linhas: numeros ? [
      { nome: diz(C.oneMonth), valor: jeito === 'paga' ? ui(C.paid) : dinheiro(numeros.monthlyMinor) },
      ...(sai && de ? [{ nome: diz(C.unused, { plan: de }), porque: sai.by === 'days' ? ui(C.daysLeft) : diz(C.used, { used: sai.used, quota: sai.quota }), valor: `−${dinheiro(sai.minor)}`, menos: true as const }] : []),
    ] : [],
    nada: numeros?.off && porque === PLAN_SWITCH_COPY.offNone ? diz(porque, { quota: numeros.off.quota }) : null,
    creditos: numeros ? { mais: numeros.creditsAfterPayment, tem: total - numeros.creditsAfterPayment, total } : null,
    proxima: numeros?.renewsAt ? emPedacos(ui(C.next), { price: dinheiro(numeros.monthlyMinor), date: switchDateLabel(numeros.renewsAt) }) : null,
    texto: jeito === 'texto' ? texto.split(/\n{2,}/) : [],
    sim: jeito !== 'paga' && sobe && p.chargedNowMinor > 0 ? emPedacos(ui(C.pay), { today: dinheiro(p.chargedNowMinor) }) : [{ texto: jeito === 'paga' ? ui(C.finish) : diz(C.switchTo) }],
    nao: jeito === 'paga' || !de ? ui(CAIXA_DA_TROCA_DE_SEMPRE.notNow) : diz(C.keep, { plan: de }),
  }
}

const ESCADA: readonly PlanSwitchTier[] = ['starter', 'basic', 'pro', 'business'], CABEM = 9, FICAM = 3
/** As que abrem o leque de cada plano, da frente para trás. O resto vem na ordem da página de planos. */
const ABREM: Readonly<Record<PlanSwitchTier, readonly string[]>> = { starter: [], basic: ['raposinha', 'neve', 'manta'], pro: ['farol', 'vulcao', 'robo', 'aguia', 'mergulho', 'penhasco'], business: ['navio', 'menina', 'aguia', 'surfe', 'penhasco'] }
/** O Business não tem cartas próprias: são as do Studio, em outra ordem. */
const doPlano = (tier: PlanSwitchTier): readonly string[] => [...new Set([...ABREM[tier], ...CARTAS[tier === 'business' ? 'pro' : tier].filmes])]

/**
 * As cartas do leque, da frente para trás. Quem sobe: a da frente é do plano novo e chega por último, as três de trás dela são as que a pessoa já tinha e ficam, e as outras chegam (`chega` = em que ordem).
 * Quem desce vê só as do plano novo, e nada chega.
 */
export function lequeDaTroca(from: PlanSwitchTier | null, to: PlanSwitchTier): { filme: string; chega: number | null }[] {
  const [frente, ...atras] = doPlano(to)
  if (from && ESCADA.indexOf(to) < ESCADA.indexOf(from)) return [frente, ...atras].slice(0, CABEM).map((filme) => ({ filme, chega: null }))
  const ficam = from ? doPlano(from).filter((f) => f !== frente).slice(0, FICAM) : [], chegam = atras.filter((f) => !ficam.includes(f)).slice(0, CABEM - 1 - ficam.length)
  return [{ filme: frente, chega: chegam.length + 1 }, ...ficam.map((filme) => ({ filme, chega: null })), ...chegam.map((filme, chega) => ({ filme, chega }))]
}
