'use client'

import { useCheckoutLaunch } from '@/lib/checkoutTelemetry'
import { useStudioCheckoutPlanStep } from '@/components/pricing/StudioCheckoutPlanStep1012'
// KINEO-DOWNLOAD-OFERTA-2810 — o cartão "Remove watermark + HD" que nasce NO clique do download, e o botão
// "Make it HD" (o ✨ Enhance de sempre) para filme limpo de quem pagou. Decisões e copy: lib/growth/downloadUpsell.ts.
import { FILM_PASS_LIVE } from '@/lib/offers/avulsoUnico3110' // KINEO-PRECO-MERCADO-0411
import { useEffect, useRef, useState } from 'react'
import type { MouseEvent, RefObject } from 'react'
import type { SameFilmCopy } from '@/lib/growth/ofertaMesmoFilme0712'
import type { ReadyEpisodeCopy, ReadyLayout } from '@/lib/growth/telaPronta2212'
import { trackEvent } from '@/lib/analytics'
import { trackCleanOfferAfterDownload, useDeliveryOfferImpression } from '@/lib/growth/deliveryOfferAnalytics'
import {
  DOWNLOAD_UPSELL_CLEAN_VERSION, // KINEO-FUNIL2-0112
  DOWNLOAD_UPSELL_VERSION,
  MAKE_IT_HD_COST,
  type CleanDownloadOfferTrigger,
  type CleanDownloadUpsellCopy, // KINEO-FUNIL2-0112
  type DownloadUpsellCopy,
  type DownloadUpsellOption,
  type DownloadUpsellSurface,
} from '@/lib/growth/downloadUpsell'
// KINEO-AVULSO-GARANTIA-2810 — "refazemos ou devolvemos" sob os botões de compra (fonte única, pt/es onde a tela localiza).
import { firstFilmGuarantee } from '@/lib/growth/firstFilmGuarantee'
import { downloadHref } from '@/lib/downloadNosso' // KINEO-DOWNLOAD-NOSSO-1311 — baixar pelo nosso domínio, nunca o endereço do Supabase

// Uma impressão por filme+superfície por carregamento de página (remontar o nó não conta de novo).
const viewedKeys = new Set<string>()
type DownloadCardProps = {
  copy: DownloadUpsellCopy
  surface: DownloadUpsellSurface
  videoId: string | null
  thisFilm: boolean
  pending: boolean
  confirmPlan?: boolean
  /** KINEO-AVULSO-GARANTIA-2810 — qual dos dois botões está abrindo a Stripe (o texto de espera vai só nele). */
  pendingOption?: DownloadUpsellOption | null
  error?: string | null
  onBuy: () => void
  /** KINEO-AVULSO-GARANTIA-2810 — o passe avulso (?pack=starter&return=wm). */
  onBuyOneTime: () => void
  onDismiss: () => void
  extra?: Record<string, unknown>
  /** Língua da tela, só para a frase da garantia (a copy já chega localizada). */
  lang?: string
}

type SameFilmCardProps = Pick<DownloadCardProps, 'surface' | 'videoId' | 'pending' | 'error' | 'onBuy' | 'confirmPlan'> & {
  sameFilm: true
  placement?: 'ready' | 'download' | 'checkout_return'
  layout?: ReadyLayout
  expired?: boolean
  copy: SameFilmCopy
  episode?: ReadyEpisodeCopy | null
  showReexportNotice: boolean
  impressionRef: RefObject<HTMLDivElement>
  plansHref: string
  onPlans: () => void
}

export function DownloadUpsellCard(props: DownloadCardProps | SameFilmCardProps) {
  const { copy, surface, videoId, pending, error, onBuy } = props
  const offer = 'sameFilm' in props ? props : null
  const legacy = 'sameFilm' in props ? null : props
  const episode = offer?.episode ?? null
  const { pendingOption, thisFilm, extra, lang } = legacy ?? {}
  const planStep = useStudioCheckoutPlanStep('film_ready_download', props.confirmPlan === true, offer?.copy,
    offer?.placement && videoId ? { placement: offer.placement, videoId, layout: offer.layout } : undefined)
  useEffect(() => {
    if (offer) return
    const key = `${surface}:${videoId ?? 'sem-id'}`
    if (viewedKeys.has(key)) return
    viewedKeys.add(key)
    void trackEvent('download_upsell_viewed', {
      version: DOWNLOAD_UPSELL_VERSION,
      trigger: 'download_click',
      surface,
      video_id: videoId,
      this_film: thisFilm,
      ...(extra ?? {}),
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [surface, videoId])

  return (
    <div
      role="region"
      ref={offer?.impressionRef}
      aria-label={episode?.kicker ?? offer?.copy.title ?? 'Remove watermark and make it HD'}
      data-same-film-offer={offer ? '' : undefined}
      data-ready-episode={episode ? '' : undefined}
      data-download-upsell={DOWNLOAD_UPSELL_VERSION}
      data-download-upsell-surface={surface}
      style={{
        width: '100%',
        marginTop: 10,
        padding: '12px 12px 10px',
        borderRadius: 14,
        background: 'var(--card)',
        border: '1px solid var(--accent)',
        boxShadow: 'var(--sh-card)',
        textAlign: 'center',
      }}
    >
      {legacy && <div style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--muted)', letterSpacing: '0.02em' }}>{legacy.copy.eyebrow}</div>}
      {episode ? <>
        <p className="ready-episode-kicker">{episode.kicker}</p>
        <h3 className="ready-episode-title" dir="auto">{episode.title}</h3>
        <p className="ready-episode-covers">{episode.covers}</p>
      </> : <div style={{ marginTop: 4, fontSize: '0.92rem', fontWeight: offer ? 700 : 800, color: 'var(--text)', lineHeight: 1.3 }}>{copy.title}</div>}
      {offer?.expired && <p role="status" className="same-film-reexport">{offer.copy.expired}</p>}
      {offer && <div className="same-film-price">
        <strong style={{ fontWeight: 650, fontSize: '1rem' }}>{offer.copy.priceLine}</strong>
        <span style={{ display: 'block', fontWeight: 500, fontSize: 14, marginTop: 3, color: 'var(--muted2)' }}>{offer.copy.features}</span>
      </div>}
      {offer?.copy.welcome && <p className="same-film-welcome">
        <strong style={{ fontWeight: 600, fontSize: 14, lineHeight: 1.5, textWrap: 'balance' }}>{offer.copy.welcome.terms}</strong>
        <span>{offer.copy.welcome.ends} <time role="timer" aria-live="off">{offer.copy.welcome.clock}</time></span>
      </p>}
      {offer?.showReexportNotice && !episode && <p className="same-film-reexport">{offer.copy.detail}</p>}
      <button
        type="button"
        onClick={() => planStep.open('starter', offer ? [episode ? `${episode.kicker}: ${episode.title}` : offer.copy.title, episode?.covers, copy.sub, offer.copy.welcome?.terms, episode?.included,
          offer.showReexportNotice && offer.copy.detail].filter(Boolean).join(' · ') : copy.sub, onBuy)}
        disabled={pending}
        data-download-upsell-cta="plan"
        style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          width: '100%', marginTop: 9, padding: '11px 12px', borderRadius: 11, border: '2px solid var(--accent)',
          background: 'var(--accent)', color: 'var(--on-accent)', fontWeight: offer ? 700 : 900, fontSize: '0.9rem',
          cursor: pending ? 'wait' : 'pointer', opacity: pending ? 0.7 : 1,
        }}
      >
        <span>{pending && pendingOption !== 'one_time' ? copy.pending : copy.button}</span>
        {legacy && <span style={{ marginTop: 3, fontSize: '0.66rem', fontWeight: 700, lineHeight: 1.4 }}>{copy.sub}</span>}
      </button>
      {episode && <p className="same-film-reexport">{episode.included}{offer?.showReexportNotice ? ' ' + offer.copy.detail : ''}</p>}
      {/* KINEO-AVULSO-GARANTIA-2810 — a segunda opção, do MESMO tamanho e peso: só este filme, pagamento único. */}
      {legacy && FILM_PASS_LIVE && (      <button
        type="button"
        onClick={() => planStep.open('one_time', legacy.copy.oneTimeSub, legacy.onBuyOneTime)}
        disabled={pending}
        data-download-upsell-cta="one_time"
        style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          width: '100%', marginTop: 8, padding: '11px 12px', borderRadius: 11, border: '2px solid var(--accent)',
          background: 'transparent', color: 'var(--text)', fontWeight: 900, fontSize: '0.9rem',
          cursor: pending ? 'wait' : 'pointer', opacity: pending ? 0.7 : 1,
        }}
      >
        <span>{pending && pendingOption === 'one_time' ? copy.pending : legacy.copy.oneTimeButton}</span>
        <span style={{ marginTop: 3, fontSize: '0.66rem', fontWeight: 700, lineHeight: 1.4, color: 'var(--muted)' }}>{legacy.copy.oneTimeSub}</span>
      </button>)}
      <p data-first-film-guarantee="1" style={{ margin: '7px 0 0', fontSize: '0.68rem', fontWeight: 600, lineHeight: 1.4, color: 'var(--muted)' }}>
        {offer ? offer.copy.guarantee : firstFilmGuarantee(lang)}
      </p>
      {error ? (
        <p role="alert" style={{ margin: '6px 0 0', fontSize: '0.72rem', fontWeight: 600, color: 'var(--danger)' }}>{error}</p>
      ) : null}
      {offer && <a className="same-film-plans" href={offer.plansHref} onClick={offer.onPlans}>{offer.copy.plans}</a>}
      {legacy && <button
        type="button"
        onClick={() => {
          void trackEvent('download_upsell_dismissed', { version: DOWNLOAD_UPSELL_VERSION, surface, video_id: videoId, this_film: thisFilm })
          legacy.onDismiss()
        }}
        style={{ marginTop: 6, background: 'none', border: 'none', color: 'var(--muted)', fontSize: '0.72rem', fontWeight: 600, textDecoration: 'underline', cursor: 'pointer' }}
      >
        {legacy.copy.dismiss}
      </button>}
      {planStep.panel}
    </div>
  )
}

// KINEO-FUNIL2-0112 — o cartão do download do filme LIMPO (Kling 4/H3/Omni/Veo/S25, conta grátis provada). Um link só, direto ao
// A impressão passiva usa delivery_offer_viewed. A visão após Download, o clique de compra e a dispensa mantêm os eventos históricos.
export function CleanDownloadUpsellCard({
  afterDownload = false,
  trigger = 'download_click',
  copy,
  surface,
  videoId,
  href: planHref,
  tier,
  confirmPlan = false,
  onDismiss,
  extra,
}: {
  afterDownload?: boolean
  trigger?: CleanDownloadOfferTrigger
  copy: CleanDownloadUpsellCopy
  surface: DownloadUpsellSurface
  videoId: string | null
  href: string
  /** v2 — o plano que o link abre ('starter', ou 'basic' = Creator quando só ele paga um filme igual). */
  tier: 'starter' | 'basic'
  confirmPlan?: boolean
  onDismiss: () => void
  extra?: Record<string, unknown>
}) {
  const root = useDeliveryOfferImpression(videoId, afterDownload ? 'apos_download' : trigger === 'download_click' ? null : trigger, 'clean', surface)
  const href = afterDownload ? planHref + '&checkout_entry_surface=apos_download' : planHref
  const checkout = useCheckoutLaunch(surface === 'library_card' ? 'library_download_upsell' : 'generate_watermark_unlock')
  const planStep = useStudioCheckoutPlanStep('film_ready_download', confirmPlan)
  const BuyAction = confirmPlan ? 'button' : 'a'
  useEffect(() => {
    if (trigger === 'download_click') trackCleanOfferAfterDownload(videoId, surface, extra)
  }, [videoId, surface, trigger, extra])

  return (
    <div
      role="region"
      ref={root}
      aria-label={copy.title}
      data-download-upsell-trigger={trigger}
      data-download-upsell={DOWNLOAD_UPSELL_CLEAN_VERSION}
      data-download-upsell-surface={surface}
      style={{
        width: '100%', marginTop: 10, padding: '12px 12px 10px', borderRadius: 14, background: 'var(--card)',
        border: '1px solid var(--accent)', boxShadow: 'var(--sh-card)', textAlign: 'center',
      }}
    >
      <div style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--muted)', letterSpacing: '0.02em' }}>{copy.eyebrow}</div>
      <div style={{ marginTop: 4, fontSize: '0.92rem', fontWeight: 800, color: 'var(--text)', lineHeight: 1.3 }}>{copy.title}</div>
      <BuyAction
        {...(confirmPlan ? { type: 'button' as const, disabled: checkout.pending !== null } : { href })}
        data-download-upsell-cta="plan"
        data-cta-primario=""
        aria-disabled={checkout.pending !== null}
        onClick={(event: MouseEvent<HTMLAnchorElement | HTMLButtonElement>) => {
          event.preventDefault()
          const metadata = { version: DOWNLOAD_UPSELL_CLEAN_VERSION, surface, option: 'plan', video_id: videoId, clean: true, tier, billing: 'monthly', ...(extra ?? {}), trigger }
          planStep.open(tier, copy.sub, () => {
            if (checkout.launch(tier, href, metadata)) {
              void trackEvent('download_upsell_clicked', metadata)
              if (afterDownload) void trackEvent('post_download_offer_clicked', { source: 'apos_download', video_id: videoId, tier })
            }
          })
        }}
        style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', marginTop: 9, padding: '11px 12px',
          borderRadius: 11, border: '2px solid var(--accent)',
          background: trigger === 'download_click' ? 'var(--accent)' : 'var(--accent-soft)',
          color: trigger === 'download_click' ? 'var(--on-accent)' : 'var(--text)',
          fontWeight: 900, fontSize: '0.9rem', textDecoration: 'none', lineHeight: 1.35, minHeight: 44,
        }}
      >
        {copy.button}
      </BuyAction>
      {checkout.error && <p role="alert">{checkout.error}</p>}
      <p data-download-upsell-guarantee="" style={{ margin: '7px 0 0', fontSize: '0.68rem', fontWeight: 600, lineHeight: 1.4, color: 'var(--muted)' }}>{copy.sub}</p>
      <button
        type="button"
        onClick={() => {
          if (afterDownload) void trackEvent('post_download_offer_dismissed', { source: 'apos_download', video_id: videoId, tier })
          void trackEvent('download_upsell_dismissed', { version: DOWNLOAD_UPSELL_CLEAN_VERSION, surface, video_id: videoId, clean: true })
          onDismiss()
        }}
        style={{ marginTop: 6, background: 'none', border: 'none', color: 'var(--muted)', fontSize: '0.72rem', fontWeight: 600, textDecoration: 'underline', cursor: 'pointer' }}
      >
        {copy.dismiss}
      </button>
      {planStep.panel}
    </div>
  )
}

type HdState = 'idle' | 'starting' | 'processing' | 'done' | 'no_credits' | 'error'

/** "Make it HD" — o mesmo POST/GET de /api/enhance que o card do /history usa (Topaz, 10 créditos, idempotente). */
export function MakeItHdButton({ videoId, surface }: { videoId: string; surface: string }) {
  const [state, setState] = useState<HdState>('idle')
  const [hdUrl, setHdUrl] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const viewedRef = useRef<string | null>(null)
  const pollRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (viewedRef.current === videoId) return
    viewedRef.current = videoId
    void trackEvent('make_it_hd_viewed', { version: DOWNLOAD_UPSELL_VERSION, surface, video_id: videoId })
  }, [videoId, surface])

  useEffect(() => () => { if (pollRef.current) clearTimeout(pollRef.current) }, [])

  function poll(attempt: number) {
    if (attempt > 90) return // ~12 min nesta aba; o HD continua e aparece na Library
    pollRef.current = setTimeout(async () => {
      try {
        const r = await fetch(`/api/enhance?videoId=${encodeURIComponent(videoId)}`, { cache: 'no-store' })
        const d = await r.json().catch(() => null) as { status?: string; url?: string; error?: string } | null
        if (d?.status === 'done' && d.url) { setHdUrl(d.url); setState('done'); return }
        if (d?.status === 'processing') { poll(attempt + 1); return }
        setState('error'); setMessage(d?.error ?? 'HD failed — credits refunded.')
      } catch { poll(attempt + 1) }
    }, 8000)
  }

  async function start() {
    if (state === 'starting' || state === 'processing') return
    void trackEvent('make_it_hd_clicked', { version: DOWNLOAD_UPSELL_VERSION, surface, video_id: videoId })
    setState('starting'); setMessage(null)
    try {
      const res = await fetch('/api/enhance', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ videoId }) })
      const d = await res.json().catch(() => null) as { status?: string; url?: string; error?: string; code?: string } | null
      if (res.status === 402 || d?.code === 'credits') { setState('no_credits'); return }
      if (!res.ok) { setState('error'); setMessage(d?.error ?? 'HD could not start. Try again.'); return }
      if (d?.status === 'done' && d.url) { setHdUrl(d.url); setState('done'); return }
      setState('processing'); poll(0)
    } catch {
      setState('error'); setMessage('HD could not start. Try again.')
    }
  }

  const base = {
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 8,
    padding: '8px 14px', borderRadius: 10, fontSize: '0.84rem', fontWeight: 800, textDecoration: 'none',
    border: '1px solid var(--accent)', background: 'transparent', color: 'var(--accent)',
  } as const

  if (state === 'done' && hdUrl) {
    return (
      <a href={downloadHref(hdUrl, 'kineo-video-hd.mp4', 'hd')} target="_blank" rel="noreferrer" download data-make-it-hd="done" style={base}>
        ⬇ Download HD
      </a>
    )
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <button type="button" onClick={start} disabled={state === 'starting' || state === 'processing'} data-make-it-hd={state}
        style={{ ...base, cursor: state === 'starting' || state === 'processing' ? 'wait' : 'pointer' }}>
        {state === 'starting' ? 'Starting HD…' : state === 'processing' ? 'Making it HD… (a few minutes)' : `✨ Make it HD · ${MAKE_IT_HD_COST} credits`}
      </button>
      {state === 'processing' && (
        <p style={{ margin: '5px 0 0', fontSize: '0.7rem', color: 'var(--muted)' }}>
          You can leave — the HD file will also be in your <a href="/library" style={{ color: 'var(--accent)' }}>Library</a>.
        </p>
      )}
      {state === 'no_credits' && (
        <p role="alert" style={{ margin: '5px 0 0', fontSize: '0.72rem', color: 'var(--warning)' }}>
          HD needs {MAKE_IT_HD_COST} credits. <a href="/pricing#plans" style={{ color: 'var(--accent)' }}>Get more credits</a>
        </p>
      )}
      {state === 'error' && message && (
        <p role="alert" style={{ margin: '5px 0 0', fontSize: '0.72rem', color: 'var(--danger)' }}>{message}</p>
      )}
    </div>
  )
}
