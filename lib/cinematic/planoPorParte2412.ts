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
import { DEPOIS_2612, OUTRO_OLHAR_2612, cameraDoAutor2612, lugarDaImagem2612, oQueMostrar2612, parteDoAutorLigada2612, pedacosDaFala2612, segundoOlharLigado2612 } from '@/lib/cinematic/parteDoAutor2612' // PARTE-DO-AUTOR-2612
export type ModoPlanoPorParte2412 = 'off' | 'internal' | 'public'
/** Nasce ligado para todas as contas. 'off' = o filme de antes, byte a byte. */
export const PLANO_POR_PARTE_2412: ModoPlanoPorParte2412 = 'public'
export const PLANO_POR_PARTE_2412_VERSAO = 'plano_por_parte_2412_v1'
export function planoPorParteLigado2412(casaExata: boolean, modo: ModoPlanoPorParte2412 = PLANO_POR_PARTE_2412): boolean {
  return modo === 'public' || (modo === 'internal' && casaExata === true)
}

export type ParteDoRoteiro2412 = { voiceover: string; pexelsQuery: string }
/** PARTE-DO-AUTOR-2612 — `parte` = qual parte do roteiro; `olhar` = 1, 2… quando é mais um plano da mesma parte; `daCena` = o plano é o da cena, sem tirar nem pôr. */
export type PlanoDaParte2412 = { prompt: string; voiceover: string; parte: number; olhar?: number; daCena?: true; /** a imagem deste plano, sem nada do que a casa põe em volta (QUEM-NO-PLANO-CURTO-2912) */ imagem?: string }

const limpa = (s: unknown) => String(s ?? '').replace(/\s+/gu, ' ').trim()
const contaPalavras = (s: string) => limpa(s).split(' ').filter(Boolean).length
/** Marca com menos palavras que isto é termo de busca ("foggy forest"), não um plano escrito. */
export const PALAVRAS_DE_PLANO_ESCRITO_2412 = 8
export const deixaCompleta2912 = (s: string) => contaPalavras(s) >= PALAVRAS_DE_PLANO_ESCRITO_2412 || /[.!?…。！？]\s+[\p{L}\p{N}]/u.test(limpa(s))

/** Quais partes a fala de cada cena junta, em ordem. null = as falas não batem com o roteiro, ou nenhuma cena juntou partes (`umaPorCena`, PARTE-DO-AUTOR-2612: também quando cada cena é uma parte). */
export function partesPorCena2412(partes: ReadonlyArray<ParteDoRoteiro2412>, falas: ReadonlyArray<string | null | undefined>, umaPorCena = false): number[][] | null {
  if (!(falas.length > 0) || partes.length < falas.length + (umaPorCena ? 0 : 1) || partes.some((p) => !limpa(p.voiceover))) return null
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

const fechaFrase = (s: string) => /[.!?…]["'”’»)\]]{0,3}$/u.test(s)
/** PARTE-DO-AUTOR-2612 — a imagem mostra o que a marca curta pede? Metade das palavras dela basta. Marca sem palavra que se possa conferir (outra escrita, "AI") = não dá para dizer que não. */
const mostraAMarca = (imagem: string, marca: string): boolean => { const alvo = palavrasDeConteudo(marca), tem = palavrasDeConteudo(imagem); return [...alvo].filter((p) => tem.has(p)).length * 2 >= alvo.size }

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
 * PARTE-DO-AUTOR-2612 — a imagem reescrita é achada pelas palavras dela, e, se nem assim, a parte ganha um plano novo (`planoNovo`). Com `segundos`, a parte longa ganha mais um plano: na marca curta, o que a frase
 * seguinte diz, no lugar que a marca deu (se ela não dá para mostrar, só o lugar, um instante depois); no plano escrito, a mesma imagem de outro ponto. Se o autor disse de onde se olha, a parte fica num plano só.
 */
export function planosDasPartes2412(e: {
  partes: ReadonlyArray<ParteDoRoteiro2412>
  grupo: readonly number[]
  visualDaCena: string
  planoPronto: string
  limpar?: (visual: string) => string
  planoNovo?: (imagem: string) => string
  segundos?: ((fala: string) => number) | null
  /** PARTE-DO-AUTOR-2612 — o que a cena fala de cada parte do grupo, quando não é a fala da parte letra por letra */
  falas?: readonly string[] | null
  /** PARTE-DO-AUTOR-2612 — a conta é a da casa? */
  casa?: boolean
}): PlanoDaParte2412[] | null {
  const visual = limpa(e.visualDaCena), pronto = limpa(e.planoPronto), casa = e.casa === true, ligada = parteDoAutorLigada2612(casa)
  const escrita = (k: number) => deixaCompleta2912(e.partes[k].pexelsQuery)
  const falaDe = (g: number) => limpa(e.falas?.[g] ?? e.partes[e.grupo[g]].voiceover)
  const pedacos = e.grupo.map((k, g) => { const fala = falaDe(g), ultima = k === e.partes.length - 1; return e.segundos && segundoOlharLigado2612(casa, ultima) && !cameraDoAutor2612(e.partes[k].pexelsQuery) ? pedacosDaFala2612(fala, e.segundos, ultima) : [fala] })
  if (e.grupo.length < 2 && pedacos.every((p) => p.length < 2)) return null
  // a imagem da cena no plano pronto: inteira, como sempre, ou reescrita
  const onde = visual.length < 12 ? -1 : pronto.indexOf(visual), inteira = onde >= 0 && pronto.indexOf(visual, onde + 1) < 0
  const lugar = inteira ? { de: onde, ate: onde + visual.length } : ligada && visual.length >= 12 ? lugarDaImagem2612(pronto, visual) : null
  if (!lugar && !(ligada && e.planoNovo)) return null
  const daCena = lugar && !inteira ? pronto.slice(lugar.de, lugar.ate) : visual, total = pedacos.reduce((n, p) => n + p.length, 0)
  const monta = (bruto: string, ultimo: boolean): string => {
    const imagem = bruto.replace(/[.\s]+$/u, '')
    if (!lugar) return limpa(e.planoNovo?.(`${imagem}.`))
    const antes = pronto.slice(0, lugar.de)
    return (ultimo ? antes : semFecho2612(antes)) + imagem + (inteira && /[.]$/.test(visual) ? '.' : '') + pronto.slice(lugar.ate)
  }
  let n = 0
  const planos = e.grupo.flatMap((k, g): PlanoDaParte2412[] => {
    const marca = limpa(e.partes[k].pexelsQuery), limpo = (t: string) => (t === visual || !e.limpar ? t : limpa(e.limpar(t)))
    const mostra = (t: string) => limpo(`Depict this exact action and setting: ${t}${marca ? ` Surroundings: ${marca}` : ''}`)
    // marca escrita como plano = o plano do autor; termo de busca = só o entorno do que a fala diz; pergunta ou sem marca = a imagem da cena
    // PARTE-DO-AUTOR-2612 — pergunta cuja marca a imagem da cena não mostra (ela é da parte vizinha): a imagem é a coisa que a marca pede
    const daPergunta = ligada && marca && !mostraAMarca(daCena, marca) ? limpo(`Show this clearly, as the only subject of the shot: ${marca}`) : daCena
    // o primeiro plano mostra a frase que ele cobre; cortada no meio, a fala inteira da parte, como antes
    const dita = fechaFrase(pedacos[g][0]) ? pedacos[g][0] : falaDe(g)
    const primeira = e.grupo.length < 2 ? daCena : escrita(k) ? limpo(marca) : /[?？]\s*["”’']?$/u.test(dita) ? daPergunta : mostra(dita)
    return pedacos[g].map((voiceover, olhar): PlanoDaParte2412 => {
      const ultimo = ++n === total
      if (!olhar) return e.grupo.length < 2 ? { prompt: pronto, voiceover, parte: k, daCena: true, imagem: daCena } : { prompt: monta(primeira, ultimo), voiceover, parte: k, imagem: primeira }
      const acao = escrita(k) ? null : oQueMostrar2612(voiceover, fechaFrase(pedacos[g][olhar - 1]))
      const imagem = acao ? mostra(acao) : escrita(k) ? `${OUTRO_OLHAR_2612} ${primeira}` : `${DEPOIS_2612} ${marca ? limpo(marca) : daCena}`
      return { prompt: monta(imagem, ultimo), voiceover, parte: k, olhar, imagem }
    })
  })
  return planos.some((p) => !p.prompt.trim()) || new Set(planos.map((p) => p.prompt)).size < 2 ? null : planos
}
