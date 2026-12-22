// VOZ-CONFERIDA-2212 — a voz gravada tem de falar o roteiro. Vale para todas as contas.
// 22/12: desde 14/12 português, espanhol e árabe são lidos pela tts-1-hd, que às vezes devolve fala embolada. A conferência e a regravação
// existiam só para a conta da casa (voicePilot). Aqui: compara o que a transcrição ouviu com o roteiro; se quase nada bate, regrava até 2 vezes
// e fica com a melhor. NUNCA recusa o filme: sem tomada melhor, segue a original (a legenda sai do roteiro).
import { escritaDivergente } from '@/lib/escritaDaLegenda'
import { falarNumerosParaTts } from '@/lib/falaNumeros'

export const VOZ_CONFERIDA_EVENTO_2212 = 'voz_conferida_2212'
export const VOZ_CONFERIDA_TENTATIVAS_2212 = 2
export const VOZ_CONFERIDA_ORCAMENTO_MS_2212 = 45_000
/** A rota morre em 300 s: sem este tempo livre para montar e enviar, não regrava. */
export const VOZ_CONFERIDA_RESERVA_MS_2212 = 150_000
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

/** A narração lê número por extenso ("1987" vira "mil novecentos...") e a transcrição escreve de um jeito ou do outro: vale a melhor das leituras. */
export function notaDaVoz2212(roteiro: string, palavras: readonly Palavra[] | null | undefined, lingua?: unknown): NotaDaVoz2212 {
  const crua = notaCrua(roteiro, palavras)
  if (crua.estado !== 'embolada') return crua
  const falado = falarNumerosParaTts(String(roteiro ?? ''), lingua).texto, ouvido = (palavras ?? []).map((w) => String(w?.word ?? '')).join(' ')
  const leituras = [crua, notaCrua(falado, palavras), notaCrua(falado, [{ word: falarNumerosParaTts(ouvido, lingua).texto, start: 0, end: 1 }])]
  return leituras.find((n) => n.estado === 'ok') ?? leituras.filter((n) => n.estado === 'embolada').reduce((a, b) => (b.letras > a.letras ? b : a))
}

function notaCrua(roteiro: string, palavras: readonly Palavra[] | null | undefined): NotaDaVoz2212 {
  const semProva: NotaDaVoz2212 = { estado: 'sem_prova', palavras: 0, letras: 0 }
  const a = tokens(String(roteiro ?? '')), b = tokens((palavras ?? []).map((w) => String(w?.word ?? '')).join(' '))
  const A = Array.from(a.join('')), B = Array.from(b.join(''))
  // Texto curto demais, longo demais, transcrição que falhou ou em outra escrita (bengali ouvido em hindi) não provam nada.
  if (A.length < 30 || B.length < 10 || A.length > 4000 || B.length > 6000 || escritaDivergente([...(palavras ?? [])], roteiro)) return semProva
  const p = emComum(a, b) / Math.max(a.length, b.length), l = emComum(A, B) / Math.max(A.length, B.length)
  return { estado: l < VOZ_LETRAS_MINIMAS_2212 && p < VOZ_PALAVRAS_MINIMAS_2212 ? 'embolada' : 'ok', palavras: Math.round(p * 1000) / 1000, letras: Math.round(l * 1000) / 1000 }
}

/** Uma gravação travada não come o tempo da montagem. */
async function ate<T>(promessa: Promise<T>, ms: number): Promise<T> {
  let relogio: ReturnType<typeof setTimeout> | undefined
  try {
    return await Promise.race([promessa, new Promise<never>((_, erro) => { relogio = setTimeout(() => erro(new Error('voz_conferida_tempo')), Math.max(1, ms)) })])
  } finally { clearTimeout(relogio) }
}

export async function conferirVoz2212<A, W extends Palavra>(p: {
  roteiro: string
  palavras: readonly W[] | null | undefined
  segundos: number
  lingua?: unknown
  /** O que cabe na imagem do filme. A tomada nova NUNCA passa disso, mesmo que a original passe: fala inteira além do fim recusaria o filme. */
  tetoSegundos: number
  /** Tempo que ainda resta à rota (ms); sem folga, não regrava. */
  restanteMs?: number
  /** `ritmo` maior que 1 quando a tomada anterior passou do teto. */
  gravar: (tentativa: number, ritmo: number) => Promise<{ audio: A; segundos: number; palavras: W[] }>
  agora?: () => number
}): Promise<{ trocar: false | { audio: A; segundos: number; palavras: W[] }; antes: NotaDaVoz2212; depois: NotaDaVoz2212 | null; tentativas: number }> {
  const agora = p.agora ?? Date.now, inicio = agora()
  const orcamento = Math.min(VOZ_CONFERIDA_ORCAMENTO_MS_2212, (p.restanteMs ?? Infinity) - VOZ_CONFERIDA_RESERVA_MS_2212)
  const antes = notaDaVoz2212(p.roteiro, p.palavras, p.lingua)
  if (antes.estado !== 'embolada') return { trocar: false, antes, depois: null, tentativas: 0 }
  let melhor: { audio: A; segundos: number; palavras: W[] } | null = null, nota: NotaDaVoz2212 | null = null, tentativas = 0, ritmo = 1
  while (tentativas < VOZ_CONFERIDA_TENTATIVAS_2212 && nota?.estado !== 'ok' && agora() - inicio < orcamento) {
    tentativas++
    try {
      const t = await ate(p.gravar(tentativas, ritmo), orcamento - (agora() - inicio))
      if (!(t.segundos > 0.5)) continue
      if (t.segundos > p.tetoSegundos) { ritmo = Math.min(1.15, (ritmo * t.segundos) / Math.max(1, p.tetoSegundos - 0.3)); continue }
      const n = notaDaVoz2212(p.roteiro, t.palavras, p.lingua)
      // Só troca por prova: tomada boa, ou claramente melhor que a original.
      if (n.estado === 'ok' || (n.estado === 'embolada' && n.letras >= antes.letras + 0.15 && n.letras > (nota?.letras ?? 0))) { melhor = t; nota = n }
    } catch { /* a voz original continua; a falha da regravação nunca derruba o filme */ }
  }
  return { trocar: melhor ?? false, antes, depois: nota, tentativas }
}
