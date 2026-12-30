'use client'

import { usePlanPercent } from '@/components/pricing/usePrimeiroMes'
import { UiLabel } from '@/components/InterfaceLanguage'
import KineoBolt from '@/components/KineoBolt'

// sprint-assinaturas #13 — a parede de "zerou o saldo" para quem NAO pode
// comprar recarga (trial/free/starter) no /images e no /audio. Ate hoje o 402
// abria o CreditsTopupModal para qualquer plano; o pack levava ao
// `topup_requires_creator_plus` do checkout e a pessoa caia no /pricing com
// erro vermelho. Este modal mostra os 3 planos com o numero que importa para
// ela ("40 cr/mo = 20 images") e manda ao /pricing com utm. Numeros e copy vem
// de lib/credits/outOfCreditsPlans.ts (derivados; nunca digitados aqui).
// Creator/Studio continuam no CreditsTopupModal — quem decide e o chamador,
// pela mesma regra do checkout (outOfCreditsDestination).
import { useEffect, useRef } from 'react'
import { trackEvent } from '@/lib/analytics'
import {
  outOfCreditsBody,
  outOfCreditsHeadline,
  outOfCreditsPricingHref,
  planRowLabel,
  planRowsForUnit,
  type OutOfCreditsProduct,
} from '@/lib/credits/outOfCreditsPlans'
import { useRegraDaCompra } from '@/lib/credits/regraNaTela2701' // KINEO-CREDITO-VITRINE-2612
import { useMetadeDeJaneiro } from '@/components/pricing/usePrimeiroMes'
import { precoDoMes } from '@/lib/billing/precoDoMes3012'

export default function OutOfCreditsPlansModal({
  product,
  unitCost,
  credits,
  plan,
  madeThisSession,
  onClose,
}: {
  product: OutOfCreditsProduct
  unitCost: number
  credits: number | null
  plan: string
  madeThisSession: number
  onClose: () => void
}) {
  const rows = planRowsForUnit(unitCost, useRegraDaCompra()) // KINEO-CREDITO-VITRINE-2612
  const percent = usePlanPercent(useMetadeDeJaneiro())
  const href = outOfCreditsPricingHref(product)
  const trackedRef = useRef(false)

  useEffect(() => {
    if (trackedRef.current) return
    trackedRef.current = true
    void trackEvent(`${product}_paywall_shown`, {
      reason: 'insufficient_402',
      destination: 'pricing',
      plan,
      credits,
      unit_cost: unitCost,
      made_this_session: madeThisSession,
    })
  }, [product, plan, credits, unitCost, madeThisSession])

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center p-4"
      style={{ background: 'var(--modal-overlay)', backdropFilter: 'blur(6px)' }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      data-kineo-modal="OutOfCreditsPlansModal"
      role="dialog"
      aria-modal="true"
      aria-label="Out of credits"
      data-out-of-credits={product}
    >
      <div
        className="w-full max-w-md rounded-2xl p-7 relative"
        style={{ background: 'var(--card2)', border: '1px solid var(--border2)', boxShadow: 'var(--modal-shadow)' }}
      >
        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute top-4 right-4 w-8 h-8 rounded-lg flex items-center justify-center text-sm"
          style={{ background: 'var(--card2)', border: '1px solid var(--border)', color: 'var(--muted)', cursor: 'pointer' }}
        >
          <span aria-hidden="true">✕</span>
        </button>
        <h2 className="text-xl font-black mb-1 tracking-tight" style={{ color: 'var(--text)', paddingRight: 36 }}>
          {outOfCreditsHeadline(product, madeThisSession)}
        </h2>
        <p className="text-sm mb-5" style={{ color: 'var(--muted)', lineHeight: 1.5 }}>
          {outOfCreditsBody({ product, destination: 'pricing', credits, unitCost })}
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 16 }}>
          {rows.map((r) => (
            <div
              key={r.tier}
              data-plan-row={r.tier}
              style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8,
                padding: '9px 12px', borderRadius: 10, fontSize: 13,
                background: r.highlighted ? 'var(--accent-soft)' : 'var(--card)',
                border: r.highlighted ? '1px solid var(--border2)' : '1px solid var(--border)',
                color: 'var(--text)',
              }}
            >
              <span style={{ fontWeight: 800 }}>{r.name}</span>
              <span style={{ color: 'var(--muted)' }}>
                {r.credits} cr/mo = <b style={{ color: r.highlighted ? 'var(--accent)' : 'inherit' }}>{planRowLabel(product, r).split(' = ')[1]}</b>
              </span>
              {percent(r.tier) > 0
                ? <span style={{ textAlign: 'right', lineHeight: 1.35, whiteSpace: 'nowrap' }}><b style={{ fontWeight: 800 }}>{precoDoMes(r.tier, percent(r.tier)).today}</b><br /><small style={{ color: 'var(--muted)' }}>then {r.price}/mo</small></span>
                : <span style={{ fontWeight: 800 }}>{r.price}/mo</span>}
            </div>
          ))}
        </div>

        <a
          href={href}
          onClick={() => {
            void trackEvent(`${product}_paywall_cta`, {
              reason: 'insufficient_402',
              destination: 'pricing',
              plan,
              credits,
              unit_cost: unitCost,
            })
          }}
          className="block w-full text-center rounded-xl py-3 font-black text-sm"
          style={{ background: 'var(--indigo)', color: 'var(--on-accent)', textDecoration: 'none' }}
        >
          <KineoBolt /> <UiLabel>See plans</UiLabel>
        </a>
        <p style={{ fontSize: '0.74rem', color: 'var(--muted)', textAlign: 'center', margin: '12px 0 0' }}>
          Every plan works across video, images and audio — one balance.
        </p>
      </div>
    </div>
  )
}
