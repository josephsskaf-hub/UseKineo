'use client'

import { linkDoTexto, useTextoPublico } from '@/lib/create/useTextoPublico'

// #484 — Interactive free script tool. Calls the public, rate-limited
// /api/demo-script (no auth) and renders the structured result, then pushes the
// visitor to signup to turn the script into a finished video. A shared idea uses
// one short-lived same-tab value that is deleted on its first read.
import { publicCreateCtaHref } from '@/lib/create/entry'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import TextToVideoIntentForm from '@/app/text-to-video-shorts/TextToVideoIntentForm'
import { useCitationFilmExperiment } from '@/components/seo/CitationFilmExperiment'
import { buildAuthenticatedCreationRedirect, CREATION_HANDOFF_PROMPT_MAX_CHARS } from '@/lib/creationHandoff'
import StickyFreeShortCTA from '@/components/StickyFreeShortCTA'
import AffiliateLandingContext from '@/components/AffiliateLandingContext'
import { rememberSignupCampaign, trackClosedEvent, trackEvent } from '@/lib/analytics'
import type { AffiliateLandingContextCopy } from '@/lib/growth/affiliateLandingContext'
import {
  buildFreeScriptSignupHref,
  type FreeScriptLine,
} from '@/lib/growth/freeScriptSignupHandoff'
import {
  parseWebSharePayload,
  WEB_SHARE_TARGET_CAMPAIGN,
  WEB_SHARE_TARGET_MEDIUM,
  WEB_SHARE_TARGET_SOURCE,
  WEB_SHARE_TARGET_STORAGE_KEY,
  type WebShareHandoffStatus,
  type WebShareInputKind,
} from '@/lib/growth/webShareTarget'

const CARD = { background: 'rgba(11,17,32,0.85)', border: '1px solid rgba(255,255,255,0.08)' }

const EXAMPLES = [
  'The island humans are forbidden to enter',
  '5 money habits of billionaires',
  'Why Iceland has no mosquitoes',
  'The unsolved case that broke the FBI',
]

type Line = FreeScriptLine

function activationAttribution(fromPublicVideo: boolean, fromWebShareTarget: boolean) {
  const source = fromWebShareTarget ? WEB_SHARE_TARGET_SOURCE : fromPublicVideo ? 'public_video' : 'seo'
  const medium = fromWebShareTarget ? WEB_SHARE_TARGET_MEDIUM : fromPublicVideo ? 'share' : 'organic'
  const campaign = fromWebShareTarget
    ? WEB_SHARE_TARGET_CAMPAIGN
    : fromPublicVideo
      ? 'public_video_remix_script'
      : 'push22_script_generator'
  return { source, medium, campaign }
}

function parseScript(raw: string): Line[] {
  return raw
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const i = l.indexOf(':')
      if (i > 0 && i < 16) return { label: l.slice(0, i).toUpperCase(), text: l.slice(i + 1).trim() }
      return { label: '', text: l }
    })
}

type Props = {
  affiliateContext?: AffiliateLandingContextCopy | null
  initialTopic?: string
  sourceVideoId?: string
  fromPublicVideo?: boolean
  fromWebShareTarget?: boolean
  webShareStatus?: WebShareHandoffStatus | null
}

export default function FreeScriptClient({
  affiliateContext = null,
  initialTopic = '',
  sourceVideoId = '',
  fromPublicVideo = false,
  fromWebShareTarget = false,
  webShareStatus = null,
}: Props) {
  const [topic, setTopic, , owner] = useTextoPublico('script-generator', initialTopic, !!initialTopic || !!fromWebShareTarget)
  const [lines, setLines] = useState<Line[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [handoffNotice, setHandoffNotice] = useState('')
  const [webShareAccepted, setWebShareAccepted] = useState(false)
  const arrivalSentRef = useRef(false)
  const webShareInputKindRef = useRef<WebShareInputKind>('empty')
  const webShareArrivalSentRef = useRef(false)
  const createShortHref = publicCreateCtaHref(buildFreeScriptSignupHref(
    lines,
    activationAttribution(fromPublicVideo, webShareAccepted)
  ))

  useEffect(() => {
    if (!fromPublicVideo || arrivalSentRef.current) return
    const marker = `kineo_public_video_remix_arrived:${sourceVideoId || initialTopic}`
    try {
      if (sessionStorage.getItem(marker) === '1') return
      sessionStorage.setItem(marker, '1')
    } catch {
      // The in-memory latch still protects the uninterrupted render.
    }
    arrivalSentRef.current = true
    void trackEvent('public_video_remix_arrived', {
      source_video_id: sourceVideoId || null,
      topic_prefilled: Boolean(initialTopic),
    })
  }, [fromPublicVideo, initialTopic, sourceVideoId])

  useEffect(() => {
    if (!fromWebShareTarget || webShareArrivalSentRef.current) return
    let payload = null
    try {
      const raw = sessionStorage.getItem(WEB_SHARE_TARGET_STORAGE_KEY)
      sessionStorage.removeItem(WEB_SHARE_TARGET_STORAGE_KEY)
      payload = parseWebSharePayload(raw)
    } catch {
      // The share target still opens the tool when storage is unavailable.
    }
    webShareArrivalSentRef.current = true
    const message = webShareStatus === 'url_only'
        ? "Kineo doesn't read shared webpages automatically. Paste the headline or idea you want to turn into a Short."
        : webShareStatus === 'storage_unavailable'
          ? "Your device opened Kineo, but couldn't carry the shared text. Paste the headline or idea below."
          : webShareStatus === 'too_large'
            ? 'That share was too large to carry safely. Paste one headline or idea below.'
            : 'Kineo opened from Share. Paste the headline or idea you want to turn into a Short.'
    if (!payload) {
      setHandoffNotice(message)
      void trackClosedEvent('web_share_target_handoff_unavailable', {
        handoff_status: webShareStatus ?? 'empty',
        surface: 'free_script_generator',
        version: WEB_SHARE_TARGET_CAMPAIGN,
      })
      return
    }
    setWebShareAccepted(true)
    webShareInputKindRef.current = payload.inputKind
    if (payload.topic) {
      setTopic(payload.topic)
      setLines([])
      setError('')
      setHandoffNotice('')
    } else {
      setHandoffNotice(message)
    }
    rememberSignupCampaign(WEB_SHARE_TARGET_CAMPAIGN)
    void trackClosedEvent('web_share_target_arrived', {
      handoff_status: webShareStatus ?? 'empty',
      input_kind: payload.inputKind,
      topic_prefilled: Boolean(payload.topic),
      surface: 'free_script_generator',
      version: WEB_SHARE_TARGET_CAMPAIGN,
    })
  }, [fromWebShareTarget, webShareStatus])

  useEffect(() => {
    if (!initialTopic) return
    setLines([])
    setError('')
  }, [initialTopic, sourceVideoId])

  async function generate(t?: string) {
    const q = (t ?? topic).trim()
    if (q.length < 3) {
      setError('Type a topic first.')
      return
    }
    setLoading(true)
    setError('')
    setLines([])
    try {
      const res = await fetch('/api/demo-script', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: q }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data?.error || 'Could not generate. Try again.')
        return
      }
      const parsed = parseScript(data.script || '')
      setLines(parsed)
      if (fromPublicVideo && parsed.length > 0) {
        void trackEvent('public_video_remix_script_generated', {
          source_video_id: sourceVideoId || null,
          topic_prefilled: Boolean(initialTopic),
        })
      }
      if (webShareAccepted && parsed.length > 0) {
        void trackClosedEvent('web_share_target_script_generated', {
          input_kind: webShareInputKindRef.current,
          surface: 'free_script_generator',
          version: WEB_SHARE_TARGET_CAMPAIGN,
        })
      }
    } catch {
      setError('Network error. Try again.')
    } finally {
      setLoading(false)
    }
  }

  const experiment = useCitationFilmExperiment()
  // Existing remix, shared-text and affiliate tools keep their approved entry intact.
  const filmEntry = experiment.enabled && !fromPublicVideo && !fromWebShareTarget && !affiliateContext
  function citationFilmHref(scriptMode: 'ai' | 'verbatim'): string | null {
    const prompt = topic.trim().slice(0, CREATION_HANDOFF_PROMPT_MAX_CHARS)
    if (prompt.length < 3) return null
    const creationRedirect = buildAuthenticatedCreationRedirect({ prompt, campaign: 'push22_script_generator', createIntent: 'fast', scriptMode })
    const redirect = creationRedirect
    if (!redirect) return null
    return '/api/citations/film-entry?' + new URLSearchParams({ prompt, create_intent: 'fast', intent_campaign: 'push22_script_generator', script_mode: scriptMode, redirect }).toString()
  }
  const renderTool = (scriptMode?: 'ai' | 'verbatim') => (<section id="free-script-generator-tool" style={{ marginTop: 26, ...CARD, borderRadius: 16, padding: 18 }}>
          <textarea
            {...(scriptMode ? { name: 'prompt', form: 'script-film-post', required: true, minLength: 3 } : {})}
            value={topic}
            data-idea-sample={!fromWebShareTarget && topic === initialTopic ? '' : undefined}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="e.g. The island humans are forbidden to enter"
            rows={2}
            maxLength={scriptMode ? CREATION_HANDOFF_PROMPT_MAX_CHARS : 200}
            aria-label={scriptMode ? 'Your film idea or narration' : undefined}
            style={{ width: '100%', boxSizing: 'border-box', background: '#000', color: '#f5f5f7', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 10, padding: '12px 14px', fontSize: '1rem', resize: 'vertical', fontFamily: 'inherit' }}
          />
          {scriptMode ? (
            <>
              <noscript>
                <style>{'#script-film-link{display:none}'}</style>
                <form id="script-film-post" action="/create/film" method="post" encType="multipart/form-data">
                  <input type="hidden" name="intent_campaign" value="push22_script_generator" />
                  <input type="hidden" name="script_mode" value={scriptMode} />
                  <button type="submit">Continue to my film →</button>
                </form>
              </noscript>
              <Link id="script-film-link" {...linkDoTexto(citationFilmHref(scriptMode) ?? '#free-script-generator-tool', owner)} prefetch={false}
                aria-disabled={!citationFilmHref(scriptMode)}
                onClick={event => {
                  if (!citationFilmHref(scriptMode)) { event.preventDefault(); return }
                  rememberSignupCampaign('push22_script_generator')
                  void trackEvent('organic_topic_submitted', { source: 'push22_script_generator', placement: 'hero_form_2411', variant: 'citation_film_top_2411', script_mode: scriptMode, topic_length: topic.length, creation_intent: 'fast' })
                }}
                style={{ display: 'block', textAlign: 'center', marginTop: 10, background: '#2997ff', color: '#000', fontWeight: 900, padding: 14, borderRadius: 12, textDecoration: 'none', opacity: citationFilmHref(scriptMode) ? 1 : 0.5 }}>
                Continue to my film →
              </Link>
              <p style={{ color: '#CBD5E1', fontSize: 12, lineHeight: 1.5, margin: '10px 0 0' }}>
                Your text and mode cross signup. Review your film in Studio. The free script writer below accepts a topic up to 200 characters.
              </p>
            </>
          ) : null}

          <button
            onClick={() => generate()}
            disabled={loading || !!scriptMode && (scriptMode === 'verbatim' || topic.length > 200)}
            style={{ width: '100%', marginTop: 10, background: 'linear-gradient(135deg,#2997ff,#2997ff)', color: '#000', fontWeight: 900, padding: '14px', borderRadius: 12, border: 'none', fontSize: '1.02rem', cursor: loading ? 'default' : 'pointer', opacity: loading ? 0.7 : 1 }}
          >
            {loading ? '✍️ Writing your script…' : 'Generate my script →'}
          </button>
          <div style={{ marginTop: 12, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {EXAMPLES.map((ex) => (
              <button key={ex} onClick={() => { setTopic(ex); generate(ex) }} disabled={loading}
                style={{ background: 'rgba(255,255,255,0.05)', color: '#CBD5E1', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 999, padding: '7px 13px', fontSize: '0.8rem', cursor: 'pointer' }}>
                {ex}
              </button>
            ))}
          </div>
          {handoffNotice && <p style={{ color: '#93C5FD', fontSize: '0.88rem', margin: '12px 0 0', lineHeight: 1.45 }}>{handoffNotice}</p>}
          {error && <p style={{ color: '#FDA4AF', fontSize: '0.88rem', margin: '12px 0 0' }}>{error}</p>}
        </section>)

  return (
    <main style={{ minHeight: '100vh', background: '#000', color: '#f5f5f7', fontFamily: 'var(--font-sans), Arial, sans-serif' }}>
      <div style={{ maxWidth: 760, margin: '0 auto', padding: '28px 18px 64px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Link href="/" style={{ color: '#2997ff', fontWeight: 800, textDecoration: 'none', fontSize: '1.05rem' }}>Kineo</Link>
          <Link href="/pricing" style={{ color: '#86868b', textDecoration: 'none', fontSize: '0.8rem' }}>Pricing</Link>
        </div>

        {affiliateContext ? (
          <div style={{ marginTop: 24 }}>
            <AffiliateLandingContext context={affiliateContext} targetId="free-script-generator-tool" />
          </div>
        ) : null}

        {/* Hero */}
        <section style={{ marginTop: 32, textAlign: 'center' }}>
          <div style={{ display: 'inline-block', fontSize: '0.72rem', fontWeight: 800, letterSpacing: '0.05em', textTransform: 'uppercase', color: '#2997ff', background: 'rgba(41,151,255,0.1)', borderRadius: 999, padding: '6px 14px' }}>
            Free · no signup
          </div>
          <h1 style={{ fontSize: 'clamp(1.7rem, 5vw, 2.4rem)', fontWeight: 900, lineHeight: 1.15, margin: '14px 0 0' }}>
            Free YouTube Short Script Generator
          </h1>
          <p style={{ fontSize: '1rem', color: '#CBD5E1', lineHeight: 1.6, margin: '14px auto 0', maxWidth: 600 }}>
            Type a topic and get a viral, hook-driven faceless Short script (hook → 3 facts → payoff) in seconds. No account needed.
          </p>
        </section>

        {/* Tool */}
        {filmEntry ? <TextToVideoIntentForm formId="free-script-generator-film" campaign="push22_script_generator" preserveHandoffForSignedIn renderInput={({ scriptMode }) => renderTool(scriptMode)} /> : renderTool()}

        {/* Result */}
        {lines.length > 0 && (
          <section style={{ marginTop: 18, ...CARD, borderRadius: 16, padding: 20 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {lines.map((l, i) => (
                <div key={i}>
                  {l.label && <div style={{ fontSize: '0.7rem', fontWeight: 800, letterSpacing: '0.06em', color: '#2997ff', marginBottom: 2 }}>{l.label}</div>}
                  <div style={{ fontSize: '1rem', lineHeight: 1.5 }}>{l.text}</div>
                </div>
              ))}
            </div>
            <div style={{ marginTop: 18, padding: '16px', borderRadius: 12, background: 'rgba(41,151,255,0.08)', border: '1px solid rgba(41,151,255,0.25)', textAlign: 'center' }}>
              <div style={{ fontWeight: 800, marginBottom: 4 }}>Now turn this into a finished video 🎬</div>
              <p style={{ color: '#86868b', fontSize: '0.88rem', margin: '0 0 12px' }}>AI adds the voiceover, footage and captions — a ready-to-post 9:16 Short in a few minutes. Your script comes with you after signup.</p>
              <Link {...linkDoTexto(createShortHref, owner)} onClick={() => { void trackEvent('free_script_to_signup_clicked', { destination: '/create/film', autoanalyze: false, source: webShareAccepted ? WEB_SHARE_TARGET_CAMPAIGN : fromPublicVideo ? 'public_video_remix' : 'push22_script_generator' }); if (fromPublicVideo) void trackEvent('public_video_remix_signup_clicked', { source_video_id: sourceVideoId || null }); if (webShareAccepted) void trackClosedEvent('web_share_target_signup_clicked', { placement: 'result', surface: 'free_script_generator', version: WEB_SHARE_TARGET_CAMPAIGN }); void trackEvent('organic_cta_clicked', { source: webShareAccepted ? WEB_SHARE_TARGET_CAMPAIGN : fromPublicVideo ? 'public_video_remix' : 'push22_script_generator', placement: 'result' }) }} style={{ display: 'inline-block', background: '#2997ff', color: '#000', fontWeight: 900, padding: '12px 26px', borderRadius: 10, textDecoration: 'none' }}>Create this Short from my script →</Link>
            </div>
          </section>
        )}

        {/* SEO copy */}
        <section style={{ marginTop: 30, color: '#86868b', fontSize: '0.92rem', lineHeight: 1.65 }}>
          <h2 style={{ color: '#f5f5f7', fontSize: '1.15rem', fontWeight: 900, margin: '0 0 8px' }}>How the free script generator works</h2>
          <p style={{ margin: '0 0 14px' }}>
            This free tool writes a complete, retention-optimized script for a 45-60 second faceless YouTube Short. It uses the same viral structure that powers Kineo — a pattern-interrupt <b>hook</b>, three escalating <b>facts</b>, and a <b>payoff</b> that delivers on the hook. Works for any niche: finance, history, mystery, motivation and more. No login, no credit card.
        </p>
          <h2 style={{ color: '#f5f5f7', fontSize: '1.15rem', fontWeight: 900, margin: '0 0 8px' }}>From script to finished Short</h2>
          <p style={{ margin: 0 }}>
            A script is step one. Inside Kineo, the same idea becomes a finished, ready-to-post video — AI voiceover, matched footage and captions, rendered vertical (9:16), usually in 3–7 minutes. <Link {...linkDoTexto(createShortHref, owner)} onClick={() => { void trackEvent('free_script_to_signup_clicked', { destination: '/create/film', placement: 'explainer', autoanalyze: lines.length > 0 }); if (webShareAccepted) void trackClosedEvent('web_share_target_signup_clicked', { placement: 'explainer', surface: 'free_script_generator', version: WEB_SHARE_TARGET_CAMPAIGN }); void trackEvent('organic_cta_clicked', { source: webShareAccepted ? WEB_SHARE_TARGET_CAMPAIGN : 'push22_script_generator', placement: 'explainer' }) }} style={{ color: '#2997ff' }}>Create this Short →</Link>
          </p>
        </section>
      </div>
      <StickyFreeShortCTA
        {...(webShareAccepted ? linkDoTexto(createShortHref, owner) : {})}
        onCtaClick={webShareAccepted ? () => {
          void trackClosedEvent('web_share_target_signup_clicked', {
            placement: 'sticky',
            surface: 'free_script_generator',
            version: WEB_SHARE_TARGET_CAMPAIGN,
          })
        } : undefined}
      />
    </main>
  )
}
