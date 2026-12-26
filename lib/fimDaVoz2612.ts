// KINEO-FIM-DA-VOZ-2612 — a voz gravada tem de chegar à última palavra do roteiro.
//
// O caso (15/12): o arquivo do fornecedor veio sem a última palavra, com quase um segundo de silêncio no lugar; a legenda mostrava a palavra e a voz não. A nota da voz (vozConferida2212) olha o
// texto inteiro e não vê uma palavra a menos.
//
// Aqui: as três últimas palavras do roteiro têm de estar no fim do que a transcrição ouviu (a mesma que já é feita para a legenda). Faltou: grava uma vez de novo e fica com a tomada que chega ao
// fim. Faltou de novo: segue o filme com o áudio inteiro que há. Nunca recusa nem corta nada.
import { escritaDivergente } from '@/lib/escritaDaLegenda'
import { falarNumerosParaTts } from '@/lib/falaNumeros'
import { notaDaVoz2212 } from '@/lib/vozConferida2212'

export type ModoFimDaVoz2612 = 'off' | 'public'
/** 'off' = ninguém confere o fim. */
export const FIM_DA_VOZ_2612: ModoFimDaVoz2612 = 'public'
export const FIM_DA_VOZ_EVENTO_2612 = 'fim_da_voz_2612'
export const ULTIMAS_PALAVRAS_2612 = 3

type Palavra = { word: string; start: number; end: number }
export type FimDaVoz2612 = { estado: 'inteira' | 'falta' | 'sem_prova'; achadas: number; de: number; silencio: number | null }

/** "part two" é ouvido como "part 2": número pequeno vale igual dos dois jeitos. */
const PEQUENOS: Readonly<Record<string, string>> = Object.fromEntries(['one um uma uno una', 'two dois duas dos', 'three tres', 'four quatro cuatro', 'five cinco', 'six seis', 'seven sete siete', 'eight oito ocho', 'nine nove nueve', 'ten dez diez', 'eleven onze once', 'twelve doze doce'].flatMap((l, i) => l.split(' ').map((w) => [w, String(i + 1)])))
const tokens = (t: string): string[] => t.replace(/\[[^\]]*\]/g, ' ').normalize('NFKD').replace(/(\p{Script=Latin})\p{M}+/gu, '$1').normalize('NFC')
  .toLowerCase().replace(/ı/g, 'i').replace(/[’']/g, '').replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim().split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).map((w) => PEQUENOS[w] ?? w)
/** Quanto duas palavras se parecem, de 0 a 1: a transcrição troca letra ("Kineo"/"Kinio"), mas não some com a palavra. */
function parecidas(a: string, b: string): number {
  if (a === b) return 1
  const A = Array.from(a), B = Array.from(b)
  let antes = Array.from({ length: B.length + 1 }, (_, j) => j)
  for (let i = 1; i <= A.length; i++) { const linha = [i]; for (let j = 1; j <= B.length; j++) linha[j] = Math.min(antes[j] + 1, linha[j - 1] + 1, antes[j - 1] + (A[i - 1] === B[j - 1] ? 0 : 1)); antes = linha }
  return 1 - antes[B.length] / Math.max(A.length, B.length)
}

function lerFim(roteiro: string, ouvido: string): { achadas: number; de: number; ultima: boolean } {
  const a = tokens(roteiro).slice(-ULTIMAS_PALAVRAS_2612), cauda = tokens(ouvido).slice(-(ULTIMAS_PALAVRAS_2612 + 4))
  // De trás para a frente, cada palavra gasta o lugar em que foi ouvida: a repetida ("corre, corre") precisa ser ouvida tantas vezes quantas foi escrita.
  // Vale também a partida ("night fall") e a colada na vizinha ("nightfall"), nunca a vizinha sozinha.
  const n = a.length - 1, lugar: number[] = a.map(() => -1)
  let ate = cauda.length
  for (let i = n; i >= 0; i--) {
    const w = a[i], v = a[i - 1]
    let k = -1
    for (let c = ate - 1; k < 0 && c >= 0; c--) {
      if (parecidas(w, cauda[c]) >= 0.6 || (c > 0 && parecidas(w, cauda[c - 1] + cauda[c]) >= 0.6)) k = c
      else if (v && parecidas(v + w, cauda[c]) >= 0.7 && parecidas(v + w, cauda[c]) > parecidas(v, cauda[c])) k = c
    }
    if (k < 0) continue
    lugar[i] = k; ate = k
  }
  const numeros = a.filter((w, k) => lugar[k] < 0 && /\p{N}/u.test(w)).length // número que a voz lê por extenso numa língua sem tabela: não conta contra
  const achadas = lugar.filter((k) => k >= 0).length
  // no fim mesmo: até duas palavras a mais da transcrição. Uma parecida sozinha não prova, e faltar a irmã de uma repetida é faltar o fim
  const noFim = lugar[n] >= 0 && cauda.length - 1 - lugar[n] <= 2, irma = n > 0 && a[n - 1] === a[n] && lugar[n - 1] < 0
  return { achadas, de: a.length, ultima: noFim && !irma && achadas * 2 > n - numeros }
}

/** A voz chegou ao fim do roteiro? Falta = a última palavra não foi ouvida. Sem transcrição, em outra escrita ou texto curto demais: não prova nada, e nada acontece. */
export function fimDaVoz2612(roteiro: string, palavras: readonly Palavra[] | null | undefined, segundos: number, lingua?: unknown): FimDaVoz2612 {
  const lista = palavras ?? [], fim = Number(lista.at(-1)?.end), silencio = Number.isFinite(fim) && segundos > 0 ? Math.round((segundos - fim) * 100) / 100 : null
  const nada: FimDaVoz2612 = { estado: 'sem_prova', achadas: 0, de: 0, silencio }
  const texto = String(roteiro ?? ''), ouvido = lista.map((w) => String(w?.word ?? '')).join(' ')
  if (tokens(texto).length < 8 || tokens(ouvido).length < 5 || escritaDivergente([...lista], texto)) return nada
  const falado = falarNumerosParaTts(texto, lingua).texto, leituras = [lerFim(texto, ouvido), lerFim(falado, ouvido), lerFim(falado, falarNumerosParaTts(ouvido, lingua).texto)]
  const melhor = leituras.reduce((x, y) => (Number(y.ultima) * 10 + y.achadas > Number(x.ultima) * 10 + x.achadas ? y : x))
  return { estado: melhor.ultima ? 'inteira' : 'falta', achadas: melhor.achadas, de: melhor.de, silencio }
}

/** A rota morre em 300 s: sem este tempo livre para montar e enviar, não grava de novo. */
export const FIM_DA_VOZ_RESERVA_MS_2612 = 150_000
export const FIM_DA_VOZ_ESPERA_MS_2612 = 35_000
type Tomada<A, W> = { audio: A; segundos: number; palavras: W[] }
/** Confere o fim e, se faltou a última palavra, grava UMA vez mais. Só troca pela tomada que chega ao fim e fala o roteiro. Fala embolada não é daqui: a vozConferida2212 já a regravou. */
export async function conferirFim2612<A, W extends Palavra>(p: {
  roteiro: string; palavras: readonly W[] | null | undefined; segundos: number; lingua?: unknown; restanteMs: number; gravar: () => Promise<Tomada<A, W>>; modo?: ModoFimDaVoz2612
}): Promise<{ trocar: Tomada<A, W> | null; antes: FimDaVoz2612; depois: FimDaVoz2612 | null; tentou: boolean } | null> {
  if ((p.modo ?? FIM_DA_VOZ_2612) !== 'public') return null
  const antes = fimDaVoz2612(p.roteiro, p.palavras, p.segundos, p.lingua), fica = { trocar: null, antes, depois: null, tentou: false }
  if (antes.estado !== 'falta' || notaDaVoz2212(p.roteiro, p.palavras, p.lingua).estado === 'embolada') return fica
  const espera = Math.min(FIM_DA_VOZ_ESPERA_MS_2612, p.restanteMs - FIM_DA_VOZ_RESERVA_MS_2612)
  if (!(espera > 5_000)) return fica
  let relogio: ReturnType<typeof setTimeout> | undefined
  try {
    const t = await Promise.race([p.gravar(), new Promise<never>((_, erro) => { relogio = setTimeout(() => erro(new Error('fim_da_voz_tempo')), espera) })])
    const depois = fimDaVoz2612(p.roteiro, t.palavras, t.segundos, p.lingua)
    // a tomada muito mais longa que a primeira não é a mesma fala: o filme cresce com a voz, não com um engano
    const serve = depois.estado === 'inteira' && t.segundos > 0.5 && t.segundos <= p.segundos * 1.2 && notaDaVoz2212(p.roteiro, t.palavras, p.lingua).estado !== 'embolada'
    return { trocar: serve ? t : null, antes, depois, tentou: true }
  } catch { return { ...fica, tentou: true } } finally { if (relogio !== undefined) clearTimeout(relogio) }
}
