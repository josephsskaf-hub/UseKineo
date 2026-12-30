import { BOCA_2912, bocaPorUltimo2912, limitarPlano2912, reservarPlano2912, separarPlano2912 } from '../safety/reservaDoPlano2912'
import { aplicarRomanceAdulto, parDeAdultos2812, ROMANCE_ADULT_SUFFIX, type RomanceAdulto } from './romanceGuard'
import { planoComCloseSemMarca0112 } from './closeSemMarca0112'
import { vestirPrompt } from '@/lib/safety/nudityPolicy'
import { CLAUSULA_ESCRITA_BORRADA_1112, escritaEmObjetoNoPlano1112 } from './escritaEmObjeto1112'
import { partesNasCenas2612 } from './parteDoAutor2612'
import { deixaCompleta2912, partesPorCena2412, type ParteDoRoteiro2412 } from './planoPorParte2412'
import { frasesDeSuperficie, comSuperficieSemTexto, semTextoPedidoNaSuperficie } from './superficieSemTexto'

// A tela da legenda não é um monitor na cena. Remover a instrução antes de
// procurar superfícies, sem consumir a ação depois da vírgula ou da transição.
const LETREIRO = /\b(?:(?:with|and|a|an|the|big|large|small|bold|bright|red|white|black|blue|yellow|golden|glowing|animated|overlay|on[- ]screen)\s+)*(?:text|words?|captions?|(?:sub)?titles?)\s+(?:on[- ](?:the\s+)?screen\s+)?(?:saying|reading|that\s+(?:says?|reads?)|says?|reads?)\s*[:=-]?\s*(?:"[^"]*"|“[^”]*”|'[^']*'|‘[^’]*’|[^,;.!?…\n]+?(?=\s+(?:transition to|while|as the|then)\b|[,;.!?…\n]|$))/giu
export function semLetreiro2912(t: string): string {
  const s = t.replace(LETREIRO, m => {
    if (/["”'’]$/u.test(m)) return ''
    // Depois de "and", um pronome sujeito seguido de verbo abre outra oração.
    const oracao = /\s+and\s+(?:(?:he|she|it)\s+[a-z]+(?:s|ed)|(?:they|we|you|I)\s+[a-z]+)\b.*$/u.exec(m)
    if (oracao) return oracao[0]
    return /(?<=[A-Z0-9])\s+and\s+\p{Ll}.*$/u.exec(m)?.[0] ?? ''
  })
  return t === s ? t : s.replace(/^[\s,;.!?…]+/u, '').replace(/[,;]\s*(?=[,;.!?…]|$)/gu, '').replace(/\s+([,;.!?…])/gu, '$1').replace(/\s{2,}/gu, ' ').trim()
}

/** Nunca reaplicar a marca crua depois da moderação, inclusive no multi_prompt. */
export function deixaSegura2912(texto: string): string {
  const t = texto.trim().replace(/\s+/gu, ' ')
  if (!deixaCompleta2912(t)) return ''
  const vestida = vestirPrompt(t)
  if (vestida.tirou.length) return ''
  return escritaEmObjetoNoPlano1112(semTextoPedidoNaSuperficie(semLetreiro2912(vestida.prompt)), '', Infinity).plano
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

/** A primeira tomada recebe a deixa inteira. Na cobertura, continuar no último
 * momento da transição, sem voltar à ação inicial nem repetir a frase inteira. */
export function cameraKling2912(marcas: readonly string[], romance?: RomanceAdulto) {
  let ultima = '', repeticao = 0
  return (i: number, plano: string) => {
    const marca = marcas[i]
    repeticao = marca && marca === ultima ? repeticao + 1 : 0
    ultima = marca
    if (!repeticao) return plano
    const acao = marca.replace(CLAUSULA_ESCRITA_BORRADA_1112, '').trim()
    const trecho = acao.split(/\bTransition to\s+/iu).at(-1)!.split(/(?<=[.!?…])\s+/u)[0]
    const detalhe = trecho.replace(/^(?:cinematic|realistic|a macro shot of|wide shot of|close-up of)\s+/iu, '').replace(/^close-up of\s+/iu, '')
    const angulo = repeticao % 2 ? 'Side angle, slow push in on' : 'High angle, detail shot of'
    const tomada = angulo + ' ' + detalhe.replace(/[.!?…]$/u, '') + ', keeping the same action and lighting.'
    return planoEscrito2912(romance?.ativo ? aplicarRomanceAdulto(tomada, romance) : tomada, plano, 450, romance)
  }
}

/** A ação entra inteira antes das proteções. O único trecho recortável é a ação. */
export function planoEscrito2912(deixa: string, anterior: string, teto = 450, romance?: RomanceAdulto, reutilizar = false): string {
  const pronto = !deixa || (reutilizar && anterior.includes(deixa))
  const original = pronto ? anterior : deixa
  const par = romance?.semCrianca ? parDeAdultos2812(original, romance) : original
  const vestido = deixa ? vestirPrompt(par, Infinity).prompt : par
  const adulto = romance?.ativo && !vestido.includes(ROMANCE_ADULT_SUFFIX) ? vestido + ROMANCE_ADULT_SUFFIX : vestido
  const protegido = bocaPorUltimo2912(planoComCloseSemMarca0112(adulto))
  if (pronto && Array.from(protegido).length <= teto) return protegido
  if (!deixa) return limitarPlano2912(protegido, teto) ?? protegido
  if (pronto) return planoEscrito2912(deixa, anterior, teto, romance)
  const regra = /^(?:Natural animal anatomy, no human limbs, no human characters|No human characters: only the places, buildings and objects of the scene)\./u.exec(anterior)?.[0] ?? ''
  const estilo = /^[^.]{1,65} film\./iu.exec(anterior.slice(regra.length).trimStart())?.[0] ?? ''
  const epoca = /Period setting:\s*[^.]+\.|period piece set strictly in [^:.,]+/iu.exec(anterior)?.[0]?.replace(/\.?$/u, '.') ?? ''
  const contexto = [estilo, epoca].filter(Boolean).join(' ')
  const herdadas = separarPlano2912(anterior).protecoes.filter(p => !protegido.includes(p) && !/^(?:no readable text|Mouth closed)/iu.test(p))
  const base = [regra, contexto, protegido, ...herdadas].filter(Boolean).join(' ')
  const comFolha = comSuperficieSemTexto(base)
  const fim = (frasesDeSuperficie(base).length ? 'no readable text, letters, numbers, labels or signage. ' : '') + BOCA_2912
  const inteiro = comFolha + (/[.!?…]$/u.test(comFolha) ? ' ' : '. ') + fim
  if (Array.from(inteiro).length <= teto) return inteiro
  const cauda = BOCA_2912
  const curto = inteiro.slice(0, -fim.length) + cauda
  if (Array.from(curto).length <= teto) return curto

  // A superfície acrescentada também pertence à reserva. Nada é cortado depois de juntá-la.
  // A marca pode ter chegado vestida de uma etapa anterior. Recupere essa reserva
  // e guarde TODO o acréscimo desta etapa, independente das palavras da cláusula.
  const prefixo = protegido.startsWith(par) ? par : protegido // a moderação pode também ter retirado termos
  const { acao, protecoes } = separarPlano2912(prefixo)
  const acrescentado = protegido.slice(prefixo.length).replace(/^[. ]+/u, '')
  // Uma superfície por vez: quando falta espaço, cede uma, não o bloco inteiro.
  const superficies = frasesDeSuperficie(base).map(f => f.charAt(0).toUpperCase() + f.slice(1) + '.')
  return reservarPlano2912(acao, [...protecoes, acrescentado, ...herdadas, ...superficies, cauda], teto, contexto, regra)
}
