'use client'

import { useEffect, useState, type MouseEvent } from 'react'
import { useAccountActor } from '@/components/AccountActorContext'
import { editorSignupAttribution, trackEvent } from '@/lib/analytics'
import { getTierPrice, TIER_CREDITS } from '@/lib/checkoutPricing'
import { saveGuestFilmDraft } from '@/lib/create/publicEditor'
import { creditCostForDuration } from '@/lib/credits/engineCost'
import { TRIAL_FREE_FILM_SECONDS } from '@/lib/freeTierOffer'
import { saveCartoonReturn } from '@/lib/kidsCartoon/cartoonReturnDraft'
import { KIDS_CARTOON_DEFAULT_DURATION, KIDS_IDEA_MAX_CHARS } from '@/lib/kidsCartoon/kidsCartoon'
import { formatSettlementMoney, planSettlementAmountMinor, type SettlementCurrency } from '@/lib/settlementCurrency'

const CARTOON_LANDING_CAMPAIGN = 'push63_niche_cartoon'
const FILM_IDEA_LIMIT = 1000
const TIER_NAMES = { starter: 'Starter', basic: 'Creator', pro: 'Studio' } as const
const seconds = KIDS_CARTOON_DEFAULT_DURATION
const cartoonCost = creditCostForDuration('cinematic_ai', true, seconds)
const tier = (['starter', 'basic', 'pro'] as const).find(plan => TIER_CREDITS[plan] >= cartoonCost)

type Offer = { eligible: boolean; currency: SettlementCurrency }
type Destination = 'film' | 'cartoon' | 'plans'
type Props = { ideas: string[]; example: { id: string; title: string; poster: string; video: string } }

const CSS = `
.kpl .niche-cartoon{margin:22px auto 0;padding:clamp(16px,4vw,24px);border:1px solid var(--kpl-line, #64748b);border-radius:18px;background:var(--kpl-card, #fff);color:var(--kpl-text,#0e1116);text-align:left}
.kpl .niche-cartoon h2{margin:0 0 8px;font-size:1.2rem}.kpl .niche-cartoon p{margin:0 0 12px;font-size:.93rem;line-height:1.5}
.kpl .niche-cartoon label{display:block;font-weight:700;margin:14px 0 6px}.kpl .niche-cartoon textarea{box-sizing:border-box;width:100%;min-height:86px;resize:vertical;padding:10px 12px;border:1px solid var(--kpl-muted,#5a5f67);border-radius:10px;background:transparent;color:inherit;font:inherit}
.kpl .niche-cartoon-actions,.kpl .niche-cartoon-ideas{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 0}.kpl .niche-cartoon-actions a,.kpl .niche-cartoon-ideas button{min-height:44px;border-radius:10px;padding:8px 14px;font:inherit;font-weight:700;display:inline-flex;align-items:center;justify-content:center;text-decoration:none;box-sizing:border-box}
.kpl .niche-cartoon-actions a{color:var(--kpl-text,#0e1116);border:1px solid var(--kpl-muted,#5a5f67)}.kpl .niche-cartoon-actions .niche-cartoon-primary{background:#064cde;color:#fff;border-color:transparent}.kpl .niche-cartoon-ideas button{color:inherit;background:transparent;border:1px solid var(--kpl-muted,#5a5f67);text-align:left;cursor:pointer}
.kpl .niche-cartoon figure{margin:16px 0 0;display:flex;align-items:center;gap:12px}.kpl .niche-cartoon video{display:block;width:96px;max-width:35%;aspect-ratio:9/16;object-fit:contain;border-radius:9px;background:#101113}.kpl .niche-cartoon figcaption{font-size:.85rem}.kpl .niche-cartoon [role=alert]{margin-top:10px}
`

export default function CartoonLandingOffer({ ideas, example }: Props) {
  const actor = useAccountActor()
  const [offer, setOffer] = useState<Offer | null>(null)
  const [tracking, setTracking] = useState('')
  const [ready, setReady] = useState(false)
  const [draftIdea, setDraftIdea] = useState<{ text: string; owner: typeof actor } | null>(null)
  const idea = draftIdea && (draftIdea.owner === actor || (draftIdea.owner === undefined && actor === null)) ? draftIdea.text : ''
  const setIdea = (text: string) => setDraftIdea({ text, owner: actor })
  const [issue, setIssue] = useState('')
  useEffect(() => {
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

  function href(destination: Destination, draft?: URLSearchParams) {
    const q = new URLSearchParams(tracking)
    if (draft) for (const [key, value] of draft) q.set(key, value)
    q.set('intent_campaign', CARTOON_LANDING_CAMPAIGN)
    if (destination === 'film') q.set('duration', String(TRIAL_FREE_FILM_SECONDS))
    if (destination === 'cartoon' && !draft) q.set('example', example.id)
    if (destination === 'plans') {
      q.set('billing', 'monthly')
      if (offer && tier) q.set('tier', tier)
    }
    if (destination === 'plans' && draft) q.set('from', 'cartoon')
    const path = destination === 'plans' ? '/pricing' : `/create/${destination}`
    return `${path}?${q}`
  }

  function open(event: MouseEvent<HTMLAnchorElement>, destination: Destination) {
    void trackEvent('organic_cta_clicked', { source: CARTOON_LANDING_CAMPAIGN, placement: `cartoon_${destination}`, destination: href(destination).split('?')[0] })
    const text = idea.trim() ? idea : destination === 'film' ? ideas[0] : ''
    if (!text) return
    event.preventDefault()
    setIssue('')
    if (text.length > (destination === 'cartoon' ? KIDS_IDEA_MAX_CHARS : FILM_IDEA_LIMIT)) {
      setIssue(`Shorten your idea to ${destination === 'cartoon' ? KIDS_IDEA_MAX_CHARS : FILM_IDEA_LIMIT} characters to continue with it. Your full text is still here.`)
      return
    }
    try {
      if (destination === 'film') {
        const draft = saveGuestFilmDraft({ text, duration: TRIAL_FREE_FILM_SECONDS, aspect: '9:16', language: 'auto', verbatim: false, engine: 'seedance', dialogue: null }, sessionStorage)
        window.location.assign(href(destination, draft))
      } else {
        if (actor === undefined) { setIssue('We’re checking your session. Try again in a moment.'); return }
        const ref = crypto.randomUUID()
        if (!saveCartoonReturn(ref, actor, { idea: text, ideaId: null, character: 'leo', language: 'en', duration: seconds, captions: true, stage: 'idle', script: '', caption: '' })) throw new Error('Draft unavailable')
        const draft = new URLSearchParams({ draft: ref })
        if (destination === 'cartoon') draft.set('volta', '1')
        window.location.assign(href(destination, draft))
      }
    } catch {
      setIssue('This browser couldn’t save your idea. Copy it before continuing, then paste it into the editor.')
    }
  }

  const price = offer && tier ? formatSettlementMoney(offer.currency, planSettlementAmountMinor(tier, 'monthly', offer.currency, getTierPrice(tier, 'usd'))) : null

  return <section id="cartoon-idea" className="niche-cartoon" aria-labelledby="cartoon-offer-title" data-country-offer={offer === null ? 'unknown' : offer.eligible ? 'eligible' : 'paid'}>
    <style>{CSS}</style>
    <h2 id="cartoon-offer-title">Make your 3D cartoon Short</h2>
    <div aria-live="polite">
      {offer?.eligible === true && <p><strong>Try your first {TRIAL_FREE_FILM_SECONDS}-second film free.</strong> The offer is for eligible accounts in Film. The video has a watermark and requires no card.</p>}
      <p>Generating in the Cartoon editor uses paid plan credits.</p>
      {price && tier && <p><strong>{TIER_NAMES[tier]} · {price} {offer?.currency.toUpperCase()}/month</strong> at the regular monthly price. It includes enough credits for a {seconds}-second cartoon.</p>}
    </div>
    {ready ? <>
      <label htmlFor="niche-cartoon-idea">Your story idea</label>
      <textarea id="niche-cartoon-idea" value={idea} placeholder="3D animated short: A tiny dinosaur hears music at bedtime…" aria-describedby="niche-cartoon-length" onChange={event => { setIdea(event.currentTarget.value); setIssue('') }} />
      <p id="niche-cartoon-length">Cartoon accepts up to {KIDS_IDEA_MAX_CHARS} characters. Film accepts up to {FILM_IDEA_LIMIT} from this page.</p>
    </> : null}
    <div className="niche-cartoon-actions">
      {offer?.eligible === true && <a className="niche-cartoon-primary" href={href('film')} onClick={event => open(event, 'film')}>Try my first film →</a>}
      <a className={offer?.eligible === true ? undefined : 'niche-cartoon-primary'} href={href('plans')} onClick={event => open(event, 'plans')}>See Cartoon plans →</a>
      <a href={href('cartoon')} onClick={event => open(event, 'cartoon')}>Open the paid Cartoon editor →</a>
    </div>
    {issue && <p role="alert">{issue} <a href={href('cartoon')} target="_blank" rel="noreferrer">Open Cartoon in a new tab</a>{offer?.eligible === true && <> · <a href={href('film')} target="_blank" rel="noreferrer">Open Film in a new tab</a></>} · <a href={href('plans')} target="_blank" rel="noreferrer">See plans in a new tab</a></p>}
    <figure><video controls playsInline preload="none" src={example.video} poster={example.poster} aria-label={example.title} /><figcaption><strong>Made with Kineo</strong><br />{example.title}</figcaption></figure>
    <div className="niche-cartoon-ideas" aria-label="Story ideas">
      {ideas.map(suggestion => <button type="button" key={suggestion} disabled={!ready} onClick={() => { setIdea(suggestion); setIssue(''); document.getElementById('niche-cartoon-idea')?.focus() }}>{suggestion}</button>)}
    </div>
  </section>
}
