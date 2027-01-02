import { buildAffiliatePostShareLink } from '@/lib/affiliateDestinations'

const PIE_URL = 'https://cqqukkvjjrguayiyjvhh.supabase.co/storage/v1/object/public/user-footage/e92d81bf-0068-46c3-8de7-1f67e2006756/clip-1798866309521.mp4'
const SNOW_URL = 'https://cqqukkvjjrguayiyjvhh.supabase.co/storage/v1/object/public/user-footage/e92d81bf-0068-46c3-8de7-1f67e2006756/clip-1798866316523.mp4'
// Sem URL, a lanterna fica fora do kit.
const LIGHT_URL = ''

export const affiliateKitFilms = [
  {
    id: 'bears-pie', title: 'Three Bears and One Missing Tablecloth',
    caption: 'Three bears ate everything. Even the tablecloth. Then the oven beeped. 🥧\n\nWould you still have room for pie?',
    url: PIE_URL, poster: 'https://cqqukkvjjrguayiyjvhh.supabase.co/storage/v1/object/public/user-footage/e92d81bf-0068-46c3-8de7-1f67e2006756/clip-1798866314566.jpg',
  },
  {
    id: 'bears-snow', title: 'He Only Threw a Tiny One',
    caption: 'How much trouble can one tiny snowball cause?',
    url: SNOW_URL, poster: 'https://cqqukkvjjrguayiyjvhh.supabase.co/storage/v1/object/public/user-footage/e92d81bf-0068-46c3-8de7-1f67e2006756/clip-1798866320948.jpg',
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
