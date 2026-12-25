// KINEO-VOLUME-DA-VOZ-2412 — a voz do filme sai no volume das redes. A montagem toca a voz a 100% e não mexe no volume: o filme sai tão baixo quanto a
// gravação (a tts-1-hd entrega perto de -25 LUFS; as redes tocam perto de -14). Aqui, só JavaScript: mede a sonoridade como a norma mede (BS.1770: peso K,
// blocos de 400 ms, portões de -70 e -10), sobe a voz até o alvo e segura os picos ANTES que eles passem do teto, sem cortar a onda.
import { gravarMp32212, lerWav2212, type Pcm2212 } from '@/lib/audioPcm2212'

/** 'off' = o MP3 da OpenAI e o volume de antes, byte a byte (volte junto a VOICEOVER_ENGINE_VERSION do lib/compose). */
export const VOLUME_DA_VOZ_2412: 'off' | 'public' = 'public'
export const volumeDaVozLigado2412 = (modo: 'off' | 'public' = VOLUME_DA_VOZ_2412): boolean => modo === 'public'
/** Alvo da voz sozinha, em LUFS. A música por baixo (8 a 14%) soma menos de 0,3. */
export const ALVO_LUFS_2412 = -15
/** Teto do pico da voz: sobra lugar para a música e o filme fica abaixo de -1 dBTP. */
export const TETO_DBTP_2412 = -2
const GANHO_MAX_DB = 20

type Biquad = [number, number, number, number, number]
/** O filtro K da norma, recalculado para a taxa do áudio (a norma só dá os números de 48 kHz). */
function filtrosK(taxa: number): [Biquad, Biquad] {
  const k1 = Math.tan((Math.PI * 1681.974450955533) / taxa), q1 = 0.7071752369554196, vh = 10 ** (3.999843853973347 / 20), vb = vh ** 0.4996667741545416
  const a = 1 + k1 / q1 + k1 * k1, k2 = Math.tan((Math.PI * 38.13547087602444) / taxa), q2 = 0.5003270373238773, b = 1 + k2 / q2 + k2 * k2
  return [
    [(vh + (vb * k1) / q1 + k1 * k1) / a, (2 * (k1 * k1 - vh)) / a, (vh - (vb * k1) / q1 + k1 * k1) / a, (2 * (k1 * k1 - 1)) / a, (1 - k1 / q1 + k1 * k1) / a],
    [1, -2, 1, (2 * (k2 * k2 - 1)) / b, (1 - k2 / q2 + k2 * k2) / b],
  ]
}

/** Sonoridade integrada em LUFS de um áudio de um canal. Mudo ou curto demais = -Infinity. */
export function medirLufs2412(x: Float32Array, taxa: number): number {
  const [f, g] = filtrosK(taxa), passo = Math.round(taxa * 0.1), pedacos: number[] = []
  let a1 = 0, a2 = 0, b1 = 0, b2 = 0, soma = 0
  for (let i = 0; i < x.length; i++) {
    const y = f[0] * x[i] + a1; a1 = f[1] * x[i] - f[3] * y + a2; a2 = f[2] * x[i] - f[4] * y
    const z = g[0] * y + b1; b1 = g[1] * y - g[3] * z + b2; b2 = g[2] * y - g[4] * z
    soma += z * z
    if ((i + 1) % passo === 0) { pedacos.push(soma / passo); soma = 0 }
  }
  const blocos: number[] = []
  for (let i = 0; i + 4 <= pedacos.length; i++) blocos.push((pedacos[i] + pedacos[i + 1] + pedacos[i + 2] + pedacos[i + 3]) / 4)
  const lufs = (e: number) => -0.691 + 10 * Math.log10(e), media = (v: number[]) => v.reduce((s, e) => s + e, 0) / v.length
  const audiveis = blocos.filter((e) => e > 0 && lufs(e) > -70)
  if (!audiveis.length) return -Infinity
  const portao = lufs(media(audiveis)) - 10
  return lufs(media(audiveis.filter((e) => lufs(e) > portao)))
}

// Entre duas amostras a onda pode passar das duas: o pico real se lê em 4 pontos por amostra (seno cardinal com janela, 12 vizinhas).
const VIZINHAS = 12
const FASES = [1, 2, 3].map((f) => {
  const h = Array.from({ length: VIZINHAS }, (_, k) => { const t = k - (VIZINHAS / 2 - 1) - f / 4; return (Math.sin(Math.PI * t) / (Math.PI * t)) * (0.5 + 0.5 * Math.cos((Math.PI * t) / (VIZINHAS / 2))) })
  const s = h.reduce((a, b) => a + b, 0)
  return h.map((v) => v / s)
})
/** O pico real perto de cada amostra (o da amostra e o dos 3 pontos até a próxima). */
function picos(x: Float32Array): Float32Array {
  const r = new Float32Array(x.length), antes = VIZINHAS / 2 - 1
  for (let i = 0; i < x.length; i++) {
    let p = Math.abs(x[i])
    for (const h of FASES) { let v = 0; for (let k = 0; k < VIZINHAS; k++) { const j = i + k - antes; if (j >= 0 && j < x.length) v += h[k] * x[j] } if (v < 0) v = -v; if (v > p) p = v }
    r[i] = p
  }
  return r
}
export const picoDbtp2412 = (x: Float32Array): number => { let p = 0; for (const v of picos(x)) if (v > p) p = v; return 20 * Math.log10(p) }

/** Sobe `ganho` vezes e abaixa só em volta dos picos que passariam do teto: a descida começa 5 ms antes e a volta leva 80 ms. */
function subirComTeto(x: Float32Array, pico: Float32Array, taxa: number, ganho: number, teto: number): Float32Array {
  const n = x.length, L = Math.max(1, Math.round(taxa * 0.005)), volta = 1 - Math.exp(-1 / (taxa * 0.08))
  const freio = (i: number) => { const p = Math.max(pico[i], i > 0 ? pico[i - 1] : 0) * ganho; return p > teto ? teto / p : 1 }
  // o menor freio das próximas L amostras (fila monotônica), depois a volta lenta, depois a média das últimas L: nunca acima do freio pedido
  const fila = new Int32Array(n), valor = new Float32Array(n), r = new Float32Array(n), y = new Float32Array(n)
  let de = 0, ate = 0, lido = 0, atual = 1, soma = 0
  for (let i = 0; i < n; i++) valor[i] = freio(i)
  for (let i = 0; i < n; i++) {
    for (; lido < n && lido <= i + L; lido++) { while (ate > de && valor[fila[ate - 1]] >= valor[lido]) ate--; fila[ate++] = lido }
    while (fila[de] < i) de++
    atual = Math.min(valor[fila[de]], atual + (1 - atual) * volta)
    r[i] = atual; soma += atual
    if (i > L) soma -= r[i - L - 1]
    y[i] = x[i] * ganho * (soma / Math.min(i + 1, L + 1))
  }
  return y
}

export type RelatoDoVolume2412 = { antes: number; depois: number; ganhoDb: number }
/** A mesma fala, na mesma duração, no volume alvo e sem passar do teto. Áudio mudo volta igual. */
export function nivelarVoz2412(pcm: Pcm2212, alvo = ALVO_LUFS_2412, tetoDb = TETO_DBTP_2412): Pcm2212 & { relato: RelatoDoVolume2412 } {
  const x = Float32Array.from(pcm.amostras, (v) => v / 32768), antes = medirLufs2412(x, pcm.taxa)
  if (!Number.isFinite(antes)) return { ...pcm, relato: { antes, depois: antes, ganhoDb: 0 } }
  const pico = picos(x), teto = 10 ** (tetoDb / 20)
  let ganhoDb = Math.min(GANHO_MAX_DB, alvo - antes), y: Float32Array = x, depois = antes
  // segurar os picos tira um pouco de volume: devolve a diferença em até 5 voltas
  for (let volta = 0; volta < 5; volta++) {
    y = subirComTeto(x, pico, pcm.taxa, 10 ** (ganhoDb / 20), teto)
    depois = medirLufs2412(y, pcm.taxa)
    if (Math.abs(alvo - depois) < 0.2 || ganhoDb >= GANHO_MAX_DB) break
    if (volta < 4) ganhoDb = Math.min(GANHO_MAX_DB, ganhoDb + alvo - depois)
  }
  const amostras = Int16Array.from(y, (v) => Math.max(-32768, Math.min(32767, Math.round(v * 32768))))
  return { amostras, taxa: pcm.taxa, relato: { antes, depois, ganhoDb } }
}

const ehWav = (b: Buffer) => b.length > 44 && b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WAVE'
/** Os trechos da voz (WAV), na ordem, num MP3 só, no volume alvo. null = algum trecho não é o WAV pedido, ou o volume não pôde ser feito. */
export async function juntarNivelada2412(trechos: readonly Buffer[]): Promise<Buffer | null> {
  try {
    if (!trechos.length || !trechos.every(ehWav)) return null
    const pcms = trechos.map(lerWav2212), taxa = pcms[0].taxa
    if (pcms.some((p) => p.taxa !== taxa || p.amostras.length < taxa * 0.1)) return null
    const amostras = new Int16Array(pcms.reduce((n, p) => n + p.amostras.length, 0))
    let o = 0
    for (const p of pcms) { amostras.set(p.amostras, o); o += p.amostras.length }
    const pronta = nivelarVoz2412({ amostras, taxa }), mp3 = await gravarMp32212(pronta)
    if (!mp3.length || !Number.isFinite(pronta.relato.antes)) return null
    console.log(`[volume-da-voz] ${pronta.relato.antes.toFixed(1)} → ${pronta.relato.depois.toFixed(1)} LUFS`)
    return mp3
  } catch (e) {
    console.warn('[volume-da-voz] segue a voz no volume de antes:', e instanceof Error ? e.message : String(e))
    return null
  }
}
