'use client'

import { publicCreateCtaHref } from '@/lib/create/entry'
import { FREE_FILM_ENGINE_NAME } from '@/lib/freeFilmEngine' // KINEO-K4-NARRACAO-CABE-0111
import { STANDARD_FILM_NAME } from '@/lib/seo/citacoesRotina1711' // KINEO-MOTORES-LIMPOS-0212
import Link from 'next/link'
import { UiLabel } from '@/components/InterfaceLanguage'
import Kling4PaidNotice, { useKling4PaidAvailability } from '@/components/Kling4PaidNotice'
import { kling4PaidCredits } from '@/lib/kling4PaidPricing'
import { KLING4_PAID_COPY } from '@/lib/kling4PaidPresentation'
import { buildEngineLandingSignupHref } from '@/lib/growth/engineLandingIntent'

/** No sample is labelled Kling 4 until a real Kling 4 sample has been approved. */
// KINEO-VENDER-3-2910 — serverPaidLive vem do interruptor do servidor: o HTML que robôs e ChatGPT leem deixa de dizer
// "currently unavailable" enquanto a disponibilidade ainda não chegou ao navegador. A leitura ao vivo continua mandando.
export default function Kling4PaidEnginePage({ serverPaidLive = false, freeFilmIsKling4 = false, freeLine = null }: {
  serverPaidLive?: boolean
  freeFilmIsKling4?: boolean
  freeLine?: string | null
} = {}) {
  const a = useKling4PaidAvailability()
  const paidLive = a ? a.paidLive : serverPaidLive
  const href = buildEngineLandingSignupHref({ engine: 'hollywood', campaign: 'seo_engine_kling4' })
  return <main style={{ maxWidth: 900, margin: '0 auto', padding: '64px 22px 80px', color: 'var(--text)', overflowWrap: 'anywhere' }}>
    <p style={{ color: 'var(--muted)', fontSize: 13 }}>Kineo · Kling 4.0</p>
    <h1 style={{ fontSize: 'clamp(38px, 7vw, 68px)', lineHeight: 1.05, letterSpacing: '-.04em', margin: '18px 0' }}><UiLabel>{freeFilmIsKling4 ? 'Try Kling 4.0 free' : KLING4_PAID_COPY.try}</UiLabel></h1>
    {freeFilmIsKling4 ? <p style={{ color: 'var(--muted)', fontSize: 15, margin: '0 0 10px' }}><UiLabel>{`Free 15-second film · ${FREE_FILM_ENGINE_NAME}`}</UiLabel></p> : null /* KINEO-K4-NARRACAO-CABE-0111 — H1 curto; o nome duplo (selo honesto) no subtítulo */}
    {freeLine ? <p style={{ maxWidth: 660, fontSize: 20, lineHeight: 1.5, fontWeight: 600, margin: '0 0 8px' }}>{freeLine}</p> : null}
    <p style={{ maxWidth: 660, fontSize: 20, lineHeight: 1.5, color: 'var(--muted2)' }}><UiLabel>{KLING4_PAID_COPY.directed}</UiLabel></p>
    <Kling4PaidNotice surface="engine" availability={a} />
    {paidLive ? <p style={{ fontSize: 13 }}><UiLabel>{KLING4_PAID_COPY.limits}</UiLabel></p> : null}
    {paidLive ? <>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', margin: '24px 0' }}>
        <Link href={href} style={{ background: 'var(--accent, #0A5CFF)', color: '#fff', borderRadius: 12, padding: '14px 22px', fontWeight: 700, textDecoration: 'none' }}><UiLabel>{freeFilmIsKling4 ? 'Make your free 15-second film' /* KINEO-K4-NARRACAO-CABE-0111 */ : KLING4_PAID_COPY.try}</UiLabel></Link>
        <Link href="/pricing" style={{ border: '1px solid var(--border)', borderRadius: 12, padding: '14px 22px', color: 'inherit' }}><UiLabel>See plans</UiLabel></Link>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12, marginTop: 28 }}>
        {[15, 30, 60].map(seconds => <article key={seconds} style={{ padding: 20, border: '1px solid var(--border)', borderRadius: 16, background: 'var(--card)' }}>
          <div style={{ fontSize: 14, color: 'var(--muted)' }}>{seconds} s</div>
          <b style={{ display: 'block', fontSize: 28, marginTop: 8 }}>{kling4PaidCredits(seconds)} cr</b>
        </article>)}
      </div>
    </> : <p role="status" style={{ margin: '24px 0', padding: 18, border: '1px solid var(--border)', borderRadius: 14 }}><UiLabel>{KLING4_PAID_COPY.paused}</UiLabel> <Link href={publicCreateCtaHref("/studio?engine=hollywood")}>Studio →</Link></p>}
    <p style={{ marginTop: 32 }}><Link href="/ai-video-generator/seedance">{STANDARD_FILM_NAME}</Link> · <Link href="/ai-video-generator/minimax-h3">MiniMax H3</Link></p>
  </main>
}
