'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { saveGuestFilmDraft } from '@/lib/create/publicEditor'
import { TRIAL_FREE_FILM_SECONDS } from '@/lib/freeTierOffer'
import { editorSignupAttribution, trackEvent } from '@/lib/analytics'
import { publicCreateCtaHref } from '@/lib/create/entry'

const IDEA_ID = 'arrival-film-idea'

export default function ArrivalIdeaForm({ signupHref, campaign, example }: { signupHref: string; campaign: string; example?: string }) {
  const [idea, setIdea] = useState(example ?? '')
  const [error, setError] = useState('')
  const [ready, setReady] = useState(false)
  useEffect(() => setReady(true), [])

  function continueToEditor(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const prompt = idea.trim()
    if (!ready) return
    if (!prompt) { setError('Write a film idea first.'); return }

    if (example) {
      try {
        const draft = saveGuestFilmDraft({
          text: prompt, duration: TRIAL_FREE_FILM_SECONDS, aspect: '9:16', language: 'auto',
          verbatim: false, engine: 'seedance', dialogue: null,
        }, sessionStorage)
        const query = editorSignupAttribution()
        for (const [key, value] of draft) query.set(key, value)
        query.set('intent_campaign', campaign)
        query.set('duration', String(TRIAL_FREE_FILM_SECONDS))
        void trackEvent('organic_cta_clicked', { source: campaign, placement: 'hero', destination: '/create/film', variant: 'editable_example_1412' })
        window.location.assign('/create/film?' + query)
      } catch {
        setError('Your idea is still here. Enable browser storage or copy the text before opening Film.')
      }
      return
    }

    const signup = new URL(signupHref, window.location.origin)
    const studio = new URL(signup.searchParams.get('redirect') ?? '/studio', window.location.origin)
    studio.searchParams.set('prompt', prompt)
    studio.searchParams.set('script_mode', 'ai')
    signup.searchParams.set('redirect', studio.pathname + studio.search)
    const destination = publicCreateCtaHref(signup.pathname + signup.search)
    void trackEvent('organic_cta_clicked', { source: campaign, placement: 'hero', destination: destination.split('?')[0] })
    window.location.assign(destination)
  }

  return (
    <form onSubmit={continueToEditor} aria-busy={!ready} style={{ display: 'grid', gap: 8 }}>
      <label htmlFor={IDEA_ID} style={{ color: 'var(--kpl-text)', fontWeight: 700 }}>What should your film be about?</label>
      <textarea
        id={IDEA_ID}
        required
        disabled={!ready}
        value={idea}
        onChange={(event) => { setIdea(event.target.value); setError('') }}
        rows={example ? 5 : undefined}
        maxLength={2000}
        placeholder="Write a scene or a short story idea"
        style={{ width: '100%', minHeight: example ? 128 : 92, height: example ? 128 : undefined, padding: 12, border: '1px solid var(--kpl-border, #a1a1aa)', borderRadius: 12, color: 'var(--kpl-text)', background: 'var(--kpl-bg)', font: 'inherit' }}
      />
      <button type="submit" disabled={!ready} style={{ minHeight: 44, padding: '10px 16px', justifySelf: 'start', border: 0, borderRadius: 12, color: '#fff', background: '#0A5CFF', font: 'inherit', fontWeight: 750, cursor: 'pointer' }}>
        Open in the Film editor
      </button>
      {error && <p role="alert">{error} {example && <a href="/create/film">Open Film</a>}</p>}
      <noscript><p>Enable JavaScript to open your idea in the Film editor.</p></noscript>
    </form>
  )
}
