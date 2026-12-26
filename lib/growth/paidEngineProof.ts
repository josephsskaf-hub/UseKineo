import { getTierPrice, formatCheckoutMoney } from '../checkoutPricing'
import { TIER_CREDITS, creditCostForDuration } from '../credits/vitrine2701' // KINEO-CREDITO-VITRINE-2612
import { type Quality } from '../credits/engineCost'
import { MARKETING_REFERENCE_SECONDS } from '../marketingPrice'
import { PUBLIC_ENGINE_EXAMPLES } from '../publicExamples'
import { SUPPORTED_DURATIONS } from '../expandPolicy'

// Existing canonical routes. Never apply to Kineo 1 or change engine access.
export const PAID_ENGINE_PROOF = {
  seedance: { quality: 'cinematic_ai', ids: ['a88b7564-3592-4b12-9560-1646ea998e78', '86653d2d-8d31-4937-8d98-e56c50706fd2'] },
  veo: { quality: 'cinematic_veo', ids: ['98a5ac54-3c28-4a8f-8ba2-4071bc0388c4', 'dc0fe3a6-f34d-40cb-91f4-da15841a2970'] },
  kling: { quality: 'cinematic_kling', ids: ['c4e4fbab-0978-4daa-9fcf-119096370210', '26d25419-6719-47ab-b24b-df214e007fbd'] },
  // Historical EXAMPLES_BEST IDs lack the current public ownership allow-list.
  // These newer house samples are explicitly authorized for this same engine.
  'kling-3': { quality: 'cinematic_hollywood', ids: ['7efd12b8-925b-46d2-b68e-c6095cd3e92e', '94d551a3-fe7a-4903-8c2b-f252bed39c4c'] },
} satisfies Record<string, { quality: Quality; ids: string[] }>

export function paidEngineBudget(slug: string) {
  if (!Object.hasOwn(PAID_ENGINE_PROOF, slug)) return null
  const config = PAID_ENGINE_PROOF[slug as keyof typeof PAID_ENGINE_PROOF]
  const seconds = MARKETING_REFERENCE_SECONDS
  const cost = creditCostForDuration(config.quality, true, seconds)
  if (!Number.isFinite(cost) || cost <= 0) return null
  const tier = Math.floor(TIER_CREDITS.starter / cost) >= 1 ? 'starter' : 'basic'
  const films = Math.floor(TIER_CREDITS[tier] / cost)
  if (films < 1) return null
  // KINEO-SPRINT16H-B-CAPACIDADE-35S-2026-09-27: the shortest film the Studio
  // selector really offers (lib/expandPolicy SUPPORTED_DURATIONS), priced by the
  // same creditCostForDuration and floored per tier. Lets the block say what
  // Starter covers at the short length when the 60 s film only fits Creator.
  const shortSeconds = Math.min(...SUPPORTED_DURATIONS)
  const shortCost = creditCostForDuration(config.quality, true, shortSeconds)
  const shortFilms = (t: 'starter' | 'basic') => Number.isFinite(shortCost) && shortCost > 0 ? Math.floor(TIER_CREDITS[t] / shortCost) : 0
  return { tier, label: tier === 'starter' ? 'Starter' : 'Creator', films, seconds, cost,
    price: formatCheckoutMoney('usd', getTierPrice(tier, 'usd', 'standard')),
    short: { seconds: shortSeconds, starterFilms: shortFilms('starter'), creatorFilms: shortFilms('basic'),
      starterPrice: formatCheckoutMoney('usd', getTierPrice('starter', 'usd', 'standard')),
      creatorPrice: formatCheckoutMoney('usd', getTierPrice('basic', 'usd', 'standard')) } }
}

export function paidEngineExamples(slug: string, badge: string) {
  if (!Object.hasOwn(PAID_ENGINE_PROOF, slug)) return []
  const config = PAID_ENGINE_PROOF[slug as keyof typeof PAID_ENGINE_PROOF]
  return config.ids.flatMap(id => {
    const example = PUBLIC_ENGINE_EXAMPLES.find(v => v.id === id && v.engine === config.quality && v.ownershipEvidence === 'founder_confirmed_owned')
    return example ? [{ id, title: example.title, engine: example.engine, badge,
      videoUrl: example.videoPath, posterUrl: `/posters/${id}.jpg` }] : []
  })
}
