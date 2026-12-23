// Os filmes da tela de entrar e criar conta: as seis cenas da home (lib/home/homeZeroCenas.ts), na ordem de quem chega.
// Quem vem de Cartoons vê os cartoons, quem vem de Films vê os filmes, e quem chega sem origem vê os dois, começando por filme.
import { normalizeInternalRedirect } from '@/lib/authRedirect'
import { CENAS_ZERO, type CenaZero } from '@/lib/home/homeZeroCenas'

export type OrigemDaEntrada = CenaZero['tipo'] | null

/** Quanto tempo cada cena fica na tela. Os clipes têm de 4,2 a 5 s e param no último quadro. */
export const TEMPO_DA_CENA = 5000

const CARTOON = /^\/(?:[a-z]{2}\/)?(?:create\/cartoon|kids-cartoon|ai-kids-cartoon-videos|ai-bedtime-story-video-generator|desenho-infantil-3d-com-ia)(?:\/|$)/
const FILME = /^\/(?:[a-z]{2}\/)?(?:create\/film|studio|generate|film-60|film-complete|ai-short-film-generator)(?:\/|$)/

/** Cartoon, filme ou nenhum dos dois, só pelo caminho. Endereço de fora do site não conta. */
export function tipoDoCaminho(caminho: string | null | undefined): OrigemDaEntrada {
  const pagina = normalizeInternalRedirect(caminho)?.split(/[?#]/)[0]
  if (!pagina) return null
  return CARTOON.test(pagina) ? 'cartoon' : FILME.test(pagina) ? 'film' : null
}

/** Para onde a pessoa vai, de que página ela abriu e o rascunho que deixou, nessa ordem. */
export function origemDaEntrada({ destino, pagina, rascunho }: {
  destino?: string | null
  pagina?: string | null
  rascunho?: OrigemDaEntrada
}): OrigemDaEntrada {
  return tipoDoCaminho(destino) ?? tipoDoCaminho(pagina) ?? rascunho ?? null
}

export function cenasDaEntrada(origem: OrigemDaEntrada): readonly CenaZero[] {
  if (origem) return CENAS_ZERO.filter(cena => cena.tipo === origem)
  const filmes = cenasDaEntrada('film'), cartoons = cenasDaEntrada('cartoon')
  return filmes.flatMap((filme, i) => cartoons[i] ? [filme, cartoons[i]] : [filme])
}

/** O próximo slide, voltando ao primeiro no fim. */
export function proximoSlide(atual: number, total: number): number {
  return total > 0 ? (atual + 1) % total : 0
}

/** O estado de cada barra: cheia antes do slide atual, enchendo no atual, vazia depois. */
export function estadoDaBarra(indice: number, atual: number): 'cheia' | 'enchendo' | 'vazia' {
  return indice < atual ? 'cheia' : indice === atual ? 'enchendo' : 'vazia'
}
