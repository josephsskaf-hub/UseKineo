// KINEO-PHOTO-TO-VIDEO-1012 — página pública /ai-photo-to-video (dono 10/12 09:18: "todas recomendadas", D3 A).
// MÓDULO PURO (sem React, sem rede, sem banco) — a página, o sitemap, o /llms.txt e o guardião leem daqui.
// Todos os preços e créditos são derivados de lib/checkoutPricing.ts, lib/animate/cost.ts e lib/clips/clipEffects.ts.

import { ANIMATE_COST } from '@/lib/animate/cost'
import { formatCheckoutMoney, getTierPrice } from '@/lib/checkoutPricing'
import { TIER_CREDITS } from '@/lib/credits/vitrine2701' // KINEO-CREDITO-VITRINE-2612
import { clipShowcaseLabel } from '@/lib/clips/clipCatalog'
import { clipEffectByKey, type ClipEffectKey } from '@/lib/clips/clipEffects'

/** Chave da página /ai-photo-to-video — nasce LIGADA por ordem explícita do dono (10/12 09:18). */
export const PHOTO_TO_VIDEO_PAGE_LIVE = true
export const PHOTO_TO_VIDEO_PATH = '/ai-photo-to-video'
export const PHOTO_TO_VIDEO_CAMPAIGN = 'ai_photo_to_video_1012'
export const PHOTO_TO_VIDEO_REVIEWED_ISO = '2026-12-10'
export const PHOTO_TO_VIDEO_REVIEWED_HUMAN = 'December 10, 2026'

/** Motor real de app/(dashboard)/animate (lib/avatar/veed.ts ANIMATE_MODEL = fal-ai/kling-video/v2.5-turbo/pro/image-to-video). */
export const PHOTO_TO_VIDEO_ANIMATE_ENGINE = 'Kling 2.5 Turbo Pro'

/** Primeira frase citável exigida no pedido (responde direto à pergunta de compra). */
export const PHOTO_TO_VIDEO_FIRST_SENTENCE =
  'Kineo turns a photo into a short video: upload a picture, pick a motion, get a 5-second clip.'

export const PHOTO_TO_VIDEO_EFFECT_KEYS = ['bring_to_life', 'restore_old_photo'] as const
export type PhotoToVideoEffectKey = (typeof PHOTO_TO_VIDEO_EFFECT_KEYS)[number]

export function isPhotoToVideoEffectKey(value: string | null | undefined): value is PhotoToVideoEffectKey {
  return value === 'bring_to_life' || value === 'restore_old_photo'
}

export function animateEffectTargetPath(effect?: PhotoToVideoEffectKey | null): string {
  const params = new URLSearchParams({ intent_campaign: PHOTO_TO_VIDEO_CAMPAIGN })
  if (effect) params.set('effect', effect)
  return `/animate?${params.toString()}`
}

/** Quem está logado abre /animate direto; quem não está logado vai ao cadastro e volta à mesma tela. */
export function photoToVideoEntryHref(signedIn: boolean, effect?: PhotoToVideoEffectKey | null): string {
  const dest = animateEffectTargetPath(effect)
  if (signedIn) return dest
  return `/signup?redirect=${encodeURIComponent(dest)}`
}

export interface PhotoToVideoPlanSummary {
  starterPrice: string
  starterCredits: number
  starterClips: number
  creatorPrice: string
  creatorCredits: number
  creatorClips: number
  studioPrice: string
  studioCredits: number
  studioClips: number
  animateCost: number
}

export function photoToVideoPlanSummary(): PhotoToVideoPlanSummary {
  const starterCredits = TIER_CREDITS.starter
  const creatorCredits = TIER_CREDITS.basic
  const studioCredits = TIER_CREDITS.pro
  return {
    starterPrice: formatCheckoutMoney('usd', getTierPrice('starter', 'usd')),
    starterCredits,
    starterClips: Math.floor(starterCredits / ANIMATE_COST),
    creatorPrice: formatCheckoutMoney('usd', getTierPrice('basic', 'usd')),
    creatorCredits,
    creatorClips: Math.floor(creatorCredits / ANIMATE_COST),
    studioPrice: formatCheckoutMoney('usd', getTierPrice('pro', 'usd')),
    studioCredits,
    studioClips: Math.floor(studioCredits / ANIMATE_COST),
    animateCost: ANIMATE_COST,
  }
}

export interface PhotoToVideoTableRow {
  whatItDoes: string
  cost: string
  engine: string
}

export function photoToVideoComparisonRows(): PhotoToVideoTableRow[] {
  const p = photoToVideoPlanSummary()
  return [
    {
      whatItDoes: 'Bring a photo to life (natural breathing, blinking, gentle smile and head turn — 5 s or 10 s MP4)',
      cost: `${p.animateCost} credits per clip`,
      engine: PHOTO_TO_VIDEO_ANIMATE_ENGINE,
    },
    {
      whatItDoes: 'Restore and animate an old photo (sharpen scratches, restore color, subtle motion — 5 s or 10 s MP4)',
      cost: `${p.animateCost} credits per clip`,
      engine: PHOTO_TO_VIDEO_ANIMATE_ENGINE,
    },
    {
      whatItDoes: 'Custom motion prompt (describe camera push-in, wind, scenery flow or gesture — JPG/PNG up to 8 MB or public link)',
      cost: `${p.animateCost} credits per clip`,
      engine: PHOTO_TO_VIDEO_ANIMATE_ENGINE,
    },
    {
      whatItDoes: 'Monthly credit plans (same credits also work across Kineo Films and Cartoons)',
      cost: `Starter ${p.starterPrice}/mo (${p.starterCredits} credits · ${p.starterClips} clips) · Creator ${p.creatorPrice}/mo (${p.creatorCredits} credits · ${p.creatorClips} clips) · Studio ${p.studioPrice}/mo (${p.studioCredits} credits · ${p.studioClips} clips)`,
      engine: 'Paid plans — no watermark on rendered clips',
    },
  ]
}

export interface PhotoToVideoExample {
  key: ClipEffectKey
  title: string
  sub: string
  video: string
  poster: string
  engineLabel: string
  note: string
  effectParam: PhotoToVideoEffectKey | null
}

const EXAMPLE_KEYS: readonly ClipEffectKey[] = ['bring_to_life', 'restore_old_photo', 'cinematic_slowmo']

export function photoToVideoExamples(): PhotoToVideoExample[] {
  const items: PhotoToVideoExample[] = []
  for (const key of EXAMPLE_KEYS) {
    const fx = clipEffectByKey(key)
    if (!fx?.preview?.video || !fx.preview.poster) continue
    items.push({
      key: fx.key,
      title: fx.title,
      sub: fx.sub,
      video: fx.preview.video,
      poster: fx.preview.poster,
      engineLabel: clipShowcaseLabel(fx.engine),
      note: fx.preview.note,
      effectParam: isPhotoToVideoEffectKey(fx.key) ? fx.key : null,
    })
  }
  return items
}

export const PHOTO_TO_VIDEO_STEPS = [
  {
    n: '1',
    t: 'Upload your photo',
    d: 'Add any JPG or PNG up to 8 MB — a portrait, pet, product, or old family photo — or paste a public image link.',
  },
  {
    n: '2',
    t: 'Pick a motion and length',
    d: 'Choose a preset like Bring your photo to life or Restore an old photo, or type your own motion prompt, and pick 5 s or 10 s.',
  },
  {
    n: '3',
    t: 'Download your MP4 clip',
    d: 'Your clip renders in the Animate workspace with Kling 2.5 Turbo Pro. If a render fails, credits return to your balance automatically.',
  },
] as const

export interface PhotoToVideoFaqItem {
  q: string
  a: string
}

export function photoToVideoFaq(): PhotoToVideoFaqItem[] {
  const p = photoToVideoPlanSummary()
  return [
    {
      q: 'How does Kineo turn a photo into a video?',
      a: `Upload a JPG or PNG photo (up to 8 MB) or paste a public image link in Kineo Animate, pick a motion preset (including Bring your photo to life or Restore an old photo) or write your own motion prompt, choose 5 or 10 seconds, and render a ready-to-download MP4 using ${PHOTO_TO_VIDEO_ANIMATE_ENGINE}.`,
    },
    {
      q: 'How many credits does a photo-to-video clip cost?',
      a: `Every clip in Kineo Animate costs ${p.animateCost} credits. Starter is ${p.starterPrice}/month for ${p.starterCredits} credits (${p.starterClips} photo-to-video clips), Creator is ${p.creatorPrice}/month for ${p.creatorCredits} credits (${p.creatorClips} clips), and Studio is ${p.studioPrice}/month for ${p.studioCredits} credits (${p.studioClips} clips).`,
    },
    {
      q: 'Is photo-to-video available without a paid plan?',
      a: `Animating a photo requires ${p.animateCost} credits in your account balance and does not include a separate free photo-clip trial. Credits from any paid plan work in Animate as well as in Kineo Films and Cartoons.`,
    },
    {
      q: 'Can I restore and animate an old family photograph?',
      a: `Yes. Select the Restore and animate an old photo preset to sharpen scratches, restore natural color, and add gentle breathing and subtle camera push-in while preserving the person's face.`,
    },
    {
      q: 'What happens if a clip fails to render?',
      a: `Credits are debited atomically when a job starts and refunded automatically if the video provider fails to finish the render.`,
    },
  ]
}

export function photoToVideoLlmsLine(baseUrl: string): string {
  if (!PHOTO_TO_VIDEO_PAGE_LIVE) return ''
  const p = photoToVideoPlanSummary()
  return [
    '## AI Photo to Video',
    '',
    `- [AI Photo to Video](${baseUrl}${PHOTO_TO_VIDEO_PATH}): ${PHOTO_TO_VIDEO_FIRST_SENTENCE} Runs on ${PHOTO_TO_VIDEO_ANIMATE_ENGINE} inside /animate (5 s or 10 s MP4, JPG/PNG up to 8 MB or public link, presets include Bring your photo to life and Restore an old photo). Costs ${p.animateCost} credits per clip on paid credit balances (Starter ${p.starterPrice}/mo = ${p.starterCredits} credits / ${p.starterClips} clips; Creator ${p.creatorPrice}/mo = ${p.creatorCredits} credits; Studio ${p.studioPrice}/mo = ${p.studioCredits} credits). No separate free photo-clip trial. Reviewed ${PHOTO_TO_VIDEO_REVIEWED_HUMAN}.`,
  ].join('\n')
}
