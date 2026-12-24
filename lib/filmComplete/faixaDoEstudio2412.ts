// How many spoken words fit in the paid 35-second film. Pure: it only reads the studio's own rulers.
import { imagemUtilDoMultiBloco0912, maxPalavrasDoMultiBloco0912, MULTIBLOCO_ACELERA_NATURAL_0912, MULTIBLOCO_TETO_ANTES_DO_FIM_S_0912, pisoDoEscritorEmBlocos0912, reguaDoMultiBloco0912 } from '@/lib/cinematic/reguaMultiBloco0912'
import { minCoverageFor } from '@/lib/narrationFit'
import { speechRateFor } from '@/lib/speechRate'
import { selectPersonaForScript } from '@/lib/narration/niche-mapping'
import { generoDoNarradorPedido } from '@/lib/narration/generoDoNarrador0112'
import { narrationWordCount, type NarrationLanguage } from '@/lib/textLanguage'
import { parseUserScript } from '@/lib/scriptParser'
import { FILM_COMPLETE_TARGET_SECONDS } from '@/lib/growth/filmComplete'

/** The words the studio accepts for this exact request, read with its own rulers: under the floor it says the voice is too short, over the
 * ceiling the end of the voice would be cut. The person is still on the free plan here, so the plan cannot be read from the account. */
export function faixaDoEstudio(pedido: string, language: NarrationLanguage): { min: number; max: number } {
  const segundos = FILM_COMPLETE_TARGET_SECONDS, speed = parseUserScript(pedido).speed
  const persona = (() => { try { return selectPersonaForScript(pedido, undefined, 'cinematic', language, generoDoNarradorPedido(pedido)) } catch { return null } })()
  const fala = speechRateFor({ family: 'classic', speed, language, voice: persona?.voice, personaSpeed: persona?.defaultSpeed }).wordsPerSecond
  const chao = Math.ceil(segundos * minCoverageFor(segundos) * fala - 1e-9)
  const blocos = reguaDoMultiBloco0912({ ehMultiBloco: true, family: 'classic', personaSpeed: persona?.defaultSpeed, speed, language })
  const teto = blocos === null ? null : maxPalavrasDoMultiBloco0912({ segundos, palavrasPorSegundo: blocos })
  if (teto !== null) return { min: Math.min(teto, Math.max(chao, pisoDoEscritorEmBlocos0912({ segundos, language }) ?? 0)), max: teto }
  const imagem = (imagemUtilDoMultiBloco0912({ segundos }) ?? segundos) - MULTIBLOCO_TETO_ANTES_DO_FIM_S_0912
  return { min: chao, max: Math.max(chao, Math.floor(imagem * fala * MULTIBLOCO_ACELERA_NATURAL_0912)) }
}

/**
 * 'verbatim' makes the studio refuse a text over its ceiling, and this text is ours, not the person's. When it does not fit, 'ai' sends the
 * same scenes through the road every other film written by us takes: the voice is brought to the length of the film instead of a refusal.
 */
export function modoDoRoteiroPago(pedido: string, language: NarrationLanguage): 'verbatim' | 'ai' {
  const fala = parseUserScript(pedido).narration.trim()
  const palavras = Math.max(narrationWordCount(fala, language), fala.split(/\s+/).filter(Boolean).length)
  return palavras > faixaDoEstudio(pedido, language).max ? 'ai' : 'verbatim'
}
