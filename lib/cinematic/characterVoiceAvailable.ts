import { deriveStyleAnchor } from './sceneStyle'
import type { FilmLook } from './filmLook2511'
import { filmVoiceEnabled } from './filmVoice2511'

import { previewStyle, type PreviewStyle } from './previewStyle'
export { previewStyle, previewStyleCue, isPreviewStyleCue, type PreviewStyle } from './previewStyle'

export function previewStyleFromIdea(idea: string): PreviewStyle | undefined {
  return filmVoiceEnabled() ? previewStyle(deriveStyleAnchor(idea).look) : undefined
}

/** The editor may use auto language. The route checks the resolved language. */
export function characterVoiceAvailable(seconds: number, language: string, text: string, look?: FilmLook, cartoon = false, styleSuffix = '', cartoonTalk = false): boolean {
  return seconds === 15 && !cartoon && (language === 'en' || language === 'auto')
    && (deriveStyleAnchor(text, styleSuffix, look).look === 'photoreal' || (cartoonTalk && drawnFilm2412(text, look, styleSuffix)))
}
/** KINEO-BICHO-FALA-2412 — o filme sai em desenho (3D, anime ou ilustração)? `cartoonTalk` é a chave da conta, e só o servidor a dá. */
export function drawnFilm2412(text: string, look?: FilmLook, styleSuffix = ''): boolean {
  const drawn = deriveStyleAnchor(text, styleSuffix, look).look
  return drawn === 'animated3d' || drawn === 'anime' || drawn === 'illustration'
}
