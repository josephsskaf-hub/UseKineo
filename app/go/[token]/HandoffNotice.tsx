'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { STUDIO_PALETTE } from '@/components/siteNovo/palette'
import { saveGuestFilmDraft, type GuestFilmDraft } from '@/lib/create/publicEditor'

function Shell({ title, detail, children, auto = false }: { title: string; detail: string; children: ReactNode; auto?: boolean }) {
  return <main className="edition-palette go-film">
    <style>{STUDIO_PALETTE + `
      .go-film { background:var(--set-night-base);color:var(--set-night-text);font-family:var(--font-manrope,Arial),sans-serif;min-height:100svh;display:grid;place-items:center;padding:32px 20px;box-sizing:border-box }
      .go-film section { width:min(600px,100%);min-width:0 }
      .go-film header { display:flex;align-items:center;gap:8px;font-size:22px;font-weight:800;letter-spacing:-1px }
      .go-film header svg { color:var(--set-night-action) }
      .go-film h1 { margin:36px 0 14px;font:500 clamp(36px,5vw,54px)/1.04 Georgia,serif;letter-spacing:-.045em;text-wrap:balance }
      .go-film p { margin:0;color:var(--set-night-muted);font-size:16px;line-height:1.55;text-wrap:pretty }
      .go-film pre { white-space:pre-wrap;overflow-wrap:anywhere;max-height:36svh;overflow:auto;margin:24px 0 0;padding:20px;border-radius:12px;background:var(--set-night-paper);border:1px solid #34393d;font:400 17px/1.55 Georgia,serif }
      .go-film .go-action { display:flex;align-items:center;justify-content:center;gap:12px;box-sizing:border-box;background:var(--set-night-action);color:var(--set-night-ink);font:700 16px/1.4 var(--font-manrope,Arial),sans-serif;border:0;border-radius:9px;padding:14px 24px;margin-top:28px;text-decoration:none;cursor:pointer;width:fit-content }
      .go-film .go-action:hover { filter:brightness(1.08) }
      @media(max-width:600px){ .go-film .go-action { width:100% } }
      @media(scripting:enabled){ .go-film .go-auto { visibility:hidden;animation:go-recover 0s 4s forwards } }
      @keyframes go-recover { to { visibility:visible } }
    `}</style>
    <section className={auto ? 'go-auto' : undefined}>
      <header><svg aria-hidden="true" width="22" height="25" viewBox="0 0 22 25"><path fill="currentColor" d="M12 0 1 14h8L7 25 21 9h-9l3-9z"/></svg>Kineo</header>
      <h1>{title}</h1><p>{detail}</p>
      {children}
    </section>
  </main>
}

export function Expired({ reason }: { reason: 'missing' | 'expired' | 'unavailable' }) {
  const retry = reason === 'unavailable'
  return <Shell title={retry ? 'We couldn’t load your script' : reason === 'missing' ? 'This link isn’t available' : 'This link has expired'}
    detail={retry ? 'Please try again in a moment.' : 'You can still make your film. Copy the script from your conversation and paste it into the editor.'}>
    <a className="go-action" href={retry ? '' : '/create/film'}>{retry ? 'Try again' : 'Open the editor'} <span aria-hidden="true">→</span></a>
  </Shell>
}

type Props = {
  token: string; owner: string | null; draft: GuestFilmDraft; bot: boolean; long: boolean
  source: string; campaign: string; recovery: boolean; repeat: boolean; openedAt: number
}

export function HandoffNotice({ token, owner, draft, bot, long, source, campaign, recovery, repeat, openedAt }: Props) {
  const sent = useRef(false)
  const retryAt = useRef(0)
  const [blocked, setBlocked] = useState(false)
  const auto = !bot && !long && !blocked
  const fields = {
    script_mode: 'verbatim', language: draft.language, duration: String(draft.duration), aspect: draft.aspect,
    ...(draft.look ? { look: draft.look } : {}),
    ...(draft.engine === 'hollywood' ? { engine: draft.engine } : {}),
    utm_source: source, intent_campaign: campaign,
  }
  function openFilm(automatic: boolean) {
    // In-app previews may silently cancel replace(). Allow a manual retry
    // once the fallback button appears, while still ignoring double taps.
    if (!automatic && Date.now() >= retryAt.current) sent.current = false
    if (sent.current || (automatic && (bot || ('prerendering' in document && document.prerendering)))) return
    sent.current = true
    retryAt.current = Date.now() + 4_000
    const query = new URLSearchParams(fields)
    query.set('go', token)
    query.set('go_at', String(openedAt))
    if (recovery) query.set('go_retry', '1')
    try {
      saveGuestFilmDraft(draft, sessionStorage, false, owner).forEach((value, key) => query.set(key, value))
    } catch {
      // A manual submit can still POST this same form, even on its first tap.
      sent.current = false
      setBlocked(true)
      return false
    }
    if (!repeat && !bot) void fetch('/api/gpt/handoff/go', {
      method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, automatic }),
    }).catch(() => {})
    try {
      window.location.replace('/create/film?' + query)
    } catch {
      sent.current = false
      setBlocked(true)
      return false
    }
  }
  useEffect(() => {
    if (auto) openFilm(true)
    const restore = (event: PageTransitionEvent) => { if (event.persisted) sent.current = false }
    const visible = () => { if (document.visibilityState === 'visible') sent.current = false }
    window.addEventListener?.('pageshow', restore)
    document.addEventListener?.('visibilitychange', visible)
    return () => {
      window.removeEventListener?.('pageshow', restore)
      document.removeEventListener?.('visibilitychange', visible)
    }
  }, [auto, token])

  return <Shell auto={auto} title={long ? 'Make it fit in 60 seconds' : 'Your script is ready'}
    detail={long ? 'Keep the full text below. In the editor, shorten it to 60 seconds or split it into episodes.' : 'Your full script is here. Open the editor to turn it into a film.'}>
    <pre tabIndex={0}>{draft.text}</pre>
    <form method="post" encType="multipart/form-data" action={bot || repeat ? '/create/film' : `/api/gpt/handoff/go?token=${encodeURIComponent(token)}`}
      onSubmit={event => { if (!blocked && openFilm(false) !== false) event.preventDefault() }}>
      <input type="hidden" name="script" value={draft.text} />
      {Object.entries(fields).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />)}
      <button className="go-action" type="submit">{long ? 'Edit my script' : 'Open the editor'} <span aria-hidden="true">→</span></button>
    </form>
  </Shell>
}
