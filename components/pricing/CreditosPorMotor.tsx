// KINEO-PRICING-CONFIANCA-3011 — UMA tabela por motor para os 3 planos, dentro do acordeão "See credits by engine" da /pricing (era uma
// tabela por cartão + as 3 do "Compare what each engine costs", cada uma atrás de um clique diferente). Cada número sai de
// planValueForPage(TIER_CREDITS[plano]), a mesma conta que o cartão usava; nada digitado. Mora fora da PricingClient de propósito:
// a página de preços não monta tabela própria desde KINEO-PRECOS-LIMPEZA-1510 (guardião test-pricing-diz-a-verdade-2026-09-27).
import { useCreditosDosPlanos, useRegraDaCompra } from '@/lib/credits/regraNaTela2701' // KINEO-CREDITO-POR-SEGUNDO-2612
import { creditCostForDuration } from '@/lib/credits/engineCost'
import { planValueForPage } from '@/components/pricing/PlanValueStage'
import { useNaLingua } from '@/components/NaLingua'

const PLANOS = [
  { tier: 'starter', name: 'Starter' },
  { tier: 'basic', name: 'Creator' },
  { tier: 'pro', name: 'Studio' },
] as const

export const CREDITOS_POR_MOTOR_CSS = `.pricing-engines{max-width:760px;margin:10px auto 6px;border-top:1px solid var(--border);border-bottom:1px solid var(--border)}.pricing-engines>summary{min-height:44px;padding:12px 0;cursor:pointer;text-align:center;font-size:14px;font-weight:650;color:var(--text)}.pricing-engines-body{padding:4px 0 16px;overflow-x:auto}.pricing-engines-table{width:100%;min-width:420px;border-collapse:collapse;margin:8px 0 14px;font-size:13px;color:var(--text)}.pricing-engines-table caption{text-align:left;font-weight:700;padding:6px 0;color:var(--text)}.pricing-engines-table th,.pricing-engines-table td{padding:7px 8px;border-bottom:1px solid var(--border);text-align:right}.pricing-engines-table th:first-child{text-align:left;font-weight:600}.pricing-engines-table th span{font-weight:400;color:var(--muted)}.pricing-engines-body>p{font-size:12.5px;line-height:1.5;color:var(--muted);margin:0}`

export default function CreditosPorMotor() {
  const naLingua = useNaLingua()
  const regra = useRegraDaCompra(), TIER_CREDITS = useCreditosDosPlanos()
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
  return naLingua(
    <div className="pricing-engines-body" data-pricing-engines-body>
      {tabela('films', 'Narrated films a month, by engine')}
      {tabela('clips', 'Single AI clips a month, by engine')}
      <p>Each count assumes you spend the whole month of credits on that engine. Films and clips share one balance. A 15-second standard film costs {creditCostForDuration('cinematic_ai', true, 15, regra)} credits.</p>
    </div>
  )
}
