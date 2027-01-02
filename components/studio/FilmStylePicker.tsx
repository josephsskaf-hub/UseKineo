'use client'

import { useUiCopy } from '@/components/InterfaceLanguage'
import { decidirRomanceAdulto } from '@/lib/cinematic/romanceGuard'
import type { FilmLook } from '@/lib/cinematic/filmLook2511'
import { filmStyleNotice } from '@/lib/create/filmStyleNotice'

const OPTIONS: readonly { look: FilmLook; label: string }[] = [
  { look: 'photoreal', label: 'Realistic' },
  { look: 'animated3d', label: 'Cartoon' },
  { look: 'anime', label: 'Anime' },
]

const CSS = `
.film-style-picker{display:grid;gap:6px;min-width:0;margin-block:4px;color:var(--rc-text,var(--text))}
.film-style-picker-label{font-size:13px;font-weight:700;line-height:1.3}
.film-style-picker-options{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
.film-style-picker button{min-height:44px;padding:4px;border:1px solid var(--rc-line,var(--border));border-radius:10px;background:transparent;color:inherit;font:inherit;font-size:13px;font-weight:700;cursor:pointer}
.film-style-picker p{margin:0;color:var(--rc-body,var(--text2));font-size:13px;font-weight:600;line-height:1.4}
.film-style-picker button:hover{border-color:currentColor}
.film-style-picker button:focus-visible{outline:2px solid var(--rc-text,var(--text));outline-offset:2px}
.film-style-picker button[aria-pressed=true]{border-color:var(--rc-text,var(--text));background:var(--rc-text,var(--text));color:var(--rc-card,var(--card))}
`

/** ESTILO-MOSTRADO-2712 — look marca o cartão. O aviso explica quando a técnica pedida volta ao realismo. */
export default function FilmStylePicker({ look, asks = look, text, onSelect, estiloCasal0101 }: { estiloCasal0101?: boolean; look?: FilmLook; asks?: FilmLook; text: string; onSelect: (look: FilmLook) => void }) {
  const t = useUiCopy()
  const romance = !(estiloCasal0101 && asks === 'animated3d') && asks && asks !== 'photoreal' && decidirRomanceAdulto(text).ativo
  const notice = romance ? null : filmStyleNotice(asks, text)
  return <div className="film-style-picker" role="group" aria-label={t('Film style')}>
    <style>{CSS}</style>
    <span className="film-style-picker-label" aria-hidden="true">{t('Film style')}</span>
    <div className="film-style-picker-options">
      {OPTIONS.map(option => (
        <button key={option.look} type="button" aria-pressed={look === option.look} onClick={() => onSelect(option.look)}>
          {t(option.label)}
        </button>
      ))}
    </div>
    {romance && <p role="status">Romance films use Realistic.</p>}
    {notice && <p role="status" style={{ borderInlineStart: '2px solid var(--rc-accent, #e69a39)', paddingInlineStart: 9 }}>
      {notice === 'flat' ? t('Your text mentions 2D. Cartoon uses 3D. Choose Anime for a hand-drawn look.') : t('Your text asks for live action. Choose Realistic to match it.')}
    </p>}
  </div>
}
