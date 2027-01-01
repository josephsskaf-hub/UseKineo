'use client'

import { ScriptToggle, useScriptEntry } from '@/components/seo/ScriptEntry'
import { useCampoDaAba } from '@/lib/create/useTextoPublico'

import LiveStatsBadge from '@/components/LiveStatsBadge'
import { useEffect, useState, type ReactNode } from 'react'
import { useAccountActor } from '@/components/AccountActorContext'
import AberturaDaPagina, { type CenaNaTela } from '@/components/seo/AberturaDaPagina'
import { editorSignupAttribution, trackClosedEvent, trackEvent } from '@/lib/analytics'
import { getTierPrice } from '@/lib/checkoutPricing'
import { TIER_CREDITS, creditCostForDuration } from '@/lib/credits/vitrine2701' // KINEO-CREDITO-VITRINE-2612
import { saveGuestFilmDraft } from '@/lib/create/publicEditor'
import { publicFreeFirstFilmOfferSentence, TRIAL_FREE_FILM_SECONDS } from '@/lib/freeTierOffer'
import { saveCartoonReturn } from '@/lib/kidsCartoon/cartoonReturnDraft'
import { isKidsCharacterId, KIDS_CARTOON_DEFAULT_DURATION, KIDS_IDEA_MAX_CHARS } from '@/lib/kidsCartoon/kidsCartoon'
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
type Props = {
  ideas: string[]
  example: { id: string; title: string; poster: string; video: string }
  heading?: ReactNode
  /** A página abre com a primeira tela da home, na aba Cartoon, no lugar do clipe do exemplo. */
  cenas?: boolean
}

const CSS = `
.kpl .nc-shell{width:100%}
.kpl .nc-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.kpl .nc-hero .cena-filme:not(:has(picture)) video,.kpl .nc-hero video[data-seen]{opacity:1}
.kpl .nc-foreground{position:relative;display:flex;flex-direction:column;align-items:flex-start;width:100%}
.kpl .nc-foreground :is(h1,h2){margin:0;max-width:13ch}
.kpl .nc-foreground .nc-trust{margin:0;max-width:70ch;font-size:15px;line-height:1.5;color:#c9d0d4}
.kpl .nc-trust p{margin:0}
.kpl .nc-trust strong{font-weight:600}
.kpl .nc-foreground>*{order:1}
.kpl .nc-foreground>.nc-later{order:2;margin-top:10px}
.kpl .nc-composer{position:relative;isolation:isolate;box-sizing:border-box;width:min(860px,100%);margin-top:clamp(18px,3vh,30px);padding:12px 12px 12px 26px;border-radius:44px}
.kpl .nc-composer::before,.kpl .nc-composer::after{content:"";position:absolute;inset:0;z-index:-1;border-radius:inherit;pointer-events:none}
.kpl .nc-composer::before{background:linear-gradient(rgba(6,9,11,.42),rgba(6,9,11,.66));-webkit-backdrop-filter:blur(16px) saturate(1.7) brightness(.86);backdrop-filter:blur(16px) saturate(1.7) brightness(.86);box-shadow:inset 0 1px 0 rgba(255,255,255,.24)}
.kpl .nc-composer::after{padding:1.5px;background:linear-gradient(115deg,#f3b66a,rgba(243,182,106,.24) 34%,rgba(255,255,255,.16) 62%,rgba(243,182,106,.8));-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0);opacity:.85}
.kpl .nc-composer:focus-within::after{opacity:1;padding:2.5px}
.kpl .nc-composer-row{display:flex;align-items:center;gap:16px}
.kpl .nc-composer textarea{flex:1;min-width:0;box-sizing:border-box;min-height:58px;max-height:150px;margin:0;padding:15px 0;overflow-y:auto;resize:none;scroll-margin-block:140px;background:none;border:0;border-radius:0;color:#eef1f3;caret-color:#f3b66a;font:inherit;font-size:20px;line-height:1.4;letter-spacing:-.015em}
.kpl .nc-composer textarea:focus-visible{outline:none!important}
.kpl .nc-composer textarea::placeholder{color:#c3cace;opacity:1}
.kpl .niche-cartoon-primary{display:inline-flex;flex:none;align-items:center;justify-content:center;min-height:62px;padding:0 30px;border-radius:999px;background:var(--sp-action,#f3b66a);color:#0a0d0f!important;font-size:19px;font-weight:700;letter-spacing:-.02em;text-decoration:none;white-space:nowrap;transition:transform .25s}
.kpl .niche-cartoon-primary:hover{transform:translateY(-2px)}
.kpl .nc-choices{display:flex;flex-wrap:wrap;align-items:center;gap:0 28px;margin-top:10px}
.kpl .nc-choices :is(button,a){display:inline-flex;align-items:center;min-height:44px;padding:0;border:0;background:none;color:#eef1f3;font:inherit;font-size:16px;font-weight:600;text-decoration:none;cursor:pointer}
.kpl .nc-choices button{color:var(--sp-action,#f3b66a)}
.kpl .nc-choices :is(button,a):hover{color:var(--sp-action,#f3b66a)}
.kpl .nc-credit{position:absolute;inset-inline-end:var(--g);bottom:calc(clamp(26px,5vh,54px) + 56px);margin:0;font-size:14px;color:#c9d0d4}
.kpl .nc-play{position:absolute;inset-inline-end:var(--g);bottom:clamp(26px,5vh,54px);z-index:2;display:grid;place-items:center;width:44px;height:44px;padding:0;border:0;border-radius:999px;background:rgba(5,6,7,.55);color:#eef1f3;cursor:pointer}
.kpl .nc-play svg{width:14px;height:14px;fill:currentColor}
.kpl .nc-shell [role=alert]{margin:12px 0 0;max-width:70ch;color:#ffd0c4;font-size:16px;line-height:1.5}
.kpl .nc-shell [role=alert] a{color:inherit}
.kpl .nc-below{box-sizing:border-box;width:100%;padding:clamp(60px,11vh,130px) var(--g) 0;color:var(--kpl-body);font-size:18px;line-height:1.6;scroll-margin-top:0;outline:0}
.kpl .nc-below p{margin:16px 0 0;max-width:66ch}
.kpl .nc-below .nc-below-heading{margin:0;max-width:18ch;font-size:clamp(34px,4.6vw,78px)!important;font-weight:600!important;line-height:1!important;letter-spacing:-.055em!important;color:var(--sp-text,#eef1f3);text-wrap:balance}
.kpl .nc-below a:not([class]){color:var(--sp-action,#f3b66a)}
.kpl .nc-budget{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:0 clamp(28px,5vw,96px);margin-top:clamp(26px,5vh,54px)}
.kpl .nc-below .nc-budget a{display:flex;flex-direction:column;gap:8px;padding:26px 0 24px;border-top:1px solid var(--sp-rule,rgba(255,255,255,.13));color:var(--kpl-body);text-decoration:none}
.kpl .nc-budget strong{font-size:clamp(26px,2.6vw,44px);font-weight:600;line-height:1.08;letter-spacing:-.045em}
.kpl .nc-budget span:last-child{margin-top:8px;color:var(--sp-action,#f3b66a);font-weight:600}
.kpl .nc-budget a:hover strong{color:var(--sp-action,#f3b66a)!important}
.kpl #niche-cartoon-length{font-size:15px;color:var(--sp-muted)}
.kpl .niche-cartoon-actions a{display:inline-flex;align-items:center;min-height:44px;margin-top:6px;color:var(--sp-text,#eef1f3);font-weight:600;text-decoration:underline;text-decoration-color:rgba(255,255,255,.35);text-underline-offset:6px}
.kpl .nc-series{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);gap:clamp(26px,5vh,54px) clamp(28px,5vw,96px);margin-top:clamp(80px,15vh,180px);scroll-margin-top:40px}
.kpl .nc-series>:is(h2,.nc-lesson){grid-column:1/-1}
html .kpl .nc-series h2{margin:0;max-width:20ch;font-size:clamp(34px,4.6vw,78px)!important;line-height:1!important;letter-spacing:-.055em!important}
.kpl .nc-series .nc-lesson{margin-top:-14px}
.kpl .nc-tag{margin:0!important;font-size:16px;color:var(--sp-muted)}
.kpl .nc-moments{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin-top:16px}
.kpl .nc-moments img{display:block;width:100%;height:auto;aspect-ratio:4/5;object-fit:cover;object-position:50% 36%;border-radius:26px}
.kpl .nc-moments p,.kpl .nc-moments+p{font-size:15px;line-height:1.5;margin-top:12px}
.kpl .nc-episode{display:flex;flex-direction:column;align-items:flex-start;min-width:0}
.kpl .nc-episode #lumi-pick{margin-top:14px;font-size:clamp(28px,3vw,50px);font-weight:600;line-height:1.05;letter-spacing:-.05em}
.kpl .nc-paths{display:flex;flex-wrap:wrap;gap:10px;margin-top:22px}
.kpl .nc-paths button{min-height:48px;padding:0 22px;border:0;border-radius:999px;background:rgba(255,255,255,.09);color:#eef1f3;font:inherit;font-size:16px;font-weight:600;cursor:pointer}
.kpl .nc-paths button[aria-pressed=true]{background:#eef1f3;color:#0a0d0f}
.kpl .nc-episode>p[aria-live]{font-size:clamp(19px,1.5vw,25px);line-height:1.45;letter-spacing:-.015em;color:var(--sp-text,#eef1f3)}
.kpl .nc-episode .niche-cartoon-ideas{display:flex;flex-wrap:wrap;align-items:center;gap:10px 26px;margin-top:26px}
.kpl .nc-episode .niche-cartoon-ideas :is(a,button){min-height:44px;padding:0;border:0;background:none;color:var(--sp-text,#eef1f3);font:inherit;font-size:17px;font-weight:600;text-decoration:none;cursor:pointer}
.kpl .nc-episode .niche-cartoon-ideas :is(a,button):last-child{display:inline-flex;align-items:center;min-height:56px;padding:0 28px;border-radius:999px;background:var(--sp-action,#f3b66a);color:#0a0d0f!important;font-weight:700}
.kpl .nc-story{display:grid;grid-template-columns:minmax(0,300px) minmax(0,1fr);align-items:center;gap:clamp(26px,5vh,54px) clamp(28px,6vw,120px);margin-top:clamp(80px,15vh,180px)}
.kpl .nc-story figure{margin:0}
.kpl .nc-story video{display:block;width:100%;aspect-ratio:9/14;object-fit:cover;border-radius:26px;background:#0f1214}
.kpl .nc-story figcaption{margin-top:12px;font-size:15px;line-height:1.5;color:var(--sp-muted)}
html .kpl .nc-story h2{margin:0;max-width:18ch;font-size:clamp(30px,3.6vw,60px)!important}
.kpl .nc-shell>.nc-below>.niche-cartoon-ideas{margin-top:clamp(40px,7vh,80px);border-bottom:1px solid var(--sp-rule,rgba(255,255,255,.13))}
.kpl .nc-below>.niche-cartoon-ideas button{display:flex;align-items:center;gap:24px;width:100%;min-height:64px;padding:18px 0;border:0;border-top:1px solid var(--sp-rule,rgba(255,255,255,.13));background:none;color:var(--sp-text,#eef1f3);font:inherit;font-size:clamp(18px,1.5vw,25px);font-weight:500;line-height:1.35;letter-spacing:-.025em;text-align:start;cursor:pointer}
.kpl .nc-below>.niche-cartoon-ideas button::after{content:"\\2191";margin-inline-start:auto;color:var(--sp-action,#f3b66a)}
.kpl .nc-below>.niche-cartoon-ideas button:hover{color:var(--sp-action,#f3b66a)}
@media (max-width:860px){
 .kpl .nc-foreground :is(h1,h2){max-width:none}
 .kpl .nc-composer{margin-inline:-6px;width:calc(100% + 12px);padding:14px;border-radius:30px}
 .kpl .nc-composer-row{flex-direction:column;align-items:stretch;gap:8px}
 .kpl .nc-composer textarea{padding:8px 6px;min-height:64px;font-size:19px}
 .kpl .niche-cartoon-primary{min-height:58px;padding:0 16px;font-size:18px}
 .kpl .nc-choices{flex-direction:column;align-items:flex-start;margin-top:8px}
 .kpl .nc-play{bottom:auto;top:calc(var(--cena-topo) + 8px)}
 .kpl .nc-credit{position:static;order:3;margin-top:14px}
 .kpl .nc-series,.kpl .nc-story{grid-template-columns:minmax(0,1fr)}
 .kpl .nc-moments{gap:10px}
 .kpl .nc-moments img{border-radius:20px}
 .kpl .nc-episode .niche-cartoon-ideas{width:100%}
 .kpl .nc-episode .niche-cartoon-ideas :is(a,button):last-child{width:100%;justify-content:center}
}
@media (prefers-reduced-motion:reduce){.kpl .niche-cartoon-primary{transition:none}}
`

export default function CartoonLandingOffer({ ideas, example, heading, cenas = false }: Props) {
  const actor = useAccountActor()
  const [playing, setPlaying] = useState(false)
  const [seen, setSeen] = useState(false)
  const [offer, setOffer] = useState<Offer | null>(null)
  const [tracking, setTracking] = useState('')
  const [ready, setReady] = useState(false)
  const [draftIdea, setDraftIdea, , owner] = useCampoDaAba('niche-cartoon', { text: '', lumi: false, opening: false }, v => v.text)
  const idea = draftIdea.text
  const lumi = Boolean(idea.trim() && draftIdea?.lumi)
  const setIdea = (text: string, useLumi = false, opening = false) =>
    setDraftIdea({ text, lumi: useLumi && Boolean(text.trim()), opening })
  const [issue, setIssue] = useState('')
  const [exact, setExact] = useCampoDaAba('niche-cartoon:script', false)
  const script = useScriptEntry(idea, cenas && exact, CARTOON_LANDING_CAMPAIGN, setIssue,
    cenas ? text => { setIdea(text); setExact(true) } : undefined, offer?.eligible)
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
    let watch: IntersectionObserver | null = null
    if (player) {
      let calm = false
      try { calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches || (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true } catch { /* noop */ }
      // Toca só enquanto aparece. Quem pausou no botão continua com o filme parado.
      const follow = (visible: boolean) => { if (!visible) player.pause(); else if (!calm && !player.dataset.held) start(player) }
      if (typeof IntersectionObserver === 'function') {
        watch = new IntersectionObserver(entries => follow(entries[entries.length - 1].isIntersecting))
        watch.observe(player)
      } else follow(true)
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
    return () => { request.abort(); watch?.disconnect() }
  }, [])

  function start(player: HTMLVideoElement) {
    void player.play().catch(() => { /* autoplay blocked */ })
  }

  function togglePreview() {
    const player = typeof document !== 'undefined' ? (document.getElementById('niche-cartoon-bg-video') as HTMLVideoElement | null) : null
    if (!player) return
    if (!player.paused) { player.dataset.held = '1'; player.pause(); return }
    delete player.dataset.held
    start(player)
  }

  function href(destination: Destination, draft?: URLSearchParams, plan = tier, realista = false) {
    const q = new URLSearchParams(tracking)
    if (draft) for (const [key, value] of draft) q.set(key, value)
    q.set('intent_campaign', CARTOON_LANDING_CAMPAIGN)
    if (destination === 'film') {
      q.set('duration', String(TRIAL_FREE_FILM_SECONDS))
      if (!realista) q.set('look', 'animated3d')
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

  /** `naTela`: a cena da abertura. Caixa vazia segue com a frase dela; na aba Realistic o filme abre sem o visual de desenho. */
  function open(event: { preventDefault: () => void }, destination: Destination, position: 'primary' | 'secondary' | 'series', naTela?: CenaNaTela) {
    const realista = naTela?.cena.tipo === 'film'
    void trackEvent('organic_cta_clicked', { source: CARTOON_LANDING_CAMPAIGN, placement: `cartoon_${destination}`, destination: href(destination).split('?')[0], cta_position: position, ...(lumi ? { variant: 'lumi_1412' } : {}), ...(naTela?.episodio && !idea.trim() ? { episode: naTela.episodio } : {}) })
    const text = idea.trim() ? idea : naTela ? naTela.frase : destination === 'film' ? (example.id === 'raposa-lanterna' ? LUMI_STORY : ideas[0]) : ''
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
        const draft = saveGuestFilmDraft({ text, duration: TRIAL_FREE_FILM_SECONDS, aspect: '9:16', language: 'auto', verbatim: false, engine: 'seedance', ...(realista ? {} : { look: 'animated3d' as const }), dialogue: null }, sessionStorage, false, actor)
        window.location.assign(href(destination, draft, tier, realista))
      } else {
        if (actor === undefined) { setIssue('We’re checking your session. Try again in a moment.'); return }
        const ref = crypto.randomUUID()
        if (!saveCartoonReturn(ref, actor, { idea: text, ideaId: null, character: !idea.trim() && isKidsCharacterId(naTela?.cena.personagem) ? naTela.cena.personagem : lumi ? 'lumi' : 'leo', language: 'en', duration: seconds, captions: true, stage: 'idle', script: '', caption: '' })) throw new Error('Draft unavailable')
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

  const promessa = <p className="niche-cartoon-promise cena-lead" data-cartoon-opening-promise="">{offer?.eligible === false || !CARTOON_OPENING_FREE_LEAD
          ? <>Make a narrated 3D Short with paid Cartoon credits. Write your idea before choosing a plan.</>
          : offer?.eligible && (!exact || script.free)
            ? <>Make a narrated 3D cartoon. Eligible new accounts get their first {TRIAL_FREE_FILM_SECONDS}-second film free.</>
            : <>Write one idea. Get a narrated 3D cartoon Short.</>}</p>
  const aviso = issue ? <>{issue} <a href={href('cartoon')} target="_blank" rel="noreferrer">Open Cartoon in a new tab</a>{offer?.eligible === true && <> · <a href={href('film')} target="_blank" rel="noreferrer">Open Film in a new tab</a></>} · <a href={href('plans')} target="_blank" rel="noreferrer">See plans in a new tab</a></> : null

  return <div className="nc-shell" id="cartoon-idea" data-country-offer={offer === null ? 'unknown' : offer.eligible ? 'eligible' : 'paid'}>
    <style dangerouslySetInnerHTML={{ __html: CSS }} />
    {cenas ? <AberturaDaPagina tipo="cartoon" serie="raposinha" tituloId="cartoon-hero-title" topo={<>{heading}{promessa}</>} caixa={naTela => ({
      texto: idea, muda: text => { setIdea(text, lumi); setIssue('') },
      campoId: 'niche-cartoon-idea', rotulo: 'Your story idea', exige: !naTela.pronto || exact,
      controles: <ScriptToggle active={exact} toggle={() => { setExact(!exact); setIssue('') }} />,
      script: exact ? script : undefined,
      // Antes da hidratação, o formulário abre o editor com a ideia no corpo do POST.
      nome: 'prompt', acao: '/create/film',
      escondidos: <>
        <input type="hidden" name="intent_campaign" value={CARTOON_LANDING_CAMPAIGN} />
        <input type="hidden" name="duration" value={TRIAL_FREE_FILM_SECONDS} />
        {naTela.cena.tipo === 'cartoon' && <input type="hidden" name="look" value="animated3d" />}
      </>,
      // Onde o filme grátis não vale, a aba Cartoon segue para o editor de desenho pago, como o botão desta página já fazia.
      gratis: exact ? script.free : offer?.eligible !== false, segundos: offer?.eligible === false ? seconds : undefined,
      aoEnviar: event => {
        event.preventDefault()
        if (exact) {
          script.open(event.currentTarget, owner, naTela.cena.tipo === 'cartoon', () => {
            void trackEvent('organic_cta_clicked', { source: CARTOON_LANDING_CAMPAIGN, placement: 'cartoon_film', destination: '/create/film', cta_position: 'primary' })
          })
        } else open(event, offer?.eligible === false && naTela.cena.tipo === 'cartoon' ? 'cartoon' : 'film', 'primary', naTela)
      },
      aviso,
    })} /> : <section className="niche-cartoon nc-hero" aria-labelledby={heading ? 'cartoon-hero-title' : 'cartoon-offer-title'}>
      <div className="cena-filme" aria-hidden="true">
        <video id="niche-cartoon-bg-video" className="niche-cartoon-bg" src={example.video} poster={example.poster} muted playsInline loop preload="none" tabIndex={-1} data-seen={seen ? '' : undefined} onPause={() => setPlaying(false)} onPlaying={() => { setPlaying(true); setSeen(true) }} />
      </div>
      <button type="button" className="nc-play" onClick={togglePreview} aria-pressed={playing} aria-label={playing ? 'Pause 3D preview' : 'Play 3D preview'} title={playing ? 'Pause 3D preview' : 'Play 3D preview'}>
        {playing ? <svg viewBox="0 0 14 14" aria-hidden="true"><rect x="2.5" y="2" width="3" height="10" rx="1" /><rect x="8.5" y="2" width="3" height="10" rx="1" /></svg>
          : <svg viewBox="0 0 14 14" aria-hidden="true"><path d="M4 2.2v9.6a.6.6 0 0 0 .9.5l7.6-4.8a.6.6 0 0 0 0-1L4.9 1.7a.6.6 0 0 0-.9.5z" /></svg>}
      </button>
      <div className="nc-foreground">
        {heading ?? <h2 id="cartoon-offer-title">AI 3D Cartoon Shorts Generator</h2>}
        {promessa}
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
        </div>
        <div className="nc-trust nc-later" aria-live="polite">
          {offer?.eligible === true && <p><strong>Your first {TRIAL_FREE_FILM_SECONDS} s is free as a cartoon-style film; the full Cartoon editor is on paid plans.</strong> Watermarked, no card needed.</p>}
        </div>
        {aviso && <p role="alert">{aviso}</p>}
        <p className="nc-credit">House 3D cartoon · Made with Kineo</p>
      </div>
    </section>}
    <div className="nc-below" id="cartoon-plans" tabIndex={-1}>
      <p className="nc-below-heading">One cartoon or a weekly series?</p>
      {offer === null && CARTOON_OPENING_FREE_LEAD && <p>{CARTOON_OPENING_FREE_LEAD} Eligible new accounts can describe a 3D cartoon in Film. The Cartoon editor requires paid credits.</p>}
      <p><strong>Planning a weekly cartoon series?</strong> Four {seconds}-second Standard episodes use {seriesCost} paid credits at one generation each. Character details can vary.{example.id === 'raposa-lanterna' && <> <a href="#lumi-series">Plan episode 2 ↓</a></>}</p>
      {offer?.eligible !== true && <p>Generating in the Cartoon editor uses paid plan credits.</p>}
      <LiveStatsBadge filmsOnly style={{ color: '#c9d0d4', fontSize: 15 }} />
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
                  <img loading="lazy" width={720} height={1152} src={'/home-zero/ideias/lumi-' + frame + '.webp'} alt={caption} />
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
      <div className="nc-story">
        <figure><video controls playsInline preload="none" src={example.video} poster={example.poster} aria-label={example.title} /><figcaption><strong>Made with Kineo</strong><br />{example.title}</figcaption></figure>
        {example.id === 'raposa-lanterna' && (
          <section aria-labelledby="cartoon-story-idea-heading" data-cartoon-story-example="">
            <h2 id="cartoon-story-idea-heading">How do you turn a story idea into a cartoon YouTube Short?</h2>
            <p>Start with one small adventure and give the viewer something to notice. In the Kineo example above, the fox looks down at a glowing lantern, then looks up at the fireflies. The change in gaze gives the clip a story beat while the cape and lantern connect the two moments.</p>
            <p>Edit the fox’s adventure in the idea box, then open the editor to choose how to tell it. When your video is ready, <a href="https://support.google.com/youtube/answer/12779649?hl=en">YouTube’s upload guide</a> explains how to upload a vertical file as a Short. For another example, see <a href="/ai-kids-cartoon-videos">AI cartoon videos for kids’ stories</a>.</p>
          </section>
        )}
      </div>
      <div className="niche-cartoon-ideas" aria-label="Story ideas">
        {ideas.map(suggestion => <button type="button" key={suggestion} disabled={!ready} onClick={() => chooseStoryIdea(suggestion)}>{suggestion}</button>)}
      </div>
    </div>
  </div>
}
