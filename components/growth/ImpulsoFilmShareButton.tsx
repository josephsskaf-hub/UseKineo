'use client'

import { useRef, useState } from 'react'
import { UiLabel } from '@/components/InterfaceLanguage'
import { useNaLingua } from '@/components/NaLingua'
import { trackEvent } from '@/lib/analytics'
import {
  IMPULSO_FILM_SHARE_TEXT,
  shareImpulsoFilm,
} from '@/lib/growth/impulsoFilmShare1112'

export default function ImpulsoFilmShareButton({ videoId, publicPath, publishState, publish }: {
  videoId: string; publicPath: string | null; publishState: 'idle' | 'publishing' | 'error'; publish: () => Promise<void>
}) {
  const url = publicPath ? new URL(publicPath, 'https://www.usekineo.com').href : ''
  const [copied, setCopied] = useState('')
  const pending = useRef(false)
  const naLingua = useNaLingua()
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

  return naLingua(
    <details className="mt-2" style={{ maxWidth: 480, marginInline:'auto', textAlign: 'start', color:'var(--text)' }}>
      <summary aria-label="Share my film" style={{ cursor:'pointer', padding:'12px 0', fontWeight:700, textAlign:'center' }}>Share my film</summary>
      <div style={{ padding:16, borderRadius:14, background:'var(--card)', border:'1px solid var(--border)' }}>
        {url ? <>
          <label style={{ display:'block', fontWeight:700 }}>Your public link
            <input readOnly value={url} onFocus={e => e.target.select()}
              style={{ width:'100%', color:'inherit', background:'transparent', padding:'10px 0' }}/>
          </label>
          <button type="button" className="mr-3 p-2 font-bold" onClick={async () => {
            try { await navigator.clipboard.writeText(url); setCopied('Copied') }
            catch { setCopied('Select and copy the link above') }
          }}>{copied || 'Copy link'}</button>
          <a href="/library" style={{ textDecoration:'underline' }}>Manage in Library</a>
        </> : <>
          <p style={{ fontSize:14, lineHeight:1.5, marginBottom:12 }}>Your film and transcript will be public and may appear in search. Anyone can use the title to start their own version.</p>
          <button type="button" disabled={publishState === 'publishing'} onClick={() => void publish()}
            style={{ padding:'12px 16px', borderRadius:10, fontWeight:700, color:'var(--on-accent)', background:'var(--accent)' }}>
            {publishState === 'publishing' ? 'Publishing…' : 'Create public link'}
          </button>
          {publishState === 'error' && <p role="alert">Could not confirm publication. Check Library or try again.</p>}
        </>}
      </div>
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
        <UiLabel>Share Kineo without my film</UiLabel>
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
    </details>
  )
}
