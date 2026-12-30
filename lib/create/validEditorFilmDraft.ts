import type { GuestFilmDraft } from './publicEditor'
import { analyzePromptMaxChars } from '@/lib/analyzeLimits'
import { NARRATION_LANGUAGES } from '@/lib/narrationCatalog'
import { duracoesDoMotor, MOTOR_PADRAO } from './duracoesDaCaixa'

export const legacyDurations = [15, 35, 60, 90]
export const aspects = ['9:16', '16:9', '1:1', '4:5']
export const languageAllowed = (value: unknown) => value === 'auto' || NARRATION_LANGUAGES.some(item => item.code === value)

function aceitaDuracao(engine: string, duration: number) {
  return legacyDurations.includes(duration) ||
    ((duration === 30 || duration === 45) && duracoesDoMotor(engine, engine === 'hollywood').includes(duration))
}

/** Os três episódios abrem com os ajustes do filme. Se o editor não aceita a duração nesse motor, abrem no Standard, sem encurtar. */
export function ajustarEpisodio<T extends Pick<GuestFilmDraft, 'origem' | 'dialogue' | 'engine' | 'duration'>>(draft: T): T {
  if (!draft?.origem?.episodioDe || draft.dialogue !== null || typeof draft.engine !== 'string' ||
      !Number.isFinite(draft.duration) || draft.duration <= 0 || aceitaDuracao(draft.engine, draft.duration)) return draft
  const opcoes = duracoesDoMotor(MOTOR_PADRAO)
  const duration = opcoes.find(d => d >= draft.duration) ?? opcoes[opcoes.length - 1]
  return { ...draft, engine: MOTOR_PADRAO, duration }
}

export function validEditorFilmDraft(draft: GuestFilmDraft | null): draft is GuestFilmDraft {
  const settingsValid = (s: GuestFilmDraft | NonNullable<GuestFilmDraft['dialogue']>) =>
    s && typeof s.engine === 'string' && aceitaDuracao(s.engine, s.duration) && languageAllowed(s.language) && aspects.includes(s.aspect)
  return Boolean(draft && settingsValid(ajustarEpisodio(draft)) && typeof draft.engine === 'string' && typeof draft.verbatim === 'boolean' &&
    typeof draft.text === 'string' && draft.text.length <= analyzePromptMaxChars(draft.verbatim ? 'verbatim' : 'ai') &&
    // O editor também reabre ajustes incompatíveis. A autorização para falar é conferida no pedido.
    (draft.dialogue === null || settingsValid(draft.dialogue)))
}

