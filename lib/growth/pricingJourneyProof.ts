import { engineLabelFor } from '@/lib/engineLabel'
import { TRIAL_FREE_FILM_SECONDS } from '@/lib/freeTierOffer'

export const PRICING_JOURNEY_PROOF_VERSION = 'pricing_journey_proof_v1' as const
export const PRICING_JOURNEY_EMAIL_FILM_VERSION = 'pricing_journey_email_film_v1' as const

export type PricingJourneyEmailCampaign = 'trial_offer_d5' | 'trial_offer_d10'

export function pricingJourneyEmailFilmCampaign(value: string | null | undefined): PricingJourneyEmailCampaign | null {
  return value === 'trial_offer_d5' || value === 'trial_offer_d10' ? value : null
}

export type PricingJourneyVideo = {
  id: string
  status: string
  duration: number | null
  quality_mode: string | null
  engine_used?: string | null
  title?: string
  video_url?: string | null
  enhanced_url?: string | null
  thumbnail_url?: string | null
  created_at?: string
}

export type PricingJourneyProofInput = {
  completedCount: number | null
  hasActivePlan: boolean
  historyReliable: boolean
  recentVideos: readonly PricingJourneyVideo[] | null
  savedCheckoutAvailable: boolean
  signedIn: boolean
}

export type PricingJourneyProofDecision =
  | { state: 'hidden'; reason: 'anonymous' | 'subscriber' | 'saved_checkout' | 'history_unavailable' | 'history_inconsistent' }
  | {
      state: 'before_first_delivery'
      completedCountBucket: '0'
      creationHref: string
      engineLabel: null
      duration: typeof TRIAL_FREE_FILM_SECONDS
      version: typeof PRICING_JOURNEY_PROOF_VERSION
    }
  | {
      state: 'after_delivery'
      completedCountBucket: '1' | '2_4' | '5_plus'
      engineLabel: string | null
      duration: number | null
      version: typeof PRICING_JOURNEY_PROOF_VERSION
    }

function countBucket(count: number): '1' | '2_4' | '5_plus' {
  if (count === 1) return '1'
  if (count <= 4) return '2_4'
  return '5_plus'
}

/**
 * Uses only owner-scoped server evidence already returned by /api/videos.
 * The policy never starts a render, opens checkout, changes an entitlement or
 * serializes customer content into telemetry.
 */
export function decidePricingJourneyProof(input: PricingJourneyProofInput): PricingJourneyProofDecision {
  if (!input.signedIn) return { state: 'hidden', reason: 'anonymous' }
  if (input.hasActivePlan) return { state: 'hidden', reason: 'subscriber' }
  if (input.savedCheckoutAvailable) return { state: 'hidden', reason: 'saved_checkout' }
  if (!input.historyReliable || !Number.isInteger(input.completedCount) || (input.completedCount ?? -1) < 0) {
    return { state: 'hidden', reason: 'history_unavailable' }
  }

  const completedCount = input.completedCount as number

  if (completedCount === 0) {
    if (input.recentVideos?.some(video => video.status === 'completed')) {
      return { state: 'hidden', reason: 'history_inconsistent' }
    }
    // Enter the current Film editor. The account and the server decide eligibility and routing.
    return {
      state: 'before_first_delivery',
      completedCountBucket: '0',
      creationHref: `/create/film?duration=${TRIAL_FREE_FILM_SECONDS}&intent_campaign=${PRICING_JOURNEY_PROOF_VERSION}`,
      engineLabel: null,
      duration: TRIAL_FREE_FILM_SECONDS,
      version: PRICING_JOURNEY_PROOF_VERSION,
    }
  }

  const latestCompleted = input.recentVideos?.find((video) => video.status === 'completed') ?? null
  if (!latestCompleted) return { state: 'hidden', reason: 'history_inconsistent' }

  return {
    state: 'after_delivery',
    completedCountBucket: countBucket(completedCount),
    engineLabel: engineLabelFor(latestCompleted.quality_mode, latestCompleted.engine_used),
    duration: latestCompleted.duration,
    version: PRICING_JOURNEY_PROOF_VERSION,
  }
}
