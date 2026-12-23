import { INDIVIDUAL_PLAN_NAMES, TIER_CREDITS } from '@/lib/checkoutPricing'
import { creditCostForDuration } from '@/lib/credits/engineCost'

// TELA-PRONTA-2212: the ready card leads with the episode already written for THIS film.
export const TELA_PRONTA_2212_LIVE = true
export const NEXT_EPISODE_LAYOUT = 'next_episode_2212'
export const CLEAN_COPY_LAYOUT = 'clean_copy'
export type ReadyLayout = typeof NEXT_EPISODE_LAYOUT | typeof CLEAN_COPY_LAYOUT

/** /api/next-episode writes 150 to 165 words: a 60-second narration. */
export const NEXT_EPISODE_SECONDS = 60
// Titles the client or the server fill in when the writer returned none.
const PLACEHOLDER_TITLES = new Set(['next chapter', 'episode 2'])

type Episode = { title: string; script: string; parentId?: string | null }

/** The real title, or null: no episode, another film's episode, or a filler title. */
export function readyEpisodeTitle(film: string | null, episode: Episode | null, live: boolean = TELA_PRONTA_2212_LIVE) {
  if (!live || !film || !episode || episode.parentId !== film || !episode.script.trim()) return null
  const title = episode.title.trim()
  return title && !PLACEHOLDER_TITLES.has(title.toLowerCase()) ? title : null
}

const copy = {
  en: {
    kicker: 'Your next episode is written',
    covers: 'At {seconds} seconds in Standard, it uses {cost} of the {credits} monthly credits in {plan}.',
    included: 'Also included: this film without the watermark.',
  },
  de: {
    kicker: 'Deine nächste Folge ist geschrieben',
    covers: 'Mit {seconds} Sekunden in Standard braucht sie {cost} der {credits} monatlichen Credits von {plan}.',
    included: 'Auch enthalten: dieser Film ohne Wasserzeichen.',
  },
  fr: {
    kicker: 'Votre prochain épisode est écrit',
    covers: 'En {seconds} secondes avec Standard, il utilise {cost} des {credits} crédits mensuels de {plan}.',
    included: 'Également inclus : ce film sans filigrane.',
  },
  es: {
    kicker: 'Tu próximo episodio ya está escrito',
    covers: 'Con {seconds} segundos en Standard, usa {cost} de los {credits} créditos mensuales de {plan}.',
    included: 'También incluye esta película sin marca de agua.',
  },
  pt: {
    kicker: 'Seu próximo episódio já está escrito',
    covers: 'Com {seconds} segundos no Standard, ele usa {cost} dos {credits} créditos mensais do {plan}.',
    included: 'Também inclui este filme sem marca d’água.',
  },
}

/** Null when the plan's monthly credits cannot pay for this episode: never promise it then. */
export function readyEpisodeCopy(language: string, title: string | null,
  cost: number = creditCostForDuration('cinematic_ai', true, NEXT_EPISODE_SECONDS), credits: number = TIER_CREDITS.starter) {
  if (!title || !(cost > 0) || cost > credits) return null
  const t = Object.hasOwn(copy, language) ? copy[language as keyof typeof copy] : copy.en
  return {
    title, kicker: t.kicker, included: t.included,
    covers: t.covers.replace('{seconds}', String(NEXT_EPISODE_SECONDS)).replace('{cost}', String(cost))
      .replace('{credits}', String(credits)).replace('{plan}', INDIVIDUAL_PLAN_NAMES.starter),
  }
}
export type ReadyEpisodeCopy = NonNullable<ReturnType<typeof readyEpisodeCopy>>
