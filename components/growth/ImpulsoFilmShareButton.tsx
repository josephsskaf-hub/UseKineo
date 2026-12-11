'use client'

import { useRef, useState } from 'react'
import { UiLabel } from '@/components/InterfaceLanguage'
import { trackEvent } from '@/lib/analytics'
import {
  IMPULSO_FILM_SHARE_TEXT,
  shareImpulsoFilm,
} from '@/lib/growth/impulsoFilmShare1112'

export default function ImpulsoFilmShareButton({ videoId }: { videoId: string }) {
  const pending = useRef(false)
  const [result, setResult] = useState<'copied' | 'manual' | null>(null)

  async function share() {
    if (pending.current) return
    pending.current = true
    setResult(null)
    const nativeShare = window.matchMedia('(pointer: coarse)').matches
      && typeof navigator.share === 'function' ? navigator.share.bind(navigator) : undefined
    const copy = navigator.clipboard?.writeText?.bind(navigator.clipboard)

    void trackEvent('film_share_clicked', {
      video_id: videoId,
      surface: 'done_screen',
      utm_source: 'film_share',
      utm_campaign: 'impulso',
      utm_medium: 'social',
      method: nativeShare ? 'native' : 'copy',
    })
    try {
      const outcome = await shareImpulsoFilm({ nativeShare, copy })
      if (outcome === 'copied' || outcome === 'manual') setResult(outcome)
    } finally {
      pending.current = false
    }
  }

  return (
    <div className="mt-2">
      <button
        type="button"
        onClick={share}
        data-impulso-film-share=""
        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-bold"
        style={{ color: 'var(--text)', background: 'var(--card)', border: '1px solid var(--border)' }}
      >
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 15V3m-4 4 4-4 4 4M6 11H4v9h16v-9h-2" />
        </svg>
        <UiLabel>Share my film</UiLabel>
      </button>
      {result === 'copied' && <p role="status" className="mt-1 text-xs"><UiLabel>Caption and link copied.</UiLabel></p>}
      {result === 'manual' && (
        <label className="mt-2 block text-xs">
          <UiLabel>Copy this caption and link</UiLabel>
          <textarea
            readOnly
            rows={3}
            className="mt-1 block w-full rounded-lg p-2"
            style={{ color: 'var(--text)', background: 'var(--bg)', border: '1px solid var(--border)' }}
            value={IMPULSO_FILM_SHARE_TEXT}
            onFocus={event => event.currentTarget.select()}
          />
        </label>
      )}
    </div>
  )
}
