'use client'

import LiveStatsBadge from '@/components/LiveStatsBadge'
import { useEffect, useState, type MouseEvent, type ReactNode } from 'react'
import { useAccountActor } from '@/components/AccountActorContext'
import { editorSignupAttribution, trackClosedEvent, trackEvent } from '@/lib/analytics'
import { getTierPrice, TIER_CREDITS } from '@/lib/checkoutPricing'
import { saveGuestFilmDraft } from '@/lib/create/publicEditor'
import { creditCostForDuration } from '@/lib/credits/engineCost'
import { publicFreeFirstFilmOfferSentence, TRIAL_FREE_FILM_SECONDS } from '@/lib/freeTierOffer'
import { saveCartoonReturn } from '@/lib/kidsCartoon/cartoonReturnDraft'
import { KIDS_CARTOON_DEFAULT_DURATION, KIDS_IDEA_MAX_CHARS } from '@/lib/kidsCartoon/kidsCartoon'
import { formatSettlementMoney, planSettlementAmountMinor, type SettlementCurrency } from '@/lib/settlementCurrency'

const CARTOON_LANDING_CAMPAIGN = 'push63_niche_cartoon'
const LUMI_STORY = 'Lumi, a little orange fox in a green cape, follows a trail of fireflies. When her lantern goes dark, they gather inside it and light her way home.'
const LUMI_NEXT = 'Lumi, a little orange fox in a green cape, carries her glowing lantern home. One firefly taps the glass. Lumi opens the lantern and the firefly draws a heart in the dark.'
const LUMI_RIVER = 'Lumi, a little orange fox in a green cape, carries her glowing lantern home. A firefly leads her to a stream. She lifts the lantern and a trail of lights reveals a bridge.'
const FILM_IDEA_LIMIT = 1000
const CARTOON_OPENING_FREE_LEAD = publicFreeFirstFilmOfferSentence('en')
const TIER_NAMES = { starter: 'Starter', basic: 'Creator', pro: 'Studio' } as const
const seconds = KIDS_CARTOON_DEFAULT_DURATION
const cartoonCost = creditCostForDuration('cinematic_ai', true, seconds)
const planFor = (credits: number) => (['starter', 'basic', 'pro'] as const).find(plan => TIER_CREDITS[plan] >= credits)
const tier = planFor(cartoonCost)
const seriesCost = 4 * cartoonCost
const seriesTier = planFor(seriesCost)

type Offer = { eligible: boolean; currency: SettlementCurrency }
type Destination = 'film' | 'cartoon' | 'plans'
type Props = { ideas: string[]; example: { id: string; title: string; poster: string; video: string }; heading?: ReactNode }

const CSS = `
.kpl .nc-shell{width:100%}
.kpl .nc-hero{position:relative;isolation:isolate;display:flex;flex-direction:column;justify-content:flex-end;width:100%;min-height:calc(100svh - 64px);overflow:hidden;background:var(--film-base,#121416);color:var(--set-night-text,#f2efe9)}
.kpl .niche-cartoon-bg,.kpl .nc-shade{position:absolute;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none}
.kpl .niche-cartoon-bg{object-fit:cover;object-position:50% 36%;filter:saturate(1.08) contrast(1.05)}
.kpl .nc-shade{background:radial-gradient(120% 90% at 50% 42%,color-mix(in srgb,var(--film-base,#121416) 24%,transparent) 25%,color-mix(in srgb,var(--film-base,#121416) 78%,transparent) 100%),linear-gradient(180deg,color-mix(in srgb,var(--film-base,#121416) 52%,transparent) 0%,color-mix(in srgb,var(--film-base,#121416) 22%,transparent) 32%,color-mix(in srgb,var(--film-base,#121416) 82%,transparent) 76%,var(--film-base,#121416) 100%)}
.kpl .nc-play{position:absolute;right:clamp(16px,3vw,40px);bottom:clamp(16px,3vh,32px);z-index:2;display:grid;place-items:center;width:44px;height:44px;padding:0;border-radius:999px;background:color-mix(in srgb,var(--film-base,#121416) 52%,transparent);backdrop-filter:blur(10px);border:1px solid color-mix(in srgb,var(--set-night-text,#f2efe9) 24%,transparent);color:var(--set-night-text,#f2efe9);cursor:pointer}
.kpl .nc-play svg{width:14px;height:14px;fill:currentColor}
.kpl .nc-foreground{position:relative;z-index:1;width:100%;max-width:960px;margin:auto auto 0;padding:48px 24px clamp(32px,6vh,68px);display:flex;flex-direction:column;align-items:center;text-align:center;gap:18px}
.kpl .nc-credit{margin:0;padding:6px 12px;border-radius:999px;border:1px solid color-mix(in srgb,var(--set-night-text,#f2efe9) 18%,transparent);background:color-mix(in srgb,var(--film-base,#121416) 52%,transparent);backdrop-filter:blur(10px);font:700 11px/1 Manrope,Arial,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:color-mix(in srgb,var(--set-night-text,#f2efe9) 86%,transparent)!important}
.kpl .nc-foreground h1,.kpl .nc-foreground h2{margin:0;font-family:var(--font-cinema,Georgia,serif);font-weight:400;font-size:clamp(38px,5.6vw,84px);line-height:.98;letter-spacing:-.025em;color:var(--set-night-text,#f2efe9)!important;text-wrap:balance;text-shadow:0 2px 36px rgba(0,0,0,.55)}
.kpl .niche-cartoon-promise{margin:0;max-width:680px;font:500 clamp(14px,1.25vw,17px)/1.45 Manrope,Arial,sans-serif;color:color-mix(in srgb,var(--set-night-text,#f2efe9) 92%,transparent)!important;text-shadow:0 1px 18px rgba(0,0,0,.78)}
.kpl .nc-composer{width:min(740px,100%);background:color-mix(in srgb,var(--film-base,#121416) 50%,transparent);backdrop-filter:blur(18px) saturate(1.2);border:1px solid color-mix(in srgb,var(--set-night-text,#f2efe9) 22%,transparent);border-radius:16px;padding:8px;box-shadow:0 30px 80px -30px rgba(0,0,0,.82);text-align:left}
.kpl .nc-composer-row{display:flex;align-items:center;gap:8px}
.kpl .nc-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.kpl .nc-composer textarea{flex:1;min-width:0;min-height:54px;max-height:92px;overflow:hidden;resize:none;background:transparent;border:0;color:var(--set-night-text,#f2efe9);font:500 16px/1.38 Manrope,Arial,sans-serif;padding:15px 12px}
.kpl .nc-composer textarea:focus-visible{outline:none}
.kpl .nc-composer:focus-within{border-color:color-mix(in srgb,var(--set-night-action,#f0a44a) 68%,transparent)}
.kpl .nc-composer textarea::placeholder{color:color-mix(in srgb,var(--set-night-text,#f2efe9) 62%,transparent)}
.kpl .niche-cartoon-primary{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:52px;padding:0 20px;border-radius:11px;background:var(--set-night-action,#f0a44a);color:var(--set-night-action-ink,#121416)!important;font:700 15px/1.2 Manrope,Arial,sans-serif;text-decoration:none;white-space:nowrap;border:0}
.kpl .nc-trust{margin:0;max-width:700px;font:500 13px/1.45 Manrope,Arial,sans-serif;color:color-mix(in srgb,var(--set-night-text,#f2efe9) 84%,transparent)!important;text-shadow:0 1px 14px rgba(0,0,0,.85)}
.kpl .nc-trust strong,.kpl .nc-trust span{color:inherit!important}
.kpl .nc-choices{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:4px 10px}
.kpl .nc-choices button,.kpl .nc-choices a{display:inline-flex;align-items:center;justify-content:center;min-height:44px;cursor:pointer;border-radius:24px;padding:8px 15px;font:700 14px/1.3 Manrope,Arial,sans-serif}
.kpl .nc-choices button{color:#fff;background:#16191bdb;border:1px solid #ffffff60}
.kpl .nc-choices a{color:var(--set-night-action,#ffb65b)!important;text-decoration:underline;text-underline-offset:4px}
.kpl .nc-choices :focus-visible{outline:2px solid #fff;outline-offset:3px}
.kpl #cartoon-plans{scroll-margin-top:92px}
.kpl .nc-budget{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:12px;margin:16px 0}
.kpl .nc-budget a{display:flex;flex-direction:column;gap:5px;padding:16px;border-radius:12px;border:1px solid var(--kpl-line-2,#d2d2cd);color:inherit;text-decoration:none;font:500 14px/1.5 Manrope,Arial,sans-serif}
.kpl .nc-budget strong{font-size:17px}
.kpl .nc-budget span:last-child{margin-top:auto;padding-top:6px;text-decoration:underline;text-underline-offset:4px;font-weight:750}
.kpl .nc-budget a:is(:hover,:focus-visible){outline:2px solid currentColor;outline-offset:2px}
.kpl .nc-below{max-width:780px;margin:20px auto 0;padding:18px clamp(16px,3vw,24px);border:1px solid var(--kpl-line,#E4E4E0);border-radius:16px;background:var(--kpl-card,#FFFFFF);color:var(--kpl-text,#0E1116);text-align:left}
.kpl .nc-below p{margin:0 0 10px;font-size:.92rem;line-height:1.5;color:var(--kpl-body,#2A2F37)}
.kpl .nc-below .nc-below-heading{font-size:1rem;font-weight:750;margin:0 0 8px;color:var(--kpl-text,#0E1116)}
.kpl .niche-cartoon-actions,.kpl .niche-cartoon-ideas{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 0}
.kpl .niche-cartoon-actions a,.kpl .niche-cartoon-ideas button{min-height:44px;border-radius:10px;padding:8px 14px;font:inherit;font-weight:700;display:inline-flex;align-items:center;justify-content:center;text-decoration:none;box-sizing:border-box}
.kpl .niche-cartoon-actions a{color:var(--kpl-text,#0E1116);border:1px solid var(--kpl-line-2,#D2D2CD);background:transparent}
.kpl .niche-cartoon-ideas button{color:var(--kpl-text,#0E1116);background:transparent;border:1px solid var(--kpl-line,#E4E4E0);text-align:left;cursor:pointer;font-size:.86rem}
.kpl .nc-below figure{margin:14px 0 0;display:flex;align-items:center;gap:12px}
.kpl .nc-below video{display:block;width:88px;max-width:32%;aspect-ratio:9/16;object-fit:contain;border-radius:9px;background:#101113}
.kpl .nc-below figcaption{font-size:.85rem;color:var(--kpl-muted,#5A5F67)}
.kpl .nc-shell [role=alert]{margin:10px 0 0;color:var(--set-night-text,#f2efe9);font-size:13px}
.kpl .nc-shell [role=alert] a{color:var(--set-night-action,#f0a44a)}
.kpl .nc-series{scroll-margin-top:92px;background:linear-gradient(130deg,#19372e,#0d191c 68%);color:#fff5de;border-radius:22px;padding:clamp(16px,3vw,30px);margin:28px 0;display:grid;grid-template-columns:minmax(0,4fr) minmax(0,5fr);gap:24px;text-align:left}
.kpl .nc-series h2{grid-column:1/-1;margin:0;font:700 clamp(22px,2.6vw,31px)/1.14 Manrope,Arial,sans-serif;color:#fff5de!important;letter-spacing:-.035em;text-wrap:balance}
.kpl .nc-series p{color:#e5ede8!important;font:500 14px/1.55 Manrope,Arial,sans-serif;margin:0}
.kpl .nc-series .nc-tag{font:800 11px/1.4 Manrope,Arial,sans-serif;color:#ffc97c!important;text-transform:uppercase;letter-spacing:.11em}
.kpl .nc-series .nc-lesson{grid-column:1/-1;margin-top:-12px}
.kpl .nc-moments{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:12px 0}
.kpl .nc-moments img{display:block;width:100%;height:auto;border-radius:12px}
.kpl .nc-moments p{margin:6px 0 0;font-size:12px;line-height:1.45}
.kpl .nc-episode{display:flex;flex-direction:column;gap:12px;min-width:0;background:#ffffff0a;border:1px solid #ffffff24;border-radius:16px;padding:clamp(14px,2vw,22px)}
.kpl .nc-episode #lumi-pick{color:#fff5de!important;font:750 20px/1.2 Manrope,Arial,sans-serif;margin:0}
.kpl .nc-paths,.kpl .nc-episode .niche-cartoon-ideas{display:flex;flex-wrap:wrap;margin:0;gap:8px}
.kpl .nc-episode :is(button,a){cursor:pointer;display:inline-flex;align-items:center;justify-content:center;min-height:44px;border-radius:12px;background:transparent;border:1px solid #ffe3bd66;padding:8px 12px;color:#ffe3bd!important;font:700 14px/1.3 Manrope,Arial,sans-serif;text-decoration:none}
.kpl .nc-episode .nc-paths button[aria-pressed=true]{background:#ffcc8021;border-color:#ffc577}
.kpl .nc-episode .nc-paths button[aria-pressed=true]::before{content:'✓';margin-right:6px}
.kpl .nc-episode .niche-cartoon-ideas{margin-top:auto}
.kpl .nc-episode .niche-cartoon-ideas :last-child{background:#ffc577;color:#211508!important;border-color:#ffc577}
.kpl .nc-series :focus-visible{outline:2px solid #fff;outline-offset:3px}
@media(max-width:680px){.kpl .nc-series{grid-template-columns:1fr;gap:20px}.kpl .nc-moments img{aspect-ratio:4/5;object-fit:cover;object-position:center 44%}.kpl .nc-episode .niche-cartoon-ideas :is(button,a){width:100%}}
.kpl .nc-composer textarea{overflow-y:auto;scroll-margin-block:100px}
@media(min-width:920px){
 .kpl .nc-hero{background:radial-gradient(ellipse at 64% 36%,#193344,#0e161c 72%)}
 .kpl .niche-cartoon-bg{left:auto;width:53%;object-position:50% 42%;mask-image:linear-gradient(90deg,transparent,#000 43%)}
 .kpl .nc-shade{background:linear-gradient(90deg,#0e161c44,transparent 76%),linear-gradient(0deg,#0e161c99,transparent 29%)}
 .kpl .nc-foreground{margin:auto 0;width:60%;align-items:flex-start;text-align:left;padding:clamp(28px,4vw,88px);padding-right:1vw}
 .kpl .nc-foreground h1,.kpl .nc-foreground h2{font-size:clamp(46px,5.3vw,86px);text-wrap:balance}
 .kpl .nc-choices{justify-content:flex-start}
 .kpl .nc-composer textarea{max-height:132px}
}
@media(max-width:919px){
 .kpl .niche-cartoon-bg{height:clamp(300px,54svh,530px);object-position:50% 32%;mask-image:linear-gradient(#000 52%,transparent 100%)}
 .kpl .nc-hero .nc-foreground{padding-top:clamp(180px,26svh,270px)}
 .kpl .nc-shade{background:linear-gradient(0deg,#101316cc 34%,transparent 82%)}
}
@media(max-width:759px){
 .kpl .nc-hero{min-height:calc(100svh - 58px)}
 .kpl .nc-play{top:14px;bottom:auto;right:14px}
 .kpl .nc-foreground{padding:64px 16px 24px;gap:14px}
 .kpl .nc-foreground h1,.kpl .nc-foreground h2{font-size:clamp(32px,9.6vw,50px)}
 .kpl .niche-cartoon-promise{font-size:14px;line-height:1.4}
 .kpl .nc-composer-row{flex-wrap:wrap}
 .kpl .nc-composer textarea{flex-basis:100%;min-height:50px;padding:11px 10px}
 .kpl .niche-cartoon-primary{flex:1;padding:0 14px;font-size:14.5px}
 .kpl .nc-trust{font-size:12px}
 .kpl .nc-below{margin:16px 14px 0}
}
`

export default function CartoonLandingOffer({ ideas, example, heading }: Props) {
  const actor = useAccountActor()
  const [playing, setPlaying] = useState(false)
  const [offer, setOffer] = useState<Offer | null>(null)
  const [tracking, setTracking] = useState('')
  const [ready, setReady] = useState(false)
  const [draftIdea, setDraftIdea] = useState<{ text: string; owner: typeof actor; lumi: boolean; opening: boolean } | null>(null)
  const idea = draftIdea && (draftIdea.owner === actor || (draftIdea.owner === undefined && actor === null)) ? draftIdea.text : ''
  const lumi = Boolean(idea.trim() && draftIdea?.lumi)
  const setIdea = (text: string, useLumi = false, opening = false) =>
    setDraftIdea({ text, owner: actor, lumi: useLumi && Boolean(text.trim()), opening })
  const [issue, setIssue] = useState('')
  const [river, setRiver] = useState(false)
  const nextStory = river ? LUMI_RIVER : LUMI_NEXT
  const pristineOpening = lumi && draftIdea?.opening

  function chooseStoryIdea(suggestion: string, useLumi = false) {
    setIdea(suggestion, useLumi, useLumi && suggestion === LUMI_STORY)
    setIssue('')
    document.getElementById('niche-cartoon-idea')?.focus()
  }

  useEffect(() => {
    const player = typeof document !== 'undefined' ? (document.getElementById('niche-cartoon-bg-video') as HTMLVideoElement | null) : null
    if (player) {
      setPlaying(!player.paused)
      let calm = false
      try { calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches } catch { /* noop */ }
      if (!calm) player.play().catch(() => { /* autoplay blocked */ })
    }
    setTracking(editorSignupAttribution().toString())
    setReady(true)
    const request = new AbortController()
    void fetch('/api/geo', { cache: 'no-store', credentials: 'same-origin', signal: request.signal })
      .then(response => response.ok ? response.json() : null)
      .then((geo: { first_film_country_eligible?: unknown; settlement_currency?: unknown } | null) => {
        const eligible = geo?.first_film_country_eligible
        const currency = geo?.settlement_currency
        if (!request.signal.aborted && typeof eligible === 'boolean' && (currency === 'brl' || currency === 'usd')) setOffer({ eligible, currency })
      })
      .catch(() => { /* The public offer remains neutral. */ })
    return () => request.abort()
  }, [])

  function togglePreview() {
    const player = typeof document !== 'undefined' ? (document.getElementById('niche-cartoon-bg-video') as HTMLVideoElement | null) : null
    if (!player) return
    if (!player.paused) { player.pause(); return }
    void player.play().catch(() => { /* noop */ })
  }

  function href(destination: Destination, draft?: URLSearchParams, plan = tier) {
    const q = new URLSearchParams(tracking)
    if (draft) for (const [key, value] of draft) q.set(key, value)
    q.set('intent_campaign', CARTOON_LANDING_CAMPAIGN)
    if (destination === 'film') {
      q.set('duration', String(TRIAL_FREE_FILM_SECONDS))
      q.set('look', 'animated3d')
    }
    if (destination === 'cartoon' && !draft) q.set('example', example.id)
    if (destination === 'plans') {
      q.set('billing', 'monthly')
      if (offer && plan) q.set('tier', plan)
    }
    if (destination === 'plans' && draft) q.set('from', 'cartoon')
    const path = destination === 'plans' ? '/pricing' : `/create/${destination}`
    return `${path}?${q}`
  }

  function open(event: MouseEvent<HTMLAnchorElement>, destination: Destination, position: 'primary' | 'secondary' | 'series') {
    void trackEvent('organic_cta_clicked', { source: CARTOON_LANDING_CAMPAIGN, placement: `cartoon_${destination}`, destination: href(destination).split('?')[0], cta_position: position, ...(lumi ? { variant: 'lumi_1412' } : {}) })
    const text = idea.trim() ? idea : destination === 'film' ? (example.id === 'raposa-lanterna' ? LUMI_STORY : ideas[0]) : ''
    if (!text) return
    event.preventDefault()
    setIssue('')
    const limit = destination === 'film' ? FILM_IDEA_LIMIT : KIDS_IDEA_MAX_CHARS
    if (text.length > limit) {
      setIssue(`Shorten your idea to ${limit} characters to continue with it. Your full text is still here.`)
      return
    }
    try {
      if (destination === 'film') {
        const draft = saveGuestFilmDraft({ text, duration: TRIAL_FREE_FILM_SECONDS, aspect: '9:16', language: 'auto', verbatim: false, engine: 'seedance', look: 'animated3d', dialogue: null }, sessionStorage)
        window.location.assign(href(destination, draft))
      } else {
        if (actor === undefined) { setIssue('We’re checking your session. Try again in a moment.'); return }
        const ref = crypto.randomUUID()
        if (!saveCartoonReturn(ref, actor, { idea: text, ideaId: null, character: lumi ? 'lumi' : 'leo', language: 'en', duration: seconds, captions: true, stage: 'idle', script: '', caption: '' })) throw new Error('Draft unavailable')
        const draft = new URLSearchParams({ draft: ref })
        if (destination === 'cartoon') draft.set('resume', '1')
        window.location.assign(href(destination, draft, position === 'series' ? seriesTier : tier))
      }
    } catch {
      setIssue('This browser couldn’t save your idea. Copy it before continuing, then paste it into the editor.')
    }
  }

  function monthlyPlan(tier: keyof typeof TIER_NAMES) {
    if (!offer) return TIER_NAMES[tier]
    const amount = planSettlementAmountMinor(tier, 'monthly', offer.currency, getTierPrice(tier, 'usd'))
    return `${TIER_NAMES[tier]} · ${formatSettlementMoney(offer.currency, amount)} ${offer.currency.toUpperCase()}/month`
  }

  return <div className="nc-shell" id="cartoon-idea" data-country-offer={offer === null ? 'unknown' : offer.eligible ? 'eligible' : 'paid'}>
    <style>{CSS}</style>
    <section className="niche-cartoon nc-hero" aria-labelledby={heading ? 'cartoon-hero-title' : 'cartoon-offer-title'}>
      <video id="niche-cartoon-bg-video" className="niche-cartoon-bg" src={example.video} poster={example.poster} muted playsInline loop autoPlay preload="metadata" aria-hidden="true" onPause={() => setPlaying(false)} onPlay={() => setPlaying(true)} />
      <div className="nc-shade" aria-hidden="true" />
      <button type="button" className="nc-play" onClick={togglePreview} aria-pressed={playing} aria-label={playing ? 'Pause 3D preview' : 'Play 3D preview'} title={playing ? 'Pause 3D preview' : 'Play 3D preview'}>
        {playing ? <svg viewBox="0 0 14 14" aria-hidden="true"><rect x="2.5" y="2" width="3" height="10" rx="1" /><rect x="8.5" y="2" width="3" height="10" rx="1" /></svg>
          : <svg viewBox="0 0 14 14" aria-hidden="true"><path d="M4 2.2v9.6a.6.6 0 0 0 .9.5l7.6-4.8a.6.6 0 0 0 0-1L4.9 1.7a.6.6 0 0 0-.9.5z" /></svg>}
      </button>
      <div className="nc-foreground">
        <p className="nc-credit">House 3D cartoon · Made with Kineo</p>
        {heading ?? <h2 id="cartoon-offer-title">AI 3D Cartoon Shorts Generator</h2>}
        <p className="niche-cartoon-promise" data-cartoon-opening-promise="">{offer?.eligible === false || !CARTOON_OPENING_FREE_LEAD
          ? <>Make a narrated 3D Short with paid Cartoon credits. Write your idea before choosing a plan.</>
          : offer?.eligible
            ? <>Turn your idea into a narrated 3D short. Free in Film for eligible new accounts.</>
            : <>{CARTOON_OPENING_FREE_LEAD} Eligible new accounts can describe a 3D cartoon in Film. The Cartoon editor requires paid credits.</>}</p>
        <p className="nc-trust"><strong>Planning a weekly cartoon series?</strong> Four {seconds}-second Standard episodes use {seriesCost} paid credits at one generation each. Character details can vary.</p>
        <div className="nc-composer">
          <label className="nc-sr" htmlFor="niche-cartoon-idea">Your story idea</label>
          <div className="nc-composer-row">
            <textarea id="niche-cartoon-idea" rows={idea.trim() ? 3 : 1} value={idea} placeholder={example.id === 'raposa-lanterna' ? 'Write your idea or start with Lumi the fox…' : 'e.g. A tiny dinosaur hears music at bedtime…'} aria-describedby="niche-cartoon-length" onChange={event => { setIdea(event.currentTarget.value, lumi); setIssue('') }} />
            {offer?.eligible === false ? (
              <a className="niche-cartoon-primary" href={href('cartoon')} onClick={event => open(event, 'cartoon', 'primary')}>Open Cartoon editor →</a>
            ) : (
              <a className="niche-cartoon-primary" data-cartoon-film-cta="" href={href('film')} onClick={event => open(event, 'film', 'primary')}>
                {offer?.eligible === true ? 'Make my free cartoon-style film →' : 'Make my cartoon-style film →'}
              </a>
            )}
          </div>
        </div>
        <div className="nc-choices">
          {example.id === 'raposa-lanterna' && !idea.trim() && (
            <button type="button" disabled={!ready} onClick={() => chooseStoryIdea(LUMI_STORY, true)}>Try Lumi’s story →</button>
          )}
          {lumi && <p className="nc-trust">Lumi the fox · Edit her story above.</p>}
          <a href="#cartoon-plans">Compare plans for four episodes ↓</a>
          {example.id === 'raposa-lanterna' && <a href="#lumi-series">Plan episode 2 ↓</a>}
        </div>
        <LiveStatsBadge filmsOnly style={{ color: '#fff' }} />
        <div className="nc-trust" aria-live="polite">
          {offer?.eligible === true && <p><strong>Your first {TRIAL_FREE_FILM_SECONDS} s is free as a cartoon-style film; the full Cartoon editor is on paid plans.</strong> Watermarked, no card needed.</p>}
          {offer?.eligible !== true && <p>Generating in the Cartoon editor uses paid plan credits.</p>}
        </div>
        {issue && <p role="alert">{issue} <a href={href('cartoon')} target="_blank" rel="noreferrer">Open Cartoon in a new tab</a>{offer?.eligible === true && <> · <a href={href('film')} target="_blank" rel="noreferrer">Open Film in a new tab</a></>} · <a href={href('plans')} target="_blank" rel="noreferrer">See plans in a new tab</a></p>}
      </div>
    </section>
    <div className="nc-below" id="cartoon-plans" tabIndex={-1}>
      <p className="nc-below-heading">One cartoon or a weekly series?</p>
      {offer?.eligible === true && <p>For a single cartoon, make your first {TRIAL_FREE_FILM_SECONDS}-second film free. This offer is for eligible accounts in Film (watermarked, no credit card).</p>}
      <p>Choose a character in Cartoon and review each script. These examples use Standard at {seconds} seconds per episode, one generation each, at regular monthly rates.</p>
      <div className="nc-budget">
        <a href={href('plans')} onClick={event => open(event, 'plans', 'secondary')}>
          <strong>1 episode · {cartoonCost} paid credits</strong>
          {tier && <span>{monthlyPlan(tier)} · {TIER_CREDITS[tier]} credits</span>}
          <span>See Cartoon plans →</span>
        </a>
        <a href={href('plans', undefined, seriesTier)} onClick={event => open(event, 'plans', 'series')}>
          <strong>4 episodes · {seriesCost} paid credits</strong>
          {seriesTier && <span>{monthlyPlan(seriesTier)} · {TIER_CREDITS[seriesTier]} credits</span>}
          <span>See plans for a series →</span>
        </a>
      </div>
      <p id="niche-cartoon-length">Cartoon accepts up to {KIDS_IDEA_MAX_CHARS} characters. Film accepts up to {FILM_IDEA_LIMIT} from this page.</p>
      <div className="niche-cartoon-actions">
        <a href={href('cartoon')} onClick={event => open(event, 'cartoon', 'secondary')}>Open the paid Cartoon editor →</a>
      </div>
      {example.id === 'raposa-lanterna' && (
        <section className="nc-series" id="lumi-series" data-fox-frames="" aria-labelledby="lumi-guide">
          <h2 id="lumi-guide">How do I keep a cartoon character consistent across episodes?</h2>
          <p className="nc-lesson">Keep the character, outfit and prop in your description. Pick up at the last scene and change one action. Check each new scene for differences.</p>
          <div>
            <p className="nc-tag">Episode 1 · Lumi and the lantern</p>
            <div className="nc-moments">
              {[{ frame: 5, caption: 'The fox looks down at the lantern.' }, { frame: 35, caption: 'The fox looks up at the fireflies.' }].map(({ frame, caption }) =>
                <div key={frame}>
                  <img loading="lazy" width={540} height={960} src={'/posters/galeria/raposa-lanterna-' + frame + '.jpg'} alt={caption} />
                  <p><strong>{frame / 10} s</strong> · {caption}</p>
                </div>)}
            </div>
            <p>Two frames from the same clip by Kineo (usekineo.com). The gaze changes. The green cape and lantern stay the same.</p>
          </div>
          <div className="nc-episode">
            <p className="nc-tag">Episode 2 · Story idea</p>
            <strong id="lumi-pick">What does the firefly reveal?</strong>
            <div className="nc-paths" role="group" aria-labelledby="lumi-pick">
              <button type="button" aria-pressed={!river} onClick={() => setRiver(false)}>A glowing heart</button>
              <button type="button" aria-pressed={river} onClick={() => setRiver(true)}>A hidden bridge</button>
            </div>
            <p aria-live="polite">{nextStory}</p>
            <div className="niche-cartoon-ideas">
              {idea.trim() && !pristineOpening ? <a href="#niche-cartoon-idea">Back to your draft ↑</a> : <>
                {!pristineOpening && <button type="button" disabled={!ready} onClick={() => chooseStoryIdea(LUMI_STORY, true)}>Use the fox story idea</button>}
                <button type="button" disabled={!ready} onClick={() => {
                  chooseStoryIdea(nextStory, true)
                  void trackClosedEvent('cartoon_sequel_idea_selected', { source: CARTOON_LANDING_CAMPAIGN, variant: 'lumi_2112' }, '/free-ai-shorts/cartoon')
                }}>Edit episode 2 ↑</button>
              </>}
            </div>
          </div>
        </section>
      )}
      <figure><video controls playsInline preload="none" src={example.video} poster={example.poster} aria-label={example.title} /><figcaption><strong>Made with Kineo</strong><br />{example.title}</figcaption></figure>
      {example.id === 'raposa-lanterna' && (
        <section aria-labelledby="cartoon-story-idea-heading" data-cartoon-story-example="" style={{ marginBlock: 24 }}>
          <h2 className="nc-below-heading" id="cartoon-story-idea-heading">How do you turn a story idea into a cartoon YouTube Short?</h2>
          <p>Start with one small adventure and give the viewer something to notice. In the Kineo example above, the fox looks down at a glowing lantern, then looks up at the fireflies. The change in gaze gives the clip a story beat while the cape and lantern connect the two moments.</p>
          <p>Edit the fox’s adventure in the idea box, then open the editor to choose how to tell it. When your video is ready, <a href="https://support.google.com/youtube/answer/12779649?hl=en">YouTube’s upload guide</a> explains how to upload a vertical file as a Short. For another example, see <a href="/ai-kids-cartoon-videos">AI cartoon videos for kids’ stories</a>.</p>
        </section>
      )}
      <div className="niche-cartoon-ideas" aria-label="Story ideas">
        {ideas.map(suggestion => <button type="button" key={suggestion} disabled={!ready} onClick={() => chooseStoryIdea(suggestion)}>{suggestion}</button>)}
      </div>
    </div>
  </div>
}
