// KINEO-CREDITO-VITRINE-2612 — os endereços em que o nosso número muda na virada do crédito, e a data deles no mapa do site.
//
// Conta como mudança o que está no conteúdo da página. O número que só aparece no rodapé comum do site não re-data ninguém. A lista não é escrita de memória:
// scripts/test-credito-vitrine-2612.mjs (exame "datas") desenha cada página do mapa nos dois relógios e falha se um endereço entrar ou sair daqui sem ter mudado.
import { creditosDesde, REGRA_DA_VITRINE } from '@/lib/credits/vitrine2701'
import { VIRADA_DO_CREDITO_2701_MS } from '@/lib/credits/regraDoCredito2701'

/** Famílias em que toda página fala do nosso crédito, menos as de NAO_MUDAM. */
const FAMILIAS = /^\/(?:ai-video-generator|alternatives|examples|free-ai-shorts|free-shorts-generator|guides|vs)(?:\/|$)/
const NAO_MUDAM = new Set(['/ai-video-generator/for', '/guides/weekly-video-ads-approval', '/vs/arcads-alternative', '/vs/creatify-alternative', '/vs/topview-alternative', '/vs/zeely-alternative'])
const SOLTAS = new Set(`
  / /ai-face-swap-video /ai-image-generator /ai-kids-cartoon-videos /ai-photo-to-video /ai-robot-video-generator /ai-short-film-generator /ai-shorts-generator-no-watermark
  /ai-shorts-series /ai-shorts-without-filming /ai-ugc-ads /ai-ugc-ads/product-photo-ads /ai-video-upscaler /ai-video-with-talking-characters /ai-voice-generator /anuncios-ugc-com-ia
  /arena /best-ai-shorts-generators /brainrot-video-generator /can-you-monetize-ai-videos /chatgpt /chatgpt-to-youtube-shorts /cheapest-ai-shorts-maker /claude-connector
  /desenho-infantil-3d-com-ia /faceless-channel-ideas /faceless-video-generator /faceless-youtube-shorts-generator /facts /free-ai-shorts-generator /generador-de-shorts-gratis
  /generador-de-videos-de-terror /gerador-de-shorts-gratis /how-much-do-instagram-reels-pay /how-much-do-youtube-shorts-pay /how-much-does-tiktok-pay
  /how-to-make-ai-videos-in-claude /how-to-start-a-faceless-youtube-channel /kineo-in-claude /kineo-vs-higgsfield /kineo-vs-kineo-studio /make-money-clipping-with-ai
  /models-pricing /partners /pricing /real-estate-video-maker /reddit-story-video-generator /seedance-kling-veo-in-one-place /seedance-vs-veo-vs-kling /showcase /sora-alternative
  /state-of-ai-shorts-2026 /text-to-video-shorts /tiktok-creator-rewards-videos /tiktok-vs-youtube-shorts-monetization /widget /youtube-automation
  /youtube-automation-case-study /youtube-shorts-from-topic /youtube-shorts-rpm-by-niche`.split(/\s+/).filter(Boolean))

export const mudaNaVirada = (caminho: string): boolean => SOLTAS.has(caminho || '/') || (FAMILIAS.test(caminho) && !NAO_MUDAM.has(caminho))

/** creditosDesde num componente que serve a várias páginas: só fala onde o número muda. */
export const creditosDesdeEm = (caminho: string, lidaEm: string, lingua?: Parameters<typeof creditosDesde>[1]): string => (mudaNaVirada(caminho) ? creditosDesde(lidaEm, lingua) : '')

/** O mapa do site na regra nova: quem mudou leva o dia da virada, sem passar por cima de data mais nova. Na regra de hoje devolve a mesma lista, intocada. */
export function carimbaVirada2612<T extends { url: string; lastModified?: string | Date }>(mapa: T[]): T[] {
  if (REGRA_DA_VITRINE !== 'segundo') return mapa
  const virada = new Date(VIRADA_DO_CREDITO_2701_MS)
  return mapa.map((e) => (mudaNaVirada(new URL(e.url).pathname) && !(e.lastModified && new Date(e.lastModified) >= virada) ? { ...e, lastModified: virada } : e))
}
