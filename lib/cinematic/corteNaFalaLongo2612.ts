// CORTE-NA-FALA-LONGO-2612 — no filme de 17 a 60 s cada plano começa quando a voz começa a frase dele, pela voz gravada antes do vídeo.
//
// A parte 1 (corteNaFala2612) faz isso no filme de 15 s. No filme em blocos os cortes eram por contagem de palavras: a pausa da voz não entrava na conta e o erro crescia até o fim
// (nos pilotos de 26/12 a última cena entrou 2,5 s depois da fala). Aqui só a conta, sem rede: o segundo de cada palavra do roteiro, já no relógio da imagem.
// Quem grava e mede a voz é lib/vozDoFilmeLongo2612; quem planeja os blocos é falaXImagemBlocos0912. Sem voz, ou com texto que não bate com ela, cada conta fica como estava.
import { iniciosDasFalas2612, type PalavraDaVoz2612 } from './corteNaFala2612'

export const CORTE_NA_FALA_LONGO_2612_VERSAO = 'corte_na_fala_longo_2612_v1'
/** 'off' = os blocos de antes, byte a byte. 'public' = todas as contas, quando a voz foi medida a tempo. */
export const CORTE_NA_FALA_LONGO_2612: 'off' | 'public' = 'public'
/**
 * O roteiro com marcas de imagem ([Pexels: …]) chega como `manualShots`, mesmo quando quem escreveu fomos nós: 15 dos 26 filmes de clientes em blocos, de 9 a 26/12. 'public' (CEO, 26/12) = os mesmos planos,
 * na mesma ordem, no segundo da voz. 'off' = fica fora. Quando o próprio autor escreveu o tempo da cena, o dele manda e o filme fica fora (tempoDoAutor2612).
 */
export const CORTE_NA_FALA_ROTEIRO_MARCADO_2612: 'off' | 'public' = 'public'

/** Este filme pode ser cortado pela voz medida? `planosDoAutor` = o `manualShots` da rota. */
export function corteNaFalaLongoVale2612(planosDoAutor: boolean, modo: 'off' | 'public' = CORTE_NA_FALA_LONGO_2612, marcado: 'off' | 'public' = CORTE_NA_FALA_ROTEIRO_MARCADO_2612): boolean {
  return modo === 'public' && (!planosDoAutor || marcado === 'public')
}

/** A voz gravada antes do vídeo e o que a montagem vai fazer com ela. */
export interface VozMedidaDoLongo2612 {
  segundos: number
  palavras: readonly PalavraDaVoz2612[]
  /** Quantos segundos de imagem essa voz cobre neste filme, depois que a montagem acerta o ritmo dela (e, se for preciso, o da imagem) para esses blocos. */
  naImagem: (blocos: readonly number[]) => number
}

const tamanho = (t: string) => t.replace(/[^\p{L}\p{N}]/gu, '').length
/** A altura de cada palavra na frase, de 0 a 1, em letras. */
function alturas(palavras: readonly string[]): number[] {
  const total = palavras.reduce((s, p) => s + tamanho(p), 0) || 1
  let antes = 0
  return palavras.map((p) => { const h = antes / total; antes += tamanho(p); return h })
}

/** O segundo de cada palavra do roteiro no relógio da imagem: o começo da frase vem da voz e, dentro dela, vale a palavra gravada na mesma altura do texto. null = o texto e a voz não batem. */
export function instantesDasPalavras2612(frases: readonly string[], voz: VozMedidaDoLongo2612, blocos: readonly number[]): { palavras: number[]; fim: number } | null {
  const fim = voz.naImagem(blocos), escala = fim / voz.segundos
  if (!(escala > 0.5 && escala < 2)) return null
  const inicios = iniciosDasFalas2612(frases, voz.palavras)
  if (!inicios || inicios[inicios.length - 1] >= voz.segundos) return null
  const instantes: number[] = []
  frases.forEach((frase, k) => {
    const de = inicios[k], ate = inicios[k + 1] ?? voz.segundos
    const ditas = voz.palavras.filter((p) => p.start >= de && p.start < ate), daVoz = alturas(ditas.map((p) => p.word))
    alturas(frase.split(/\s+/u).filter(Boolean)).forEach((h, i) => {
      let perto = 0
      daVoz.forEach((v, j) => { if (Math.abs(v - h) < Math.abs(daVoz[perto] - h)) perto = j })
      instantes.push(Math.max(instantes[instantes.length - 1] ?? 0, (i > 0 && ditas.length ? ditas[perto].start : de) * escala))
    })
  })
  return { palavras: instantes, fim }
}
