'use client'

import { useInterfaceLanguage, useUiCopy } from '@/components/InterfaceLanguage'
import { minutesLine } from '@/lib/credits/creditMinutes'
import type { RegraDoCredito } from '@/lib/credits/regraDoCredito2701' // KINEO-CREDITO-POR-SEGUNDO-2612
import { useRegraDaConta } from '@/lib/credits/regraNaTela2701' // KINEO-CREDITO-POR-SEGUNDO-2612

/** Presentation only: quantities and rounding belong to the billing-backed source. */
export default function CreditMinutesSummary({ credits, live = false, regra }: { credits: number; live?: boolean; /** Ausente = a da conta. */ regra?: RegraDoCredito }) {
  const daConta = useRegraDaConta()
  const language = useInterfaceLanguage()
  const ui = useUiCopy()
  const line = minutesLine(credits, undefined, ({ minutes, label }) =>
    ui('{minutes} min of {engine}')
      .replace('{minutes}', new Intl.NumberFormat(language, { maximumFractionDigits: 1 }).format(minutes))
      .replace('{engine}', label),
    regra ?? daConta,
  )
  if (!line) return null
  return (
    <div
      data-kineo="credit-minutes"
      aria-live={live ? 'polite' : undefined}
      aria-atomic={live ? true : undefined}
      lang={language}
      style={{ marginTop: 10, padding: '10px 12px', borderRadius: 10, background: 'var(--accent-soft)', color: 'var(--text)', overflowWrap: 'anywhere' }}
    >
      <ul className="credit-minutes-list">{line.split(" · ").map(item => <li key={item}>{item}</li>)}</ul>
      <p style={{ margin: '5px 0 0', fontSize: 12, lineHeight: 1.55, color: 'var(--muted)' }}>
        {ui('Alternative uses of the same credits, not added together.')}
      </p>
    </div>
  )
}
