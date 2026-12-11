import { TRIAL_FREE_FILM_SECONDS } from '@/lib/freeTierOffer'

export const POST_FILM_PLANS_1012 = false

type Evidence = {
  freeAccount: boolean
  supportedCountry: boolean
  deliveredCount: number | null
  deliveredSeconds: number | null
  playable: boolean
}

export function showPostFilmPlans(evidence: Evidence, enabled = POST_FILM_PLANS_1012) {
  return enabled && evidence.freeAccount && evidence.supportedCountry && evidence.playable &&
    evidence.deliveredCount === 1 && evidence.deliveredSeconds === TRIAL_FREE_FILM_SECONDS
}
