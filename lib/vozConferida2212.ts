// VOZ-CONFERIDA-2212 — a voz gravada tem de falar o roteiro. Vale para todas as contas.
// 22/12: desde 14/12 português, espanhol e árabe são lidos pela tts-1-hd, que às vezes devolve fala embolada. A conferência e a regravação
// existiam só para a conta da casa (voicePilot). Aqui: compara o que a transcrição ouviu com o roteiro; se quase nada bate, regrava até 2 vezes
// e fica com a melhor. NUNCA recusa o filme: sem tomada melhor, segue a original (a legenda sai do roteiro).
import { escritaDivergente } from '@/lib/escritaDaLegenda'

export const VOZ_CONFERIDA_EVENTO_2212 = 'voz_conferida_2212'
export const VOZ_CONFERIDA_TENTATIVAS_2212 = 2
export const VOZ_CONFERIDA_ORCAMENTO_MS_2212 = 45_000
// Medido em 297 vozes de clientes (19/11 a 22/12): as boas ficam em 76% das letras ou mais; as emboladas, de 37% a 73%.
export const VOZ_LETRAS_MINIMAS_2212 = 0.75
export const VOZ_PALAVRAS_MINIMAS_2212 = 0.7

type Palavra = { word: string; start: number; end: number }
export type NotaDaVoz2212 = { estado: 'ok' | 'embolada' | 'sem_prova'; palavras: number; letras: number }

const tokens = (t: string): string[] => t.replace(/\[[^\]]*\]/g, ' ').normalize('NFKD').replace(/(\p{Script=Latin})\p{M}+/gu, '$1').normalize('NFC')
  .toLowerCase().replace(/ı/g, 'i').replace(/[’']/g, '').replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim().split(/\s+/).filter(Boolean)
function emComum(a: readonly string[], b: readonly string[]): number {
  let antes = new Uint16Array(b.length + 1)
  for (let i = 1; i <= a.length; i++) {
    const linha = new Uint16Array(b.length + 1)
    for (let j = 1; j <= b.length; j++) linha[j] = a[i - 1] === b[j - 1] ? antes[j - 1] + 1 : Math.max(antes[j], linha[j - 1])
    antes = linha
  }
  return antes[b.length]
}

export function notaDaVoz2212(roteiro: string, palavras: readonly Palavra[] | null | undefined): NotaDaVoz2212 {
  const semProva: NotaDaVoz2212 = { estado: 'sem_prova', palavras: 0, letras: 0 }
  const a = tokens(String(roteiro ?? '')), b = tokens((palavras ?? []).map((w) => String(w?.word ?? '')).join(' '))
  const A = Array.from(a.join('')), B = Array.from(b.join(''))
  // Texto curto demais, longo demais, transcrição que falhou ou em outra escrita (bengali ouvido em hindi) não provam nada.
  if (A.length < 30 || B.length < 10 || A.length > 4000 || B.length > 6000 || escritaDivergente([...(palavras ?? [])], roteiro)) return semProva
  const p = emComum(a, b) / Math.max(a.length, b.length), l = emComum(A, B) / Math.max(A.length, B.length)
  return { estado: l < VOZ_LETRAS_MINIMAS_2212 && p < VOZ_PALAVRAS_MINIMAS_2212 ? 'embolada' : 'ok', palavras: Math.round(p * 1000) / 1000, letras: Math.round(l * 1000) / 1000 }
}

export async function conferirVoz2212<A, W extends Palavra>(p: {
  roteiro: string
  palavras: readonly W[] | null | undefined
  segundos: number
  /** A maior duração que cabe no filme; a tomada nova nunca fica mais longa que ela nem que a original. */
  tetoSegundos: number
  gravar: (tentativa: number) => Promise<{ audio: A; segundos: number; palavras: W[] }>
  agora?: () => number
}): Promise<{ trocar: false | { audio: A; segundos: number; palavras: W[] }; antes: NotaDaVoz2212; depois: NotaDaVoz2212 | null; tentativas: number }> {
  const agora = p.agora ?? Date.now, inicio = agora()
  const antes = notaDaVoz2212(p.roteiro, p.palavras)
  if (antes.estado !== 'embolada') return { trocar: false, antes, depois: null, tentativas: 0 }
  let melhor: { audio: A; segundos: number; palavras: W[] } | null = null, nota: NotaDaVoz2212 | null = null, tentativas = 0
  while (tentativas < VOZ_CONFERIDA_TENTATIVAS_2212 && nota?.estado !== 'ok' && agora() - inicio < VOZ_CONFERIDA_ORCAMENTO_MS_2212) {
    tentativas++
    try {
      const t = await p.gravar(tentativas)
      if (!(t.segundos > 0.5) || t.segundos > Math.max(p.tetoSegundos, p.segundos)) continue
      const n = notaDaVoz2212(p.roteiro, t.palavras)
      // Só troca por prova: tomada boa, ou claramente melhor que a original.
      if (n.estado === 'ok' || (n.estado === 'embolada' && n.letras >= antes.letras + 0.15 && n.letras > (nota?.letras ?? 0))) { melhor = t; nota = n }
    } catch { /* a voz original continua; a falha da regravação nunca derruba o filme */ }
  }
  return { trocar: melhor ?? false, antes, depois: nota, tentativas }
}
