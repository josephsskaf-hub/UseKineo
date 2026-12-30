'use client'

import { comContaDoTexto, useCampoDaAba, useTextoPublico } from '@/lib/create/useTextoPublico'

// YouTube Shorts Money Calculator — calculations stay local. Only an explicit click saves
// the edited idea in this tab for the Film editor. Inputs: views per Short, Shorts posted per week, and a niche
// that maps to an ESTIMATED RPM. Output: estimated monthly views, estimated
// monthly earnings (low/mid/high using RPM ±40%) and estimated yearly.
// Every figure is clearly labelled an estimate — real RPM varies widely.

import { useMemo, useState, type FormEvent } from 'react'
import OrganicCtaLink from '@/components/OrganicCtaLink'
import { editorSignupAttribution, trackEvent } from '@/lib/analytics'
import { analyzePromptMaxChars } from '@/lib/analyzeLimits'
import { saveGuestFilmDraft } from '@/lib/create/publicEditor'
import { TRIAL_FREE_FILM_SECONDS } from '@/lib/freeTierOffer'
import { buildPublicPlanFitLink, WEEKS_PER_MONTH } from '@/lib/growth/publicPlanFitHandoff'

const CARD = { background: '#161618', border: '1px solid #2a2a2d', borderRadius: 14 }
const ACCENT = '#2997ff'
const MUTED = '#b4b4bd'

// Estimated Shorts RPM bands by niche. These are deliberately conservative,
// order-of-magnitude estimates for the money paid per 1,000 monetized Shorts
// views (after the platform split) — NOT guaranteed rates. Advertiser demand,
// audience geography and season move these a lot.
type NicheId =
  | 'finance'
  | 'tech'
  | 'health'
  | 'education'
  | 'motivation'
  | 'history'
  | 'entertainment'

// KINEO-FERRAMENTAS-ORFAS-2026-08-14 — `topicSeed` é a ponte entre esta
// ferramenta e o produto. A calculadora não produz um roteiro, produz um NÚMERO,
// e um número não cabe num prompt. Mas o nicho que a pessoa escolheu cabe: ela
// declarou em qual assunto quer ganhar dinheiro, e é isso que a porta carrega
// para o /generate. O seed é um tema concreto do nicho — nunca "faça um vídeo
// sobre finanças", que devolveria o trabalho de decidir para quem acabou de
// dizer o que queria.
type Niche = { id: NicheId; label: string; rpm: number; topicSeed: string }

const NICHES: Niche[] = [
  { id: 'finance', label: 'Finance & business', rpm: 0.2, topicSeed: "A barista saves one coin from every tip. Open the jar a year later." },
  { id: 'tech', label: 'Tech & software', rpm: 0.12, topicSeed: "A tiny robot sorts a desk in seconds but keeps one mysterious envelope." },
  { id: 'health', label: 'Health & fitness', rpm: 0.09, topicSeed: "Follow a runner from the first sunrise lap to the finish line of her first race." },
  { id: 'education', label: 'Education & facts', rpm: 0.07, topicSeed: "A paper boat floats while a coin sinks. Show what happens when the coin rides in the boat." },
  { id: 'motivation', label: 'Motivation & self-improvement', rpm: 0.05, topicSeed: "A pianist learns one bar every morning. On the last day, the melody comes together." },
  { id: 'history', label: 'History & geography', rpm: 0.05, topicSeed: "A cartographer unfolds two maps of the same city, a century apart. Find the river that disappeared." },
  { id: 'entertainment', label: 'Entertainment, gaming & animals', rpm: 0.03, topicSeed: "A fox opens a red box. A tiny bird hops out and lands on the fox’s nose." },
]

const usd = (n: number) =>
  n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })

const intFmt = (n: number) => Math.round(n).toLocaleString('en-US')

export default function CalculatorClient({ campaign = 'acq5_money_calculator' }: { campaign?: string } = {}) {
  const [viewsPerShort, setViewsPerShort] = useState<string>('10000')
  const [shortsPerWeek, setShortsPerWeek] = useState<string>('7')
  const [nicheId, setNicheId] = useCampoDaAba<NicheId>('niche', 'finance')

  const niche = NICHES.find((n) => n.id === nicheId) ?? NICHES[0]
  const [story, setStory, , owner] = useTextoPublico('niche:' + niche.id, niche.topicSeed)
  const [error, setError] = useState('')
  const exampleStyle = { color: '#9dcfff', fontSize: 14, padding: '12px 0', textUnderlineOffset: 4 }
  function startFilm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!story.trim()) { setError('Write an idea first.'); return }
    comContaDoTexto(event.currentTarget, owner, story, new URLSearchParams({ intent_campaign: campaign, duration: String(TRIAL_FREE_FILM_SECONDS) }), confirmed => {
      try {
        const draft = saveGuestFilmDraft({
          text: story, duration: TRIAL_FREE_FILM_SECONDS, aspect: '9:16', language: 'auto',
          verbatim: false, engine: 'seedance', dialogue: null,
        }, sessionStorage, false, confirmed)
        const query = editorSignupAttribution()
        for (const [key, value] of draft) query.set(key, value)
        query.set('intent_campaign', campaign)
        query.set('duration', String(TRIAL_FREE_FILM_SECONDS))
        void trackEvent('organic_cta_clicked', {
          source: campaign, placement: 'result', destination: '/create/film',
          variant: 'editable_niche_1412',
        })
        window.location.assign('/create/film?' + query)
      } catch {
        setError('Your idea is still here. Allow browser storage or copy it before opening Film.')
      }
    })
  }
  const result = useMemo(() => {
    const views = Math.max(0, Number(viewsPerShort) || 0)
    const perWeek = Math.max(0, Number(shortsPerWeek) || 0)
    const monthlyViews = views * perWeek * WEEKS_PER_MONTH

    const mid = (monthlyViews * niche.rpm) / 1000
    const low = mid * 0.6 // RPM −40%
    const high = mid * 1.4 // RPM +40%

    return {
      monthlyViews,
      monthlyLow: low,
      monthlyMid: mid,
      monthlyHigh: high,
      yearlyLow: low * 12,
      yearlyMid: mid * 12,
      yearlyHigh: high * 12,
    }
  }, [viewsPerShort, shortsPerWeek, niche])
  const productionPlan = useMemo(
    () => buildPublicPlanFitLink({ shortsPerWeek: Number(shortsPerWeek) || 0 }),
    [shortsPerWeek],
  )

  const inputStyle: React.CSSProperties = {
    width: '100%',
    boxSizing: 'border-box',
    background: '#1d1d20',
    border: '1px solid #2a2a2d',
    borderRadius: 10,
    padding: '12px 14px',
    color: '#f5f5f7',
    fontFamily: 'inherit',
    fontSize: '1rem',
    fontWeight: 600,
  }

  const labelStyle: React.CSSProperties = {
    display: 'block',
    color: MUTED,
    fontSize: '0.8rem',
    fontWeight: 700,
    letterSpacing: '0.04em',
    textTransform: 'uppercase',
    margin: '0 0 8px',
  }

  return (
    <section style={{ margin: '0 0 48px' }}>
      {/* Inputs */}
      <div style={{ ...CARD, padding: '24px 22px', margin: '0 0 14px' }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: 16,
          }}
        >
          <div>
            <label htmlFor="viewsPerShort" style={labelStyle}>
              Average views per Short
            </label>
            <input
              id="viewsPerShort"
              type="number"
              inputMode="numeric"
              min={0}
              value={viewsPerShort}
              onChange={(e) => setViewsPerShort(e.target.value)}
              style={inputStyle}
            />
          </div>
          <div>
            <label htmlFor="shortsPerWeek" style={labelStyle}>
              Shorts posted per week
            </label>
            <input
              id="shortsPerWeek"
              type="number"
              inputMode="numeric"
              min={0}
              value={shortsPerWeek}
              onChange={(e) => setShortsPerWeek(e.target.value)}
              style={inputStyle}
            />
          </div>
          <div>
            <label htmlFor="niche" style={labelStyle}>
              Niche (sets estimated RPM)
            </label>
            <select
              id="niche"
              value={nicheId}
              onChange={(e) => { setNicheId(e.target.value as NicheId); setError('') }}
              style={{ ...inputStyle, cursor: 'pointer', appearance: 'none' }}
            >
              {NICHES.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <p style={{ color: MUTED, fontSize: '0.82rem', lineHeight: 1.55, margin: '16px 0 0' }}>
          Estimated RPM for{' '}
          <span style={{ color: '#d2d2d7', fontWeight: 600 }}>{niche.label}</span>:{' '}
          <span style={{ color: ACCENT, fontWeight: 700 }}>${niche.rpm.toFixed(2)}</span> per 1,000
          views. This is a rough estimate only — your real RPM depends on audience country,
          advertiser demand and the season.
        </p>
      </div>

      {/* Result */}
      <div style={{ ...CARD, padding: '28px 24px', border: `1px solid ${ACCENT}` }}>
        <p
          style={{
            color: ACCENT,
            fontWeight: 700,
            fontSize: '0.75rem',
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            margin: '0 0 6px',
          }}
        >
          Estimated earnings
        </p>

        <p style={{ color: MUTED, fontSize: '0.85rem', margin: '0 0 4px' }}>
          Estimated monthly views
        </p>
        <p style={{ fontSize: '1.6rem', fontWeight: 800, margin: '0 0 20px' }}>
          {intFmt(result.monthlyViews)}
        </p>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            gap: 14,
            margin: '0 0 20px',
          }}
        >
          <div>
            <p style={{ color: MUTED, fontSize: '0.8rem', margin: '0 0 4px' }}>Monthly (mid)</p>
            <p style={{ color: ACCENT, fontSize: '2.2rem', fontWeight: 800, margin: 0, lineHeight: 1.05 }}>
              {usd(result.monthlyMid)}
            </p>
            <p style={{ color: MUTED, fontSize: '0.82rem', margin: '4px 0 0' }}>
              range {usd(result.monthlyLow)} – {usd(result.monthlyHigh)}
            </p>
          </div>
          <div>
            <p style={{ color: MUTED, fontSize: '0.8rem', margin: '0 0 4px' }}>Yearly (mid)</p>
            <p style={{ color: ACCENT, fontSize: '2.2rem', fontWeight: 800, margin: 0, lineHeight: 1.05 }}>
              {usd(result.yearlyMid)}
            </p>
            <p style={{ color: MUTED, fontSize: '0.82rem', margin: '4px 0 0' }}>
              range {usd(result.yearlyLow)} – {usd(result.yearlyHigh)}
            </p>
          </div>
        </div>

        <p style={{ color: MUTED, fontSize: '0.8rem', lineHeight: 1.55, margin: '0 0 18px' }}>
          All figures are estimates. The low–high range applies the estimated RPM at ±40% to
          reflect how much real payouts swing. Only monetized views earn ad revenue, so actual
          earnings are usually lower than raw view counts suggest.
        </p>

        <form action="/create/film" method="post" encType="multipart/form-data" onSubmit={startFilm} style={{ marginTop: 22, borderTop: '1px solid #343438', paddingTop: 20 }}>
          <input type="hidden" name="intent_campaign" value={campaign} />
          <label style={{ color: '#fff', fontWeight: 700, fontSize: '1.08rem' }}>
            Your first Short
            <textarea name="prompt" data-calc-film-idea required rows={4} value={story}
              data-idea-sample={story === niche.topicSeed ? '' : undefined}
              maxLength={analyzePromptMaxChars('ai')}
              onChange={event => {
                setStory(event.currentTarget.value)
                setError('')
              }}
              style={{ ...inputStyle, display: 'block', fontFamily: 'inherit', fontWeight: 400, fontSize: 16,
                lineHeight: 1.45, resize: 'vertical', margin: '10px 0', padding: '12px 14px', color: '#fafafa' }} />
          </label>
          {error && <p role="alert" style={{ color: '#ffd599', fontSize: 14 }}>{error} {story.trim() && <a href={`/create/film?intent_campaign=${campaign}`} style={{color:'inherit'}}>Open Film</a>}</p>}
          <button type="submit" style={{ width: '100%', border: 0, borderRadius: 10, cursor: 'pointer',
            background: '#ffb457', color: '#1d1307', font: 'inherit', fontWeight: 750, padding: '14px 16px' }}>
            Edit in Film →
          </button>
          <p style={{ margin: '10px 0 0', fontSize: 14, color: '#c4c4cc', lineHeight: 1.5 }}>
            {TRIAL_FREE_FILM_SECONDS}s · Vertical · Review before generating
          </p>
        </form>
        <nav aria-label="Film examples" style={{ display: 'flex', flexWrap: 'wrap', columnGap: 20, marginTop: 8 }}>
          <a href="/ai-video-generator/for/text-to-video" style={exampleStyle}>Text to video ↗</a>
          <a href="/ai-video-generator/for/story-videos" style={exampleStyle}>Story examples ↗</a>
        </nav>
        <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid #2a2a2d' }}>
          <OrganicCtaLink
            href={productionPlan.href}
            source="acq5_money_calculator"
            placement="result_cost_plan"
            style={{
              color: ACCENT,
              fontWeight: 750,
              fontSize: '0.9rem',
              textDecoration: 'underline',
              textUnderlineOffset: 3,
            }}
          >
            {productionPlan.capped
              ? `Price the first ${intFmt(productionPlan.monthlyVideos)} videos/month →`
              : `Price this ${intFmt(productionPlan.monthlyVideos)}-video monthly schedule →`}
          </OrganicCtaLink>
          <p style={{ color: MUTED, fontSize: '0.78rem', lineHeight: 1.5, margin: '7px 0 0' }}>
            Carries your posting target into Kineo&rsquo;s public cost calculator. You still choose the visual engine and duration before seeing a plan.
          </p>
        </div>
      </div>
    </section>
  )
}
