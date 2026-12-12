'use client'

import type { MouseEvent } from 'react'
import { episodeReviewPlansHref, type EpisodeReviewDraft } from '@/lib/growth/episodeReview1212'

export default function EpisodeReviewPanel({ draft, engineName, duration, speech, available, confirmed, enoughCredits, onConfirm, onEdit, onPlans }: {
  draft: EpisodeReviewDraft
  engineName: string
  duration: number
  speech: number
  available: readonly number[]
  confirmed: boolean
  enoughCredits: boolean | null
  onConfirm: (seconds: number) => void
  onEdit: () => void
  onPlans: (event: MouseEvent<HTMLAnchorElement>) => void
}) {
  const shortest = speech > 0 ? available.find(seconds => seconds >= speech) : undefined
  const fits = speech > 0 && available.includes(duration) && speech <= duration
  const option = confirmed && fits ? duration : shortest
  const previous = draft.previousSeconds !== null ? Math.round(draft.previousSeconds) : null
  const card = { border: '1px solid var(--border)', borderRadius: 8, padding: 8, minWidth: 0 }

  return (
    <section aria-label="Episode timing" data-episode-review="1212" style={{ marginTop: 10, padding: 12, border: '1px solid var(--border)', borderRadius: 12, color: 'var(--text)', background: 'var(--card)' }}>
      <p aria-live="polite" style={{ fontWeight: 700, fontSize: 14 }}>{speech > 0 ? `About ${Math.round(speech)} s of speech` : 'Add narration to estimate speech time'}</p>
      <p style={{ fontSize: 12, marginTop: 3 }}>Based on reading this draft as written. Pauses, voice and AI edits can change the timing.</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 6, marginTop: 8 }}>
        <div style={card} data-episode-previous>
          <p style={{ fontSize: 12, color: 'var(--muted)' }}>Previous film</p>
          <b style={{ fontSize: 13, overflowWrap: 'anywhere' }}>{draft.previousEngine ?? 'Engine unavailable'}</b>
          <p style={{ fontSize: 13 }}>{previous !== null ? `${previous} s` : 'Duration unavailable'}</p>
        </div>
        <div style={card} data-episode-option>
          <p style={{ fontSize: 12, color: 'var(--muted)' }}>{confirmed ? 'Selected next film' : 'Next film option'}</p>
          <b style={{ fontSize: 13, overflowWrap: 'anywhere' }}>{engineName}</b>
          <p style={{ fontSize: 13 }}>{option !== undefined ? `${option} s` : 'No duration fits yet'}</p>
        </div>
      </div>
      <p style={{ fontSize: 12, marginTop: 6 }}>{confirmed ? 'Duration confirmed for this draft.' : `Editor currently set to ${duration} s. Confirm your choice to continue.`}</p>
      {shortest === undefined && speech > 0 && <p role="status" style={{ fontSize: 13, marginTop: 4 }}>Shorten the narration or choose another available engine.</p>}
      <div style={{ display: 'flex', gap: 6, marginTop: 6, flexWrap: 'wrap', alignItems: 'center' }}>
        {!confirmed && option !== undefined && <button className="pill on" type="button" onClick={() => onConfirm(option)}>{draft.previousEngine === engineName ? 'Choose' : 'Switch to'} {engineName} · {option} s</button>}
        {!confirmed && fits && option !== duration && <button className="pill" type="button" onClick={() => onConfirm(duration)}>Use {engineName} · {duration} s</button>}
        <button className="pill" type="button" onClick={onEdit}>{previous !== null && speech > previous ? `Edit script for ${previous} s` : 'Edit script'}</button>
        <a className="pill" href="#episode-review-duration">Change duration</a>
        {confirmed && fits && enoughCredits === false && <a className="pill on" data-episode-plans href={episodeReviewPlansHref(draft.parent)} onClick={onPlans}>See plans</a>}
        {confirmed && fits && enoughCredits && <a className="pill on" href="#studio-generation-review">Review and generate</a>}
      </div>
    </section>
  )
}
