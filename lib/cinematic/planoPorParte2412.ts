// KINEO-PLANO-POR-PARTE-2412 — a imagem de cada parte do roteiro aparece quando a voz conta aquela parte.
//
// O caso: roteiro marcado com 6 partes, cada uma com a sua [Pexels: …], virou 4 cenas (as falas foram juntadas para caber nos clipes).
// Dois erros se somavam, e a imagem ficava atrás da voz:
//   1. o escritor de planos recebe as 4 cenas E o roteiro inteiro com as 6 marcas, e copia marca por marca: a cena 3 (fala da parte 5) saía com a
//      imagem da parte 4, a cena 4 com a da parte 5, e a imagem da última parte sumia;
//   2. no filme em blocos, roteiro com marcas não é dividido por frase (respeito ao plano do autor): a cena que juntou duas partes ficava com UM plano,
//      e a segunda parte era dita sobre a imagem da primeira.
// Aqui, só código, sem chamada nova: (1) a descrição que é a imagem de OUTRA parte volta para a imagem escrita na parte da cena; (2) a cena que
// juntou partes leva um plano por parte. Cortes entre blocos, segundos, voz, stills e preço não mudam. Sem prova (falas que não batem) = como antes.
import { semFecho2612 } from '@/lib/cinematic/enquadramento2612' // KINEO-ENQUADRAMENTO-CABE-2612
export type ModoPlanoPorParte2412 = 'off' | 'internal' | 'public'
/** Nasce ligado para todas as contas. 'off' = o filme de antes, byte a byte. */
export const PLANO_POR_PARTE_2412: ModoPlanoPorParte2412 = 'public'
export const PLANO_POR_PARTE_2412_VERSAO = 'plano_por_parte_2412_v1'
export function planoPorParteLigado2412(casaExata: boolean, modo: ModoPlanoPorParte2412 = PLANO_POR_PARTE_2412): boolean {
  return modo === 'public' || (modo === 'internal' && casaExata === true)
}

export type ParteDoRoteiro2412 = { voiceover: string; pexelsQuery: string }
export type PlanoDaParte2412 = { prompt: string; voiceover: string }

const limpa = (s: unknown) => String(s ?? '').replace(/\s+/gu, ' ').trim()
const contaPalavras = (s: string) => limpa(s).split(' ').filter(Boolean).length
/** Marca com menos palavras que isto é termo de busca ("foggy forest"), não um plano escrito. */
export const PALAVRAS_DE_PLANO_ESCRITO_2412 = 8

/** Quais partes a fala de cada cena junta, em ordem. null = as falas não batem com o roteiro, ou nenhuma cena juntou partes. */
export function partesPorCena2412(partes: ReadonlyArray<ParteDoRoteiro2412>, falas: ReadonlyArray<string | null | undefined>): number[][] | null {
  if (!(falas.length > 0) || partes.length <= falas.length || partes.some((p) => !limpa(p.voiceover))) return null
  const grupos: number[][] = []
  let k = 0
  for (let c = 0; c < falas.length; c++) {
    const fala = limpa(falas[c])
    const grupo: number[] = []
    let junto = ''
    while (k < partes.length) {
      junto = limpa(`${junto} ${limpa(partes[k].voiceover)}`)
      grupo.push(k++)
      // a fala escrita antes da 1ª marca entra na 1ª cena
      if (fala === junto || (c === 0 && fala.endsWith(` ${junto}`) && limpa(falas[1]).startsWith(limpa(partes[k]?.voiceover)))) break
      if (junto.length >= fala.length) return null
    }
    if (!grupo.length || !(fala === junto || (c === 0 && fala.endsWith(` ${junto}`)))) return null
    grupos.push(grupo)
  }
  return k === partes.length ? grupos : null
}

const palavrasDeConteudo = (s: string): Set<string> => new Set((limpa(s).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().match(/\p{L}{4,}/gu) ?? []))
function cobertura(descricao: Set<string>, marca: string): number {
  const alvo = palavrasDeConteudo(marca)
  if (alvo.size < 6) return 0 // marca curta não prova de quem é a imagem
  let n = 0
  for (const p of alvo) if (descricao.has(p)) n++
  return n / alvo.size
}

/** A descrição que mostra a parte de OUTRA cena volta para a imagem que o autor escreveu na parte desta cena. */
export function descricoesNaParteCerta2412(descricoes: readonly string[], partes: ReadonlyArray<ParteDoRoteiro2412>, grupos: ReadonlyArray<readonly number[]>): { descricoes: string[]; trocadas: number[] } {
  const trocadas: number[] = []
  const novas = descricoes.map((d, c) => {
    const proprias = grupos[c]
    if (!proprias) return d
    const conteudo = palavrasDeConteudo(d)
    const daCena = Math.max(...proprias.map((k) => cobertura(conteudo, partes[k].pexelsQuery)))
    let deOutra = 0
    partes.forEach((p, k) => { if (!proprias.includes(k)) deOutra = Math.max(deOutra, cobertura(conteudo, p.pexelsQuery)) })
    const minha = limpa(partes[proprias[0]].pexelsQuery)
    if (deOutra < 0.5 || deOutra < 2 * daCena || contaPalavras(minha) < PALAVRAS_DE_PLANO_ESCRITO_2412) return d
    trocadas.push(c)
    return /[.!?…]$/u.test(minha) ? minha : `${minha}.`
  })
  return { descricoes: novas, trocadas }
}

/**
 * Um plano por parte da cena, com o MESMO entorno que a rota já pôs no plano da cena (estilo, época, lugar, elenco, regras): só a imagem do meio muda.
 * null = a cena tem uma parte só, ou a imagem dela não está inteira no plano pronto (algo a reescreveu): vale o plano da cena, como antes.
 */
export function planosDasPartes2412(e: {
  partes: ReadonlyArray<ParteDoRoteiro2412>
  grupo: readonly number[]
  visualDaCena: string
  planoPronto: string
  limpar?: (visual: string) => string
}): PlanoDaParte2412[] | null {
  const visual = limpa(e.visualDaCena)
  if (e.grupo.length < 2 || visual.length < 12) return null
  const pronto = limpa(e.planoPronto)
  const onde = pronto.indexOf(visual)
  if (onde < 0 || pronto.indexOf(visual, onde + 1) >= 0) return null
  const planos = e.grupo.map((k, n) => {
    const fala = limpa(e.partes[k].voiceover)
    const marca = limpa(e.partes[k].pexelsQuery)
    // marca escrita como plano = o plano do autor; termo de busca = só o entorno do que a fala diz; pergunta ou sem marca = a imagem da cena
    const bruto = contaPalavras(marca) >= PALAVRAS_DE_PLANO_ESCRITO_2412 ? marca
      : /[?？]\s*["”’']?$/u.test(fala) ? visual
      : `Depict this exact action and setting: ${fala}${marca ? ` Surroundings: ${marca}` : ''}`
    const imagem = (bruto === visual || !e.limpar ? bruto : limpa(e.limpar(bruto))).replace(/[.\s]+$/u, '')
    const antes = pronto.slice(0, onde)
    return { prompt: (n < e.grupo.length - 1 ? semFecho2612(antes) : antes) + imagem + (/[.]$/.test(visual) ? '.' : '') + pronto.slice(onde + visual.length), voiceover: fala }
  })
  return planos.some((p) => !p.prompt.trim()) || new Set(planos.map((p) => p.prompt)).size < 2 ? null : planos
}
