'use client'
import { useEffect } from 'react'
import { trackEvent } from '@/lib/analytics'
import { freeFilmNoticeCopy } from '@/lib/entrega/freeFilmNotice2212'

/** KINEO-AVISO-GRATIS-2212 — shown instead of "Generation failed" when the server refuses a free film. There is no Retry here on purpose.
 *  The title and the first sentence are the page heading (GenerateClient, cabecalhoDaEtapa). */
export default function FreeFilmNotice({ language, plansHref }: { language: string; plansHref: string }) {
  const copy = freeFilmNoticeCopy(language)
  useEffect(() => { void trackEvent('free_film_notice_shown', { language }) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const button = { minHeight: 44, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' } as const
  return (
    <section role="status" data-free-film-notice="" className="gv-card rounded-2xl p-5 sm:p-6 mb-6" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
      <p className="text-base mb-4" style={{ color: 'var(--text)' }}>{copy.again}</p>
      <div className="flex flex-wrap gap-2">
        <a href={plansHref} onClick={() => { void trackEvent('free_film_notice_plans_clicked', { language }) }} className="rounded-xl px-5 text-sm font-bold"
          style={{ ...button, background: 'var(--accent)', color: 'var(--on-accent)' }}>{copy.plans}</a>
        <a href="/library" className="rounded-xl px-5 text-sm font-bold" style={{ ...button, border: '1px solid var(--border)', color: 'var(--text)' }}>{copy.library}</a>
      </div>
      <p className="text-sm mt-4" style={{ color: 'var(--muted2)' }}>
        {copy.missing}{' '}<a href="mailto:support@usekineo.com" style={{ color: 'var(--text)', textDecoration: 'underline' }}>{copy.support}</a>
      </p>
    </section>
  )
}
