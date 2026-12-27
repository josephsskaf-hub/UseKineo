import { STANDARD_FILM_NAME, STANDARD_FILM_ROUTE } from '@/lib/seo/citacoesRotina1711'
import { standardFilmFaq0212 } from '@/lib/seo/standardFilmFaq0212'
import { BUYER_2011 } from '@/lib/seo/buyerAnswers2011'
import type { Engine } from '@/lib/growth/enginePageCatalog'
import { STARTER_MONTH } from '@/lib/marketingPrice'
import { creditsPerReferenceVideo, TRIAL_CREDITS_SHOWN } from '@/lib/credits/vitrine2701' // KINEO-CREDITO-VITRINE-2612

import { FREE_FILM_ENGINE_NAME } from '@/lib/freeFilmEngine'
import { TRIAL_FREE_FILM_SECONDS, GRANT_COUNTRY_CLAUSE } from '@/lib/freeTierOffer'
const standard15 = standardFilmFaq0212()
const cost = creditsPerReferenceVideo('cinematic_ai')
export const H3_TURBO_PAGE_UPDATED = '2026-12-27'

/** Current standard-film copy. The legacy URL and Studio engine key stay seedance. */
export const H3_TURBO_PAGE: Engine = {
  param: 'seedance',
  qualityMode: 'cinematic_ai',
  name: STANDARD_FILM_NAME,
  model: STANDARD_FILM_ROUTE,
  creditCost: cost,
  tier: 'Starter',
  h1: `${STANDARD_FILM_NAME} for narrated vertical films`,
  intro: `Turn an idea or script into a vertical MP4 with scenes, narration, captions and music. ${standard15 ?? STANDARD_FILM_ROUTE} A 60-second film costs ${cost} credits. Paid plans start at ${STARTER_MONTH}. New accounts${GRANT_COUNTRY_CLAUSE} receive ${TRIAL_CREDITS_SHOWN} trial credits for a watermarked ${TRIAL_FREE_FILM_SECONDS}-second film with ${FREE_FILM_ENGINE_NAME}.`,
  metaDescription: `Make a narrated vertical film with ${STANDARD_FILM_NAME} in Kineo. A 60-second film uses ${cost} credits including scenes, captions and music.`,
  bestFor: 'Narrated stories, explainers and faceless Shorts made from an idea or a finished script.',
  tradeoff: 'Scene quality and character identity can vary. Review the finished film before posting.',
  faq: [
    { q: BUYER_2011.h3.q, a: BUYER_2011.h3.answer },
    { q: 'Why does this page still have Seedance in its address?', a: 'Older links lead here so you can still find the Standard film workflow. Existing films keep the name of the engine that rendered them.' },
    { q: 'Which model renders the scenes?', a: standard15 ?? STANDARD_FILM_ROUTE },
    { q: 'Can I still choose H3 Turbo or H3 Max?', a: `Those engines are no longer offered for new Standard films. Kineo uses ${STANDARD_FILM_ROUTE}.` },
    { q: 'What does a finished film include?', a: 'A vertical 9:16 MP4 with generated scenes, AI narration, captions and music. You can start with an idea or supply the narration script.' },
    { q: 'What does a 60-second film cost?', a: `${cost} credits for the standard narrated workflow. A paid plan starts at ${STARTER_MONTH}. The duration table shows credit use for other lengths. Extra creations share the same balance.` },
    { q: 'What are the limits before I buy?', a: 'Generated faces, hands, text and continuity can need another attempt. This workflow uses narration over scenes. It does not guarantee lip-synced dialogue, exact product reproduction, a fixed completion time or audience results. Trial eligibility and watermark terms appear in Studio and on the plans page.' },
  ],
}
