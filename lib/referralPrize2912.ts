/** O prêmio da indicação é de quem já usa a casa. Enquanto os dois lados são contas sem compra, quem convidou precisa ter um filme pronto e 7 dias de conta; antes disso o prêmio espera, e a próxima visita confere de novo. */
export const REFERRAL_ACCOUNT_AGE_DAYS = 7

export interface LadoDaIndicacao { created_at?: string | null; has_paid?: boolean | null }

export function premioDaIndicacao(i: { convidou: LadoDaIndicacao; convidado: LadoDaIndicacao; filmesDeQuemConvidou: number; agora?: number }): 'ok' | 'referrer_no_video' | 'referrer_new_account' {
  if (i.convidou.has_paid === true || i.convidado.has_paid === true) return 'ok'
  if (!(i.filmesDeQuemConvidou >= 1)) return 'referrer_no_video'
  const idade = ((i.agora ?? Date.now()) - Date.parse(String(i.convidou.created_at ?? ''))) / 86_400_000
  return Number.isFinite(idade) && idade >= REFERRAL_ACCOUNT_AGE_DAYS ? 'ok' : 'referrer_new_account'
}
