import { PLANS } from '@/lib/pricing'
import { DURATION_REFERENCE_SECONDS, type Quality } from '@/lib/credits/engineCost'
import { creditCostForDuration } from '@/lib/credits/vitrine2701' // KINEO-CREDITO-VITRINE-2612
import { enginePaused } from '@/lib/engineLaunch'
import { STANDARD_FILM_NAME } from '@/lib/seo/citacoesRotina1711'

export const SORA_API_SHUTDOWN = 'Sora 2 shut down on September 24, 2026'
export const SORA_API_SOURCE = 'https://developers.openai.com/api/docs/deprecations'
export const SORA_REPLACEMENTS = ([
  { name: STANDARD_FILM_NAME, quality: 'cinematic_ai', key: 'seedance' },
  { name: 'Kling 4.0', quality: 'cinematic_hollywood', key: 'hollywood' }, // KINEO-MOTORES-SAEM-0511
  { name: 'MiniMax H3', quality: 'cinematic_h3', key: 'h3' }, // KINEO-MOTORES-SAEM-0511: no lugar do Veo 3.1
  // KINEO-OMNI-FORA-2026-10-12 — a linha do Omni Flash saiu (motor fora da oferta, lib/engineLaunch.ts
  // OFFER_RETIRED_ENGINE_KEYS). A coluna de pausa continua derivada do portão comum para os motores que ficaram.
] as const).map(engine => {
  const credits = creditCostForDuration(engine.quality as Quality, true, DURATION_REFERENCE_SECONDS)
  return { ...engine, credits, paused: enginePaused(engine.key),
    // Allocated monthly credit value, NOT a new one-off film price.
    allocatedUsd: credits * PLANS.pro.price / PLANS.pro.credits }
})
