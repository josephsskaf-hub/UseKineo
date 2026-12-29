import { vestirPrompt } from '@/lib/safety/nudityPolicy'
import { escritaEmObjetoNoPlano1112 } from './escritaEmObjeto1112'
import { partesNasCenas2612 } from './parteDoAutor2612'
import { deixaCompleta2912, partesPorCena2412, type ParteDoRoteiro2412 } from './planoPorParte2412'
import { comSuperficieSemTexto, semTextoPedidoNaSuperficie } from './superficieSemTexto'

/** Nunca reaplicar a marca crua depois da moderação, inclusive no multi_prompt. */
export function deixaSegura2912(texto: string): string {
  const t = texto.trim().replace(/\s+/gu, ' ')
  if (!deixaCompleta2912(t)) return ''
  const vestida = vestirPrompt(t)
  if (vestida.tirou.length) return ''
  return escritaEmObjetoNoPlano1112(semTextoPedidoNaSuperficie(vestida.prompt), '', Infinity).plano
}

/** A voz só serve para localizar a marca. O Kling pago pode redistribuir toda a fala
 * e criar planos de cobertura sem texto. Nesse caso distribua as marcas na ordem. */
export function deixasPorCena2912(partes: readonly ParteDoRoteiro2412[], falas: readonly string[], pagos?: readonly string[]): string[] {
  if (!partes.some(p => p.pexelsQuery)) return []
  const grupos = partesPorCena2412(partes, falas, true)
    ?? partesNasCenas2612(partes.map(p => p.voiceover), falas)?.map(g => g.map(x => x.parte))
  return falas.map((_, i) => {
    const grupo = grupos?.[i]
    if (!grupo && !pagos) return ''
    const inicio = Math.floor(i * partes.length / falas.length)
    const fim = Math.max(inicio + 1, Math.floor((i + 1) * partes.length / falas.length))
    const indices = grupo ?? Array.from({ length: fim - inicio }, (_, k) => inicio + k)
    if (!pagos) return partes[indices[0]].pexelsQuery
    if (!indices.some(k => partes[k].pexelsQuery)) return ''
    // Se o planejador fundiu uma pista de busca e uma deixa, preserve ambas em ordem.
    const acao = pagos[i].replace(/^Film visual medium:[^.]+\.\s*/iu, '').split(/(?<=[.!?])\s+/u, 1)[0]
    return indices.map(k => partes[k].pexelsQuery || acao).filter(Boolean).join(' ')
  })
}

/** O limite do Kling inclui a indicação da imagem inicial. Reserve a cauda antes de
 * compactar a ação. A descrição anterior do planejador não entra de volta. */
export function planoEscrito2912(deixa: string, anterior: string, teto = 450): string {
  if (!deixa) return anterior
  const regra = /^(?:Natural animal anatomy, no human limbs, no human characters|No human characters: only the places, buildings and objects of the scene)\./u.exec(anterior)?.[0] ?? ''
  const estilo = /^[^.]{1,65} film\./iu.exec(anterior.slice(regra.length).trimStart())?.[0] ?? ''
  const epoca = /Period setting:\s*[^.]+\./iu.exec(anterior)?.[0] ?? ''
  const base = [regra, estilo, epoca, deixa].filter(Boolean).join(' ')
  const fim = ' no readable text, letters, numbers, labels or signage. Mouth closed, no speaking.'
  const comFolha = comSuperficieSemTexto(base)
  for (const p of [comFolha, base]) {
    const pronto = p + (/[.!?…]$/u.test(p) ? '' : '.') + fim
    if (Array.from(pronto).length <= teto) return pronto
  }
  // Antes de cortar palavras do autor, esgote o espaço das instruções opcionais.
  const cauda = ' No readable text. Mouth closed, no speaking.'
  const essencial = [regra, deixa].filter(Boolean).join(' ')
  for (const p of [comFolha, base, essencial]) {
    const pronto = p + (/[.!?…]$/u.test(p) ? '' : '.') + cauda
    if (Array.from(pronto).length <= teto) return pronto
  }
  return Array.from(essencial).slice(0, teto - cauda.length - 1).join('').replace(/\s+\S*$/u, '') + '.' + cauda
}
