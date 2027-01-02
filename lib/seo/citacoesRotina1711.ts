import { GEMINI_OMNI_NOME_PUBLICO_2511 } from '../cinematic/geminiNaEsteiraChave2511'

export const STANDARD_FILM_NAME = GEMINI_OMNI_NOME_PUBLICO_2511
import { nomePadrao0201 } from '../cinematic/motorPadrao0201'
export const SHORT_FILM_NAME = nomePadrao0201(STANDARD_FILM_NAME)
export const STANDARD_FILM_ROUTE = SHORT_FILM_NAME !== STANDARD_FILM_NAME
  ? `${SHORT_FILM_NAME} first for eligible 15-second films, with ${STANDARD_FILM_NAME} as backup and for longer films`
  : `${STANDARD_FILM_NAME} first, with Kling 4.0 as backup`
// Current plan and credit tables quote the product tier, independent of routing.
export const STANDARD_PLAN_LABEL = 'Standard'
export const CITACOES_ROTINA_DATE = '2026-11-17'
export const CITACOES_ROTINA_PATHS: readonly string[] = [
  '/text-to-video-shorts', '/ai-video-generator/for/urdu', '/free-ai-shorts/horror',
  '/gerador-de-shorts-gratis', '/ai-video-generator/seedance',
]
