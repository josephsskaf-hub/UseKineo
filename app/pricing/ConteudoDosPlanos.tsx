import type { ReactNode } from 'react'
import { CitationDetails, CitationDirectAnswer } from '@/components/seo/TrafficCitation2310'
import CreditosPorMotor from '@/components/pricing/CreditosPorMotor'
import TwoProductsPricing from '@/components/pricing/TwoProductsPricing'
import { PRECOS_DOIS_PRODUTOS_PUBLIC } from '@/lib/pricingTwoProducts'
import type { RegraDoCredito } from '@/lib/credits/regraDoCredito2701'
import { TabelasDosPlanos } from '@/components/pricing/TabelasDosPlanos'

// As tabelas saem no HTML, inclusive fechadas. A compra e as citações usam a mesma leitura da conta.
export default function ConteudoDosPlanos({ regra, children }: { regra: RegraDoCredito; children: ReactNode }) {
  const motores = <>
    <CreditosPorMotor regra={regra} />
    {PRECOS_DOIS_PRODUTOS_PUBLIC ? <TwoProductsPricing regra={regra} /> : null}
  </>
  const referencia = <>
    <CitationDirectAnswer page="home" />
    <CitationDetails page="home" regra={regra} />
  </>
  return <TabelasDosPlanos motores={motores} referencia={referencia}>{children}</TabelasDosPlanos>
}
