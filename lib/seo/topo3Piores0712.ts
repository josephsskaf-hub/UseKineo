// KINEO-TOPO-3-PIORES-0712 — Etapa (2) de FLUXO-E-VENDA-0712.
//
// Por que estas 3 páginas (RESULTADOS-CONSULTAS-0712.md §2 e §3, últimos 14 dias, 07/12/2026):
//   · /cheapest-ai-shorts-maker:        223 visitas de gente -> 0 contas (0%)
//   · /how-much-do-youtube-shorts-pay:  143 visitas de gente -> 4 contas (2,8%, 3 de país rico)
//   · /how-much-do-instagram-reels-pay:  40 visitas de gente -> 1 conta  (2,5%; 27 do ChatGPT -> 0 conta)
//
// O que as 3 campeãs fazem acima da dobra (/free-ai-shorts/cartoon 50,7%, /text-to-video-shorts 38,5%,
// /faceless-video-generator 30,8%):
//   1. Topo da casa (PaginaClaraTopo) com tema claro/escuro nativo (nunca paredão preto isolado);
//   2. Frase direta ligando a dúvida do leitor à criação do 1º Short pronto;
//   3. Oferta honesta com cláusula de país + preço real derivado de lib/checkoutPricing.ts + atalho /pricing;
//   4. Formulário único no topo com ideias do próprio assunto da página;
//   5. Filme 9:16 real da casa (houseFilms, posse confirmada do fundador) ao lado, sem selo sobre a marca d'água.
//
// 3 chaves independentes — TODAS nascem DESLIGADAS (false).
// Com a chave desligada, cada página devolve o HTML exato de f5b655c8b byte a byte.
import { FREE_FILM_LABEL, GRANT_COUNTRY_CLAUSE, TRIAL_FREE_FILM_SECONDS } from '@/lib/freeTierOffer'
import { TRIAL_SEEDANCE15_FILMS } from '@/lib/credits/vitrine2701' // KINEO-CREDITO-VITRINE-2612
import { STARTER_MONTH } from '@/lib/marketingPrice'
import { houseFilms, type HouseFilm } from '@/lib/seo/houseFilmIdeas'

export const TOPO_3_PIORES_MARK = 'KINEO-TOPO-3-PIORES-0712'

/** 3 chaves independentes (1 por página). Ligadas por ordem do dono ("Liga tudo A", 07/12 16:50). */
export const TOPO_3_PIORES_FLAGS = {
  cheapestAiShortsMaker: true,
  howMuchDoYoutubeShortsPay: true,
  howMuchDoInstagramReelsPay: true,
} as const

export type Topo3PioresKey = keyof typeof TOPO_3_PIORES_FLAGS

export interface Topo3PioresSpec {
  readonly key: Topo3PioresKey
  readonly path: string
  readonly filmId: string
  readonly cardEyebrow: string
  readonly cardTitle: string
  readonly cardLead: string
  readonly pricingLabel: string
  readonly formCopy: {
    readonly label: string
    readonly placeholder: string
    readonly submit: string
    readonly examplesLabel: string
    readonly note: string
  }
  readonly examples: readonly [string, string, string]
}

const HAS_FREE_FILM = TRIAL_SEEDANCE15_FILMS >= 1

export function topo3PioresOfferLine(): string {
  return HAS_FREE_FILM
    ? `Start with one free ${TRIAL_FREE_FILM_SECONDS}-second film${GRANT_COUNTRY_CLAUSE} (watermarked, no card). Clean MP4 plans start at ${STARTER_MONTH}.`
    : `Clean MP4 plans start at ${STARTER_MONTH} with script, AI voiceover, scenes, and captions included.`
}

export function topo3PioresFormNote(): string {
  return HAS_FREE_FILM
    ? `Your topic stays attached through signup. New accounts${GRANT_COUNTRY_CLAUSE} start with one ${FREE_FILM_LABEL}, watermarked, no card.`
    : `Your topic stays attached through signup. Plans start at ${STARTER_MONTH}.`
}

export const TOPO_3_PIORES_SPECS: Record<Topo3PioresKey, Topo3PioresSpec> = {
  cheapestAiShortsMaker: {
    key: 'cheapestAiShortsMaker',
    path: '/cheapest-ai-shorts-maker',
    // Seedance 1.5 — o motor de menor custo em créditos tratado na própria página.
    filmId: '07208070-f6cc-40e1-8c82-4fb0fe53b583',
    cardEyebrow: 'Try the workflow before choosing a plan',
    cardTitle: 'Turn one topic into a finished 9:16 Short in one render',
    cardLead:
      'Script, AI voiceover, generated scenes, captions, and music in one pass — no filming, no timeline, and no extra subscriptions.',
    pricingLabel: `See plans & pricing (${STARTER_MONTH}) →`,
    formCopy: {
      label: 'What should your first Short be about?',
      placeholder: 'Type one topic or paste your script',
      submit: 'Create my Short →',
      examplesLabel: 'Low-cost faceless Short ideas',
      note: topo3PioresFormNote(),
    },
    examples: [
      'The island nobody is allowed to visit',
      'The money habit that quietly keeps people broke',
      'Why the Door to Hell is still burning',
    ],
  },
  howMuchDoYoutubeShortsPay: {
    key: 'howMuchDoYoutubeShortsPay',
    path: '/how-much-do-youtube-shorts-pay',
    // Kling 3 — história real de matemática/dinheiro (alta afinidade com RPM/finanças).
    filmId: '94d551a3-fe7a-4903-8c2b-f252bed39c4c',
    cardEyebrow: 'High-RPM Shorts take consistent output',
    cardTitle: 'Turn a high-RPM topic into a finished YouTube Short',
    cardLead:
      'Pick a finance, business, or explainer idea and Kineo builds the script, AI voiceover, vertical scenes, and captions ready to post.',
    pricingLabel: `See plans & pricing (${STARTER_MONTH}) →`,
    formCopy: {
      label: 'What high-RPM topic do you want to test?',
      placeholder: 'Type one topic — e.g. why your savings account loses value',
      submit: 'Turn this topic into a Short →',
      examplesLabel: 'High-RPM topic starters',
      note: topo3PioresFormNote(),
    },
    examples: [
      'The compound interest mistake that costs 20 years of savings',
      'How much a small YouTube channel really earns in year one',
      'The one expense quietly eating a third of your paycheck',
    ],
  },
  howMuchDoInstagramReelsPay: {
    key: 'howMuchDoInstagramReelsPay',
    path: '/how-much-do-instagram-reels-pay',
    // Seedance 1.5 — visual marcante em 9:16 (costa bioluminescente) para formato Reels.
    filmId: 'c53789d3-a1af-46a7-a2c6-7114204316de',
    cardEyebrow: 'Cross-post the same 9:16 video on Reels and Shorts',
    cardTitle: 'Turn one idea into a ready-to-post 9:16 Reel or Short',
    cardLead:
      'Since Instagram pays no public per-view rate, most creators publish the same vertical video across Reels, YouTube Shorts, and TikTok.',
    pricingLabel: `See plans & pricing (${STARTER_MONTH}) →`,
    formCopy: {
      label: 'What should your next 9:16 Reel be about?',
      placeholder: 'Type a faceless Reel topic or paste a short script',
      submit: 'Create my 9:16 Reel →',
      examplesLabel: 'High-retention Reels ideas',
      note: topo3PioresFormNote(),
    },
    examples: [
      'Three places on Earth that glow electric blue at night',
      'Why luxury brands destroy unsold inventory instead of discounting it',
      'The everyday psychological trick behind viral 30-second Reels',
    ],
  },
}

export function topo3PioresEnabled(key: Topo3PioresKey): boolean {
  return TOPO_3_PIORES_FLAGS[key]
}

export const TOPO3_YOUTUBE_PAY_ENABLED: boolean = TOPO_3_PIORES_FLAGS.howMuchDoYoutubeShortsPay

export function topo3PioresHouseFilm(key: Topo3PioresKey): HouseFilm | null {
  const targetId = TOPO_3_PIORES_SPECS[key].filmId
  return houseFilms().find((film) => film.id === targetId) ?? null
}
