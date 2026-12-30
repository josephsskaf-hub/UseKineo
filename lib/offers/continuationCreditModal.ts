import { EPISODE_PAYMENT_CAMPAIGN, episodePaymentParent } from './episodePaymentReturn'
import { INTRO_CREDITS, TIER_CREDITS, formatCheckoutMoney, getTierPrice, hasIntroOffer, type PriceRegion } from '@/lib/checkoutPricing'
import { formatSettlementMoney, planSettlementAmountMinor, type SettlementCurrency } from '@/lib/settlementCurrency'
import { creditosDoPlano, type RegraDoCredito } from '@/lib/credits/regraDoCredito2701' // KINEO-CREDITO-POR-SEGUNDO-2612
import { selectedPreviewDraft } from '@/lib/retomadaDaPrevia'
import { previaResumeScript } from '@/lib/scenePreview'
import { studioEpisodeWall, CONTINUATION_CREDIT_MODAL_0612, EPISODE_CREDIT_ENABLED, readEpisodeChoice, type EpisodeChoice } from './continuationEpisodeChoice'

export function episodeModalVariant(reason: string) {
  return studioEpisodeWall(reason) ? EPISODE_PAYMENT_CAMPAIGN : 'selected_episode_0612'
}
type HistoryFilm = { id: string; status: string; title: string; video_url: string | null; thumbnail_url: string | null }

export function selectedEpisodeOffer(input: {
  actor: string | null | undefined; parent: string | null; prompt: string; reason: string
  neverPaid: boolean; subscriber: boolean; freeFilm: boolean; cost: number; balance: number | null
  originalText?: string | null
  films?: readonly HistoryFilm[] | null
  /** A regra que vale na compra (useRegraDaCompra). Ausente = a de hoje. */
  regra?: RegraDoCredito
}): EpisodeChoice | null {
  if (!EPISODE_CREDIT_ENABLED || !input.actor || !input.parent || !input.neverPaid || input.subscriber || input.freeFilm) return null
  if (!['credits', 'trial_ended', 'trial_spent', 'trial_stalled', 'creator'].includes(input.reason)) return null
  const starterCredits = input.regra === 'segundo' ? creditosDoPlano('starter', input.regra) : Math.min(TIER_CREDITS.starter, INTRO_CREDITS.starter)
  if (!Number.isFinite(input.cost) || input.cost <= 0 || input.balance === null || !Number.isFinite(input.balance) || input.cost > starterCredits) return null

  const studioWall = studioEpisodeWall(input.reason)
  if (!studioWall && !CONTINUATION_CREDIT_MODAL_0612) return null
  if (studioWall && (!input.prompt.trim() || !episodePaymentParent(input.parent))) return null
  // Verify the selection against the text sent into this editor. An edit keeps its parent and title.
  const sourceText = (studioWall && input.originalText) || input.prompt
  const edited = studioWall && input.prompt !== sourceText
  const selected = readEpisodeChoice(input.actor, input.parent, sourceText)
  if (selected) return edited
    ? { ...selected, cost: input.cost, editorText: input.prompt, episode: { title: selected.episode.title, script: input.prompt } }
    : { ...selected, cost: input.cost }
  // Preview's existing CTA also records the chosen script and its owner.
  const draft = selectedPreviewDraft(input.actor)
  const row = input.films?.find(f => f.id === input.parent && f.status === 'completed')
  if (!draft || draft.ownerId !== input.actor || draft.parentVideoId !== input.parent || !row?.video_url?.startsWith('https://') || !row.title?.trim()) return null
  const script = previaResumeScript(draft)
  if (!script.trim() || script.trim() !== sourceText.trim()) return null
  return {
    cost: input.cost,
    film: { id: row.id, owner: input.actor, video: row.video_url, poster: row.thumbnail_url, title: row.title },
    episode: { title: 'Next episode', script: edited ? input.prompt : script }, editorText: input.prompt, at: draft.t,
  }
}

export function continuationCheckoutHref(href: string, reason: string, parentId?: string) {
  const url = new URL(href, 'https://www.usekineo.com')
  url.searchParams.set('intent_campaign', episodeModalVariant(reason))
  const parent = studioEpisodeWall(reason) ? episodePaymentParent(parentId) : null
  if (parent) url.searchParams.set('episode_return', parent)
  return url.pathname + url.search
}

export function starterMonthlyTerms(currency: SettlementCurrency, region: PriceRegion, regra: RegraDoCredito = 'filme') {
  const monthly = getTierPrice('starter', 'usd', region)
  const amount = planSettlementAmountMinor('starter', 'monthly', currency, monthly)
  return {
    amount,
    label: currency === 'brl' ? formatSettlementMoney(currency, amount) : formatCheckoutMoney('usd', amount),
    firstCredits: hasIntroOffer('starter', 'usd', region) ? INTRO_CREDITS.starter : creditosDoPlano('starter', regra),
    renewalCredits: creditosDoPlano('starter', regra),
  }
}
