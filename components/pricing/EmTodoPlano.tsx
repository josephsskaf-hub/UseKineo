'use client'

// O que vem em qualquer plano, em uma linha, logo abaixo dos três. As frases são as da lista completa, que continua no fim da página.
import { UiLabel } from '@/components/InterfaceLanguage'
import { PRICING_INCLUI_0511 } from './PricingIncludes0511'

const EM_TODO_PLANO = ['No watermark on your videos', 'Voice, captions and music included on every film', 'Commercial use: you own the videos you make'] as const satisfies readonly (typeof PRICING_INCLUI_0511)[number][]

export default function EmTodoPlano() {
  return <ul className="pc-todo-plano" data-testid="pricing-every-plan">
    {EM_TODO_PLANO.map(linha => <li key={linha}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4.5 10.6l3.6 3.6 7.4-8" /></svg><UiLabel>{linha}</UiLabel></li>)}
  </ul>
}
