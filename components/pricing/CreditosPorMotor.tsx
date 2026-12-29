// KINEO-PRICING-CONFIANCA-3011 — UMA tabela por motor para os 3 planos, dentro do acordeão "See credits by engine" da /pricing (era uma
// tabela por cartão + as 3 do "Compare what each engine costs", cada uma atrás de um clique diferente). Cada número sai de
// planValueForPage(TIER_CREDITS[plano]), a mesma conta que o cartão usava; nada digitado. Mora fora da PricingClient de propósito:
// a página de preços não monta tabela própria desde KINEO-PRECOS-LIMPEZA-1510 (guardião test-pricing-diz-a-verdade-2026-09-27).
import { creditosDosPlanos, type RegraDoCredito } from '@/lib/credits/regraDoCredito2701'
import { creditCostForDuration } from '@/lib/credits/engineCost'
import { planValueForPage } from '@/components/pricing/PlanValueStage'
import NaLingua from '@/components/NaLingua'

const PLANOS = [
  { tier: 'starter', name: 'Starter' },
  { tier: 'basic', name: 'Creator' },
  { tier: 'pro', name: 'Studio' },
] as const

export default function CreditosPorMotor({ regra }: { regra: RegraDoCredito }) {
  const TIER_CREDITS = creditosDosPlanos(regra)
  const planos = PLANOS.map((p) => ({ ...p, value: planValueForPage(TIER_CREDITS[p.tier], regra) }))
  const tabela = (kind: 'films' | 'clips', titulo: string) => {
    const motores: Array<{ key: string; label: string; seconds: number }> = []
    for (const p of planos) for (const x of p.value[kind]) {
      const key = `${x.engine}:${x.label}`
      if (!motores.some((m) => m.key === key)) motores.push({ key, label: x.label, seconds: x.seconds })
    }
    if (!motores.length) return null
    return (
      <table className="pricing-engines-table">
        <caption>{titulo}</caption>
        <thead><tr><th scope="col">Engine</th>{planos.map((p) => <th scope="col" key={p.tier}>{p.name}</th>)}</tr></thead>
        <tbody>
          {motores.map((m) => (
            <tr key={m.key}>
              <th scope="row">{m.label} <span>· {m.seconds} s</span></th>
              {planos.map((p) => {
                const n = p.value[kind].find((x) => `${x.engine}:${x.label}` === m.key)?.count ?? 0
                return <td key={p.tier}>{n >= 1 ? n : '—'}</td>
              })}
            </tr>
          ))}
        </tbody>
      </table>
    )
  }
  return <NaLingua>
    <div className="pricing-engines-body" data-pricing-engines-body>
      {tabela('films', 'Narrated films a month, by engine')}
      {tabela('clips', 'Single AI clips a month, by engine')}
      <p>Each count assumes you spend the whole month of credits on that engine. Films and clips share one balance. A 15-second standard film costs {creditCostForDuration('cinematic_ai', true, 15, regra)} credits.</p>
    </div>
  </NaLingua>
}
