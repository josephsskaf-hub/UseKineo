// DUAS-ASSINATURAS-2612 — duas páginas de pagamento abertas antes de assinar, e as duas pagas: a mesma conta fica com duas assinaturas cobrando, e só a última vale nela. O site não
// escolhe qual cancelar nem devolve dinheiro. O webhook grava o par, e o /admin mostra a conta até uma das duas acabar. Nada aqui mexe em acesso, crédito ou cobrança.
export const DUAS_ASSINATURAS_2612 = 'two_active_subscriptions'
export const SEGUNDA_ACABOU_2612 = 'second_subscription_ended'
export const DUAS_ASSINATURAS_VERSAO_2612 = 'duas_assinaturas_2612_v1'
/** A compra sem login que caiu numa conta com plano ativo é o mesmo caso, com o registro dela (lib/growth/guestCheckout.ts): cobra, e não vale na conta. */
const SEM_LOGIN = 'guest_checkout_conflict'
/** O fim da assinatura que estava na conta já tem registro próprio, no webhook. */
const ACABOU = 'subscription_ended'
export const AVISOS_DE_DUAS_2612 = [DUAS_ASSINATURAS_2612, SEM_LOGIN, SEGUNDA_ACABOU_2612, ACABOU] as const

/** A marca de que a compra que abriu esta assinatura já entrou na conta, posta no webhook quando outra compra toma o lugar dela. A função grant_purchase_2612 do banco lê a mesma marca. */
export const marcaDeConcedida2612 = (assinatura: string): string => `checkout_granted:${assinatura}`

export type AvisoDeDuas = { name: string; user_id: string | null; created_at: string; nova?: string | null; outra?: string | null; sem_login?: string | null }
/** O que o painel lê de cada aviso: a assinatura dele, a outra do par e a da compra sem login. */
export const COLUNAS_DE_DUAS_2612 = 'id,name,user_id,created_at,nova:metadata->>subscription_ref,outra:metadata->>other_ref,sem_login:metadata->>stripe_subscription_id'

/**
 * As contas com duas assinaturas cobrando agora, da mais nova para a mais antiga. Sai da lista quando uma das duas acaba, ou quando a da compra sem login passa a ser a da conta.
 * `vale` = a que está ligada na conta: cancelar essa tira o acesso da pessoa.
 */
export function comDuasAssinaturas2612(avisos: readonly AvisoDeDuas[], assinaturaDe: ReadonlyMap<string, string | null | undefined>): { quem: string; desde: string; vale: string | null }[] {
  const acabaram = new Set(avisos.flatMap(a => ((a.name === SEGUNDA_ACABOU_2612 || a.name === ACABOU) && a.nova ? [a.nova] : [])))
  const abertas = new Map<string, string>()
  for (const a of avisos) {
    if (!a.user_id || (a.name !== DUAS_ASSINATURAS_2612 && a.name !== SEM_LOGIN)) continue
    if ([a.nova, a.outra, a.sem_login].some(s => s && acabaram.has(s)) || (a.sem_login && assinaturaDe.get(a.user_id) === a.sem_login)) continue
    const antes = abertas.get(a.user_id)
    if (!antes || Date.parse(a.created_at) > Date.parse(antes)) abertas.set(a.user_id, a.created_at)
  }
  return [...abertas].map(([quem, desde]) => ({ quem, desde, vale: assinaturaDe.get(quem) ?? null })).sort((a, b) => Date.parse(b.desde) - Date.parse(a.desde))
}
