'use client'
import { monthlyCredits, planTerms } from '@/lib/billing/planTerms'
import { creditosDoPlano } from '@/lib/credits/regraDoCredito2701'
import type { ReactNode } from 'react'
import type { Quality } from '@/lib/credits/engineCost'
import { mrrFilmCapacity, MRR_EPISODE_VALUE_ENABLED, MRR_EPISODE_VERSION, MRR_TIERS } from '@/lib/growth/mrrRevenueFollowthrough'
import { engineName, planName, supportsPlanFitQuality } from '@/lib/growth/planFit'
import { useMrrVisible } from '@/lib/growth/useMrrVisible'
import { useRegraDaCompra } from '@/lib/credits/regraNaTela2701' // KINEO-CREDITO-POR-SEGUNDO-2612
import { precoDoMes } from '@/lib/billing/precoDoMes3012'

/** Enhances the existing written-episode card; keeps its generation/checkout buttons and ownership intact. */
/** `januaryPercent` = quanto sai do 1º mês desta pessoa em janeiro de 2027, dito pelo servidor; 0 = o preço de sempre. */
export default function MrrEpisodeValue({ children, eligible, quality, seconds, januaryPercent = 0 }: {
  children: ReactNode; eligible: boolean; quality: Quality; seconds: number; januaryPercent?: number
}) {
  const enabled = MRR_EPISODE_VALUE_ENABLED && eligible && supportsPlanFitQuality(quality)
  const { root, gesture } = useMrrVisible('mrr_episode_value', MRR_EPISODE_VERSION, enabled)
  const regra = useRegraDaCompra()
  const plan = enabled ? MRR_TIERS.map(t => mrrFilmCapacity(t, quality, seconds, regra)).find(p => p && p.films >= 1) : null
  if (!plan || !supportsPlanFitQuality(quality)) return <>{children}</>
  const credits = creditosDoPlano(plan.tier, regra)
  const offer = precoDoMes(plan.tier, januaryPercent)
  return <div ref={root} data-mrr-episode-value style={{ width: '100%', maxWidth: 460, margin: '0 auto' }} onClickCapture={event => {
    if ((event.target as HTMLElement).closest('button,a')) gesture()
  }}>
    {children}
    <p style={{ fontSize: 12, lineHeight: 1.5, margin: '8px 0', color: 'var(--muted2)' }}>
      {offer.first ? planTerms(planName(plan.tier), offer.first, offer.full, credits).line : `${planName(plan.tier)} · ${plan.price}/month. ${monthlyCredits(credits)}`}
      {' '}Up to {plan.films} {seconds}s {engineName(quality)} films/month.
      {' '}Uses the full monthly credit allowance for this engine and duration, without extras. Review the next episode before generating.
    </p>
  </div>
}
