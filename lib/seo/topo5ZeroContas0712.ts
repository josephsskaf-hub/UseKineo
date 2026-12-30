// KINEO-TOPO-5-ZERO-CONTAS-0712 — conserto acima da dobra das próximas 5 páginas de maior visita humana e 0% de cadastro
// na Q1 (115 visitas/14d desperdiçadas em RESULTADOS-CONSULTAS-0712.md:79-86):
//   1. /seedance-vs-veo-vs-kling       (32 visitas -> 0 contas)
//   2. /free-ai-shorts-generator       (27 visitas -> 0 contas)
//   3. /youtube-shorts-rpm-by-niche    (23 visitas -> 0 contas)
//   4. /how-much-does-tiktok-pay       (18 visitas -> 0 contas)
//   5. /can-you-monetize-ai-videos     (15 visitas -> 0 contas)
//
// REGRA (DONO-FOTO-SO-DO-MUITO-IMPORTANTE-0712): todas as 5 chaves nascem OFF (`false`) — produção 100% idêntica à main
// byte a byte até revisão e abertura. Zero preço literal (deriva de STARTER_MO), "free" sempre com GRANT_COUNTRY_CLAUSE,
// selo do motor sempre fora do vídeo e lido de houseFilms(), 0 texto citado apagado.
import { GRANT_COUNTRY_CLAUSE, TRIAL_FREE_FILM_SECONDS } from '@/lib/freeTierOffer'
import { STARTER_MO } from '@/lib/marketingPrice'
import { houseFilms, type HouseFilm } from '@/lib/seo/houseFilmIdeas'

export const TOPO_5_ZERO_CONTAS_0712_MARK = 'KINEO-TOPO-5-ZERO-CONTAS-0712'

export type Topo5ZeroKey =
  | 'seedanceVsVeoVsKling'
  | 'freeAiShortsGenerator'
  | 'youtubeShortsRpmByNiche'
  | 'howMuchDoesTiktokPay'
  | 'canYouMonetizeAiVideos'

/** 5 chaves independentes — 4 ligadas (TREM-2-COM-4-CHAVES-LIGADAS-0712); seedanceVsVeoVsKling segue false até item 3 do Preço B. */
export const TOPO_5_ZERO_CONTAS_FLAGS: Readonly<Record<Topo5ZeroKey, boolean>> = {
  seedanceVsVeoVsKling: false,
  freeAiShortsGenerator: true,
  youtubeShortsRpmByNiche: true,
  howMuchDoesTiktokPay: true,
  canYouMonetizeAiVideos: true,
}

export const TOPO5_SEEDANCE_VS_ENABLED = TOPO_5_ZERO_CONTAS_FLAGS.seedanceVsVeoVsKling
export const TOPO5_FREE_SHORTS_ENABLED = TOPO_5_ZERO_CONTAS_FLAGS.freeAiShortsGenerator
export const TOPO5_RPM_ENABLED = TOPO_5_ZERO_CONTAS_FLAGS.youtubeShortsRpmByNiche
export const TOPO5_TIKTOK_PAY_ENABLED = TOPO_5_ZERO_CONTAS_FLAGS.howMuchDoesTiktokPay
export const TOPO5_MONETIZE_ENABLED = TOPO_5_ZERO_CONTAS_FLAGS.canYouMonetizeAiVideos

export const TOPO_5_KEYS: readonly Topo5ZeroKey[] = [
  'seedanceVsVeoVsKling',
  'freeAiShortsGenerator',
  'youtubeShortsRpmByNiche',
  'howMuchDoesTiktokPay',
  'canYouMonetizeAiVideos',
]

export interface Topo5ZeroSpec {
  readonly key: Topo5ZeroKey
  readonly path: string
  readonly campaign: string
  readonly cardEyebrow: string
  readonly cardTitle: string
  readonly cardLead: string
  readonly pricingLabel: string
  readonly ctaLabel: string
  readonly defaultPrompt: string
  readonly houseFilmId: string
  readonly navActionHref: string
  readonly navActionLabel: string
}

export const TOPO_5_ZERO_SPECS: Readonly<Record<Topo5ZeroKey, Topo5ZeroSpec>> = {
  seedanceVsVeoVsKling: {
    key: 'seedanceVsVeoVsKling',
    path: '/seedance-vs-veo-vs-kling',
    campaign: 'conv3012_seedance-vs-veo-vs-kling',
    cardEyebrow: 'Test an engine on your own idea · 9:16 vertical',
    cardTitle: 'Turn one topic or script into a narrated Short now',
    cardLead:
      'Skip generic demo reels. Enter your own premise or script, pick the video engine inside Studio, and get generated scenes, voiceover, and burned-in captions in one MP4.',
    pricingLabel: 'See plans & pricing →',
    ctaLabel: 'Open Studio with this idea →',
    defaultPrompt: 'In 1971 a passenger jumped from a plane over Oregon and vanished forever',
    houseFilmId: '16742e11-a2fc-4e0a-a49a-2862e0ee36b0',
    navActionHref: '/create/film?utm_source=seo&utm_medium=organic&intent_campaign=conv3012_seedance-vs-veo-vs-kling',
    navActionLabel: 'Create Short',
  },
  freeAiShortsGenerator: {
    key: 'freeAiShortsGenerator',
    path: '/free-ai-shorts-generator',
    campaign: 'topo5_free_ai_shorts_generator',
    cardEyebrow: 'Real 9:16 output · script + voice + captions',
    cardTitle: 'Start your narrated vertical Short right here',
    cardLead:
      'Type one idea or paste your own script below. Kineo plans every scene, adds AI narration and mobile-safe captions, and exports one ready-to-post 9:16 MP4.',
    pricingLabel: 'See plans & pricing →',
    ctaLabel: 'Open Studio →',
    defaultPrompt: 'The ghost ship Mary Celeste found drifting in perfect condition with no crew',
    houseFilmId: 'cbd676d0-340a-4728-8a5f-439fd9dd64c5',
    navActionHref: '/create/film?utm_source=seo&utm_medium=organic&intent_campaign=topo5_free_ai_shorts_generator',
    navActionLabel: 'Create Short',
  },
  youtubeShortsRpmByNiche: {
    key: 'youtubeShortsRpmByNiche',
    path: '/youtube-shorts-rpm-by-niche',
    campaign: 'conv3012_youtube-shorts-rpm-by-niche',
    cardEyebrow: 'Start in a high-RPM niche · 9:16 vertical',
    cardTitle: 'Make a narrated Short in a top-RPM niche today',
    cardLead:
      'Finance, business, and software topics sit at the top of the estimated RPM table below. Test a high-RPM angle in Studio with generated scenes, AI voiceover, and captions.',
    pricingLabel: 'See plans & pricing →',
    ctaLabel: 'Start a finance Short in Studio →',
    defaultPrompt: 'A Romanian mathematician used one simple rule to win the lottery fourteen times',
    houseFilmId: '94d551a3-fe7a-4903-8c2b-f252bed39c4c',
    navActionHref: '/create/film?utm_source=seo&utm_medium=organic&intent_campaign=conv3012_youtube-shorts-rpm-by-niche',
    navActionLabel: 'Create Short',
  },
  howMuchDoesTiktokPay: {
    key: 'howMuchDoesTiktokPay',
    path: '/how-much-does-tiktok-pay',
    campaign: 'topo5_how_much_does_tiktok_pay',
    cardEyebrow: 'Test a vertical topic · 9:16 narrated video',
    cardTitle: 'Turn one topic into a narrated vertical video',
    cardLead:
      'Start from one idea below to see how Kineo scripts, narrates, illustrates, and captions a vertical 9:16 video. Longer Creator Rewards videos can be configured in Studio.',
    pricingLabel: 'See plans & pricing →',
    ctaLabel: 'Create my vertical video →',
    defaultPrompt: 'In 1958 a rockslide in Alaska triggered the tallest wave ever recorded',
    houseFilmId: '83db8b63-b654-491e-a0aa-86ce1bc1f3d7',
    navActionHref: '/create/film?utm_source=seo&utm_medium=organic&intent_campaign=topo5_how_much_does_tiktok_pay',
    navActionLabel: 'Create Video',
  },
  canYouMonetizeAiVideos: {
    key: 'canYouMonetizeAiVideos',
    path: '/can-you-monetize-ai-videos',
    campaign: 'topo5_can_you_monetize_ai_videos',
    cardEyebrow: 'Original script + narration · 9:16 vertical',
    cardTitle: 'Bring your own angle or script — Kineo builds the Short',
    cardLead:
      'YouTube rewards original framing, not recycled stock loops. Paste your own spoken lines or test an explainer angle in Studio with custom scenes, voiceover, and captions.',
    pricingLabel: 'See plans & pricing →',
    ctaLabel: 'Start with my own script →',
    defaultPrompt: 'Why quiet coastlines suddenly glow electric blue at night from tiny plankton',
    houseFilmId: 'c53789d3-a1af-46a7-a2c6-7114204316de',
    navActionHref: '/create/film?utm_source=seo&utm_medium=organic&intent_campaign=topo5_can_you_monetize_ai_videos',
    navActionLabel: 'Create Short',
  },
}

export function topo5OfferLine(): string {
  return `First ${TRIAL_FREE_FILM_SECONDS}-second test film free${GRANT_COUNTRY_CLAUSE} (watermarked, no card). Paid plans from ${STARTER_MO} unlock watermark-free MP4 exports.`
}

export function topo5CreateHref(key: Topo5ZeroKey): string {
  const s = TOPO_5_ZERO_SPECS[key]
  const q = new URLSearchParams({
    prompt: s.defaultPrompt,
    language: 'en',
    intent_campaign: s.campaign,
    utm_source: 'seo',
    utm_medium: 'organic',
  })
  return `/create/film?${q.toString()}`
}

export function topo5HouseFilm(key: Topo5ZeroKey): HouseFilm | null {
  const id = TOPO_5_ZERO_SPECS[key].houseFilmId
  return houseFilms().find((f) => f.id === id) ?? null
}
