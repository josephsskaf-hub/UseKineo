// ═══ KINEO-DOWNLOAD-OFERTA-2810 — "Download without watermark + in HD", NO instante do download ═══
//
// Pedido do fundador (28/10): quando a conta grátis/trial BAIXA o filme pronto, a oferta aparece ali, naquela hora:
// "Remove watermark + HD". O download grátis COM marca continua livre e primeiro (norma do mercado e o nosso sinal
// "download = gostou"). Nada aqui bloqueia, adia ou condiciona o arquivo.
//
// MEDIDO antes de construir (events, 30 d até 28/10):
//   · o gêmeo "Download clean — Starter" (clean_download_twin, 18/09) teve 203 impressões e 0 cliques — e desde o
//     upsell do Filme15 (26/10) ele some para a coorte do filme grátis de 15 s (a maioria): 0 impressões em 28/10;
//   · /library e /history: 42 pessoas baixaram filme e NENHUMA viu oferta — o card só reconhece marca d'água em
//     `quality_mode='fast'` com 0 crédito, e 95% dos filmes grátis hoje são Seedance (`cinematic_ai`).
//
// O QUE NÃO FOI CONSTRUÍDO (já existia): o checkout (Starter, `return=wm`, preço da fonte única), a remontagem limpa
// do MESMO filme (`/api/compose/unlock` com os insumos em `kineo_wm_unlock`) e o HD (✨ Enhance, `/api/enhance`,
// Topaz, 10 créditos). Esta peça só decide QUANDO mostrar, O QUE dizer e guarda os insumos para a estante.

import { creditCostForDuration, type Quality } from '@/lib/credits/engineCost' // KINEO-FUNIL2-0112 v2
import { kling4PaidCredits } from '@/lib/kling4PaidPricing' // KINEO-FUNIL2-0112 v2 — o preço do Kling 4 pago, o mesmo do servidor
import { TIER_CREDITS } from '@/lib/checkoutPricing' // KINEO-FUNIL2-0112 v2

export const DOWNLOAD_UPSELL_VERSION = 'download_upsell_v1'

/** O MESMO checkout do "remove watermark" da tela do filme (handleRemoveWatermark). Nada de preço novo. */
export const DOWNLOAD_UPSELL_CHECKOUT_PATH = '/api/stripe/checkout?tier=starter&intro=1&return=wm'

// KINEO-AVULSO-GARANTIA-2810 — a SEGUNDA opção do cartão, tão visível quanto a do plano: "só este filme, sem marca,
// pagamento único". É o MESMO passe avulso que a tela do filme já vende ("Just this video", handleBuyThisVideoOnly):
// `?pack=starter&return=wm` → sessão `metadata.pack='starter10'` (aceita por /api/compose/unlock) → volta para
// /generate?wm_unlock=1, que remonta ESTE filme limpo com os insumos de `kineo_wm_unlock`. Preço e créditos vêm do
// chamador (packPriceLabel / PACK_CREDITS.starter de lib/checkoutPricing.ts) — esta lib não crava número nenhum.
export const DOWNLOAD_UPSELL_ONE_TIME_CHECKOUT_PATH = '/api/stripe/checkout?pack=starter&return=wm'

/** Qual botão do cartão foi apertado (vai no `download_upsell_clicked`). */
export type DownloadUpsellOption = 'plan' | 'one_time'

/** Custo do ✨ Enhance HD (app/api/enhance/route.ts ENHANCE_COST). O guardião confere que os dois não divergem. */
export const MAKE_IT_HD_COST = 10

export type DownloadUpsellSurface = 'done_screen_top' | 'done_screen_main' | 'library_card' | 'library_lightbox'

export interface DownloadUpsellInput {
  /** A pessoa apertou Download NESTE filme (o gatilho é o clique — o instante). */
  downloadClicked: boolean
  /** O arquivo carrega a marca (veredito do servidor na tela do filme; na estante, a regra de conta+motor abaixo). */
  hasWatermark: boolean
  /** Prova positiva de pagamento. `null` = ainda não lido → não mostra (falha fechada). */
  hasPaid: boolean | null
  /** A remontagem limpa pós-checkout já está rodando. */
  unlocking: boolean
  /** A pessoa fechou a oferta deste filme ("Keep the free copy"). */
  dismissed: boolean
}

export type DownloadUpsellReason =
  | 'no_download_yet'
  | 'no_watermark'
  | 'paid_unknown'
  | 'already_paid'
  | 'unlocking'
  | 'dismissed'
  | 'ok'

export interface DownloadUpsellDecision {
  visible: boolean
  reason: DownloadUpsellReason
  version: typeof DOWNLOAD_UPSELL_VERSION
}

export function decideDownloadUpsell(input: DownloadUpsellInput): DownloadUpsellDecision {
  const version = DOWNLOAD_UPSELL_VERSION
  if (!input.downloadClicked) return { visible: false, reason: 'no_download_yet', version }
  if (!input.hasWatermark) return { visible: false, reason: 'no_watermark', version }
  if (input.hasPaid === null) return { visible: false, reason: 'paid_unknown', version }
  if (input.hasPaid) return { visible: false, reason: 'already_paid', version }
  if (input.unlocking) return { visible: false, reason: 'unlocking', version }
  if (input.dismissed) return { visible: false, reason: 'dismissed', version }
  return { visible: true, reason: 'ok', version }
}

// ═══ KINEO-FUNIL2-0112 [dono 01/12 ~20:35: "Foco de funil #2 (pós-1º filme → pagante)"] — o download do filme LIMPO ═══
// O cartão de cima só existe para filme COM marca (`no_watermark` = nada). Os motores novos (Kling 4, H3, Omni, Veo, S25)
// entregam o 1º filme grátis sem marca, e aí o clique no download não mostrava nada. Este é o cartão deles: curto, no
// instante do download, um link só, direto ao plano de entrada (Starter mensal). Nada aqui bloqueia, adia ou condiciona o
// arquivo: a decisão é só estado de tela, o download segue o caminho de sempre.
// O que NÃO promete (e por quê): "a versão completa" é o /api/film-complete, que só aceita filme Seedance (cinematic_ai)
// de menos de FILM_COMPLETE_TARGET_SECONDS (35 s, não 60) — nunca Kling/H3/Omni. Então o texto é "o próximo filme", com
// quantos filmes IGUAIS a este o plano paga por mês (cleanUpsellOffer: créditos do plano ÷ o custo que o servidor cobra deste motor).
export const DOWNLOAD_UPSELL_CLEAN_VERSION = 'download_upsell_clean_0112'
/** O plano de entrada, mensal, direto na Stripe (o servidor decide o 1º mês; a moeda é a do país, no servidor). */
export const DOWNLOAD_UPSELL_CLEAN_CHECKOUT_PATH = `/api/stripe/checkout?tier=starter&billing=monthly&intro=1&intent_campaign=${DOWNLOAD_UPSELL_CLEAN_VERSION}`
/** v2 — o Creator mensal, só quando o Starter não paga nenhum filme igual a este e o Creator paga (ver cleanUpsellOffer). */
export const DOWNLOAD_UPSELL_CLEAN_CREATOR_CHECKOUT_PATH = `/api/stripe/checkout?tier=basic&billing=monthly&intro=1&intent_campaign=${DOWNLOAD_UPSELL_CLEAN_VERSION}`

export type CleanDownloadUpsellReason =
  | 'no_download_yet'
  | 'has_watermark'
  | 'not_confirmed_free'
  | 'paid_unknown'
  | 'already_paid'
  | 'trial'
  | 'full_version_offer'
  | 'dismissed'
  | 'ok'

export interface CleanDownloadUpsellInput {
  /** A pessoa apertou Download NESTE filme. */
  downloadClicked: boolean
  /** O arquivo carrega a marca: aí vale o cartão de cima, nunca este. */
  hasWatermark: boolean
  /** Conta grátis PROVADA (plano lido = grátis). null/false = não mostra (falha fechada). */
  confirmedFree: boolean | null
  /** Prova positiva de pagamento. null = não lido → não mostra. */
  hasPaid: boolean | null
  /** Teste grátis em curso: quem está no teste já tem o plano na mão. */
  trialActive: boolean
  /** A tela já mostra a "versão completa" deste filme (Seedance curto): uma oferta só. */
  fullVersionOffer: boolean
  dismissed: boolean
}

export function decideCleanDownloadUpsell(input: CleanDownloadUpsellInput): { visible: boolean; reason: CleanDownloadUpsellReason; version: typeof DOWNLOAD_UPSELL_CLEAN_VERSION } {
  const version = DOWNLOAD_UPSELL_CLEAN_VERSION
  if (!input.downloadClicked) return { visible: false, reason: 'no_download_yet', version }
  if (input.hasWatermark) return { visible: false, reason: 'has_watermark', version }
  if (input.hasPaid === null) return { visible: false, reason: 'paid_unknown', version }
  if (input.hasPaid) return { visible: false, reason: 'already_paid', version }
  if (input.confirmedFree !== true) return { visible: false, reason: 'not_confirmed_free', version }
  if (input.trialActive) return { visible: false, reason: 'trial', version }
  if (input.fullVersionOffer) return { visible: false, reason: 'full_version_offer', version }
  if (input.dismissed) return { visible: false, reason: 'dismissed', version }
  return { visible: true, reason: 'ok', version }
}

// ── KINEO-FUNIL2-0112 v2 [revisão independente 01/12: VOLTA — "Kling 4 promete filme que o Starter não paga"] ──────────────
// O custo do filme IGUAL a este, do jeito que o SERVIDOR cobra. O Kling 4 (cinematic_hollywood) pago custa kling4PaidCredits
// (15 s = 45) só quando a disponibilidade lida diz paidLive; creditCostForDuration lê KLING4_PAID_LIVE, que não é NEXT_PUBLIC e no
// navegador vale sempre falso (daria 38 e "1 film" num Starter de 40). Por isso o Kling 4 entra pela MESMA conta da tela do pedido
// (GenerateClient, custo por motor): paidLive → kling4PaidCredits; disponibilidade não lida (null) → sem número. A promoção de 0
// crédito do assinante não entra: ela é do plano, não do filme que esta conta grátis faria depois de assinar.
export type CleanUpsellTier = 'starter' | 'basic'
export interface CleanUpsellOffer {
  /** O plano do link: o Starter (entrada); o Creator só quando o Starter não paga NENHUM filme igual e o Creator paga. */
  tier: CleanUpsellTier
  /** Quantos filmes iguais a este o plano do link paga por mês; null = sem número confiável (não promete nada). */
  films: number | null
  href: string
}

/** Custo, em créditos de assinante, de um filme igual a este; null = não dá para afirmar (motor/duração/disponibilidade). */
export function cleanUpsellFilmCost(input: { quality: Quality; seconds: number | null; kling4PaidLive: boolean | null }): number | null {
  const s = input.seconds
  if (typeof s !== 'number' || !Number.isFinite(s) || s <= 0) return null
  if (input.quality === 'cinematic_hollywood') {
    if (input.kling4PaidLive === null) return null
    if (input.kling4PaidLive) return s === 15 || s === 30 || s === 60 ? kling4PaidCredits(s) : null
  }
  const cost = creditCostForDuration(input.quality, true, s)
  return Number.isFinite(cost) && cost > 0 ? cost : null
}

/**
 * A oferta do cartão limpo (a escolha mais honesta, revisão 01/12): Starter com o número quando ele paga ≥ 1 filme igual; se o
 * Starter paga 0 e o Creator paga ≥ 1, o link vai ao Creator com o número DELE (vender o Starter "para o próximo filme igual" seria
 * vender o que ele não compra); custo desconhecido, ou nem o Creator paga, → Starter SEM número (nenhum filme igual prometido).
 */
export function cleanUpsellOffer(input: { quality: Quality; seconds: number | null; kling4PaidLive: boolean | null }): CleanUpsellOffer {
  const cost = cleanUpsellFilmCost(input)
  const starter = cost ? Math.floor(TIER_CREDITS.starter / cost) : 0
  const creator = cost ? Math.floor(TIER_CREDITS.basic / cost) : 0
  if (cost && starter < 1 && creator >= 1) return { tier: 'basic', films: creator, href: DOWNLOAD_UPSELL_CLEAN_CREATOR_CHECKOUT_PATH }
  return { tier: 'starter', films: cost && starter >= 1 ? starter : null, href: DOWNLOAD_UPSELL_CLEAN_CHECKOUT_PATH }
}

export interface CleanDownloadUpsellCopy {
  eyebrow: string
  title: string
  button: string
  sub: string
  dismiss: string
}

/**
 * A copy do cartão limpo. `films` = quantos filmes iguais a este o Starter paga por mês (mrrFilmCapacity, nunca digitado);
 * sem número confiável (< 1 ou nulo), a linha não cita número. `priceLabel` = o preço mensal do Starter já formatado na moeda
 * da tela (fonte única lib/checkoutPricing.ts); null = botão sem preço. `guarantee` = MONEY_BACK_GUARANTEE (só inglês, como
 * em todas as telas que a mostram); pt/es dizem "cancele quando quiser".
 */
export function cleanDownloadUpsellCopy(input: { priceLabel: string | null; films: number | null; guarantee: string; lang?: string; tier?: CleanUpsellTier }): CleanDownloadUpsellCopy {
  const n = typeof input.films === 'number' && Number.isFinite(input.films) && input.films >= 1 ? Math.floor(input.films) : null
  const p = input.priceLabel
  const plano = input.tier === 'basic' ? 'Creator' : 'Starter' // v2 — o nome do plano que o link abre
  if (input.lang === 'pt') {
    return {
      eyebrow: 'Este filme saiu sem marca d’água',
      title: 'Faça o seu próximo filme',
      button: `Assinar o ${plano}${p ? ` — ${p}/mês` : ''}`,
      sub: n ? `${n} ${n === 1 ? 'filme' : 'filmes'} como este por mês · cancele quando quiser` : 'Cancele quando quiser',
      dismiss: 'Agora não',
    }
  }
  if (input.lang === 'es') {
    return {
      eyebrow: 'Esta película salió sin marca de agua',
      title: 'Haz tu próxima película',
      button: `Suscribirme a ${plano}${p ? ` — ${p}/mes` : ''}`,
      sub: n ? `${n} ${n === 1 ? 'película' : 'películas'} como esta al mes · cancela cuando quieras` : 'Cancela cuando quieras',
      dismiss: 'Ahora no',
    }
  }
  return {
    eyebrow: 'This film has no watermark',
    title: 'Make your next film',
    button: `Get ${plano}${p ? ` — ${p}/mo` : ''}${n ? ` · ${n} ${n === 1 ? 'film' : 'films'} like this a month` : ''}`,
    sub: input.guarantee,
    dismiss: 'Not now',
  }
}

/**
 * Na estante não há veredito do servidor por arquivo. A marca sai nos filmes que o BUILDER CLÁSSICO monta para conta
 * que não paga (Kineo 1 = 'fast', Seedance = 'cinematic_ai' — a mesma lista REBUILD_QUALITIES de compose/unlock);
 * Kling/Veo/H3/Omni/S25 saem limpos. Conta não lida = não (falha fechada).
 */
export function libraryFilmCarriesWatermark(input: { qualityMode: unknown; accountNonPaying: boolean | null }): boolean {
  if (input.accountNonPaying !== true) return false
  return input.qualityMode === 'fast' || input.qualityMode === 'cinematic_ai'
}

export interface DownloadUpsellCopy {
  eyebrow: string
  title: string
  button: string
  sub: string
  /** KINEO-AVULSO-GARANTIA-2810 — o botão do pagamento único (o passe avulso). */
  oneTimeButton: string
  oneTimeSub: string
  dismiss: string
  pending: string
}

/**
 * KINEO-AVULSO-GARANTIA-2810 — a copy do avulso. "this film" só com os insumos da remontagem na mão (tela do filme ou
 * estante com `kineo_wm_rebuild_v1`); sem eles o pagamento vale para o PRÓXIMO filme (o passe concede créditos e
 * has_paid — o próximo sai limpo), então a promessa é "your next film", igual à opção do plano. Sem preço, sem número.
 */
function oneTimeCopy(lang: string | undefined, thisFilm: boolean, price: string | null, credits: number | null): { oneTimeButton: string; oneTimeSub: string } {
  const cr = typeof credits === 'number' && credits > 0 ? credits : null
  if (lang === 'pt') {
    return {
      oneTimeButton: `${thisFilm ? 'Só este filme' : 'Só o seu próximo filme'} — sem marca d’água · ${price ? `${price} pagamento único` : 'pagamento único'}`,
      oneTimeSub: thisFilm
        ? `Este mesmo filme, refeito limpo · sem assinatura${cr ? ` · ${cr} créditos` : ''}`
        : `Sem assinatura${cr ? ` · ${cr} créditos para o próximo filme` : ''}`,
    }
  }
  if (lang === 'es') {
    return {
      oneTimeButton: `${thisFilm ? 'Solo esta película' : 'Solo tu próxima película'} — sin marca de agua · ${price ? `${price} pago único` : 'pago único'}`,
      oneTimeSub: thisFilm
        ? `Esta misma película, rehecha limpia · sin suscripción${cr ? ` · ${cr} créditos` : ''}`
        : `Sin suscripción${cr ? ` · ${cr} créditos para tu próxima película` : ''}`,
    }
  }
  return {
    oneTimeButton: `${thisFilm ? 'Just this film' : 'Just your next film'} — no watermark · ${price ? `${price} one-time` : 'one-time'}`,
    oneTimeSub: thisFilm
      ? `This same film, re-made clean · no subscription${cr ? ` · ${cr} credits` : ''}`
      : `No subscription${cr ? ` · ${cr} credits for your next film` : ''}`,
  }
}

/**
 * Copy em inglês por padrão (a tela do filme não localiza); pt/es para a estante, que já localiza. `thisFilm` = os
 * insumos da remontagem estão na mão: só então a promessa é "este filme limpo". Sem preço resolvido, sem número —
 * nunca um preço errado.
 */
export function downloadUpsellCopy(input: {
  priceLabel: string | null
  monthlyCredits: number
  thisFilm: boolean
  lang?: string
  /** KINEO-AVULSO-GARANTIA-2810 — preço do passe avulso (packPriceLabel()); null = botão sem número. */
  oneTimePriceLabel?: string | null
  /** Créditos que o passe concede (PACK_CREDITS.starter). */
  oneTimeCredits?: number | null
}): DownloadUpsellCopy {
  const hd = MAKE_IT_HD_COST
  const cr = input.monthlyCredits
  const p = input.priceLabel
  const oneTime = oneTimeCopy(input.lang, input.thisFilm, input.oneTimePriceLabel ?? null, input.oneTimeCredits ?? null)
  if (input.lang === 'pt') {
    return {
      ...oneTime,
      eyebrow: '✓ Sua cópia grátis está baixando (com marca d’água)',
      title: input.thisFilm ? 'Quer este filme sem marca d’água — e em HD?' : 'Quer seus filmes sem marca d’água — e em HD?',
      button: `✨ Tirar a marca + HD${p ? ` — Starter ${p}/mês` : ' — plano Starter'}`,
      sub: input.thisFilm
        ? `Este mesmo filme, refeito limpo · depois HD em 1 toque (${hd} dos seus ${cr} créditos do mês) · cancele quando quiser`
        : `Seus próximos filmes limpos · HD em 1 toque (${hd} dos seus ${cr} créditos do mês) · cancele quando quiser`,
      dismiss: 'Ficar com a cópia grátis',
      pending: 'Abrindo o pagamento seguro…',
    }
  }
  if (input.lang === 'es') {
    return {
      ...oneTime,
      eyebrow: '✓ Tu copia gratis se está descargando (con marca de agua)',
      title: input.thisFilm ? '¿Quieres esta película sin marca de agua — y en HD?' : '¿Quieres tus películas sin marca de agua — y en HD?',
      button: `✨ Quitar la marca + HD${p ? ` — Starter ${p}/mes` : ' — plan Starter'}`,
      sub: input.thisFilm
        ? `Esta misma película, rehecha limpia · luego HD en un toque (${hd} de tus ${cr} créditos al mes) · cancela cuando quieras`
        : `Tus próximas películas limpias · HD en un toque (${hd} de tus ${cr} créditos al mes) · cancela cuando quieras`,
      dismiss: 'Quedarme con la copia gratis',
      pending: 'Abriendo el pago seguro…',
    }
  }
  return {
    ...oneTime,
    eyebrow: '✓ Your free copy is downloading (with watermark)',
    title: input.thisFilm ? 'Want this film without the watermark — and in HD?' : 'Want your films without the watermark — and in HD?',
    button: `✨ Remove watermark + HD${p ? ` — Starter ${p}/mo` : ' — Starter plan'}`,
    sub: input.thisFilm
      ? `This same film, re-made clean · then one tap to HD (${hd} of your ${cr} monthly credits) · cancel anytime`
      : `Your next films clean · one tap to HD (${hd} of your ${cr} monthly credits) · cancel anytime`,
    dismiss: 'Keep the free copy',
    pending: 'Opening secure checkout…',
  }
}

/** "Make it HD" (o ✨ Enhance de sempre) aparece só em filme limpo entregue, de quem pagou, com id de vídeo. */
export function decideMakeItHd(input: { delivered: boolean; hasWatermark: boolean; hasPaid: boolean | null; videoId: string | null }): boolean {
  return input.delivered && !input.hasWatermark && input.hasPaid === true && Boolean(input.videoId)
}

// ── Insumos da remontagem, por filme, para a estante ─────────────────────────────────────────────────────────────
// `kineo_wm_unlock` só guarda o filme do clique e só no clique. A estante precisa saber, por vídeo, se dá para
// remontar AQUELE filme limpo. A tela do filme grava aqui os insumos de todo filme marcado entregue (5 mais
// recentes, 14 dias). Mesmo navegador, mesma origem; são as URLs dos clipes do nosso bucket e o texto do roteiro
// que a própria pessoa escreveu — o mesmo conteúdo que `kineo_wm_unlock` já guarda hoje.
export const WM_REBUILD_STORE_KEY = 'kineo_wm_rebuild_v1'
export const WM_REBUILD_MAX_ENTRIES = 5
export const WM_REBUILD_TTL_MS = 14 * 24 * 60 * 60 * 1000

type RebuildEntry = { at: number; inputs: Record<string, unknown> }
type StorageLike = Pick<Storage, 'getItem' | 'setItem'>

function validInputs(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== 'object') return false
  const v = value as { clip_urls?: unknown; voiceover_script?: unknown }
  return Array.isArray(v.clip_urls) && v.clip_urls.length > 0 && typeof v.voiceover_script === 'string' && v.voiceover_script.length > 0
}

function readStore(storage: StorageLike, now: number): Record<string, RebuildEntry> {
  try {
    const raw = storage.getItem(WM_REBUILD_STORE_KEY)
    const parsed = raw ? JSON.parse(raw) : null
    if (!parsed || typeof parsed !== 'object') return {}
    const out: Record<string, RebuildEntry> = {}
    for (const [id, entry] of Object.entries(parsed as Record<string, unknown>)) {
      const e = entry as Partial<RebuildEntry> | null
      if (!e || typeof e.at !== 'number' || now - e.at > WM_REBUILD_TTL_MS || now - e.at < 0) continue
      if (!validInputs(e.inputs)) continue
      out[id] = { at: e.at, inputs: e.inputs }
    }
    return out
  } catch {
    return {}
  }
}

export function rememberRebuildInputs(storage: StorageLike, videoId: string, inputs: unknown, now = Date.now()): boolean {
  if (!videoId || !validInputs(inputs)) return false
  try {
    const store = readStore(storage, now)
    store[videoId] = { at: now, inputs }
    const kept = Object.entries(store).sort((a, b) => b[1].at - a[1].at).slice(0, WM_REBUILD_MAX_ENTRIES)
    storage.setItem(WM_REBUILD_STORE_KEY, JSON.stringify(Object.fromEntries(kept)))
    return true
  } catch {
    return false
  }
}

export function recallRebuildInputs(storage: StorageLike, videoId: string, now = Date.now()): Record<string, unknown> | null {
  if (!videoId) return null
  return readStore(storage, now)[videoId]?.inputs ?? null
}
