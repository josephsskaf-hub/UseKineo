// FALA-GRATIS-ANTES-2312 — "Shorten it for me": o MESMO encurtador do filme (só apaga e encurta, nenhum fato novo), a pedido da pessoa, que lê e
// aceita a versão antes de filmar. Só devolve o que cabe. Nunca lança.
import { encaixeServe, encurtarFalas } from '@/lib/kling4TrialEncaixe'
import { narracaoDoContador } from '@/lib/contadorVoz'
import { narrationWordCount } from '@/lib/textLanguage'
import { falaLongaDoGratis } from '@/lib/create/falaDoFilmeGratis'

export const ENCURTAR_MAX_LETRAS = 4000
/** O número que a tela manda, ou null quando o pedido não é este. */
export function palavrasPedidas(valor: unknown): number | null {
  return typeof valor === 'number' && Number.isInteger(valor) && valor >= 8 && valor <= 60 ? valor : null
}

export async function encurtarParaCaber(a: {
  texto: string; palavras: number; language: string
  encurtar?: (falas: readonly string[], alvo: number) => Promise<string[] | null>
}): Promise<string | null> {
  const fala = narracaoDoContador(a.texto).narration.replace(/\s+/g, ' ').trim()
  if (!fala || a.texto.length > ENCURTAR_MAX_LETRAS) return null
  const encurtar = a.encurtar ?? ((falas, alvo) => encurtarFalas(falas, alvo, a.language))
  for (const alvo of [a.palavras, Math.floor(a.palavras * 0.88)]) {
    try {
      const nova = await encurtar([fala], alvo)
      if (nova && encaixeServe([fala], nova, a.language) && narrationWordCount(nova[0], a.language) <= a.palavras && !falaLongaDoGratis(nova[0], a.language)) return nova[0].trim()
    } catch { /* a segunda volta tenta de novo; sem versão boa, a pessoa edita */ }
  }
  return null
}
