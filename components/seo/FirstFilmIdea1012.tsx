'use client'

import { SCRIPT_LABEL, ScriptToggle, useScriptEntry } from './ScriptEntry'
import { comContaDoTexto, useCampoDaAba, useTextoPublico } from '@/lib/create/useTextoPublico'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useEarlyIdea } from '@/lib/create/useEarlyIdea'
import { campoDaAba } from '@/lib/create/ideiaDaAba2512'
import { useAccountActor } from '@/components/AccountActorContext'
import { editorSignupAttribution, trackEvent } from '@/lib/analytics'
import { analyzePromptMaxChars } from '@/lib/analyzeLimits'
import { saveGuestFilmDraft } from '@/lib/create/publicEditor'
import { FREE_FILM_ENGINE_NAME } from '@/lib/freeFilmEngine'
import { TRIAL_FREE_FILM_SECONDS } from '@/lib/freeTierOffer'
import { TRIAL_FREE_FILM_CREDITS } from '@/lib/credits/vitrine2701' // KINEO-CREDITO-VITRINE-2612

type Props = { example: string; campaign: string; cartoon?: boolean; reel?: boolean }

/** Country-neutral HTML. A signed-in account's remaining entitlement is checked in Film. */
export default function FirstFilmIdea1012({ example, campaign, cartoon, reel }: Props) {
  const actor = useAccountActor()
  const [eligible, setEligible] = useState(false)
  const [error, setError] = useState('')
  const [idea, setIdea, edited, account] = useTextoPublico(reel ? '' : campaign, example)
  const [mode, setMode] = useCampoDaAba(cartoon ? campaign + ':script' : '', false)
  const exact = !!cartoon && mode
  const script = useScriptEntry(idea, exact, campaign, setError,
    cartoon ? text => { setIdea(text); setMode(true) } : undefined, eligible)
  const field = useRef<HTMLTextAreaElement>(null)
  useEarlyIdea(field, example, text => {
    if (actor === undefined || campoDaAba(actor, campaign, example) === undefined) setIdea(text)
  })
  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/geo', { signal: controller.signal, cache: 'no-store' })
      .then(res => res.ok ? res.json() : null)
      .then(geo => { if (!controller.signal.aborted) setEligible(geo?.first_film_country_eligible === true) })
      .catch(() => { /* Leave the neutral action on a failed lookup. */ })
    return () => controller.abort()
  }, [])

  const trial = actor === null && eligible
  function open(event: FormEvent<HTMLFormElement> | React.MouseEvent<HTMLButtonElement>) {
    event?.preventDefault()
    if (exact) return script.open(event.currentTarget, account, true, () => {
      void trackEvent('organic_cta_clicked', { source: campaign, placement: 'first_film_1012', destination: '/create/film' })
    })
    if (!idea.trim()) { setError('Write a short idea first.'); return }
    comContaDoTexto(event?.currentTarget, account, idea, new URLSearchParams({ intent_campaign: campaign, duration: String(TRIAL_FREE_FILM_SECONDS), ...(cartoon ? { look: "animated3d" } : {}) }), confirmed => {
      try {
        const draft = saveGuestFilmDraft({
          text: idea, duration: TRIAL_FREE_FILM_SECONDS, aspect: '9:16', language: 'auto',
          verbatim: false, engine: 'seedance', dialogue: null, ...(cartoon ? { look: 'animated3d' } : {}),
        }, sessionStorage, false, confirmed)
        const query = editorSignupAttribution()
        for (const [key, value] of draft) query.set(key, value)
        query.set('intent_campaign', campaign)
        query.set('duration', String(TRIAL_FREE_FILM_SECONDS))
        if (cartoon) query.set('look', 'animated3d')
        void trackEvent('organic_cta_clicked', { source: campaign, placement: 'first_film_1012', destination: '/create/film' })
        window.location.assign('/create/film?' + query)
      } catch {
        setError('Your idea is still here. Allow browser storage to continue.')
      }
    })
  }
  if (reel) return <div data-first-film={campaign}>
    <button style={{ background: 'none', border: 0, color: 'inherit', textDecoration: 'underline', minHeight: 44, padding: 0, font: 'inherit', fontWeight: 750, cursor: 'pointer' }} type="button" onClick={open}>
      {trial ? 'Make your first Reel free' : 'Make a Reel in Film'} →
    </button>
    {error && <p role="alert">{error}</p>}
  </div>
  return <form action="/create/film" method="post" encType="multipart/form-data" data-first-film={campaign} onSubmit={open} style={{ maxWidth: 650, margin: '16px auto', textAlign: 'left' }}>
    <label style={{ display: 'block', fontSize: 14, fontWeight: 700 }}>{exact ? SCRIPT_LABEL : 'Your film idea'}
      <textarea name="prompt" id={cartoon ? 'kids-cartoon-landing-idea' : undefined} required rows={3} value={idea} maxLength={exact ? undefined : analyzePromptMaxChars('ai')} onChange={e => { setIdea(e.currentTarget.value); setError('') }}
        ref={field} data-early-idea="" data-idea-sample={!edited && idea === example ? '' : undefined}
        style={{ display: 'block', boxSizing: 'border-box', width: '100%', margin: '8px 0', borderRadius: 14, border: '1px solid currentColor', background: 'transparent', color: 'inherit', padding: '12px 14px', fontWeight: 400, fontSize: 16, fontFamily: 'inherit', lineHeight: 1.45, resize: 'vertical' }} />
    </label>
    {script.options}
    <button type="submit" disabled={script.blocked} style={{ opacity: script.blocked ? 0.6 : 1, width: '100%', borderRadius: 12, border: 0, background: '#0956e5', padding: '14px 18px', color: '#fff', font: 'inherit', fontWeight: 750, cursor: 'pointer' }}>{trial && !exact ? 'First film free' : 'Continue to Film'} →</button>
    {cartoon && <div style={{ textAlign: 'center' }}><ScriptToggle active={exact} toggle={() => {
      if (!exact && !edited) setIdea('')
      setMode(!exact)
      setError('')
    }} /></div>}
    <p style={{ fontSize: 14, lineHeight: 1.5, margin: '10px 0' }}>
      {cartoon && 'Try the 3D style in Film. The full Cartoon editor uses paid credits. '}
      {trial ? <>Eligible new accounts get one watermarked film, no card needed.{' '}
        {TRIAL_FREE_FILM_SECONDS} s · {TRIAL_FREE_FILM_CREDITS} credits · {FREE_FILM_ENGINE_NAME}.</>
        : 'Check your plan and available credits in Film.'}
    </p>
    {error && <p role="alert">{error}</p>}
  </form>
}
