'use client'

import Take2Benefit from '@/components/pricing/Take2Benefit'
import { planAction } from '@/lib/growth/purchasePath0312'
import { createContext, useContext, type ReactNode } from 'react'
import { INDIVIDUAL_PLAN_NAMES as PLAN_NAMES, formatCheckoutMoney, getAnnualPrice, getTierPrice, type CheckoutCurrency, type PriceRegion } from '@/lib/checkoutPricing'
import { useCreditosDosPlanos, useRegraDaCompra } from '@/lib/credits/regraNaTela2701' // KINEO-CREDITO-POR-SEGUNDO-2612
import { contaDeFilmes } from '@/lib/contaDeFilmes'
import { planSettlementAmountMinor, settlementNote, type SettlementCurrency } from '@/lib/settlementCurrency'
import { pricingTierCardId } from '@/lib/growth/pricingTierHandoff'
import type { PricingPlanChoiceBilling } from '@/lib/growth/pricingPlanChoiceAttribution'
import PlanFilmExample from './PlanFilmExample'
import { useNaLingua } from '@/components/NaLingua'
import './pricing-plan-entry.css'

const PricingPlanEntryVisibility = createContext(false)

export function PricingPlanEntryProvider({ visible, children }: { visible: boolean; children: ReactNode }) {
  return <PricingPlanEntryVisibility.Provider value={visible}>{children}</PricingPlanEntryVisibility.Provider>
}

type EntryTier = keyof typeof PLAN_NAMES
const PLAN_ORDER: readonly EntryTier[] = ['starter', 'basic', 'pro']
const CREATOR_FIRST: readonly EntryTier[] = ['basic', 'starter', 'pro']

export default function PricingPlanEntry({
  billing, currency, region, settlement, creatorFirst, onChoose, selected, onBuy, pending, note,
}: {
  billing: PricingPlanChoiceBilling
  currency: CheckoutCurrency | null
  region: PriceRegion
  settlement: SettlementCurrency
  creatorFirst: boolean
  selected?: EntryTier
  onBuy?: (tier: EntryTier) => void
  pending?: boolean
  onChoose: (tier: EntryTier) => void
  /** KINEO-INDIA-B-0912 — uma linha extra por plano (o preço em ₹ do teste da Índia, montado pela página com o que o servidor manda). */
  note?: (tier: EntryTier) => ReactNode
}) {
  const visible = useContext(PricingPlanEntryVisibility)
  const naLingua = useNaLingua()
  const regra = useRegraDaCompra(), TIER_CREDITS = useCreditosDosPlanos() // KINEO-CREDITO-POR-SEGUNDO-2612
  if (!visible && !selected) return null
  const annual = billing === 'annual'
  const readAmount = annual ? getAnnualPrice : getTierPrice
  const period = annual ? 'yr' : 'mo'

  return naLingua(<section className="pricing-plan-entry" aria-labelledby="pricing-plan-entry-title">
    <div className="pricing-plan-entry-heading">
      <h2 id="pricing-plan-entry-title">Compare starting prices</h2>
      <span>Standard prices before offers</span>
    </div>
    <ul className="pricing-plan-entry-list">
      {(creatorFirst ? CREATOR_FIRST : PLAN_ORDER).map(tier => {
        const name = PLAN_NAMES[tier]
        const films = contaDeFilmes(TIER_CREDITS[tier], regra).padrao60
        const amount = currency === null ? null : formatCheckoutMoney(currency, readAmount(tier, currency, region))
        const localAmount = currency !== null && settlement === 'brl' ? settlementNote(
          planSettlementAmountMinor(tier, billing, settlement, readAmount(tier, 'usd', region)), settlement, period,
        ) : null
        return <li key={tier} aria-current={selected === tier ? 'true' : undefined}
          className={selected === tier ? 'ring-2 ring-[var(--accent)]' : undefined}>
          <div className="pricing-plan-entry-plan">
            <h3>{name}</h3>
            <span>{films} standard {films === 1 ? 'film' : 'films'} per month · 60 s</span>
            <Take2Benefit tier={tier} />
          </div>
          <div className="pricing-plan-entry-price">
            {amount === null ? <>
              <span className="pricing-plan-entry-placeholder" aria-hidden="true">—</span>
              <span className="sr-only">Loading price</span>
            </> : <strong>{amount}</strong>}
            <span>{annual ? 'per year' : 'per month'}</span>
          </div>
          {onBuy && selected ? <button type="button" className="pricing-plan-entry-choose"
            data-selected={selected === tier} disabled={pending || !amount}
            onClick={() => onBuy(tier)}>
            {planAction(name)}
          </button> : <a className="pricing-plan-entry-choose" href={'#' + pricingTierCardId(tier)} onClick={() => onChoose(tier)}>
            See {name}
          </a>}
          {(localAmount || selected) && <span className="pricing-plan-entry-settlement"
            aria-hidden={localAmount ? undefined : true}>{localAmount || '\u00a0'}</span>}
          {note ? note(tier) : null}
          {onBuy && selected && <PlanFilmExample tier={tier} />}
        </li>
      })}
    </ul>
    <Take2Benefit />
  </section>)
}
