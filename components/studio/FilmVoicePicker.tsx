'use client'

import { useUiCopy } from '@/components/InterfaceLanguage'
import { useEffect, useId } from 'react'
import { trackEvent } from '@/lib/analytics'
import type { FilmVoiceMode } from '@/lib/cinematic/filmVoice2511'

const OPTIONS = [
  { mode: 'narrator', label: 'Narrator' },
  { mode: 'characters', label: 'Characters talk' },
] as const

const CSS = `
.film-voice-picker{display:grid;gap:6px;margin-block:8px;min-width:0;color:var(--rc-text,var(--txt,var(--text)))}
.film-voice-label{font-size:13px;font-weight:700;line-height:1.3}
.film-voice-options{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
.film-voice-options button{min-height:44px;padding:4px 8px;border:1px solid var(--rc-line,var(--line,var(--border)));border-radius:10px;background:transparent;color:inherit;font:inherit;font-size:13px;font-weight:700;cursor:pointer}
.film-voice-options button[aria-pressed=true]{border-color:currentColor;background:#2997ff;color:#091321}
.film-voice-options button:hover:not(:disabled){border-color:currentColor}
.film-voice-options button:focus-visible{outline:2px solid currentColor;outline-offset:2px}
.film-voice-options button:disabled{cursor:default}
.film-voice-options button:disabled[aria-pressed=false]{opacity:.58}
.film-voice-picker p{margin:0;font-size:13px;line-height:1.4;color:var(--rc-body,var(--muted,var(--text2,currentColor)))}
`

export default function FilmVoicePicker({ value = 'narrator', onSelect, disabled, available = false, adjustOnSelect = false, notice, undo, drawn = false }: {
  value?: FilmVoiceMode
  available?: boolean
  onSelect?: (mode: FilmVoiceMode) => void
  disabled?: boolean
  adjustOnSelect?: boolean
  notice?: string
  undo?: () => void
  /** KINEO-BICHO-FALA-2412 — o filme é desenho e a conta tem a chave: um personagem por filme. */
  drawn?: boolean
}) {
  const t = useUiCopy()
  const label = useId()
  const hint = useId()
  // KINEO-DIALOGO-VIRA-FALA-2412 — quantas pessoas veem a escolha e quantas escolhem fala. Só o seletor que se pode clicar conta.
  const escolhe = !!onSelect
  useEffect(() => { if (escolhe) void trackEvent('film_voice_shown', { voice_mode: value, available }) }, [escolhe]) // eslint-disable-line react-hooks/exhaustive-deps
  const escolher = (mode: FilmVoiceMode) => { void trackEvent('film_voice_selected', { voice_mode: mode, was: value, available }); onSelect?.(mode) }
  return <div className="film-voice-picker" role="group" aria-labelledby={label} aria-describedby={hint}>
    <style>{CSS}</style>
    <span className="film-voice-label" id={label}>{t('Voice')}</span>
    <div className="film-voice-options">
      {OPTIONS.map(option => <button key={option.mode} type="button" aria-pressed={value === option.mode} disabled={disabled || !onSelect || (!adjustOnSelect && !available && option.mode === 'characters')} onClick={() => escolher(option.mode)}>{t(option.label)}</button>)}
    </div>
    {/* KINEO-ATIVACAO-1O-FILME-0112 [dono 01/12: "sem jargão de contagem de palavras"] — na caixa nova, a linha só fala quando há algo a dizer:
        o aviso da troca, ou o limite curto do "Characters talk". A linha do filme grátis mora na caixa (CaixaNovaDoFilme). */}
    {adjustOnSelect ? ((notice || undo || value === 'characters') ? <p key={(notice || '') + Boolean(undo)} id={hint} role="status">{notice || (drawn ? 'Characters talk: 15 s, English, one or two grown-up characters.' : 'Characters talk: 15 s, English, up to two people.')}{undo && <> <button type="button" onClick={undo} style={{ minHeight: 44, paddingInline: 8, font: 'inherit', textDecoration: 'underline' }}>Undo</button></>}</p> : null)
      : <p id={hint}>{value === 'characters' && !available ? t('To continue, choose Narrator or set up a supported 15-second vertical film in English.') : available && drawn ? 'For a 15-second cartoon in English, one or two grown-up characters can speak. They can be animals, creatures, objects or adults. Other films use narration.' : available || value === 'characters' ? 'For a 15-second photorealistic film in English, write 29–45 spoken words for up to two adults. No photo needed. Other films use narration.' : 'This film uses narration. Character dialogue is available for 15-second photorealistic films in English.'}</p>}
  </div>
}
