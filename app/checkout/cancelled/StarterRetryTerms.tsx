'use client'

import { useEffect, useState } from 'react'
import { useInterfaceLanguage } from '@/components/InterfaceLanguage'
import { useSameFilmQuote } from '@/components/growth/useSameFilmQuote'
import { sameFilmCopy } from '@/lib/growth/ofertaMesmoFilme0712'
import { createClient } from '@/lib/supabase/client'
import { useRegraDaCompra } from '@/lib/credits/regraNaTela2701' // KINEO-CREDITO-POR-SEGUNDO-2612

const labels = {
  en: 'Review the amount and renewal at checkout.',
  pt: 'Confira o valor e a renovação no pagamento.',
  es: 'Consulta el importe y la renovación antes de pagar.',
  de: 'Betrag und Verlängerung vor der Zahlung prüfen.',
  fr: 'Vérifiez le montant et le renouvellement avant de payer.',
  it: 'Controlla importo e rinnovo prima di pagare.',
  ru: 'Проверьте сумму и условия продления перед оплатой.',
  he: 'בדקו את הסכום ואת החידוש לפני התשלום.',
  nl: 'Controleer het bedrag en de verlenging voor je betaalt.',
  pl: 'Sprawdź kwotę i odnowienie przed zapłatą.',
}

function ConfirmedTerms({ actor, lang, pending }: { actor: string; lang: string; pending: string }) {
  const quote = useSameFilmQuote(actor)
  const regra = useRegraDaCompra()
  if (!quote.ready || !quote.currency) return <p>{pending}</p>
  const ms = quote.remaining()
  const copy = sameFilmCopy(lang, quote.region, quote.currency, ms, regra, quote)
  return <>
    {quote.deadline !== null && !ms && <p role="status">{copy.expired}</p>}
    <p style={{ fontWeight: 700, margin: 0 }}>Starter · {copy.sub}</p>
    {copy.welcome && <p style={{ fontSize: '0.88rem', margin: '6px 0 0', lineHeight: 1.5 }}>
      {copy.welcome.terms} {copy.welcome.ends} <time role="timer" aria-live="off">{copy.welcome.clock}</time>
    </p>}
  </>
}

// A cancelled session is never evidence of an active discount. Only the
// server's current monthly Starter quote can display a reduced first payment.
export default function StarterRetryTerms() {
  const lang = useInterfaceLanguage('avisos')
  const pending = labels[lang as keyof typeof labels] ?? labels.en
  const [actor, setActor] = useState<string | null>(null)
  useEffect(() => {
    let active = true
    const auth = createClient().auth
    const { data } = auth.onAuthStateChange((_event, session) => {
      if (active) setActor(session?.user.id ?? null)
    })
    return () => { active = false; data.subscription.unsubscribe() }
  }, [])
  return <div data-starter-retry="" style={{ marginBottom: 14, lineHeight: 1.45, color: 'var(--text)' }}>
    {actor ? <ConfirmedTerms key={actor} actor={actor} lang={lang} pending={pending} /> : <p>{pending}</p>}
  </div>
}
