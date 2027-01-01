'use client'

import { useEffect, useState } from 'react'
import { trackClosedEvent, editorSignupAttribution } from '@/lib/analytics'
import { analyzePromptMaxChars } from '@/lib/analyzeLimits'
import { TRIAL_FREE_FILM_SECONDS } from '@/lib/freeTierOffer'
import { comContaDoTexto, type ContaDoTexto } from '@/lib/create/useTextoPublico'
import { saveGuestFilmDraft } from '@/lib/create/publicEditor'
import type { scriptTiming } from '@/lib/create/scriptTiming'

export const SCRIPT_LABEL = 'Paste a script (ChatGPT, Claude or your own)'

export function ScriptToggle({ active, toggle, source }: { active: boolean; toggle: () => void; source?: string }) {
  return <button type="button" className="cena-roteiro" style={{
    minHeight: 44, padding: 0, border: 0, background: 'none', color: 'inherit', cursor: 'pointer',
    fontFamily: 'inherit', fontSize: 16, fontWeight: 600, textDecoration: 'underline', textUnderlineOffset: 6,
    textDecorationColor: 'color-mix(in srgb, currentColor 40%, transparent)', justifySelf: 'center',
  }} onClick={event => {
    if (!active && source) void trackClosedEvent('script_entry_clicked', { source }, window.location.pathname)
    toggle()
    event.currentTarget.form?.querySelector('textarea')?.focus({ preventScroll: true })
  }}>{active ? 'Use an idea' : 'Use my script'}</button>
}

type Timing = ReturnType<typeof scriptTiming>

/** Load the voice estimator only when a script is being edited. Never replace the author's text. */
export function useScriptEntry(text: string, active: boolean, campaign: string, setError: (message: string) => void) {
  const [preview, setPreview] = useState<{ text: string; timing: Timing }>()
  const [choice, choose] = useState<string>()
  const over = active && text.length > analyzePromptMaxChars('verbatim')
  useEffect(() => {
    choose(undefined)
    if (!active || !text.trim() || over) return
    let current = true
    void import('@/lib/create/scriptTiming').then(({ scriptTiming }) => {
      if (current) setPreview({ text, timing: scriptTiming(text) })
    }).catch(() => {
      if (!current) return
      setPreview({ text, timing: null })
      setError('Timing unavailable. Check the length in Film before generating.')
    })
    return () => { current = false }
  }, [active, text, over])

  const timing = active && preview?.text === text ? preview.timing : null
  const longer = !!timing && choice === text
  const duration = longer ? timing.seconds : TRIAL_FREE_FILM_SECONDS
  const pending = active && !over && !!text.trim() && preview?.text !== text
  const blocked = pending || (!!timing && !longer)
  const options = pending ? <small role="status">Checking script length…</small> : timing && <div className="script-timing" role="group" aria-label="Script length" style={{ fontSize: 14, lineHeight: 1.4, marginTop: 8 }}>
    <div role="status">{timing.split
      ? 'This script needs more than one film. Review the full text in Film before splitting it.'
      : 'This script may run over ' + TRIAL_FREE_FILM_SECONDS + ' seconds. Your words stay as written.'}</div>
    <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
      <button type="button" style={option} onClick={event => {
        choose(undefined)
        event.currentTarget.form?.querySelector('textarea')?.focus()
      }}>Shorten it myself</button>
      <button type="button" style={option} aria-pressed={longer} onClick={() => choose(text)}>
        {longer ? '✓ ' : ''}{timing.split ? 'Review' : 'Use'} {timing.seconds} s · {timing.credits} credits
      </button>
    </div>
  </div>

  function open(target: Element | undefined, owner: ContaDoTexto, cartoon: boolean, onOpen: () => void) {
    if (timing && !longer) return
    if (!text.trim()) { setError('Paste your script first.'); return }
    if (over) { setError('Your script is intact. Shorten it to ' + analyzePromptMaxChars('verbatim') + ' characters to continue.'); return }
    const look = cartoon ? 'animated3d' : 'photoreal'
    const settings = new URLSearchParams({ intent_campaign: campaign, duration: String(duration), script_mode: 'verbatim', look })
    comContaDoTexto(target, owner, text, settings, actor => {
      try {
        const draft = saveGuestFilmDraft({
          text, duration, look, aspect: '9:16', language: 'auto', engine: 'seedance', dialogue: null, verbatim: true,
        }, sessionStorage, false, actor)
        const query = editorSignupAttribution()
        for (const [key, value] of settings) query.set(key, value)
        for (const [key, value] of draft) query.set(key, value)
        onOpen()
        window.location.assign('/create/film?' + query)
      } catch {
        setError('Your script is still here. Allow browser storage to open Film.')
      }
    })
  }
  return { options, open, blocked }
}

export type ScriptControls = Pick<ReturnType<typeof useScriptEntry>, 'options' | 'blocked'>

const option = { minHeight: 44, padding: 0, border: 0, background: 'none', color: 'inherit', cursor: 'pointer',
  fontFamily: 'inherit', fontSize: 14, fontWeight: 700, textDecoration: 'underline', textUnderlineOffset: 4 } as const
