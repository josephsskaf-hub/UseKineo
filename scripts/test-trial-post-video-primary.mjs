// KINEO-POSTVIDEO-SINGLE-PRIMARY-2026-08-27
// Deterministic source-contract test. No network, credentials or production writes.

import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const clientPath = join(root, 'app', '(dashboard)', 'generate', 'GenerateClient.tsx')
const source = readFileSync(clientPath, 'utf8')

let total = 0
let failed = 0

function check(name, condition) {
  total += 1
  if (condition) return
  failed += 1
  console.error(`FAIL ${name}`)
}

// KINEO-TRIAL-BALANCE-BRIDGE-2026-08-29 — the original subscription card now
// owns the explicit non-bridge branch. Keep this suite scoped to that card;
// the bridge has its own executable policy and source-contract suite.
// KINEO-TRIAL-REPEAT-BEFORE-CHECKOUT-2026-08-30 — the subscription card now
// owns only the no-bridge, no-funded-repeat branch. The prior anchor described
// the old hierarchy, so it is updated to the actual rendered contract.
// KINEO-REANCORA-CAIXA-COMERCIAL-2026-09-07 — a âncora acima descrevia a
// hierarquia à mão (`showTrialPostVideoOffer && !bridge && !repeat`), que a
// distribuição do slot pós-entrega substituiu por UM dono nomeado. A string
// deixou de existir, `card` virava '' e as 57 verificações desta suíte caíam em
// cascata a partir de "trial offer card is found" — 25/57, e as 32 falhas se
// liam como acusação ao produto quando o produto nunca foi lido. A condição
// nova é EQUIVALENTE e mais forte: `decidePostDeliverySlot` só devolve
// 'commercial_ask' quando o slot do trial existe e nem a ponte nem o episódio 2
// o reservaram — a exclusividade passou a ser garantida por construção, e é
// `scripts/test-post-delivery-slot.mjs` quem a prova.
const cardStart = source.indexOf("{postDeliverySlotOwner === 'commercial_ask' && (")
const cardEnd = source.indexOf('{/* Keep the revenue/export decision first.', cardStart)
const card = cardStart >= 0 && cardEnd > cardStart ? source.slice(cardStart, cardEnd) : ''
const downloadStart = source.indexOf('Download clean Short')
const detailsStart = card.indexOf('<details')
const detailsEnd = card.indexOf('</details>')
const primaryLaunch = card.indexOf('const started = trialPostVideoCheckout.launch(')
const primaryArea = card.slice(0, detailsStart)
const detailsArea = card.slice(detailsStart, detailsEnd)
const impressionStart = source.indexOf("trackEvent('trial_post_video_offer_viewed'")
const impressionArea = source.slice(impressionStart, impressionStart + 3400)
const compareClick = card.indexOf("trackEvent('trial_post_video_compare_plans_clicked'")
const compareRoute = card.indexOf('router.push(POST_VIDEO_PLAN_COMPARE_HREF)', compareClick)
const compareButtonEnd = card.indexOf('</button>', compareClick)
const offerPolicy = readFileSync(join(root, 'lib', 'growth', 'chatgptPostVideoOffer.ts'), 'utf8')

console.log('\nKINEO — trial post-video single-primary contract\n')

check('trial offer card is found', card.length > 0)
check('deliver-first remains true', downloadStart >= 0 && downloadStart < cardStart)
// KINEO-CHATGPT-STARTER-FIRST-2026-08-29 — the heading is now conditional by
// persisted first touch. Testing one literal alone would call the measured
// ChatGPT branch a regression, or let the generic branch disappear unnoticed.
check(
  'clean-film benefit is the heading in both source variants',
  /<h3[\s\S]{0,700}'Take this ChatGPT idea to a clean export'[\s\S]{0,350}'Get a clean version of this film'/.test(card),
)
check('trial timing is demoted to status', /<p[^>]*>[\s\n ]*\{trialOfferHeadline\}[\s\n ]*<\/p>/.test(card))
check('copy does not promise exact reproduction', !card.includes('exact film') && !card.includes('exact video'))
check('copy does not promise instant rebuild', !card.includes('clean now'))
check('primary CTA names clean version and plan', card.includes('`Get the clean version + continue on ${ladderPrimaryPlanLabel} →`'))
check('premium path has honest continuity CTA', card.includes('`Continue creating on ${ladderPrimaryPlanLabel} →`'))
check(
  'asset watermark truth includes entitlement and engine',
  source.includes("planTier === 'free' && !hasPaid && quality === 'fast' &&") &&
    source.includes('!falUsedRef.current && Boolean(lastFastRenderRef.current)'),
)
check('trial clean promise additionally requires trial phase', source.includes('trialPostVideoPhase !== null && currentResultHasWatermark'))
check(
  'generic watermark card requires asset truth and no trial offer phase',
  source.includes('phase === \'done\' && Boolean(finalVideoUrl) && currentResultHasWatermark &&') &&
    source.includes('!trialActive && !wmUnlocking && trialPostVideoPhase === null'),
)
check(
  'generic-card observers use the same render condition',
  source.includes('if (!showPostVideoExportChoice) return') &&
    source.includes('if (!showPostVideoExportChoice || !postVideoCurrency || !element'),
)
check(
  'primary checkout launches canonical ladder tier',
  primaryLaunch >= 0 && card.slice(primaryLaunch, primaryLaunch + 180).includes('ladderPrimaryTier'),
)
check('primary clean rebuild return is conditional', primaryArea.includes("trialPrimaryUnlocksCurrentFilm ? '&return=wm' : ''") && primaryArea.includes("return_to: 'watermark_unlock'"))
check('clean handoff is persisted and read back', source.includes("localStorage.setItem('kineo_wm_unlock', serialized)") && source.includes("localStorage.getItem('kineo_wm_unlock') !== serialized"))
check('storage failure stops checkout with a visible error', source.includes('if (!prepareTrialCleanCheckout(\'monthly\')) return') && source.includes('Your browser blocked the clean-film handoff'))
check('existing primary event is preserved', card.includes("trackEvent('trial_post_video_offer_clicked'"))
check('existing checkout event path is preserved', card.includes('trackCheckoutClick(ladderPrimaryTier)'))
check('monthly checkout error is announced', card.includes('role="alert" className="text-center mt-2 text-xs"'))
check('comparison is a visible secondary action', card.includes('Compare Starter and Creator first →'))
check('comparison has a mobile-safe tap target', card.includes('mt-2 flex min-h-11 w-full'))
check('comparison explains the deliberative value', card.includes('Review monthly credits and included engines before you decide.'))
check('comparison click is attributable', compareClick >= 0 && card.slice(compareClick, compareRoute).includes('POST_VIDEO_PLAN_COMPARE_VERSION'))
check('comparison opens the real pricing grid', compareRoute > compareClick && offerPolicy.includes("POST_VIDEO_PLAN_COMPARE_VERSION = 'post_video_plan_compare_v1'") && offerPolicy.includes('#plans'))
check('comparison creates no Stripe session', compareButtonEnd > compareClick && !card.slice(compareClick, compareButtonEnd).includes('checkout.launch'))
check('comparison follows direct checkout and precedes collapsed alternatives', compareClick > primaryLaunch && compareClick < detailsStart)
check('source-aware layout is identifiable', card.includes('offer_layout: postVideoOfferDecision.variant'))
check('click benefit is discriminated by behavior', card.includes("? 'current_clean_version'") && card.includes(": 'monthly_creation'"))
check('impression carries the source-aware layout', impressionArea.includes('offer_layout: offerDecision.variant'))
check('impression carries the same benefit split', impressionArea.includes("? 'current_clean_version'") && impressionArea.includes(": 'monthly_creation'"))
check('impression effect tracks engine, entitlement, source, balance and duration changes', source.includes('planFitOwnsRecurringSlot, quality, planTier, signupUtmSource, credits, duration])'))
check('other options use native collapsed disclosure', detailsStart >= 0 && detailsEnd > detailsStart)
check('disclosure is closed by default', !card.slice(detailsStart, card.indexOf('>', detailsStart) + 1).includes(' open'))
check('one-time option remains available for both asset classes', detailsArea.includes('handleBuyThisVideoOnly()') && detailsArea.includes('handleBuyCreditsOnly()'))
check('lower monthly tier remains available inside disclosure', card.indexOf('ladderSecondaryLabel', detailsStart) > detailsStart && card.indexOf('ladderSecondaryLabel', detailsStart) < detailsEnd)
check('one-time failure is visible with its option', detailsArea.includes('wmCheckout.error') && detailsArea.includes('role="alert"'))
check('secondary monthly path requires verified handoff', detailsArea.includes("if (!prepareTrialCleanCheckout('monthly')) return"))
check('secondary monthly path preserves conditional clean return', detailsArea.includes("trialPrimaryUnlocksCurrentFilm ? '&return=wm' : ''") && detailsArea.includes("return_to: 'watermark_unlock'"))
check('premium one-time pack does not request a clean rebuild', source.includes("withIntentCampaign('/api/stripe/checkout?pack=starter')") && !source.includes("starter_pack_credits_only&return=wm"))
check('premium pack copy sells credits, not film cleaning', card.includes('No subscription · use them on your next videos'))
check('secondary options follow the primary checkout', detailsStart > primaryLaunch)
check('post reward does not compete with trial subscription', source.includes("planTier === 'free' && !hasPaid && !showTrialPostVideoOffer"))
check('next episode competes only when funded repeat owns the primary slot', source.includes('(!showTrialPostVideoOffer || showTrialRepeatEpisode) && (nextEpisode || nextEpisodeLoading)'))
check('download event uses asset truth', source.includes('const exportType = currentResultHasWatermark'))
check('download title uses asset truth', source.includes('title={currentResultHasWatermark'))
check('watermark note uses asset truth', source.includes('(umQuadro || !showPostVideoExportChoice) && currentResultHasWatermark')) // KINEO-PRONTO-NO-AR-0112: no quadro único o aviso fica mesmo com a caixa velha fora
check('credits follow the tier selected by policy', card.includes('TIER_CREDITS[ladderPrimaryTier]'))
check('one-time credits remain sourced from PACK_CREDITS', card.includes('PACK_CREDITS.starter'))
check('price remains sourced from helpers', card.includes('trialOfferPriceNote') && card.includes('packPriceLabel()'))
// A trava vale para o que a TELA imprime, não para a prosa que explica por que
// ela imprime. Depois que a porta de $1 entrou nesta caixa (07/09), dois
// comentários passaram a citar "$1" ao justificar a hierarquia, e a regra
// reprovava a explicação em vez do preço — falso vermelho que treina gente a
// ignorar guardião. Comentários de bloco (inclusive `{/* … */}` de JSX) e de
// linha saem antes do julgamento; `//` só é cortado no início da linha, para
// não amputar `https://`.
const cardCode = card
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/^\s*\/\/.*$/gm, '')
check('no literal dollar price was added to card', !/\$\s*\d/.test(cardCode))
check('no render endpoint was added to offer card', !card.includes('/api/generate-video'))
check('security/cancellation copy remains visible', card.includes('Secure checkout · cancel anytime'))

const preview = readFileSync(join(root, 'docs', 'previews', 'POST-VIDEO-PLAN-COMPARE-2026-08-30.html'), 'utf8')
for (const marker of ['BEFORE · DESKTOP', 'AFTER · DESKTOP', 'BEFORE · MOBILE', 'AFTER · MOBILE']) {
  check(`preview includes ${marker}`, preview.includes(marker))
}
check('preview contains no external dependency', !/https?:\/\//i.test(preview))

console.log(`${total - failed}/${total} checks passed`)
if (failed) process.exit(1)
