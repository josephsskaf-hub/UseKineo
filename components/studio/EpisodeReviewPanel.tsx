'use client'

import { episodeRecommendation } from '@/lib/growth/episodeGuide'
import { useUiCopy } from '@/components/InterfaceLanguage'
import type { MouseEvent } from 'react'
import { episodeReviewPlansHref, type EpisodeReviewDraft } from '@/lib/growth/episodeReview1212'

export default function EpisodeReviewPanel({ dialogue, draft, engineName, currentMode, duration, speech, available, confirmed, enoughCredits, onConfirm, onEdit, onPlans }: {
  draft: EpisodeReviewDraft
  currentMode: string
  engineName: string
  dialogue?: boolean
  duration: number
  speech: number
  available: readonly number[]
  confirmed: boolean
  enoughCredits: boolean | null
  onConfirm: (seconds: number) => void
  onEdit: () => void
  onPlans: (event: MouseEvent<HTMLAnchorElement>) => void
}) {
  const t = useUiCopy()
  const option = episodeRecommendation(speech, draft.previousSeconds, available, confirmed ? duration :
    draft.setup?.engine === currentMode ? draft.setup.seconds : undefined)
  const fits = speech > 0 && available.includes(duration) && speech <= duration
  const sameMode = draft.previousMode ? currentMode === draft.previousMode : draft.previousEngine === engineName
  const sameSettings = sameMode && option !== undefined && draft.previousSeconds === option
  const previous = draft.previousSeconds !== null ? Math.round(draft.previousSeconds) : null
  const action = option && !confirmed ? <button type="button" className="eg-go" onClick={() => onConfirm(option)}>
    {t(dialogue ? 'Choose' : sameSettings ? 'Keep' : sameMode ? 'Choose' : 'Switch to')} {engineName} · {option} s
  </button> : null
  return (
    <section aria-label={t('Next episode')} data-episode-review="1212" className="episode-guide">
      <style>{GUIDE_CSS}</style>
      <div className="eg-head" aria-live="polite">
        <strong>{t('Next episode')}</strong>
        <span>{dialogue ? t('Characters talk') + ' · 15 s' : speech > 0 ? t('Speech · about {n} s').replace('{n}', String(Math.round(speech))) : t('Add narration to estimate speech time')}</span>
      </div>
      <div className="eg-pair">
        <div data-episode-previous>
          <small>{t('Previous film')}</small>
          <b>{draft.previousMode === 'seedance' ? 'Standard' : draft.previousEngine ?? t('Engine unavailable')}</b>
          <strong>{previous !== null ? previous+' s' : '—'}</strong>
        </div>
        <div data-episode-option>
          <small>{t(confirmed ? 'Selected next film' : 'Next film option')}</small>
          <b>{engineName}</b>
          <strong>{option !== undefined ? option+' s' : '—'}</strong>
        </div>
      </div>
      <p role="status" data-guide={sameSettings ? 'continue' : 'review'}>
        {confirmed ? t('Duration confirmed for this draft.') : sameSettings
          ? t('Keep these settings for a consistent series.')
          : speech > 60 ? t('Shorten your script to fit a 60 s episode.')
          : draft.previousSeconds && speech > draft.previousSeconds
            ? t('Your script needs more time. Shorten it or choose a longer episode.')
            : t('Check the format and duration before continuing.')}
      </p>
      {action}
      {confirmed && fits && enoughCredits === false && <a className="eg-go" data-episode-plans href={episodeReviewPlansHref(draft.parent)} onClick={onPlans}>{t('See plans')}</a>}
      {confirmed && fits && enoughCredits && <a className="eg-go" href="#studio-generation-review">{t('Review and generate')}</a>}
      <div className="eg-tools">
        <button type="button" onClick={onEdit}>{t('Edit script')}</button>
        <a href="#episode-review-duration">{t('Change duration')}</a>
      </div>
      {!confirmed && available.length > 1 && <div className="eg-choices" role="group" aria-label={t('Length')}>
        {available.map(s => <button key={s} type="button" disabled={speech <= 0 || s < speech} aria-pressed={option===s}
          onClick={() => onConfirm(s)}>{s} s</button>)}
      </div>}
    </section>
  )
}

const GUIDE_CSS = `
.episode-guide{background:var(--card,#181a21);border:1px solid var(--border,#333740);border-radius:19px;padding:clamp(14px,2vw,22px);margin:14px 0 16px;color:var(--text,#f7f7f4);font:500 15px/1.45 Manrope,system-ui,sans-serif}
.episode-guide .eg-head,.episode-guide .eg-tools{display:flex;align-items:center;justify-content:space-between;gap:6px 12px;flex-wrap:wrap}
.episode-guide .eg-head strong{font-size:19px;letter-spacing:-.04em}.episode-guide .eg-head span{font-size:13px;color:var(--muted,#b9c0cb)}
.episode-guide .eg-pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:16px 0 12px}
.episode-guide .eg-pair>div{display:flex;flex-direction:column;gap:6px;padding:12px;border-radius:14px;border:1px solid var(--border,#424651);background:color-mix(in srgb,currentColor 3%,transparent)}
.episode-guide .eg-pair small{font-size:12px;line-height:1.25;opacity:.82;flex:1}
.episode-guide .eg-pair b{font-size:14px;overflow-wrap:anywhere}.episode-guide .eg-pair strong{font-size:26px;line-height:1.1;letter-spacing:-.04em}
.episode-guide .eg-pair [data-episode-option]{border-color:#dfa14a;background:linear-gradient(130deg,#e9a5352c,#f2a63f0a)}
.episode-guide p[data-guide]{margin:12px 0;font-size:14px;line-height:1.5;color:inherit}
.episode-guide :is(button,a){min-height:42px;font:inherit;cursor:pointer;color:inherit;border:0;text-decoration:none;background:none;padding:4px 0;display:inline-flex;align-items:center;justify-content:center}
.episode-guide .eg-go{box-sizing:border-box;display:flex;width:100%;min-height:48px;background:#ffb250;border-radius:12px;color:#281500;font-weight:750;text-align:center;padding:8px 10px}
.episode-guide .eg-tools{font-size:14px;font-weight:650;margin:3px 0}
.episode-guide .eg-choices{display:flex;gap:6px}.episode-guide .eg-choices button{border:1px solid var(--border,#454954);border-radius:10px;flex:1;color:inherit;font-weight:650}
.episode-guide .eg-choices [aria-pressed=true]{border-color:#dc9534;background:#ffa63a1a}
.episode-guide button:disabled{opacity:.42;cursor:default}.episode-guide :is(button,a):focus-visible{outline:2px solid #ffb14a;outline-offset:2px}
`
