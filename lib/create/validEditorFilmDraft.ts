import type { GuestFilmDraft } from './publicEditor'
import { analyzePromptMaxChars } from '@/lib/analyzeLimits'
import { NARRATION_LANGUAGES } from '@/lib/narrationCatalog'
import { duracoesDoMotor } from './duracoesDaCaixa'

export const legacyDurations = [15, 35, 60, 90]
export const aspects = ['9:16', '16:9', '1:1', '4:5']
export const languageAllowed = (value: unknown) => value === 'auto' || NARRATION_LANGUAGES.some(item => item.code === value)

export function validEditorFilmDraft(draft: GuestFilmDraft | null): draft is GuestFilmDraft {
  const settingsValid = (s: GuestFilmDraft | NonNullable<GuestFilmDraft['dialogue']>) =>
    s && typeof s.engine === 'string' && (legacyDurations.includes(s.duration) || ((s.duration === 30 || s.duration === 45) && duracoesDoMotor(s.engine, s.engine === 'hollywood').includes(s.duration))) && languageAllowed(s.language) && aspects.includes(s.aspect)
  return Boolean(draft && settingsValid(draft) && typeof draft.engine === 'string' && typeof draft.verbatim === 'boolean' &&
    typeof draft.text === 'string' && draft.text.length <= analyzePromptMaxChars(draft.verbatim ? 'verbatim' : 'ai') &&
    // O editor também reabre ajustes incompatíveis. A autorização para falar é conferida no pedido.
    (draft.dialogue === null || settingsValid(draft.dialogue)))
}

