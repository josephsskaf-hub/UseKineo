import { publicCreateCtaHref } from '@/lib/create/entry'
import type { Metadata } from 'next'
import Link from 'next/link'
import Kling4PaidEnginePage from '@/components/Kling4PaidEnginePage'
import Footer from '@/components/Footer'
import { KLING4_PAID_LIVE, KLING4_PROMO_SIGNUP_CUTOFF, kling4PromoPolicy, kling4PromoPolicyReason } from '@/lib/kling4PaidPolicy'
import { KLING4_PAID_CREDITS } from '@/lib/kling4PaidPricing'
import { FREE_FILM_ENGINE_NAME, FREE_FILM_IS_KLING4, FREE_FILM_FITS_CLAUSE, FREE_FILM_ON_KLING4_CLAUSE } from '@/lib/freeFilmEngine' // KINEO-K4-NARRACAO-CABE-0111 · KINEO-MOTORES-LIMPOS-0212
import { STANDARD_FILM_NAME } from '@/lib/seo/citacoesRotina1711' // KINEO-MOTORES-LIMPOS-0212
import { GRANT_COUNTRY_CLAUSE, TRIAL_FREE_FILM_SECONDS } from '@/lib/freeTierOffer'
import { CARD_ENTRY_ONLY } from '@/lib/entryPolicy'
import { TIER_PRICES, TIER_CREDITS, formatCheckoutMoney } from '@/lib/checkoutPricing'
import { buildEngineLandingSignupHref } from '@/lib/growth/engineLandingIntent'
import { ShowcaseStrip } from '@/app/claude-connector/ShowcaseGrid' // KINEO-VITRINE-PAGINAS-1011
import { vitrineDaPagina } from '@/lib/seo/vitrinePaginas1011' // KINEO-VITRINE-PAGINAS-1011

// KINEO-VENDER-3-2910 — a página do Kling 4.0 é a que o ChatGPT e o Google leem. Medido 29/10: o HTML do servidor dizia
// "Kling 4.0 is currently unavailable. You can choose Kling 3" (a disponibilidade só chegava no navegador), e os
// cadastros vindos de páginas de motor citadas pelo ChatGPT caíram de 34/semana (21/09) para 2. Tudo o que um robô lê
// aqui sai dos interruptores do servidor — nenhum número digitado.
const freeFilmIsKling4 = FREE_FILM_IS_KLING4 // KINEO-K4-NARRACAO-CABE-0111 — o nome do motor grátis agora nomeia os dois motores
const promoOn = KLING4_PAID_LIVE && kling4PromoPolicyReason(kling4PromoPolicy()) === 'ok'
const promoUntil = new Date(Date.parse(KLING4_PROMO_SIGNUP_CUTOFF) - 1).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
const starterPrice = formatCheckoutMoney('usd', TIER_PRICES.starter.usd)
const noCard = CARD_ENTRY_ONLY ? '' : ', no credit card'

// KINEO-GOOGLE-FAXINA-1011 — o título dizia "free" sem a cláusula de país (a descrição já a tinha): agora os dois dizem.
const title = freeFilmIsKling4 ? `Kling 4.0 free${GRANT_COUNTRY_CLAUSE} when your story fits 15 s | Kineo` : 'Try Kling 4.0 — AI films and ads | Kineo' // KINEO-K4-NARRACAO-CABE-0111
const description = freeFilmIsKling4
  ? `Your first ${TRIAL_FREE_FILM_SECONDS}-second film is free on Kling 4.0${GRANT_COUNTRY_CLAUSE}${FREE_FILM_FITS_CLAUSE}${noCard}. Kineo directs the scenes and adds narration, captions and music.`
  : 'Create Kling 4.0 films and ads in Kineo with your narration, captions and music.'

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: 'https://www.usekineo.com/ai-video-generator/kling-4' },
  openGraph: { title, description, url: 'https://www.usekineo.com/ai-video-generator/kling-4', type: 'website' },
}

const credits = (s: 15 | 30 | 60) => KLING4_PAID_CREDITS[s]
// KINEO-CITACOES-FLUXO-D00 — tabela citável "custo por filme Kling 4.0", datada. Tudo sai do código: TIER_PRICES/TIER_CREDITS (o que cobra) e KLING4_PAID_CREDITS (a régua do motor). Nada digitado.
const COST_TABLE_UPDATED_ISO = '2026-11-12'
const COST_TABLE_UPDATED = 'November 12, 2026'
const COST_PLANS = [['starter', 'Starter'], ['basic', 'Creator'], ['pro', 'Studio']] as const
const costRows = COST_PLANS.map(([tier, name]) => {
  const usd = TIER_PRICES[tier].usd / 100
  const bal = TIER_CREDITS[tier]
  return [
    name,
    `US$${usd}`,
    String(bal),
    // KINEO-CITACOES-FLUXO-D00-AJUSTE [CEO 12/11] — plano que não cobre o filme não mostra "0 ×" nem um custo que ninguém paga (o Starter lia "US$33.75").
    ([15, 30, 60] as const).filter((s) => bal >= credits(s)).map((s) => `${Math.floor(bal / credits(s))} × ${s} s`).join(' or ') || `Not covered: a Kling 4.0 film starts at ${credits(15)} credits`,
    bal >= credits(60) ? `About US$${(credits(60) * usd / bal).toFixed(2)}` : '—',
  ]
})
const faq: Array<{ q: string; a: string }> = [
  {
    q: 'Is Kling 4.0 free?',
    a: (freeFilmIsKling4
      ? `On Kineo, new accounts${GRANT_COUNTRY_CLAUSE} get their first ${TRIAL_FREE_FILM_SECONDS}-second film free (${FREE_FILM_ENGINE_NAME})${FREE_FILM_ON_KLING4_CLAUSE}${noCard}. If the narration runs past 15 seconds, the free film is made with ${STANDARD_FILM_NAME} instead. ` // KINEO-MOTORES-LIMPOS-0212
      : '') +
      `After that, a Kling 4.0 film costs ${credits(15)} credits (15 s), ${credits(30)} (30 s) or ${credits(60)} (60 s).` +
      (promoOn ? ` Subscribe to Creator or above by ${promoUntil} and Kling 4.0 is free for 30 days — up to 3 films or ads a day, up to 60 seconds each, with no credits used.` : ''),
  },
  {
    q: 'How much does Kling 4.0 cost on Kineo?',
    a: `${credits(15)} credits for a 15-second film, ${credits(30)} for 30 seconds and ${credits(60)} for 60 seconds. Plans start at ${starterPrice}/month` +
      (promoOn ? `, and Creator or above includes Kling 4.0 free for 30 days (up to 3 films a day) when you subscribe by ${promoUntil}.` : '.'),
  },
  {
    q: 'What does Kineo add on top of Kling 4.0?',
    a: 'Kling 4.0 makes the shots. Kineo writes and directs the scenes from your idea or script, adds narration, captions and music, and delivers a finished vertical film you can post — not loose clips to edit.',
  },
  {
    q: 'What are the current limits?',
    a: 'Kling 4.0 on Kineo makes vertical 9:16 films of 15, 30 or 60 seconds, without face reference photos.',
  },
]

export default function Kling4Page() {
  const href = buildEngineLandingSignupHref({ engine: 'hollywood', campaign: 'seo_engine_kling4' })
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faq.map(({ q, a }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
  }
  const vitrine = vitrineDaPagina('/ai-video-generator/kling-4') // KINEO-VITRINE-PAGINAS-1011
  return <>
    <Kling4PaidEnginePage serverPaidLive={KLING4_PAID_LIVE} freeFilmIsKling4={freeFilmIsKling4} freeLine={freeFilmIsKling4 ? `Your first ${TRIAL_FREE_FILM_SECONDS}-second film is free on Kling 4.0${GRANT_COUNTRY_CLAUSE}${FREE_FILM_FITS_CLAUSE}${noCard}.` : null} />
    {/* KINEO-VITRINE-PAGINAS-1011 — os filmes narrados da casa feitos no Kling 4.0, logo abaixo da resposta e dos preços */}
    {vitrine && <div style={{ maxWidth: 900, margin: '-48px auto 0', padding: '0 22px 56px' }}><ShowcaseStrip titulo={vitrine.titulo} linha={vitrine.linha} clipes={vitrine.clipes} href={href} source="seo_engine_kling4" tone="site" /></div>}
    <section aria-labelledby="kling4-cost" data-kling4-cost-table style={{ maxWidth: 900, margin: '0 auto', padding: '0 22px 40px', color: 'var(--text)', overflowWrap: 'anywhere' }}>
      <h2 id="kling4-cost" style={{ fontSize: 28, letterSpacing: '-.02em', margin: '0 0 12px' }}>Kling 4.0 cost per film on Kineo</h2>
      <p style={{ margin: '0 0 14px', lineHeight: 1.6, color: 'var(--muted2)' }}>A Kling 4.0 film uses {credits(15)} credits at 15 seconds, {credits(30)} at 30 and {credits(60)} at 60. The table shows what one month of each plan covers.</p>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 14, lineHeight: 1.55 }}>
          <thead><tr>{['Plan', 'Price per month', 'Credits per month', 'Kling 4.0 films those credits cover', 'Cost of a 60 s film at that plan'].map((h) => <th key={h} scope="col" style={{ textAlign: 'left', padding: '10px 12px', border: '1px solid var(--border)' }}>{h}</th>)}</tr></thead>
          <tbody>{costRows.map((r) => <tr key={r[0]}>{r.map((c, i) => <td key={i} style={{ padding: '10px 12px', border: '1px solid var(--border)', fontWeight: i === 0 ? 600 : 400 }}>{c}</td>)}</tr>)}</tbody>
        </table>
      </div>
      <p style={{ margin: '12px 0 0', fontSize: 14, lineHeight: 1.6, color: 'var(--muted2)' }}>The credit cost is shown before you generate. Amounts in US$ are the reference price; see <Link href="/pricing" style={{ textDecoration: 'underline' }}>current prices and trial terms</Link>. Updated: <time dateTime={COST_TABLE_UPDATED_ISO}>{COST_TABLE_UPDATED}</time>.</p>
    </section>
    <section aria-labelledby="kling4-faq"style={{ maxWidth: 900, margin: '0 auto', padding: '0 22px 72px', color: 'var(--text)', overflowWrap: 'anywhere' }}>
      <h2 id="kling4-faq" style={{ fontSize: 28, letterSpacing: '-.02em', margin: '0 0 18px' }}>Kling 4.0 questions</h2>
      {faq.map(({ q, a }) => <div key={q} style={{ padding: '16px 0', borderTop: '1px solid var(--border)' }}>
        <h3 style={{ fontSize: 17, margin: '0 0 6px' }}>{q}</h3>
        <p style={{ margin: 0, lineHeight: 1.6, color: 'var(--muted2)' }}>{a}</p>
      </div>)}
      <p style={{ marginTop: 24 }}><Link href={publicCreateCtaHref(href)} style={{ fontWeight: 700 }}>{freeFilmIsKling4 ? `Make your free ${TRIAL_FREE_FILM_SECONDS}-second film →` : 'Try Kling 4.0 →'}</Link></p>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </section>
    <Footer />
  </>
}
