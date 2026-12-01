// KINEO-GROWTH-DIRECT-CLEAN-2026-08-29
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

const cardStart = source.indexOf('{pronto.cartaoVelho && (') // KINEO-PRONTO-NO-AR-0112 [CEO 01/12]: o ramo agora segue a regra pura pecasDoPronto (lib/create/fluxoDoFilme) — no quadro único o cartão não monta
const cardEnd = source.indexOf('{/* Push #296', cardStart)
const card = cardStart >= 0 && cardEnd > cardStart ? source.slice(cardStart, cardEnd) : ''
const directStart = card.indexOf('{watermarkedDownloadConfirmed ? (')
const modalStart = card.indexOf('{!watermarkedDownloadConfirmed && showCleanPaywall')
const primaryStart = card.indexOf('onClick={handleRemoveWatermark}', directStart)
const secondaryStart = card.indexOf('onClick={handleBuyThisVideoOnly}', directStart)
const directArea = directStart >= 0 && modalStart > directStart
  ? card.slice(directStart, modalStart)
  : ''
const cleanClickStart = source.indexOf("trackEvent('post_video_clean_export_clicked'")
const cleanClickArea = source.slice(cleanClickStart, cleanClickStart + 800)
const packClickStart = source.indexOf("trackEvent('post_video_single_unlock_clicked'", cleanClickStart)
const packClickArea = source.slice(packClickStart, packClickStart + 800)
const directEffectStart = source.indexOf('// KINEO-GROWTH-DIRECT-CLEAN-2026-08-29')
const directViewStart = source.indexOf("trackEvent('clean_export_direct_choices_viewed'", directEffectStart)
// The visibility guard necessarily precedes the event call. Slice the whole
// effect, not only the payload; the first version of this assertion looked
// forward from trackEvent and therefore could never see intersectionRatio.
const directViewArea = source.slice(directEffectStart, directViewStart + 1000)

console.log('\nKINEO — direct clean export after download contract\n')

check('generic export card is found', card.length > 0)
check('free download remains before every paid action', card.indexOf('onClick={handleDownload}') < directStart)
check('direct branch requires a confirmed download', directStart >= 0)
check('direct branch is visually identified by its own ref', directArea.includes('ref={cleanExportDirectRef}'))
check('direct branch reassures that the free copy is safe', directArea.includes('Your free copy is safe'))
check('monthly checkout is one click after download', primaryStart > directStart)
check('one-time checkout is one click after download', secondaryStart > primaryStart)
// 27/09 (22c8e70e, design de outra sessão): o azul fixo virou o token do tema. Primário = fundo preenchido com a
// cor de destaque (#2997ff antigo OU var(--accent)); nunca 'transparent', que é o estilo do botão secundário.
check('monthly checkout stays visually primary', /onClick=\{handleRemoveWatermark\}[\s\S]{0,700}background: '(#2997ff|var\(--accent\))'/.test(directArea))
check('one-time checkout stays visually secondary', /onClick=\{handleBuyThisVideoOnly\}[\s\S]{0,700}background: 'transparent'/.test(directArea))
// KINEO-REANCORA-PROMESSA-CONDICIONAL-2026-09-07 — a trava exigia a frase
// INCONDICIONAL `this video clean + {TIER_CREDITS.starter} credits every month`.
// Hoje o commit `13da4504` ("o botao de plano prometia 'this video clean' sem
// saber cumprir — a promessa do arquivo passa a exigir o handoff") tornou a
// primeira metade CONDICIONAL a `cleanExportRebuildReady`, que é
// `Boolean(lastFastRenderRef.current)`: sem o handoff na mão, a casa não pode
// prometer ESTE filme limpo. Foi uma decisão deliberada de outra sessão, e é
// mais honesta que a frase antiga — a trava é que ficou para trás.
//
// A regra agora exige as DUAS metades da verdade: a promessa do filme limpo
// aparece SOMENTE atrás do portão do handoff, e o valor mensal (os créditos)
// continua sendo dito SEMPRE, com ou sem handoff. ⚠️ Se a sessão dona daquele
// commit preferir outra redação, este é o lugar de mudar — a intenção que eu
// li está escrita acima.
// ⚠️ A promessa aparece DUAS vezes nesta área (o botão em bloco e o rótulo
// compacto), então casar com uma ocorrência não prova nada: mutar a primeira
// deixava a trava verde pela segunda. O que se exige é a AUSÊNCIA de promessa
// solta — nenhuma menção a "this video clean" fora do portão do handoff
// (memória `zero-escritas-conte-as-oportunidades`: contar as ocorrências, não
// perguntar se existe alguma).
{
  const portoes = (directArea.match(/cleanExportRebuildReady \? 'this video clean \+ ' : ''/g) ?? []).length
  const mencoes = (directArea.match(/this video clean/g) ?? []).length
  check(`the clean-video promise exists in the direct branch (portoes=${portoes})`, portoes >= 1)
  check(
    `no ungated "this video clean" promise survives (mencoes=${mencoes} vs portoes=${portoes})`,
    mencoes === portoes,
  )
}
check(
  'monthly value always names the credits, handoff or not',
  /\{TIER_CREDITS\.starter\} credits every month/.test(directArea),
)
check('one-time value names one video', directArea.includes('Just this video — {packPriceLabel()}, one-time'))
check('monthly price is derived, not literal', directArea.includes('postVideoIntroPrice'))
check('one-time price is derived, not literal', directArea.includes('packPriceLabel()'))
check('no dollar literal was added to direct branch', !/\$\s*\d/.test(directArea))
check('trust line names Stripe', directArea.includes('Secure Stripe checkout'))
check('trust line preserves cancel anytime', directArea.includes('cancel anytime'))
check('trust line uses approved seven-day guarantee', directArea.includes('7-day money-back'))
check('pre-download path keeps the explanatory modal', directArea.includes('See clean export options →'))
check('pre-download trigger states the modal layout', directArea.includes("offer_layout: 'pre_download_modal_v1'"))
check('pre-download trigger cannot claim a completed download', directArea.includes('after_download: false'))
check('modal cannot reopen after download', modalStart > directStart)
check('modal still contains both existing checkout handlers', card.slice(modalStart).includes('onClick={handleRemoveWatermark}') && card.slice(modalStart).includes('onClick={handleBuyThisVideoOnly}'))
check('direct choices have a dedicated measured impression', directViewStart >= 0)
check('direct impression requires the download truth', source.includes('!watermarkedDownloadConfirmed ||'))
check('direct impression requires half-viewport visibility', directViewArea.includes('intersectionRatio >= 0.5'))
check('direct impression names its layout', directViewArea.includes("offer_layout: 'after_download_direct_v1'"))
check('direct impression names both offers', directViewArea.includes("primary_offer: 'starter_intro_month'") && directViewArea.includes("secondary_offer: 'starter_pack_one_time'"))
check('monthly click records direct versus modal path', cleanClickArea.includes("? 'direct_after_download_v1'") && cleanClickArea.includes(": 'modal_before_download_v1'"))
check('one-time click records direct versus modal path', packClickArea.includes("? 'direct_after_download_v1'") && packClickArea.includes(": 'modal_before_download_v1'"))
check('direct impression key resets for a new film', (source.match(/cleanExportDirectTrackedKeyRef\.current = null/g) ?? []).length >= 2)
check('legacy modal also resets for a new film', (source.match(/setShowCleanPaywall\(false\)/g) ?? []).length >= 4)
check('no render endpoint was added to direct branch', !directArea.includes('/api/generate-video'))
check('no new checkout endpoint was invented', !directArea.includes('/api/stripe/checkout'))

console.log(`${total - failed}/${total} checks passed`)
if (failed) process.exit(1)
