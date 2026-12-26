// ═══ KINEO-MODELS-PRICING-2026-09-02 ═══════════════════════════════════════
// A página pública de custo por motor. Nasce de uma auditoria de nove
// concorrentes (02/09) com uma conclusão nítida: quem tem MUITOS motores
// publica a tabela e mostra o número antes do clique — a Higgsfield lista ~70
// modelos em `créditos/5s` e imprime o custo dentro do botão Generate; a Runway
// mantém academy.runwayml.com/models-pricing com `12/sec`, `5/sec`, aberto e
// sem login. Quem esconde (Canva, InVideo, Luma) tem 3 tiers de qualidade, não
// 8 motores. Nós tínhamos o perfil do primeiro grupo e a comunicação do
// segundo — e nenhuma página de preço por motor.
//
// A UNIDADE É O FILME, NÃO O CLIPE DE 5 SEGUNDOS. Esse é o buraco que o
// mercado inteiro deixou aberto: todos precificam 5s/8s isolados e devolvem a
// aritmética para o usuário. Aqui a linha diz o que a pessoa realmente compra —
// um filme na duração escolhida no editor, com voz, legendas e trilha.
import { standardFilm15PricingSentence0212 } from '@/lib/seo/standardFilmFaq0212'
import { publicCreateCtaHref } from '@/lib/create/entry'
import type { Metadata } from 'next'
import Link from 'next/link'
import { type Quality } from '@/lib/credits/engineCost'
import { creditCostForDuration, dataDoPreco, dataPorExtenso, STARTER_CREDITS, TRIAL_CREDITS_SHOWN, TRIAL_FREE_FILM_CREDITS, TRIAL_SEEDANCE15_FILMS } from '@/lib/credits/vitrine2701' // KINEO-CREDITO-VITRINE-2612
// Preço e créditos vêm da MESMA fonte que a Stripe cobra (lib/marketingPrice
// deriva de checkoutPricing) — um reprice chega aqui sozinho.
import { STARTER_USD_AMOUNT } from '@/lib/marketingPrice'
// O crédito do trial sai da MESMA constante que login/signup mostram
// (lib/freeTierOffer), e a divisão usa o MESMO helper que monta a tabela logo
// abaixo. Antes esta frase dizia "25 credits ... twelve films" com o número
// digitado à mão, enquanto a tabela — derivada do código — mostrava 5. A página
// se contradizia em duas linhas de distância.
import { FREE_FILM_LABEL, TRIAL_FREE_FILM_SECONDS } from '@/lib/freeTierOffer'
import { FREE_FILM_ENGINE_NAME } from '@/lib/freeFilmEngine' // KINEO-LLMS-K4-2910
import { episodeDurations, STANDARD_DURATIONS } from '@/lib/standardDurations'
import { publicFilmDurations } from '@/lib/create/publicFilmControls1112'
import { KLING4_PAID_LIVE } from '@/lib/kling4PaidPolicy'
import { PREMIUM_FILM_ENGINE_OFFER_NAME } from '@/lib/engineLaunch'
import { ENGINE_LANDING_PUBLIC_PATHS } from '@/lib/growth/engineLandingIntent'

// Título, metadados e tabela usam as mesmas escolhas de filmes novos.
export function generateMetadata(): Metadata {
  const engines = ROWS.map((r) => r.name).join(', ')
  const description = `Compare credits per finished film for ${engines} at available lengths (${LENGTHS.map(s => s + 's').join(', ')}). Voice, captions and score included. Failed renders are refunded.`
  return {
    title: 'AI video model pricing — credits per film | Kineo',
    description,
    alternates: { canonical: 'https://www.usekineo.com/models-pricing' },
    openGraph: {
      title: 'AI video model pricing — credits per film',
      description,
      url: 'https://www.usekineo.com/models-pricing',
      type: 'website',
    },
  }
}

type Row = {
  key: 'seedance' | 'hollywood'
  name: string
  quality: Quality
  what: string
  path?: string
}

const ROWS: Row[] = [
  { key: 'seedance', name: 'Standard', quality: 'cinematic_ai', what: 'Narrated film with generated scenes', path: publicCreateCtaHref('/studio') },
  ...(KLING4_PAID_LIVE ? [{
    key: 'hollywood' as const, name: PREMIUM_FILM_ENGINE_OFFER_NAME, quality: 'cinematic_hollywood' as const,
    what: 'Directed film scenes with your narration, captions and music', path: ENGINE_LANDING_PUBLIC_PATHS.hollywood,
  }] : []),
]

const LENGTHS = publicFilmDurations(STANDARD_DURATIONS)

export default function ModelsPricingPage() {
  const starterCredits = STARTER_CREDITS
  const starterPrice = STARTER_USD_AMOUNT
  const standard15 = standardFilm15PricingSentence0212()

  return (
    <main style={{ maxWidth: 980, margin: '0 auto', padding: '56px 20px 80px', color: '#e9e9ee' }}>
      <h1 style={{ fontSize: 34, fontWeight: 800, margin: '0 0 12px', letterSpacing: '-0.02em' }}>
        What each AI video engine costs
      </h1>
      <p style={{ fontSize: 13, color: '#a9a9b6' }}>Updated <time dateTime={dataDoPreco('2026-12-22')}>{dataPorExtenso(dataDoPreco('2026-12-22'))}</time>.</p>
      <p style={{ fontSize: 17, lineHeight: 1.7, color: '#a9a9b6', margin: '0 0 8px', maxWidth: 720 }}>
        Priced per <strong style={{ color: '#e9e9ee' }}>finished film</strong>, not per 5-second clip — voice,
        karaoke captions and score included in every number below.
      </p>
      <p style={{ fontSize: 15, lineHeight: 1.7, color: '#a9a9b6', margin: '0 0 32px', maxWidth: 720 }}>
        Your free trial starts with <strong style={{ color: '#e9e9ee' }}>{TRIAL_CREDITS_SHOWN} credits</strong> — enough for{' '}
        {TRIAL_SEEDANCE15_FILMS === 1 ? 'one' : TRIAL_SEEDANCE15_FILMS} {FREE_FILM_LABEL} ({TRIAL_FREE_FILM_CREDITS} credits). A 60-second
        film on any engine needs a plan. The free film is not offered in every country.
      </p>

      {standard15 && <p id="standard-15s" style={{ fontSize: 15, lineHeight: 1.7, color: 'var(--text)', margin: '0 0 24px', maxWidth: 720 }}>{standard15}</p>}

      <div style={{ overflowX: 'auto', border: '1px solid rgba(255,255,255,.12)', borderRadius: 14 }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 15, minWidth: 640 }}>
          <thead>
            <tr style={{ background: 'rgba(255,255,255,.04)' }}>
              <th style={{ textAlign: 'left', padding: '14px 16px', fontWeight: 700 }}>Engine</th>
              {LENGTHS.map((s) => (
                <th key={s} style={{ textAlign: 'right', padding: '14px 16px', fontWeight: 700, whiteSpace: 'nowrap' }}>
                  {s}s film
                </th>
              ))}
              <th style={{ textAlign: 'right', padding: '14px 16px', fontWeight: 700, whiteSpace: 'nowrap' }}>
                Free film, where eligible
              </th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map((r) => {
              const available = publicFilmDurations(episodeDurations(r.key))
              const freeShort = r.quality === 'cinematic_ai' && TRIAL_SEEDANCE15_FILMS >= 1
              return (
                <tr key={r.key} style={{ borderTop: '1px solid rgba(255,255,255,.08)' }}>
                  <td style={{ padding: '14px 16px' }}>
                    <div style={{ fontWeight: 700 }}>
                      {r.path ? (
                        <Link href={r.path} style={{ color: '#5cb3ff', textDecoration: 'none' }}>
                          {r.name}
                        </Link>
                      ) : (
                        r.name
                      )}
                    </div>
                    <div style={{ color: '#8f8f9c', fontSize: 13.5, marginTop: 2 }}>{r.what}</div>
                  </td>
                  {LENGTHS.map((s) => (
                    <td key={s} style={{ padding: '14px 16px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                      {available.includes(s) ? `${creditCostForDuration(r.quality, true, s)} cr` : '—'}
                    </td>
                  ))}
                  <td style={{ padding: '14px 16px', textAlign: 'right', whiteSpace: 'nowrap', color: freeShort ? '#7ee2a8' : '#8f8f9c' }}>
                    {freeShort ? `${TRIAL_SEEDANCE15_FILMS} free ${TRIAL_FREE_FILM_SECONDS}s film on ${FREE_FILM_ENGINE_NAME}` : 'Paid plans only'}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* KINEO-OMNI-FORA-2026-10-12 — sem motor pausado na oferta, a frase é vazia e o aviso laranja some. */}
      <p style={{ fontSize: 14, lineHeight: 1.7, color: '#8f8f9c', margin: '16px 0 40px' }}>
        A dash means that length is unavailable with this option.
        {' '}<strong style={{ color: '#e9e9ee' }}>If a render fails, the credits come straight
        back.</strong>
      </p>

      <h2 style={{ fontSize: 22, fontWeight: 800, margin: '0 0 12px' }}>How credits turn into money</h2>
      <p style={{ fontSize: 16, lineHeight: 1.7, color: '#a9a9b6', margin: '0 0 28px', maxWidth: 720 }}>
        The Starter plan is ${starterPrice}/month for {starterCredits} credits — enough on Standard
        for {Math.floor(starterCredits / creditCostForDuration('cinematic_ai', true, 60))} × 60-second film or {Math.floor(starterCredits / creditCostForDuration('cinematic_ai', true, 15))} × 15-second films.
        See all plans on the <Link href="/pricing" style={{ color: '#5cb3ff' }}>pricing page</Link> or start
        your film in the <Link href={publicCreateCtaHref("/studio")} style={{ color: '#5cb3ff' }}>studio</Link>.
      </p>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: [
              {
                '@type': 'Question',
                name: 'How much does one AI video cost on Kineo?',
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: `${standard15 ? standard15 + ' ' : ''}A 60-second Standard film costs ${creditCostForDuration('cinematic_ai', true, 60)} credits with voice, captions and score included. Where available, the trial gives ${TRIAL_CREDITS_SHOWN} credits for a ${FREE_FILM_LABEL}.`,
                },
              },
              {
                '@type': 'Question',
                name: 'What happens to my credits if a render fails?',
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: 'They are returned automatically. A failed render never costs credits on Kineo.',
                },
              },
              {
                '@type': 'Question',
                name: 'Is the price per clip or per finished video?',
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: 'Per finished video. Most AI video tools quote a price per 5-second clip; Kineo prices the whole film, including narration, karaoke captions and soundtrack.',
                },
              },
            ],
          }),
        }}
      />
    </main>
  )
}
