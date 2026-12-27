import { INDIVIDUAL_PLAN_NAMES } from '@/lib/checkoutPricing'
import { creditCostForDuration } from '@/lib/credits/engineCost'
import { creditosDoPlano, type RegraDoCredito } from '@/lib/credits/regraDoCredito2701' // KINEO-CREDITO-POR-SEGUNDO-2612

// TELA-PRONTA-2212: the ready card leads with the episode already written for THIS film.
export const TELA_PRONTA_2212_LIVE = true
export const NEXT_EPISODE_LAYOUT = 'next_episode_2212'
export const CLEAN_COPY_LAYOUT = 'clean_copy'
/**
 * What the ready card sells first: the full version of the film. 'same_film' goes back to the card of 15/12.
 */
export const READY_CARD_2312: 'full_version' | 'same_film' = 'full_version'
export type ReadyLayout = typeof NEXT_EPISODE_LAYOUT | typeof CLEAN_COPY_LAYOUT

/** /api/next-episode writes 150 to 165 words: a 60-second narration. */
export const NEXT_EPISODE_SECONDS = 60
/** The length the person has just received for free. */
export const SHORT_FILM_SECONDS = 15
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
    covers: '{plan}’s {credits} monthly credits cover it at {seconds} seconds, or {shorts} films of {shortSeconds} seconds, in Standard.',
    included: 'Also included: this film without the watermark.',
  },
  de: {
    kicker: 'Deine nächste Folge ist geschrieben',
    covers: 'Die {credits} monatlichen Credits von {plan} reichen in Standard für sie mit {seconds} Sekunden oder für {shorts} Filme mit {shortSeconds} Sekunden.',
    included: 'Auch enthalten: dieser Film ohne Wasserzeichen.',
  },
  fr: {
    kicker: 'Votre prochain épisode est écrit',
    covers: 'Les {credits} crédits mensuels de {plan} couvrent cet épisode en {seconds} secondes, ou {shorts} films de {shortSeconds} secondes, avec Standard.',
    included: 'Également inclus : ce film sans filigrane.',
  },
  es: {
    kicker: 'Tu próximo episodio ya está escrito',
    covers: 'Los {credits} créditos mensuales de {plan} alcanzan para este episodio de {seconds} segundos o para {shorts} películas de {shortSeconds} segundos, en Standard.',
    included: 'También incluye esta película sin marca de agua.',
  },
  it: {
    kicker: 'Il tuo prossimo episodio è scritto',
    covers: 'I {credits} crediti mensili di {plan} bastano per questo episodio da {seconds} secondi o per {shorts} film da {shortSeconds} secondi, in Standard.',
    included: 'Incluso anche: questo film senza filigrana.',
  },
  ru: {
    kicker: 'Ваша следующая серия уже написана',
    covers: 'Кредитов плана {plan} на месяц ({credits}) хватит в Standard на неё длиной {seconds} с или на {shorts} коротких видео по {shortSeconds} с.',
    included: 'Также входит: этот фильм без водяного знака.',
  },
  he: {
    kicker: 'הפרק הבא שלכם כבר כתוב',
    covers: 'הקרדיטים החודשיים של {plan} ({credits}) מספיקים לפרק הזה באורך {seconds} שניות, או ל-{shorts} סרטים של {shortSeconds} שניות, ב-Standard.',
    included: 'כלול גם: הסרט הזה בלי סימן מים.',
  },
  nl: {
    kicker: 'Je volgende aflevering is geschreven',
    covers: 'De {credits} maandelijkse credits van {plan} zijn genoeg voor deze aflevering van {seconds} seconden, of voor {shorts} films van {shortSeconds} seconden, in Standard.',
    included: 'Ook inbegrepen: deze film zonder watermerk.',
  },
  pl: {
    kicker: 'Twój następny odcinek jest już napisany',
    covers: 'Miesięczne kredyty planu {plan} ({credits}) wystarczą w Standard na ten odcinek o długości {seconds} s albo na krótkie filmy po {shortSeconds} s: {shorts}.',
    included: 'W cenie także: ten film bez znaku wodnego.',
  },
  pt: {
    kicker: 'Seu próximo episódio já está escrito',
    covers: 'Os {credits} créditos mensais do {plan} pagam este episódio com {seconds} segundos ou {shorts} filmes de {shortSeconds} segundos, no Standard.',
    included: 'Também inclui este filme sem marca d’água.',
  },
}

/** Null when the plan's monthly credits cannot pay for this episode: never promise it then. */
export function readyEpisodeCopy(language: string, title: string | null, custo?: number, creditos?: number, custoCurto?: number, regra: RegraDoCredito = 'filme') {
  const cost = custo ?? creditCostForDuration('cinematic_ai', true, NEXT_EPISODE_SECONDS, regra), credits = creditos ?? creditosDoPlano('starter', regra)
  const shortCost = custoCurto ?? creditCostForDuration('cinematic_ai', true, SHORT_FILM_SECONDS, regra)
  const shorts = shortCost > 0 ? Math.floor(credits / shortCost) : 0
  if (!title || !(cost > 0) || cost > credits || shorts < 2) return null
  const base = language.toLowerCase().split('-')[0]
  const t = Object.hasOwn(copy, base) ? copy[base as keyof typeof copy] : copy.en
  return {
    title, kicker: t.kicker, included: t.included,
    covers: t.covers.replace('{seconds}', String(NEXT_EPISODE_SECONDS)).replace('{shorts}', String(shorts))
      .replace('{shortSeconds}', String(SHORT_FILM_SECONDS))
      .replace('{credits}', String(credits)).replace('{plan}', INDIVIDUAL_PLAN_NAMES.starter),
  }
}
export type ReadyEpisodeCopy = NonNullable<ReturnType<typeof readyEpisodeCopy>>
