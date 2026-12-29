'use client'

import { useTextoPublico } from '@/lib/create/useTextoPublico'

// ═══ KINEO-PASTE-PAGE-2026-09-07 — a parte da página /chatgpt que precisa de JS ═
//
// Duas ações e dois eventos, nada mais:
//   · "Copy prompt"  → clipboard + evento `chatgpt_prompt_copied`;
//   · "Make this video" → POST /api/gpt/handoff/paste e, com sucesso,
//     `window.location.href = url` (o /go/<token> devolvido). Erro do servidor
//     aparece em TEXTO na tela (a frase que a rota devolve), nunca um alerta
//     mudo. Botão desabilitado enquanto envia.
//   · `chatgpt_page_viewed` na montagem, uma vez (guardado por ref — o modo
//     estrito do React monta o efeito duas vezes em dev).
//
// Este arquivo NÃO importa @/lib/gptHandoff (ela usa node:crypto; tsc não vê a
// fronteira servidor/cliente e a Vercel quebraria no build — precedente:
// app/chatgpt-to-youtube-shorts/HandoffErrorNotice.tsx). Tudo o que vem da
// lib (prompt, durações, teto, assistentes) chega por PROPS do server
// component app/chatgpt/page.tsx. Evento pelo MESMO trackEvent das páginas
// públicas. Sem CSS novo: vocabulário inline da página (CARD/ACCENT/MUTED).
// KINEO-PAGINAS-IA-CLARAS-2110 — cores em var(--kpl-*, <cor de antes>): claras só dentro de <main className="kpl"> (as páginas de entrada do ChatGPT); nas outras páginas, a cor de antes.
import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { readPastedDirectives } from '@/lib/pastedDirectives'
import { narrationWordCount } from '@/lib/narrationCatalog'
import { trackEvent } from '@/lib/analytics'

export const PASTE_ENDPOINT = '/api/gpt/handoff/paste'
export const PAGE_VIEWED_EVENT = 'chatgpt_page_viewed'
export const PROMPT_COPIED_EVENT = 'chatgpt_prompt_copied'

type AssistantOption = { id: string; label: string }

type ChatgptPastePanelProps = {
  /** ASSISTANT_PASTE_PROMPT, montado no servidor a partir da régua. */
  prompt: string
  /** DURATIONS e DEFAULT_DURATION da lib. */
  durations: readonly number[]
  maxWords: number
  longScriptGuidance: string
  defaultDuration: number
  trialDuration?: number
  /** SCRIPT_MAX_CHARS da lib — o MESMO teto do Studio. */
  scriptMaxChars: number
  /** PASTE_ASSISTANTS com rótulo humano (id é o que a rota normaliza). */
  assistants: readonly AssistantOption[]
  /** Vocabulário de estilo da própria página — sem CSS novo. */
  cardStyle: CSSProperties
  accent: string
  muted: string
}

export default function ChatgptPastePanel({
  prompt,
  durations,
  maxWords,
  longScriptGuidance,
  defaultDuration,
  trialDuration,
  scriptMaxChars,
  assistants,
  cardStyle,
  accent,
  muted,
}: ChatgptPastePanelProps) {
  const [copied, setCopied] = useState(false)
  const [script, setScript] = useTextoPublico('paste')
  const [duration, setDuration] = useState<number>(defaultDuration)
  const [assistant, setAssistant] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const viewedOnce = useRef(false)

  useEffect(() => {
    if (viewedOnce.current) return
    viewedOnce.current = true
    void trackEvent(PAGE_VIEWED_EVENT, {})
  }, [])

  useEffect(() => {
    function onReturn(event: PageTransitionEvent) {
      if (event.persisted) setSending(false)
    }
    window.addEventListener('pageshow', onReturn)
    return () => window.removeEventListener('pageshow', onReturn)
  }, [])

  async function copyPrompt() {
    let ok = false
    try {
      await navigator.clipboard.writeText(prompt)
      ok = true
    } catch {
      // Sem clipboard API (http, permissão negada): seleciona o <pre> para
      // a pessoa copiar com Ctrl+C. O evento registra o método.
      try {
        const pre = document.getElementById('chatgpt-paste-prompt')
        if (pre) {
          const caixa = pre.closest('details') // KINEO-PAGINAS-IA-CLARAS-2110 — o prompt mora recolhido: abre antes de selecionar
          if (caixa) caixa.open = true
          const range = document.createRange()
          range.selectNodeContents(pre)
          const sel = window.getSelection()
          sel?.removeAllRanges()
          sel?.addRange(range)
        }
      } catch {
        /* nada a fazer — o texto continua visível */
      }
    }
    setCopied(ok)
    void trackEvent(PROMPT_COPIED_EVENT, { method: ok ? 'clipboard' : 'select' })
    if (ok) window.setTimeout(() => setCopied(false), 2500)
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (sending) return
    setError(null)
    if (script.length > scriptMaxChars) {
      setError(`The limit is ${scriptMaxChars} characters per script. ${longScriptGuidance}`)
      return
    }
    if (!script.trim()) {
      setError('Paste the script first — the narration text your AI wrote.')
      return
    }
    setSending(true)
    try {
      const response = await fetch(PASTE_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          script,
          durationSec: duration,
          ...(assistant ? { assistant } : {}),
        }),
      })
      const data = (await response.json().catch(() => null)) as { url?: unknown; error?: unknown } | null
      if (!response.ok || typeof data?.url !== 'string') {
        setError(
          typeof data?.error === 'string' && data.error.trim()
            ? data.error
            : 'Kineo could not process the script right now. Try again in a minute.',
        )
        setSending(false)
        return
      }
      window.location.href = data.url
    } catch {
      setError('Kineo could not reach the server. Check your connection and try again.')
      setSending(false)
    }
  }

  const words = narrationWordCount(script)
  const chars = script.length
  const trial = trialDuration && durations.includes(trialDuration) ? trialDuration : undefined
  const button: CSSProperties = {
    background: 'var(--kpl-accent, #f5f5f7)',
    color: 'var(--kpl-on-accent, #000)',
    fontWeight: 800,
    padding: '14px 26px',
    borderRadius: 980,
    border: 'none',
    fontSize: '1rem',
    cursor: sending ? 'wait' : 'pointer',
    opacity: sending ? 0.6 : 1,
  }
  const field: CSSProperties = {
    width: '100%',
    background: 'var(--kpl-card, #0c0c0e)',
    color: 'var(--kpl-text, #f5f5f7)',
    border: '1px solid var(--kpl-line, #2a2a2d)',
    borderRadius: 12,
    padding: '12px 14px',
    fontSize: '0.95rem',
    fontFamily: 'inherit',
  }
  const label: CSSProperties = { display: 'block', color: muted, fontSize: '0.85rem', margin: '0 0 6px' }

  return (
    <>
      {/* ── Passo 1: o prompt ── */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', margin: '0 0 12px' }}>
        <button type="button" onClick={copyPrompt} style={button}>
          {copied ? 'Copied ✓' : 'Copy prompt'}
        </button>
        <span style={{ color: muted, fontSize: '0.9rem' }}>
          {copied ? 'Now paste it into your AI and answer its one question.' : 'Then paste it into ChatGPT, Claude or Gemini.'}
        </span>
      </div>
      <details style={{ margin: '0 0 12px' }}>{/* KINEO-PAGINAS-IA-CLARAS-2110 — o prompt técnico fica recolhido; o botão acima copia sem abrir. A caixa de colar não mostra mais os rótulos técnicos. */}
      <summary style={{ cursor: 'pointer', color: muted, fontSize: '0.9rem', fontWeight: 700, margin: '0 0 10px' }}>Show the prompt</summary>
      <pre
        id="chatgpt-paste-prompt"
        style={{
          ...cardStyle,
          padding: '18px 20px',
          margin: '0 0 12px',
          whiteSpace: 'pre-wrap',
          overflowX: 'auto',
          fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
          fontSize: '0.86rem',
          lineHeight: 1.6,
          color: 'var(--kpl-body, #d2d2d7)',
        }}
      >
        {prompt}
      </pre>
      </details>

      {/* ── Passo 2: a caixa ── */}
      <form id="chatgpt-paste-form" method="post" encType="multipart/form-data" action="/create/film" onSubmit={submit} style={{ ...cardStyle, padding: '18px 20px', marginTop: 34 }}>
        <label htmlFor="chatgpt-paste-script" style={label}>
          Paste the script your AI wrote
        </label>
        <textarea
          id="chatgpt-paste-script"
          name="script" autoComplete="off"
          value={script}
          disabled={sending}
          onChange={(e) => setScript(e.target.value)}
          rows={6}
          required
          placeholder="Paste the narration your AI wrote here."
          style={{ ...field, fontSize: '1rem', resize: 'vertical', lineHeight: 1.55, scrollMarginTop: 120 }}
        />
        <p style={{ color: muted, fontSize: '0.82rem', margin: '6px 0 14px' }}>
          {words} {words === 1 ? 'word' : 'words'} · {chars.toLocaleString('en-US')} / {scriptMaxChars.toLocaleString('en-US')} characters
        </p>

        {(words > maxWords || chars > scriptMaxChars || readPastedDirectives(script, durations).unsupported.some(d => d.kind === 'duration')) && (
          <p role="status" style={{ lineHeight: 1.5 }}>
            Your full text is still in the box. {longScriptGuidance}
          </p>
        )}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, margin: '0 0 16px' }}>
          <div>
            <label htmlFor="chatgpt-paste-duration" style={label}>
              Video length
            </label>
            <select
              id="chatgpt-paste-duration"
              name="durationSec"
              value={duration}
              disabled={sending}
              onChange={(e) => setDuration(Number(e.target.value))}
              style={field}
            >
              {durations.map((d) => (
                <option key={d} value={d}>
                  {d} seconds
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="chatgpt-paste-assistant" style={label}>
              Which AI wrote it? <span style={{ color: muted }}>(optional)</span>
            </label>
            <select
              id="chatgpt-paste-assistant"
              name="assistant"
              value={assistant}
              disabled={sending}
              onChange={(e) => setAssistant(e.target.value)}
              style={field}
            >
              <option value="">Prefer not to say</option>
              {assistants.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {trial && (
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10, padding: '12px 14px', marginBottom: 16, background: 'var(--kpl-bg)', border: '1px solid var(--kpl-line)', borderRadius: 12 }}>
            <span role="status" style={{ flex: '1 1 220px', fontSize: '0.9rem', lineHeight: 1.5 }}>
              <strong>{duration} s · {duration === trial ? 'Short script' : 'Paid length'}</strong><br />
              Eligible new accounts can try a {trial} s film free with a watermark. Otherwise, making a film requires payment.
            </span>
            {duration !== trial && (
              <button type="button" disabled={sending} onClick={() => setDuration(trial)}
                style={{ ...button, padding: '10px 14px', minHeight: 44, background: 'transparent', color: 'var(--kpl-text)', border: '1px solid var(--kpl-line2, currentColor)' }}>
                Choose {trial} s
              </button>
            )}
          </div>
        )}
        {error && (
          <p role="alert" style={{ color: 'var(--kpl-warn, #ffb340)', fontSize: '0.95rem', lineHeight: 1.55, margin: '0 0 14px' }}>
            {error}
          </p>
        )}

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
          <button type="submit" disabled={sending} style={button}>
            {sending ? 'Preparing your Studio…' : 'Review in Studio →'}
          </button>
          <span style={{ color: accent, fontSize: '0.85rem', fontWeight: 700 }}>
            Nothing renders until you press Generate in the Studio.
          </span>
        </div>
      </form>
    </>
  )
}
