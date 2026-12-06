import { INTRO_CREDITS, TIER_CREDITS, formatCheckoutMoney, getTierPrice, hasIntroOffer, type PriceRegion } from '@/lib/checkoutPricing'
import { formatSettlementMoney, planSettlementAmountMinor, type SettlementCurrency } from '@/lib/settlementCurrency'
import { selectedPreviewDraft } from '@/lib/retomadaDaPrevia'
import { previaResumeScript } from '@/lib/scenePreview'
import { CONTINUATION_CREDIT_MODAL_0612, readEpisodeChoice, type EpisodeChoice } from './continuationEpisodeChoice'

export const CONTINUATION_MODAL_VARIANT = 'selected_episode_0612'
type HistoryFilm = { id: string; status: string; title: string; video_url: string | null; thumbnail_url: string | null }

export function selectedEpisodeOffer(input: {
  actor: string | null | undefined; parent: string | null; prompt: string; reason: string
  neverPaid: boolean; subscriber: boolean; freeFilm: boolean; cost: number; balance: number | null
  films?: readonly HistoryFilm[] | null
}): EpisodeChoice | null {
  if (!CONTINUATION_CREDIT_MODAL_0612 || !input.actor || !input.parent || !input.neverPaid || input.subscriber || input.freeFilm) return null
  if (!['credits', 'trial_ended', 'trial_spent', 'trial_stalled', 'creator'].includes(input.reason)) return null
  const starterCredits = Math.min(TIER_CREDITS.starter, INTRO_CREDITS.starter)
  if (!Number.isFinite(input.cost) || input.cost <= 0 || input.balance === null || !Number.isFinite(input.balance) || input.cost > starterCredits) return null

  const selected = readEpisodeChoice(input.actor, input.parent, input.prompt)
  if (selected) return selected
  // Preview's existing CTA also records the chosen script and its owner.
  const draft = selectedPreviewDraft(input.actor)
  const row = input.films?.find(f => f.id === input.parent && f.status === 'completed')
  if (!draft || draft.ownerId !== input.actor || draft.parentVideoId !== input.parent || !row?.video_url?.startsWith('https://') || !row.title?.trim()) return null
  const script = previaResumeScript(draft)
  if (!script.trim() || script.trim() !== input.prompt.trim()) return null
  return {
    film: { id: row.id, owner: input.actor, video: row.video_url, poster: row.thumbnail_url, title: row.title },
    episode: { title: 'Next episode', script }, editorText: input.prompt, at: draft.t,
  }
}

export function continuationCheckoutHref(href: string) {
  const url = new URL(href, 'https://www.usekineo.com')
  url.searchParams.set('intent_campaign', CONTINUATION_MODAL_VARIANT)
  return url.pathname + url.search
}

export function starterMonthlyTerms(currency: SettlementCurrency, region: PriceRegion) {
  const monthly = getTierPrice('starter', 'usd', region)
  const amount = planSettlementAmountMinor('starter', 'monthly', currency, monthly)
  return {
    amount,
    label: currency === 'brl' ? formatSettlementMoney(currency, amount) : formatCheckoutMoney('usd', amount),
    firstCredits: hasIntroOffer('starter', 'usd', region) ? INTRO_CREDITS.starter : TIER_CREDITS.starter,
    renewalCredits: TIER_CREDITS.starter,
  }
}
