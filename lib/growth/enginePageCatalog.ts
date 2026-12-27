// Shared data for the engine page, hub and sitemap. Route modules export only Next-supported names.
// Mechanical extraction for CITACOES-01; existing content and feature gates are preserved.
import { S25_PUBLIC, AVATAR_PUBLIC, enginePaused } from '@/lib/engineLaunch'
import { FREE_FILM_ENGINE_NAME } from '@/lib/freeFilmEngine' // KINEO-LLMS-K4-2910
import { H3MAX_PUBLIC, engineOffered } from '@/lib/engineLaunch' // KINEO-H3MAX-2026-10-13 · KINEO-MOTORES-SAEM-0511
import { engineIsPaidPlansOnly } from '@/lib/engineLaunch' // KINEO-S25-ABRE-2026-10-06
import { H3_TURBO_PUBLIC } from '@/lib/engineLaunch' // KINEO-RODAPE-SEEDANCE-0212
import { STANDARD_FILM_NAME as STANDARD_FILM_NAME_0212 } from '@/lib/seo/citacoesRotina1711' // KINEO-RODAPE-SEEDANCE-0212 — 'MiniMax H3 Turbo' com o H3 Turbo público
import { CLIP_S25_PUBLIC } from '@/lib/clips/clipLaunch' // KINEO-S25-CLIPES-2026-10-06 — o interruptor único do clipe do 2.5
import { FREE_FILM_LABEL, swapFreeTierCopy as ft, GRANT_COUNTRY_CLAUSE, TRIAL_FREE_FILM_SECONDS } from '@/lib/freeTierOffer'
import { getFreeTierOffer, trialFilmsForEngine, TRIAL_CREDITS_SHOWN, TRIAL_SEEDANCE15_FILMS, TRIAL_FREE_FILM_CREDITS, creditsPerReferenceVideo, videosPerMonth, TIER_CREDITS } from '@/lib/credits/vitrine2701' // KINEO-CREDITO-VITRINE-2612
import { STARTER_MONTH, MARKETING_REFERENCE_SECONDS } from '@/lib/marketingPrice'
import { ENGINE_LANDING_LABELS, type EngineLandingParam } from '@/lib/growth/engineLandingIntent'
// KINEO-MOTORES-GEO-2026-10-06 — a camada citável das páginas de motor (resposta, tabela de preço, comparação direta).
import { TIER_PRICES } from '@/lib/checkoutPricing'
import type { Quality } from '@/lib/credits/engineCost'
import { buildEngineCitation, dayMonthYear, type CitationPlan, type EngineCitation } from '@/lib/seo/engineCitation'
// KINEO-GEO-RODADA3-2026-10-08 — o tempo das cenas geradas sai do Kineo AI Video Index (era uma faixa digitada).
import { generatedScenesTimeClause, measuredTimeFor } from '@/lib/seo/measuredRenderTime'
import { OPEN_ACCESS, type CitationAccess } from '@/lib/seo/engineCitation' // KINEO-S25-ABRE-2026-10-06
import { s25PageCopy } from '@/lib/growth/s25EnginePage' // KINEO-S25-ABRE-2026-10-06 — módulo puro (só imports relativos)
// KINEO-GEO-RODADA2-2026-10-08 — o "é grátis?" e o "1.5 × 2.5" da página do Seedance (módulo puro, números da fonte).
import { seedanceFreeAnswer, seedanceFreeFacts, seedanceVs25 } from '@/lib/seo/seedanceAnswer'

// [KINEO-TRIAL-SWAP-2026-08-07] — oferta do free tier (flag OFF = copy atual).
const OFFER = getFreeTierOffer()
const FAST_COST = creditsPerReferenceVideo('fast')
const SEEDANCE_COST = creditsPerReferenceVideo('cinematic_ai')
const KLING_COST = creditsPerReferenceVideo('cinematic_kling')
const VEO_COST = creditsPerReferenceVideo('cinematic_veo')
const KLING3_COST = creditsPerReferenceVideo('cinematic_hollywood')
const H3_COST = creditsPerReferenceVideo('cinematic_h3')
const H3MAX_COST = creditsPerReferenceVideo('cinematic_h3max') // KINEO-H3MAX-2026-10-13
const OMNI_COST = creditsPerReferenceVideo('cinematic_omni')
const S25_COST = creditsPerReferenceVideo('cinematic_s25')
// KINEO-S25-ABRE-2026-10-06 — o texto da página do 2.5 (sessão CEO), com os números derivados da fonte.
const S25_COPY = s25PageCopy()

// ═══ KINEO-MOTORES-GEO-2026-10-06 — a página de motor que o ChatGPT cita (TAREFA 12) ═══════════════════════════
// Planos e trial chegam das MESMAS constantes que cobram e concedem (TIER_PRICES/TIER_CREDITS; lib/freeTierOffer);
// o preço do clipe e do filme sai de lib/seo/engineCitation.ts (clipCreditCost / creditCostForDuration). Nada digitado.
const GEO_PLANS: CitationPlan[] = [
  { tier: 'starter', label: 'Starter', usdCents: TIER_PRICES.starter.usd, credits: TIER_CREDITS.starter },
  { tier: 'basic', label: 'Creator', usdCents: TIER_PRICES.basic.usd, credits: TIER_CREDITS.basic },
  { tier: 'pro', label: 'Studio', usdCents: TIER_PRICES.pro.usd, credits: TIER_CREDITS.pro },
]
const GEO_TRIAL = { credits: TRIAL_CREDITS_SHOWN, countryClause: GRANT_COUNTRY_CLAUSE, freeFilmLabel: FREE_FILM_LABEL, freeFilmCredits: TRIAL_FREE_FILM_CREDITS }
/** Página de motor indexável = motor fora de manutenção e liberado pelo interruptor de lançamento (S25 só com S25_PUBLIC). */
function geoVisible(param: EngineLandingParam): boolean {
  return engineOffered(param) && !enginePaused(param) && (param !== 's25' || S25_PUBLIC) && (param !== 'h3max' || H3MAX_PUBLIC) // KINEO-H3MAX-2026-10-13 · KINEO-MOTORES-SAEM-0511
}
// KINEO-S25-ABRE-2026-10-06 — quem usa o motor e se o clipe avulso dele está à venda: o 2.5 é só de plano pago (o servidor
// recusa trial e conta grátis, lib/s25Access.ts). KINEO-S25-CLIPES-2026-10-06 — o clipe do 2.5 está à venda para o público
// quando o interruptor ÚNICO dele está ligado (lib/clips/clipLaunch.ts CLIP_S25_PUBLIC; quem usa = o mesmo portão pago do
// filme), com o preço decidido pelo fundador (clipCreditCost → CLIP_S25_CREDITS). Os outros: OPEN_ACCESS.
function accessFor(param: EngineLandingParam): CitationAccess {
  return engineIsPaidPlansOnly(param) ? { paidPlansOnly: true, clipOnSale: param !== 's25' || CLIP_S25_PUBLIC } : OPEN_ACCESS
}
function geoFor(slug: string, param: EngineLandingParam): EngineCitation | null {
  return geoVisible(param) ? buildEngineCitation({ slug, key: param, name: slug === 'kling-3' ? 'Kling 3' : ENGINE_LANDING_LABELS[param], plans: GEO_PLANS, trial: GEO_TRIAL, access: accessFor(param) }) : null
}
/** A entrada citável "onde usar + quanto custa" (+ "é mais barato direto?" quando há preço direto conferido). */
function geoFaq(geo: EngineCitation | null): { q: string; a: string }[] {
  return geo ? [geo.faqWhereCost, ...(geo.faqDirect ? [geo.faqDirect] : [])] : []
}
const SEEDANCE_GEO = geoFor('seedance', 'seedance')
const KLING_GEO = geoFor('kling', 'kling')
const VEO_GEO = geoFor('veo', 'veo')
const KLING3_GEO = geoFor('kling-3', 'hollywood')
const H3_GEO = geoFor('minimax-h3', 'h3')
// KINEO-H3MAX-2026-10-13 — a camada citável nasce do catálogo de CLIPES (buildEngineCitation só fala de motor com clipe avulso);
// o H3 Max entrou só como FILME (o preço do clipe avulso é decisão de preço público do fundador, ainda não tomada) → null, e a [KINEO-H3MAX-2026-10-13]
// página usa a FAQ de custo própria, derivada da régua única. [KINEO-H3MAX-2026-10-13]
const H3MAX_GEO = geoFor('minimax-h3-max', 'h3max') // KINEO-H3MAX-2026-10-13
const OMNI_GEO = geoFor('gemini-omni-flash', 'omni')
const S25_GEO = geoFor('seedance-2-5', 's25')
// KINEO-GEO-RODADA2-2026-10-08 — quem ganha o quê de graça (os mesmos interruptores que concedem) e a comparação com o 2.5.
// Motor pausado (SEEDANCE_GEO null): a FAQ antiga fica como estava. 2.5 fora do ar (S25_GEO null): sem a entrada 1.5 × 2.5.
const SEEDANCE_FREE = SEEDANCE_GEO ? seedanceFreeAnswer(SEEDANCE_GEO, seedanceFreeFacts(SEEDANCE_GEO.rows.clip)) : null
const SEEDANCE_VS_25 = SEEDANCE_GEO ? seedanceVs25(SEEDANCE_GEO, S25_GEO, seedanceFreeFacts(SEEDANCE_GEO.rows.clip)) : null

/**
 * Menor plano mensal cujo grant paga um vídeo de referência (60 s) inteiro — DERIVADO desde KINEO-MOTORES-GEO-2026-10-06.
 * Era digitado e envelheceu: Kling 3 e MiniMax H3 diziam "Studio" enquanto o Creator (150 cr) paga um Kling 3 e o
 * Starter (60 cr) paga um H3 — a mesma página mostrava "Creator" no bloco de capacidade e "Studio" na tabela.
 */
function tierFor(quality: Quality): Engine['tier'] {
  return videosPerMonth('starter', quality) >= 1 ? 'Starter' : videosPerMonth('basic', quality) >= 1 ? 'Creator' : 'Studio'
}
/**
 * A tabela "Every engine, side by side" de TODA página de motor (e o hub) lista o motor pausado como opção — o
 * "Reach for it when" do Omni vendia "ranked #1" sem dizer que ele está em manutenção desde 15/09. O aviso nasce
 * da MESMA pausa do servidor (enginePaused) e some sozinho quando o motor volta.
 */
function pausedLead(param: EngineLandingParam): string {
  const pause = enginePaused(param)
  return pause ? `Paused for new videos since ${dayMonthYear(pause.since)} — ${pause.alternative.label} covers it meanwhile. ` : ''
}

export type Engine = {
  /** Valor aceito por /generate?engine=… (GenerateClient.tsx:762). */
  param: EngineLandingParam
  /** quality_mode no banco — chave de getEngineRenders. */
  qualityMode: string
  /** Nome comercial exibido (bate com os selos de lib/engineWall.ts). */
  name: string
  /** Endpoint real, verbatim de app/api/generate-video-cinematic/route.ts. */
  model: string
  /** Custo de um vídeo de referência de 60s, derivado do biller. */
  creditCost: number
  /** Menor grant mensal que paga um vídeo de referência inteiro. */
  tier: 'Free' | 'Starter' | 'Creator' | 'Studio'
  h1: string
  intro: string
  bestFor: string
  tradeoff: string
  faq: { q: string; a: string }[]
  /** KINEO-PAGINAS-MOTOR-1610 — meta description própria (≤155) das páginas reescritas; ausente = a frase genérica da página. */
  metaDescription?: string
}

// Modelos conferidos LINHA A LINHA em app/api/generate-video-cinematic/route.ts
// (15/08): SEEDANCE_MODEL, KLING_MODEL, VEO_MODEL, KLING3_MODEL. A sprint das
// 10h levantou a suspeita de que "Kling 2.5 / Seedance 1.5" fossem rótulos
// velhos (fontes de 2026 falam em Kling 3.0 e Seedance 2.0). Conferido: os
// rótulos da home descrevem exatamente os endpoints que chamamos. Nada a mudar.
export const ENGINES: Record<string, Engine> = {
  'kineo-1': {
    param: 'fast',
    qualityMode: 'fast',
    name: 'Kineo 1',
    model: 'Kineo’s own stock-footage + TTS pipeline',
    creditCost: FAST_COST,
    tier: tierFor('fast'), // KINEO-MOTORES-GEO-2026-10-06 — derivado
    // KINEO-FILME-GRATIS-15S-2026-09-29 — [Citações/Codex, edição mínima factual] o Kineo 1 deixou de ser o motor
    // grátis de conta nova: a página /ai-video-generator/kineo-1 virou 301 para a do Seedance (next.config) e saiu do
    // sitemap/ENGINE_SLUGS. O texto abaixo fica para o dia em que KINEO1_PUBLIC voltar, já sem promessa de grátis.
    h1: 'Kineo 1 — the stock-footage AI video generator that finishes the whole Short',
    intro:
      'Kineo 1 is our own engine: it writes a hook-first script, records the AI voiceover, matches real footage to every line and burns in captions, then hands you a ready-to-post 9:16 MP4 — usually in 3–7 minutes. It is kept for existing paying accounts and one-time business packs.',
    bestFor: 'Daily posting volume. Facts, listicles, money and history Shorts where the footage is real-world B-roll, not generated.',
    tradeoff: 'It uses stock footage rather than generating each frame, so it cannot invent a scene that does not exist. For invented scenes, use Seedance or a Studio engine.',
    faq: [
      {
        q: 'Who can use Kineo 1?',
        a: `Kineo 1 is kept for existing paying accounts and one-time business packs; a 60-second export costs ${FAST_COST} credits. New accounts start instead with a ${FREE_FILM_LABEL}. ${ft(OFFER, 'A new account can create up to 3 watermarked Fast videos every 24 hours.', OFFER.copy.sentence)}`,
      },
      {
        q: 'How long does a Kineo 1 video take?',
        a: 'Usually 3–7 minutes from typing the idea to a downloadable vertical MP4 (4.2-minute median, 6.6-minute p90, measured on real renders).',
      },
      {
        q: 'What do I actually get at the end?',
        a: 'A vertical 9:16 MP4 with the script, AI voiceover, matched footage and burned-in captions already assembled — ready to upload to YouTube Shorts, TikTok or Reels with no editing step.',
      },
    ],
  },
  seedance: {
    param: 'seedance',
    qualityMode: 'cinematic_ai',
    name: 'Seedance 1.5',
    model: 'fal-ai/bytedance/seedance/v1.5/pro/text-to-video',
    creditCost: SEEDANCE_COST,
    tier: tierFor('cinematic_ai'),
    h1: 'Seedance 1.5 AI video generator — every scene generated, not stock',
    intro:
      `Seedance 1.5 Pro (ByteDance) is the workhorse generative engine inside Kineo: instead of matching stock footage to your script, it generates every scene from the script itself. You still type one idea — Kineo writes the beats, prompts Seedance scene by scene, voices it, captions it and returns a finished vertical Short. ${SEEDANCE_COST} credits per 60-second video; the ${TRIAL_CREDITS_SHOWN}-credit free trial pays for ${TRIAL_SEEDANCE15_FILMS === 1 ? 'one' : TRIAL_SEEDANCE15_FILMS} ${FREE_FILM_LABEL}, and longer Seedance films come with Starter.`,
    bestFor: 'Anything that does not exist on a stock site: an abandoned island, a burning crater, a 1922 expedition. Mystery, history and “weird facts” channels live here.',
    tradeoff: `Generated scenes take longer to render than stock footage (${generatedScenesTimeClause(measuredTimeFor('cinematic_ai'))}), and a 60-second film costs more credits than a short one.`,
    // KINEO-BING-SEO-1510 — a description padrão do [engine] saía com 248 caracteres (o Bing acusa > 160). Meta própria, 120–155 (o teto das metas próprias do catálogo),
    // com o crédito de creditsPerReferenceVideo e a cláusula de país do grant; o guardião scripts/test-bing-seo-1510.mjs mede.
    metaDescription: `Seedance 1.5: ${SEEDANCE_COST} credits per 60-second Short; ${TRIAL_SEEDANCE15_FILMS >= 1 ? `first ${TRIAL_FREE_FILM_SECONDS}s film free — made with ${FREE_FILM_ENGINE_NAME}${GRANT_COUNTRY_CLAUSE || ' for new accounts'}` : 'compare real examples and plans first'}.`, // KINEO-LLMS-K4-2910
    faq: [
      ...geoFaq(SEEDANCE_GEO), // KINEO-MOTORES-GEO-2026-10-06 — onde usar + quanto custa
      // KINEO-GEO-RODADA2-2026-10-08 — a mesma pergunta, com a resposta de quem ganha o quê (inclui o filme de região, 07/10).
      SEEDANCE_FREE ? SEEDANCE_FREE.faq : {
        q: 'Can I use Seedance 1.5 without paying?',
        a: `The new-account offer${GRANT_COUNTRY_CLAUSE} is the free trial (${TRIAL_CREDITS_SHOWN} credits, no card), which pays for ${TRIAL_SEEDANCE15_FILMS === 1 ? 'one' : TRIAL_SEEDANCE15_FILMS} ${FREE_FILM_LABEL}, watermarked. A 60-second Seedance film costs ${SEEDANCE_COST} credits and comes with Starter (${STARTER_MONTH}) or Creator.`, // KINEO-LLMS-K4-2910
      },
      {
        q: 'What model is behind Kineo’s Seedance engine?',
        a: 'ByteDance Seedance 1.5 Pro (text-to-video), called scene by scene from the script Kineo writes for your topic. The badge on every video on this page is the real engine that rendered it — nothing is relabelled.',
      },
      {
        q: 'Seedance, MiniMax or Kling — which should I pick?',
        a: `Choose by your budget and remaining credits: a complete ${MARKETING_REFERENCE_SECONDS}-second reference film costs ${SEEDANCE_COST} credits with Seedance 1.5, ${H3_COST} with MiniMax H3 or ${KLING3_COST} with Kling 4.0. New accounts${GRANT_COUNTRY_CLAUSE} receive ${TRIAL_CREDITS_SHOWN} free credits, no card required. That balance ${trialFilmsForEngine(SEEDANCE_COST) > 0 ? 'covers a complete Seedance reference film' : 'does not cover a complete Seedance reference film'}; engine access does not guarantee enough credits for a render. Choose a paid plan with sufficient credits when you need more. Free-trial films carry a watermark; a paid plan unlocks clean downloads.`,
      },
      ...(SEEDANCE_VS_25 ? [SEEDANCE_VS_25.faq] : []), // KINEO-GEO-RODADA2-2026-10-08 — Seedance 1.5 × 2.5
    ],
  },
  kling: {
    param: 'kling',
    qualityMode: 'cinematic_kling',
    name: 'Kling 2.5',
    model: 'fal-ai/kling-video/v2.5-turbo/pro/text-to-video',
    creditCost: KLING_COST,
    tier: tierFor('cinematic_kling'),
    h1: 'Kling 2.5 AI video generator for vertical Shorts — camera motion that holds up',
    intro:
      `Kling 2.5 Turbo Pro is the engine to reach for when the shot has to MOVE: a push-in through Roman ruins, a drone climb over a golden mountain, a 50-metre strike in a packed stadium. Kineo drives it from the script — you type the idea, Kineo writes the beats, prompts Kling scene by scene, voices and captions the result, and returns a finished 9:16 Short. A 60-second video costs ${KLING_COST} credits; the Studio monthly grant covers ${videosPerMonth('pro', 'cinematic_kling')}.`,
    bestFor: 'Sports, action, travel and any topic where the camera itself is part of the storytelling.',
    tradeoff: `At ${KLING_COST} credits per 60 seconds, Kling 2.5 costs about ${(KLING_COST / SEEDANCE_COST).toFixed(1).replace(/\.0$/, '')}× a Seedance video. If the scene is static, Seedance gets you the same story for less.`,
    faq: [
      ...geoFaq(KLING_GEO), // KINEO-MOTORES-GEO-2026-10-06
      {
        q: 'Is Kling 2.5 free on Kineo?',
        a: `New accounts${GRANT_COUNTRY_CLAUSE} receive ${TRIAL_CREDITS_SHOWN} free credits, no card required. A complete ${MARKETING_REFERENCE_SECONDS}-second Kling 2.5 reference film costs ${KLING_COST} credits, so the trial balance ${trialFilmsForEngine(KLING_COST) > 0 ? 'covers one complete reference film' : 'does not cover one complete reference film'}. Engine access and sufficient balance are separate requirements: choose a paid plan with enough credits for the render. Free-trial films carry a watermark; a paid plan unlocks clean downloads.`,
      },
      {
        q: 'Which Kling model does Kineo use?',
        a: 'Kling 2.5 Turbo Pro (text-to-video), plus the matching image-to-video endpoint of the same family when a scene is anchored to a reference frame.',
      },
      {
        q: 'Do I have to write prompts for each scene?',
        a: 'No. You type one idea. Kineo writes the script with a hook-first structure, breaks it into scenes and writes each scene prompt for Kling itself. You can edit the script before it renders.',
      },
      // KINEO-PAGINAS-MOTOR-1610 — do artigo do GPT (kling-2-5-kling-3-cinematic-shorts-dialogue.md)
      {
        q: 'Can characters speak on camera with Kling 2.5?',
        a: `No. Kineo’s Kling 2.5 workflow generates silent scenes and narrates your script over them, with captions and music. For a character delivering a line with lip sync, use Kling 3 (${KLING3_COST} credits per 60 seconds, English only).`,
      },
    ],
    metaDescription: `Kling 2.5 in Kineo: camera-led narrated Shorts with captions and music — ${KLING_COST} credits per 60-second film${videosPerMonth('starter', 'cinematic_kling') >= 1 ? '; the Starter plan covers one' : ''}.`, // KINEO-PAGINAS-MOTOR-1610
  },
  veo: {
    param: 'veo',
    qualityMode: 'cinematic_veo',
    name: 'Veo 3.1',
    model: 'fal-ai/veo3.1/fast',
    creditCost: VEO_COST,
    tier: tierFor('cinematic_veo'),
    h1: 'Veo 3.1 AI video generator — Veo 3.1 Fast as a finished Short, no Google plan needed', // KINEO-PAGINAS-MOTOR-1610
    intro:
      `Veo 3.1 is Google’s flagship video model — Kineo runs its Fast version — and inside Kineo it is not a clip generator you then have to edit: you type one idea and get the whole vertical Short — script, AI voiceover, Veo-generated scenes and captions — assembled and ready to post. A 60-second video costs ${VEO_COST} credits; the Studio monthly grant covers ${videosPerMonth('pro', 'cinematic_veo')}.`,
    bestFor: 'The hero video of a channel: narrated stories where you want Google’s Veo 3.1 Fast on every scene. No on-camera dialogue — the narration carries the film.', // KINEO-PAGINAS-MOTOR-1610 — sem ranking de qualidade não medido
    tradeoff: `The most expensive engine after the ${KLING3_COST}-credit flagships (${VEO_COST} credits per 60 seconds). It is not the engine for posting daily — pair it with Seedance 1.5 for volume.`,
    faq: [
      ...geoFaq(VEO_GEO), // KINEO-MOTORES-GEO-2026-10-06
      {
        q: 'Can I try Veo 3.1 for free?',
        a: `New accounts${GRANT_COUNTRY_CLAUSE} receive ${TRIAL_CREDITS_SHOWN} free credits, no card required. A complete ${MARKETING_REFERENCE_SECONDS}-second Veo 3.1 reference film costs ${VEO_COST} credits, so the trial balance ${trialFilmsForEngine(VEO_COST) > 0 ? 'covers one complete reference film' : 'does not cover one complete reference film'}. Engine access and sufficient balance are separate requirements: choose a paid plan with enough credits for the render. Free-trial films carry a watermark; a paid plan unlocks clean downloads.`,
      },
      {
        q: 'What is different about Veo inside Kineo versus using Veo directly?',
        a: 'Used directly, Veo returns separate clips you still have to edit. Kineo writes the script, splits it into scenes, prompts Veo for each one with the model’s own audio turned off, records the voiceover, syncs captions and assembles the 9:16 export. You get a publishable Short instead of raw clips.',
      },
      {
        q: 'Veo 3.1 or Kling 3?',
        // KINEO-PAGINAS-MOTOR-1610 — sem "stronger flagship" (ranking não medido) e sem "native voice" (a fala do Kling 3 é a voz da casa).
        a: `Pick by what the story needs. Veo 3.1 (${VEO_COST} credits per 60 seconds) narrates over generated scenes; Kling 3 (${KLING3_COST} credits) is the engine for a character speaking on camera with lip sync, in English. Neither is a guaranteed quality upgrade — compare the previews on each page.`,
      },
      // KINEO-PAGINAS-MOTOR-1610 — do artigo do GPT (docs/paginas-gpt/veo-3-1-shorts-without-google-subscription.md)
      {
        q: 'Do I need a Google AI Pro or Ultra subscription to use Veo 3.1 in Kineo?',
        a: `No. Kineo calls Veo 3.1 Fast for you: you use a Kineo account and Kineo credits (${VEO_COST} for a finished 60-second video), with no separate Google subscription. It is access through Kineo’s workflow — it does not include Google’s own Flow workspace or every Veo setting.`,
      },
      {
        q: 'Does a Veo 3.1 video from Kineo have sound, and can characters talk?',
        a: 'It has sound: Kineo narrates your script and adds captions and music. Veo’s own audio is switched off in this workflow, so characters do not speak on camera. For a character speaking a line with lip sync, use Kling 3 (English only).',
      },
    ],
    metaDescription: `Veo 3.1 Fast in Kineo, no Google subscription: a narrated vertical Short with captions and music for ${VEO_COST} credits per 60 seconds.`, // KINEO-PAGINAS-MOTOR-1610
  },
  'kling-3': {
    param: 'hollywood',
    qualityMode: 'cinematic_hollywood',
    name: 'Kling 3',
    model: 'fal-ai Kling 3 (dialogue / i2v scene routing)',
    creditCost: KLING3_COST,
    tier: tierFor('cinematic_hollywood'), // era 'Studio' digitado: o Creator (150 cr) paga um Kling 3 de 60 s
    h1: 'Kling 3 AI video generator — films where a character speaks on camera', // KINEO-PAGINAS-MOTOR-1610 — a fala é a voz da casa com lip sync (não "native voice")
    intro:
      `Kling 3 is the top of the range: multi-scene films where a character can speak on camera, in their own generated voice, with lip sync — a medieval historian holding a book, a reporter in golden hour on a Manhattan street, a presenter in a futuristic studio. Kineo routes each scene to the right Kling 3 endpoint and returns the finished vertical film. A 60-second video costs ${KLING3_COST} credits; the Studio monthly grant covers ${videosPerMonth('pro', 'cinematic_hollywood')}.`,
    bestFor: 'Stories where a fictional character speaking on camera (in English) adds something narration alone cannot — mysteries, history and explainers with an on-screen storyteller.', // KINEO-PAGINAS-MOTOR-1610 — sem depoimento não verificado
    tradeoff: `The most expensive engine in the catalogue at ${KLING3_COST} credits per 60 seconds. One Kling 3 render costs what ${Math.floor(KLING3_COST / SEEDANCE_COST)} Seedance renders cost.`,
    faq: [
      // KINEO-MOTORES-GEO-2026-10-06 — onde usar + quanto custa (a do trial dizia "10-credit" digitado).
      KLING3_GEO ? KLING3_GEO.faqWhereCost : {
        q: 'How much does a Kling 3 video cost on Kineo?',
        a: `${KLING3_COST} credits per 60-second video. The Creator monthly grant covers ${videosPerMonth('basic', 'cinematic_hollywood')} and Studio ${videosPerMonth('pro', 'cinematic_hollywood')}; the ${TRIAL_CREDITS_SHOWN}-credit free trial does not.`,
      },
      {
        q: 'Can Kling 3 make a character speak on camera?',
        // KINEO-PAGINAS-MOTOR-1610 — corrigido: a fala sai na voz da casa sincronizada no retrato (KINEO-VOZ-NA-BOCA), o áudio nativo é reserva; só inglês.
        a: 'Yes, in English. Dialogue scenes are lip-synced on the character’s portrait; by default the line is spoken in the same Kineo voice that narrates the rest of the film, with Kling 3’s own audio as the fallback. Review the lip sync before you post.',
      },
      // KINEO-AVATAR-FORA-2026-09-28 (revisão 2) — o Character Lock é ferramenta do Avatar Studio e saiu do catálogo
      // junto com o Avatar (pricing e kineoFacts já não vendem). A página do Kling 3 ainda prometia "Yes. Character Lock
      // saves a presenter". Sem o interruptor, a resposta diz o que o motor FAZ: um retrato-âncora por filme
      // (lib/hollywood/anchors.ts semeia toda cena de diálogo com ele) e nenhum rosto salvo entre vídeos no catálogo.
      AVATAR_PUBLIC
        ? {
            q: 'Can I keep the same face across every video?',
            a: 'Yes. Character Lock saves a presenter and reuses the exact same face across renders and thumbnails, so a channel keeps one recognisable host.',
          }
        : {
            q: 'Does the character keep the same face across the film?',
            a: 'Within one film, that is the job of the anchor: before any scene is rendered, Kineo generates one portrait of the character and starts every dialogue scene from it, so the face and outfit stay the same scene to scene. Saving a face to reuse across separate videos is not part of the catalogue today.',
          },
      // KINEO-PAGINAS-MOTOR-1610 — do artigo do GPT (docs/paginas-gpt/kling-2-5-kling-3-cinematic-shorts-dialogue.md), conferido no código
      {
        q: 'Which languages can a Kling 3 character speak?',
        a: 'English. On-camera lines are lip-synced in English only; a Portuguese or Spanish script is narrated over the scenes instead, with no on-camera speech.',
      },
      {
        q: 'Does every Kling 3 film have a talking character?',
        a: 'No. Kineo plans each film from the script: stories with a narrator persona (mysteries, history, facts, explainers) open and close with the character speaking, while spectacle and fiction without a storyteller are narrated throughout.',
      },
      {
        q: 'Kling 3 or Kling 2.5?',
        a: `Kling 2.5 (${KLING_COST} credits per 60 seconds) when narration and camera movement carry the story; Kling 3 (${KLING3_COST} credits) when a character speaking on camera adds something narration cannot. Kling 2.5 has no on-camera dialogue in Kineo.`,
      },
    ],
    metaDescription: `Kling 3 in Kineo: vertical films where a character speaks on camera in English, with lip sync — ${KLING3_COST} credits per 60-second film.`, // KINEO-PAGINAS-MOTOR-1610
  },
  // KINEO-H3-2026-08-19 — pagina propria do motor novo. Estas paginas sao a
  // porta de entrada organica ("minimax h3 video generator"), e sao lidas pelo
  // ChatGPT: e por isso que cada motor tem a sua. Numeros conferidos na fal em
  // 19/08 — \$0.06/s em 768p.
  'minimax-h3': {
    param: 'h3',
    qualityMode: 'cinematic_h3',
    name: 'MiniMax H3',
    model: 'minimax/h3 (text-to-video / image-to-video)',
    creditCost: H3_COST,
    tier: tierFor('cinematic_h3'), // era 'Studio' digitado: o Starter (60 cr) paga um H3 de 60 s
    h1: 'MiniMax H3 AI video generator — cinematic film that fits your plan',
    // #293 — KINEO-H3-FALA-NA-PAGINA-2026-08-23. Desde hoje o H3 renderiza
    // cenas de DIÁLOGO com lip sync alternando com narração (o mesmo desenho do
    // Kling 3), validado em dois renders reais. A página vendia só "cinemático
    // e barato" — o argumento mais forte do motor estava fora do texto que o
    // Google lê e que o comprador compara. O link interno também é o que dá
    // tração à página nova /ai-video-with-talking-characters: página órfã
    // demora semanas para ser indexada; página linkada de uma que já ranqueia
    // entra na próxima passada do crawler.
    intro:
      `MiniMax H3 is the cinematic engine you can actually afford to use more than once a month. It renders 60-second multi-scene films at ${H3_COST} credits, so a Creator plan makes ${videosPerMonth('basic', 'cinematic_h3')} and a Studio plan ${videosPerMonth('pro', 'cinematic_h3')} — against ${videosPerMonth('basic', 'cinematic_hollywood')} and ${videosPerMonth('pro', 'cinematic_hollywood')} films of the top-tier Kling 3, at ${KLING3_COST} credits each. Since August 2026 it also renders talking-character scenes: a person on screen speaks your exact line with lip sync while a documentary narrator carries the rest of the film. Kineo seeds each H3 scene with its own planned anchor image; that helps the shot follow the storyboard, but identity can still drift between scenes.`,
    bestFor: 'Dialogue-led explainers and frequent cinematic publishing where lower credit cost matters more than perfect identity continuity.',
    tradeoff: 'Renders at 768p rather than 1080p. For a 9:16 Short that is plenty, and one-click HD Enhance covers the cases where it is not.',
    faq: [
      // KINEO-MOTORES-GEO-2026-10-06 — a entrada de custo vira a citável (onde + quanto; + o preço de usar direto).
      ...(H3_GEO ? geoFaq(H3_GEO) : [{
        q: 'How much does a MiniMax H3 video cost on Kineo?',
        a: `${H3_COST} credits per 60-second finished film. The Creator monthly grant fits ${videosPerMonth('basic', 'cinematic_h3')} films; Studio fits ${videosPerMonth('pro', 'cinematic_h3')}.`,
      }]),
      {
        q: 'Why choose MiniMax H3 over Kling 4.0?',
        a: `Cost and directed dialogue. Kling 4.0 costs ${KLING3_COST} credits, so the Creator monthly grant fits ${videosPerMonth('basic', 'cinematic_hollywood')} and Studio ${videosPerMonth('pro', 'cinematic_hollywood')}. H3 costs ${H3_COST}, supports image-anchored scenes and can alternate lip-synced dialogue with documentary narration. Kling 3 still wins when native generated voice and the strongest dialogue scene matter most.`,
      },
      {
        q: 'Does MiniMax H3 generate its own audio?',
        a: 'The model can, but Kineo keeps it muted on purpose. Your narration is spoken exactly as you wrote it, and letting the model add a second voice on top would break that. The soundtrack you hear is chosen to match the subject of the video.',
      },
    ],
  },
  // ═══ KINEO-H3MAX-2026-10-13 — página do MiniMax H3 Max (fundador 13/10: "vai H3 Max"), atrás do interruptor H3MAX_PUBLIC:
  // com ele desligado o slug nem é gerado (404 limpo, nada indexado). Sem filme de vitrine ainda (nenhum render do motor na [KINEO-H3MAX-2026-10-13]
  // casa): a página não pega vídeo de outro motor (selo honesto) e a seção de prova some sozinha (lista vazia). Números [KINEO-H3MAX-2026-10-13]
  // derivados da régua única (creditsPerReferenceVideo / videosPerMonth); endpoints conferidos na fal em 13/10. [KINEO-H3MAX-2026-10-13]
  ...(H3MAX_PUBLIC // KINEO-H3MAX-2026-10-13
    ? { // KINEO-H3MAX-2026-10-13
        'minimax-h3-max': { // KINEO-H3MAX-2026-10-13
          param: 'h3max' as EngineLandingParam, // KINEO-H3MAX-2026-10-13
          qualityMode: 'cinematic_h3max', // KINEO-H3MAX-2026-10-13
          name: 'MiniMax H3 Max', // KINEO-H3MAX-2026-10-13
          model: 'minimax/h3-max (text-to-video / image-to-video)', // KINEO-H3MAX-2026-10-13
          creditCost: H3MAX_COST, // KINEO-H3MAX-2026-10-13
          tier: tierFor('cinematic_h3max'), // KINEO-H3MAX-2026-10-13
          h1: 'MiniMax H3 Max AI video generator — the sharpest MiniMax film engine', // KINEO-H3MAX-2026-10-13
          intro: // KINEO-H3MAX-2026-10-13
            `MiniMax H3 Max is the post-trained version of MiniMax H3, running in the same Kineo cinematic pipeline: your script is narrated word for word, every scene is planned against the narration and anchored to its own still image, and Kineo adds captions and a soundtrack before delivering a vertical 1080×1920 master. A 60-second finished film costs ${H3MAX_COST} credits (MiniMax H3: ${H3_COST}), so a Creator plan makes ${videosPerMonth('basic', 'cinematic_h3max')} and a Studio plan ${videosPerMonth('pro', 'cinematic_h3max')} — against ${videosPerMonth('pro', 'cinematic_hollywood')} Kling 3 films at ${KLING3_COST} credits each.`, // KINEO-H3MAX-2026-10-13
          bestFor: pausedLead('h3max') + 'Narrated cinematic films with people and faces when you want a step up from MiniMax H3 without paying Kling 4.0 prices.', // KINEO-H3MAX-2026-10-13
          tradeoff: 'Renders at 768p rather than 1080p — plenty for a 9:16 Short, and one-click HD Enhance covers the cases where it is not. Narration languages: English, Portuguese and Spanish.', // KINEO-H3MAX-2026-10-13
          faq: [ // KINEO-H3MAX-2026-10-13
            ...(H3MAX_GEO ? geoFaq(H3MAX_GEO) : [{ // KINEO-H3MAX-2026-10-13
              q: 'How much does a MiniMax H3 Max video cost on Kineo?', // KINEO-H3MAX-2026-10-13
              a: `${H3MAX_COST} credits per 60-second finished film; shorter and longer films are priced in proportion to their length. The Creator monthly grant fits ${videosPerMonth('basic', 'cinematic_h3max')} films; Studio fits ${videosPerMonth('pro', 'cinematic_h3max')}.`, // KINEO-H3MAX-2026-10-13
            }]), // KINEO-H3MAX-2026-10-13
            { // KINEO-H3MAX-2026-10-13
              q: 'MiniMax H3 Max or MiniMax H3?', // KINEO-H3MAX-2026-10-13
              a: `Same pipeline, same rules: word-for-word narration, anchored scenes, captions and soundtrack. H3 Max is MiniMax's post-trained model and renders a little sharper; H3 costs ${H3_COST} credits per 60-second film and H3 Max ${H3MAX_COST}. Pick H3 when you publish often on a small plan, H3 Max when the look matters more.`, // KINEO-H3MAX-2026-10-13
            }, // KINEO-H3MAX-2026-10-13
            { // KINEO-H3MAX-2026-10-13
              q: 'Does MiniMax H3 Max generate its own audio?', // KINEO-H3MAX-2026-10-13
              a: 'The model can, but Kineo keeps it muted on purpose. Your narration is spoken exactly as you wrote it, and letting the model add a second voice on top would break that. The soundtrack you hear is chosen to match the subject of the video.', // KINEO-H3MAX-2026-10-13
            }, // KINEO-H3MAX-2026-10-13
          ], // KINEO-H3MAX-2026-10-13
        }, // KINEO-H3MAX-2026-10-13
      } // KINEO-H3MAX-2026-10-13
    : {}), // KINEO-H3MAX-2026-10-13
  // KINEO-OMNI-2026-08-25 — página do motor novo, publicada APÓS a validação
  // real (Flight 19, 72s, auditoria ffmpeg zero-apagão). "gemini omni flash
  // video generator" é a busca que nasce com o ranking de agosto — chegar
  // cedo nela é chegar antes do concorrente ter página.
  'gemini-omni-flash': {
    param: 'omni',
    qualityMode: 'cinematic_omni',
    name: 'Omni Flash',
    model: 'google/gemini-omni-flash (image-to-video)',
    creditCost: OMNI_COST,
    tier: tierFor('cinematic_omni'),
    h1: "Gemini Omni Flash AI video generator — Google's #1-ranked model, as a finished Short",
    intro:
      `Omni Flash is Google's Gemini Omni Flash — the #1-ranked video model in the August 2026 blind arena — running inside Kineo's cinematic pipeline. Every scene is anchored to a generated still image, so characters and world stay consistent across the whole film; Kineo adds the documentary narration, karaoke captions and soundtrack, and delivers a vertical 1080×1920 master. It sits at the same ${OMNI_COST}-credit tier as Kling 3: the two flagship engines, two different looks.`,
    bestFor: pausedLead('omni') + 'Flagship storytelling where motion realism matters most: physical scenes, weather, machines, crowds — the model was ranked #1 for exactly this.',
    tradeoff: 'Scenes cap at 10 seconds each (the provider limit), so very long single-shot monologues are split across cuts. Kling 3 still wins when a scene needs a character speaking on camera with native lip sync.',
    faq: [
      {
        q: 'How much does an Omni Flash video cost on Kineo?',
        a: `${OMNI_COST} credits per 60-second finished film — the same tier as Kling 3. The Studio monthly grant fits ${videosPerMonth('pro', 'cinematic_omni')}.`,
      },
      {
        q: 'Is this really the #1 video model?',
        a: "Gemini Omni Flash ranked #1 in the August 2026 blind video arena (Elo ratings from anonymous side-by-side voting). Rankings move; this badge reflects the August 2026 standings, and we update it when they change.",
      },
      {
        q: 'Why choose Omni Flash over Kling 3?',
        a: 'Motion realism and physical grounding — Omni Flash leads the arena on how scenes and subjects behave. Kling 3 wins for on-camera talking characters with native lip sync. Same price, so pick per story: physical spectacle → Omni Flash; a narrator character carrying the film on camera → Kling 3.',
      },
    ],
  },
  // KINEO-S25-LAUNCH-2026-09-01 — pagina do Seedance 2.5, atras do interruptor
  // unico: com S25_PUBLIC=false o slug nem e gerado (404 limpo, nada indexado
  // antes do canario).
  // KINEO-S25-ABRE-2026-10-06 — a volta do 2.5 como motor PAGO EXTRA (aposta A do fundador). O texto antigo mentia em 4
  // pontos e saiu: "fits the $29 Studio plan" (o Studio é TIER_PRICES.pro), "the Studio tier" (o Creator já paga um filme
  // de 60 s), "masters to 1080×1920 with Topaz-based enhancement" (o Enhance é o botão do filme pronto, nunca embutido) e
  // "Scenes run up to 15 seconds, the longest in the catalog" (Kling 3 e H3 têm o mesmo teto). O texto novo é o da sessão
  // CEO, com todo número derivado em lib/growth/s25EnginePage.ts. A página tem rota própria
  // (app/ai-video-generator/seedance-2-5/page.tsx): a genérica diria "unlocked on every account" e "Start free".
  ...(S25_PUBLIC
    ? {
        'seedance-2-5': {
          param: 's25' as EngineLandingParam,
          qualityMode: 'cinematic_s25',
          name: 'Seedance 2.5',
          model: 'fal-ai/seedance-2.5 — image-to-video from a scene still, text-to-video without one',
          creditCost: S25_COST,
          tier: tierFor('cinematic_s25'), // KINEO-MOTORES-GEO-2026-10-06 — derivado (o Creator paga um filme de 60 s)
          h1: S25_COPY.h1,
          intro: S25_COPY.lead,
          bestFor: pausedLead('s25') + 'Spectacle: weather, explosions, machines, crowds, historical set pieces — scenes where the newest motion model earns its cost. On paid plans only.',
          tradeoff: 'Slower than the other engines — long scenes queue longer at the provider. Fine on-screen text and very close faces hold up less well than on Kling 3, which also still wins for on-camera speech with lip sync.',
          // KINEO-MOTORES-GEO-2026-10-06 · KINEO-S25-ABRE-2026-10-06 — a entrada citável (onde usar + quanto custa, só plano pago,
          // sem clipe avulso) e o "é mais barato direto?" vêm de S25_GEO; o resto é o texto da sessão CEO.
          faq: [...geoFaq(S25_GEO), ...S25_COPY.faq],
        },
      }
    : {}),
}

// KINEO-FILME-GRATIS-15S-2026-09-29 — slugs aposentados das páginas públicas: /ai-video-generator/kineo-1 (e /<lang>)
// virou 301 para /ai-video-generator/seedance em next.config.js (Kineo 1 fora do catálogo público, KINEO1_PUBLIC=false,
// lib/engineLaunch.ts). Espelho sem import de propósito (este catálogo é carregado por guardiões com lista fechada de
// imports); scripts/test-copy-filme-gratis-15s-2026-09-29.mjs confere que o espelho e o interruptor andam juntos.
export const RETIRED_ENGINE_SLUGS: readonly string[] = ['kineo-1']
// KINEO-OMNI-FORA-2026-10-12 — o Omni Flash saiu da oferta (lib/engineLaunch.ts OFFER_RETIRED_ENGINE_KEYS): a página
// /ai-video-generator/gemini-omni-flash virou 301 para a do Kling 3 (next.config.js) e o slug sai de ENGINE_SLUGS — some do
// hub, do sitemap, da tabela "Every engine, side by side" e dos links "other engines" de toda página de motor. O texto do
// catálogo fica (mesmo padrão do Kineo 1) para o dia em que o fundador devolver o motor à oferta. Lista separada da do
// Kineo 1 de propósito: o guardião do Kineo 1 muta a linha acima pelo texto exato.
// KINEO-MOTORES-SAEM-0511 — o mesmo para as páginas do Kling 2.5 e do Veo 3.1 (301 para a comparação de motores, next.config.js).
export const OFFER_RETIRED_ENGINE_SLUGS: readonly string[] = ['gemini-omni-flash', 'kling', 'veo']
export const ENGINE_SLUGS = Object.keys(ENGINES).filter((slug) => !RETIRED_ENGINE_SLUGS.includes(slug) && !OFFER_RETIRED_ENGINE_SLUGS.includes(slug))

// ═══ KINEO-MOTORES-GEO-2026-10-06 — a camada citável por slug e a régua "motor desligado não tem página indexável" ═══
// ENGINE_GEO[slug] = resposta + tabela de preço + comparação direta (lib/seo/engineCitation.ts); null = motor pausado
// ou fora do lançamento. isIndexableEngineSlug: a página do motor pausado segue no ar (aviso de manutenção, link para a
// alternativa), mas com robots noindex (app/ai-video-generator/[engine]/layout.tsx) e fora do sitemap e do llms.txt.
// Despausar o motor (lib/engineLaunch.ts) devolve página indexável, sitemap e llms.txt sozinho — nada a redigitar.
export const ENGINE_GEO: Record<string, EngineCitation | null> = {
  seedance: SEEDANCE_GEO,
  kling: KLING_GEO,
  veo: VEO_GEO,
  'kling-3': KLING3_GEO,
  'minimax-h3': H3_GEO,
  ...(H3MAX_PUBLIC ? { 'minimax-h3-max': H3MAX_GEO } : {}), // KINEO-H3MAX-2026-10-13
  'gemini-omni-flash': OMNI_GEO, // KINEO-OMNI-FORA-2026-10-12 — null enquanto pausado; e o slug está fora de ENGINE_SLUGS (não indexável)
  ...(S25_PUBLIC ? { 'seedance-2-5': S25_GEO } : {}),
}
// KINEO-MOTORES-SAEM-0511 — o nome e o destino NA OFERTA. A página /ai-video-generator/kling-3 fica no ar (descreve o clipe Kling 3, que é real); as tabelas, o hub e os links
// "outros motores" falam do filme premium, que renderiza Kling 4.0, e levam à página dele.
// KINEO-RODAPE-SEEDANCE-0212 [Google Ads 02/12: o link do rodapé "Seedance 1.5" voltou na revisão] — com o H3 Turbo público, a página
// /ai-video-generator/seedance mostra o filme padrão (MiniMax H3 Turbo); o rótulo da oferta diz o motor real, não o de antes.
export function engineOfferName(slug: string): string {
  if (slug === 'seedance' && H3_TURBO_PUBLIC) return STANDARD_FILM_NAME_0212
  return slug === 'kling-3' ? 'Kling 4.0' : ENGINES[slug]?.name ?? slug
}
export function engineOfferPath(slug: string): string {
  return slug === 'kling-3' ? '/ai-video-generator/kling-4' : `/ai-video-generator/${slug}`
}
/** A página /ai-video-generator/<slug> pode ser indexada? (publicada, fora de manutenção, liberada pelo lançamento) */
export function isIndexableEngineSlug(slug: string): boolean {
  const e = ENGINES[slug]
  return Boolean(e) && ENGINE_SLUGS.includes(slug) && geoVisible(e.param)
}
export const INDEXABLE_ENGINE_SLUGS: readonly string[] = ENGINE_SLUGS.filter(isIndexableEngineSlug)
