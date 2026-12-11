'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { trackEvent } from '@/lib/analytics'
import { publicCreateCtaHref } from '@/lib/create/entry'

const IDEA_ID = 'arrival-film-idea'

export default function ArrivalIdeaForm({ signupHref, campaign }: { signupHref: string; campaign: string }) {
  const [idea, setIdea] = useState('')
  const [ready, setReady] = useState(false)
  useEffect(() => setReady(true), [])

  function continueToEditor(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const prompt = idea.trim()
    if (!ready || !prompt) return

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
        onChange={(event) => setIdea(event.target.value)}
        maxLength={2000}
        placeholder="Write a scene or a short story idea"
        style={{ width: '100%', minHeight: 92, padding: 12, border: '1px solid var(--kpl-border, #a1a1aa)', borderRadius: 12, color: 'var(--kpl-text)', background: 'var(--kpl-bg)', font: 'inherit' }}
      />
      <button type="submit" disabled={!ready} style={{ minHeight: 44, padding: '10px 16px', justifySelf: 'start', border: 0, borderRadius: 12, color: '#fff', background: '#0A5CFF', font: 'inherit', fontWeight: 750, cursor: 'pointer' }}>
        Open in the Film editor
      </button>
      <noscript><p>Enable JavaScript to open your idea in the Film editor.</p></noscript>
    </form>
  )
}
