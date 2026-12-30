'use client'

import { useAccountActor } from '@/components/AccountActorContext'
import { trackEvent } from '@/lib/analytics'
import { useMetadeDeJaneiro } from '@/components/pricing/usePrimeiroMes'
import { precoDoMes } from '@/lib/billing/precoDoMes3012'
import {
  PHOTO_TO_VIDEO_ANIMATE_ENGINE,
  PHOTO_TO_VIDEO_CAMPAIGN,
  photoToVideoEntryHref,
  type PhotoToVideoEffectKey,
  type PhotoToVideoPlanSummary,
} from '@/lib/seo/photoToVideo1012'

interface Props {
  summary: PhotoToVideoPlanSummary
}

const CSS = `
.kpl .ptv-hero-box{margin:24px auto 0;padding:clamp(18px,3.6vw,28px);border:1px solid var(--sp-rule,var(--kpl-line,#596068));border-radius:18px;background:var(--sp-paper,var(--kpl-card,#1b1e21));color:var(--sp-text,var(--kpl-text,#f2f0eb));text-align:left}
.kpl .ptv-hero-box h2{margin:0 0 8px;font-size:1.22rem;font-weight:750;color:var(--sp-text,var(--kpl-text,#f2f0eb))}
.kpl .ptv-hero-box p{margin:0 0 12px;font-size:.94rem;line-height:1.55;color:var(--sp-muted,var(--kpl-muted,#aeb3b8))}
.kpl .ptv-hero-box strong{color:var(--sp-text,var(--kpl-text,#f2f0eb))}
.kpl .ptv-actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:14px}
.kpl .ptv-actions a{min-height:44px;border-radius:11px;padding:10px 18px;font:inherit;font-size:.94rem;font-weight:750;display:inline-flex;align-items:center;justify-content:center;text-decoration:none;box-sizing:border-box;transition:filter .15s ease,border-color .15s ease}
.kpl .ptv-actions .ptv-primary{background:var(--sp-action,var(--kpl-accent,#f0a44a));color:var(--sp-action-ink,var(--kpl-on-accent,#1c1205));border:1px solid transparent}
.kpl .ptv-actions .ptv-primary:hover{filter:brightness(1.06)}
.kpl .ptv-actions .ptv-secondary{background:transparent;color:var(--sp-text,var(--kpl-text,#f2f0eb));border:1px solid var(--sp-rule,var(--kpl-line,#596068))}
.kpl .ptv-actions .ptv-secondary:hover{border-color:var(--sp-action,var(--kpl-accent,#f0a44a))}
.kpl .ptv-meta{margin:12px 0 0;font-size:.82rem;color:var(--sp-muted,var(--kpl-muted,#aeb3b8))}
`

export default function PhotoToVideoHeroCta({ summary }: Props) {
  const metade = useMetadeDeJaneiro()
  const actor = useAccountActor()
  const signedIn = Boolean(actor)

  function onClickCta(placement: string, effect?: PhotoToVideoEffectKey) {
    void trackEvent('organic_cta_clicked', {
      source: PHOTO_TO_VIDEO_CAMPAIGN,
      placement,
      destination: effect ? `/animate?effect=${effect}` : '/animate',
      signed_in: signedIn,
    })
  }

  return (
    <section
      id="photo-to-video-start"
      className="ptv-hero-box"
      aria-labelledby="ptv-start-title"
      data-kineo="photo-to-video-cta"
    >
      <style>{CSS}</style>
      <h2 id="ptv-start-title">Animate your photo in Kineo</h2>
      <p>
        Upload any JPG or PNG (up to 8 MB) and render a 5-second or 10-second MP4 with{' '}
        <strong>{PHOTO_TO_VIDEO_ANIMATE_ENGINE}</strong>. Costs{' '}
        <strong>{summary.animateCost} credits per clip</strong> on paid credit balances — plans start at{' '}
        <strong>
          Starter {metade > 0 ? precoDoMes('starter', metade).label : summary.starterPrice}/month ({summary.starterCredits} credits · {summary.starterClips} clips)
        </strong>
        .
      </p>
      <div className="ptv-actions">
        <a
          className="ptv-primary"
          data-cta-primario=""
          href={photoToVideoEntryHref(signedIn, 'bring_to_life')}
          onClick={() => onClickCta('hero_bring_to_life', 'bring_to_life')}
        >
          Bring my photo to life →
        </a>
        <a
          className="ptv-secondary"
          href={photoToVideoEntryHref(signedIn, 'restore_old_photo')}
          onClick={() => onClickCta('hero_restore_old_photo', 'restore_old_photo')}
        >
          Restore &amp; animate an old photo →
        </a>
        <a
          className="ptv-secondary"
          href="/pricing?intent_campaign=ai_photo_to_video_1012#plans"
          onClick={() => onClickCta('hero_pricing')}
        >
          See plans ({metade > 0 ? precoDoMes('starter', metade).today : `${summary.starterPrice}/mo`}) →
        </a>
      </div>
      <p className="ptv-meta">
        {signedIn
          ? 'Opens Animate with your motion preset ready. Nothing is charged until you generate.'
          : 'New to Kineo? Create an account and return straight to Animate with your motion preset ready.'}
      </p>
    </section>
  )
}

export function PhotoToVideoActionLink({
  effect,
  placement,
  className,
  children,
}: {
  effect?: PhotoToVideoEffectKey | null
  placement: string
  className?: string
  children: React.ReactNode
}) {
  const actor = useAccountActor()
  const signedIn = Boolean(actor)
  return (
    <a
      className={className}
      href={photoToVideoEntryHref(signedIn, effect)}
      onClick={() => {
        void trackEvent('organic_cta_clicked', {
          source: PHOTO_TO_VIDEO_CAMPAIGN,
          placement,
          destination: effect ? `/animate?effect=${effect}` : '/animate',
          signed_in: signedIn,
        })
      }}
    >
      {children}
    </a>
  )
}
