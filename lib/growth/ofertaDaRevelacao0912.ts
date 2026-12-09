// KINEO-FILME-PRONTO-0912 — qual oferta a revelação do e-mail mostra. A MESMA régua da tela de pronto (GenerateClient:
// decideFilmDeliveryOffer + film60UpsellEligible), com o que o banco guarda do filme e do perfil:
//   · 'full_version' — conta que não paga + filme curto grátis (abaixo dos 35 s da versão completa) → FilmReadyFullVersionUpsell;
//   · 'next_film'    — conta que não paga, filme de outro tipo → FilmDeliveryPlanOffer ("Make another film" → planos);
//   · 'none'         — assinante, plano não lido (falha fechada) ou filme não entregue.
import { film60UpsellEligible, isNonPayingAccount } from '@/lib/growth/filmReady60s'
import { FILM_COMPLETE_TARGET_SECONDS } from '@/lib/growth/filmComplete'

export type OfertaDaRevelacao = 'full_version' | 'next_film' | 'none'

export function ofertaDaRevelacao(input: { plan: unknown; hasPaid: unknown; quality: unknown; seconds: unknown; delivered: boolean }): OfertaDaRevelacao {
  if (!input.delivered) return 'none'
  if (!isNonPayingAccount({ plan: input.plan, hasPaid: input.hasPaid })) return 'none'
  const s = typeof input.seconds === 'number' && Number.isFinite(input.seconds) ? input.seconds : NaN
  const curta = s > 0 && s < FILM_COMPLETE_TARGET_SECONDS
  if (curta && film60UpsellEligible({ plan: input.plan, hasPaid: input.hasPaid, quality: input.quality, seconds: s, delivered: true })) return 'full_version'
  return 'next_film'
}
