import { standardFilm15Offer } from '@/lib/cinematic/standardFilmOffer0212'
import { creditCostForDuration } from '@/lib/credits/vitrine2701' // KINEO-CREDITO-VITRINE-2612
import { SHORT_FILM_NAME, STANDARD_FILM_NAME, STANDARD_FILM_ROUTE } from '@/lib/seo/citacoesRotina1711'

/** Engine answer for the paid standard workflow. The free trial and manually selected engines have separate offers. */
export function standardFilmFaq0212(language: 'en' | 'fr' | 'de' = 'en'): string | null {
  switch (language) {
    case 'fr': if (SHORT_FILM_NAME !== STANDARD_FILM_NAME) return `Films Standard de 15 s admissibles — ${SHORT_FILM_NAME}, puis ${STANDARD_FILM_NAME} en secours.`
      return `Pour les nouveaux films Standard, Kineo utilise d’abord ${STANDARD_FILM_NAME}, avec Kling 4.0 en solution de secours.`
    case 'de': if (SHORT_FILM_NAME !== STANDARD_FILM_NAME) return `Passende Standardfilme mit 15 Sekunden verwenden zuerst ${SHORT_FILM_NAME}, bei Bedarf ${STANDARD_FILM_NAME}.`
      return `Neue Standardfilme verwenden zuerst ${STANDARD_FILM_NAME}. Bei Bedarf übernimmt Kling 4.0.`
    default: return `New Standard films use ${STANDARD_FILM_ROUTE}.`
  }
}

/** Current paid Standard price and engine order for editorial surfaces. */
export function standardFilm15PricingSentence0212(language: 'en' | 'pt' = 'en'): string | null {
  const offer = standardFilm15Offer(15, '9:16', undefined, language)
  if (!offer) return null
  const credits = creditCostForDuration('cinematic_ai', true, 15)
  return language === 'pt'
    ? `Um filme padrão pago de 15 s em 9:16 sem foto de estrela custa ${credits} créditos. A Kineo tenta ${offer}.`
    : `A paid 15-second vertical (9:16) Standard film without a star photo costs ${credits} credits. Kineo tries ${offer}.`
}
