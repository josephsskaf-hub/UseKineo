export const ORGANIC_FILM_BOX_VARIANT = 'organic_film_top_0212'
export const ORGANIC_FILM_BOX_EXPOSURE = 'organic_film_box_0212_exposed'

export const ORGANIC_FILM_BOX_PAGES = {
  '/how-much-do-youtube-shorts-pay': { enabled: true, campaign: 'conv3012_how-much-do-youtube-shorts-pay' },
  '/how-much-do-instagram-reels-pay': { enabled: true, campaign: 'conv3012_how-much-do-instagram-reels-pay' },
  '/how-much-does-tiktok-pay': { enabled: true, campaign: 'starter_tiktok_pay' },
  '/youtube-shorts-title-generator': { enabled: true, campaign: 'starter_youtube_title_generator' },
} as const

export type OrganicFilmBoxPage = keyof typeof ORGANIC_FILM_BOX_PAGES
