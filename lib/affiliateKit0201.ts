import { buildAffiliatePostShareLink } from '@/lib/affiliateDestinations'

// Cole aqui as URLs públicas dos MP4 liberados para republicação (mesma origem ou com CORS).
const PIE_URL = ''
const SNOW_URL = ''
const LIGHT_URL = ''

export const affiliateKitFilms = [
  {
    id: 'bears-pie', title: 'Three Bears and One Missing Tablecloth',
    caption: 'Three bears ate everything. Even the tablecloth. Then the oven beeped. 🥧\n\nWould you still have room for pie?',
    url: PIE_URL, poster: '',
  },
  {
    id: 'bears-snow', title: 'He Only Threw a Tiny One',
    caption: 'How much trouble can one tiny snowball cause?',
    url: SNOW_URL, poster: '',
  },
  {
    id: 'bear-light', title: 'The Bear and the Lantern',
    caption: 'Could one little light lead him home?',
    url: LIGHT_URL, poster: '',
  },
]

export const availableKitFilms = affiliateKitFilms.filter(film => film.url.trim())

export function kitCaption(film: typeof affiliateKitFilms[number], baseLink: string) {
  const link = buildAffiliatePostShareLink(baseLink, 'video', film.id)
  if (!link) return ''
  return `Ad — I may earn a commission if you subscribe through my link.

${film.caption}

An original AI cartoon by Kineo. Turn your own idea into a short film here: ${link}`
}
