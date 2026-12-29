/** O prêmio da indicação, dos dois lados, sai quando a pessoa convidada compra um plano ou créditos: conta falsa não compra. Quem foi convidado até 28/12/2026 continua com a promessa de antes, o primeiro filme pronto. */
export const REFERRAL_PURCHASE_SINCE = '2026-12-29T03:00:00Z'

export function premioDaIndicacao(i: { convidado: { created_at?: string | null; has_paid?: boolean | null }; filmesDoConvidado: number }): 'ok' | 'friend_no_purchase' | 'no_video' {
  if (i.convidado.has_paid === true) return 'ok'
  if (!(Date.parse(String(i.convidado.created_at ?? '')) < Date.parse(REFERRAL_PURCHASE_SINCE))) return 'friend_no_purchase'
  return i.filmesDoConvidado >= 1 ? 'ok' : 'no_video'
}
