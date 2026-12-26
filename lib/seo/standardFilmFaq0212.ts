import { standardFilm15Offer } from '@/lib/cinematic/standardFilmOffer0212'
import { creditCostForDuration } from '@/lib/credits/vitrine2701' // KINEO-CREDITO-VITRINE-2612
import { engineLabelFor } from '@/lib/engineLabel'

/** Engine answer for the paid standard workflow. The free trial and manually selected engines have separate offers. */
export function standardFilmFaq0212(language: 'en' | 'fr' | 'de' = 'en'): string | null {
  const offer = standardFilm15Offer(15, '9:16', undefined, language)
  if (!offer) return null
  const standard = engineLabelFor(null, 'h3_max_turbo')
  switch (language) {
    case 'fr': return `Pour un film standard payant de 15 s en 9:16 sans photo de star, Kineo essaie ${offer}. En 16:9 à 15 s ou à 60 s, le moteur standard reste ${standard}.`
    case 'de': return `Für einen kostenpflichtigen Standardfilm mit 15 s in 9:16 ohne Starfoto gilt: ${offer}. Bei 15 s in 16:9 oder bei 60 s bleibt ${standard} das Standardmodell.`
    default: return `For a paid 15-second vertical (9:16) standard film without a star photo, Kineo tries ${offer}. At 15 seconds in landscape (16:9) or at 60 seconds, the standard engine remains ${standard}.`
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
