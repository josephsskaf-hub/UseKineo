// VOZ-GEMINI-2212 — o Gemini devolve WAV e não tem controle de velocidade; a casa inteira (duração, cache, transcrição, montagem) trabalha com
// MP3. Aqui, só JavaScript: lê o WAV, encurta silêncio longo, muda o ritmo sem mudar o tom e grava o MP3 de 128 kbps da tts-1-hd.
export type Pcm2212 = { amostras: Int16Array; taxa: number }

/** Lê só o bloco 'data': a fal põe um bloco C2PA depois dele, que tocado viraria um chiado no fim. */
export function lerWav2212(b: Buffer): Pcm2212 {
  if (b.length < 44 || b.toString('latin1', 0, 4) !== 'RIFF' || b.toString('latin1', 8, 12) !== 'WAVE') throw new Error('wav_invalido')
  let taxa = 0, canais = 0
  for (let o = 12; o + 8 <= b.length;) {
    const id = b.toString('latin1', o, o + 4), corpo = o + 8, tamanho = Math.min(b.readUInt32LE(o + 4), b.length - corpo)
    if (id === 'fmt ' && tamanho >= 16) {
      if (b.readUInt16LE(corpo) !== 1 || b.readUInt16LE(corpo + 14) !== 16) throw new Error('wav_formato')
      canais = b.readUInt16LE(corpo + 2); taxa = b.readUInt32LE(corpo + 4)
    } else if (id === 'data') {
      if (!(taxa > 0) || canais < 1) throw new Error('wav_sem_formato')
      const n = Math.floor(tamanho / 2 / canais), amostras = new Int16Array(n)
      for (let i = 0; i < n; i++) amostras[i] = b.readInt16LE(corpo + i * 2 * canais)
      return { amostras, taxa }
    }
    o = corpo + tamanho + (tamanho & 1)
  }
  throw new Error('wav_sem_audio')
}

const SILENCIO = 300 // de 32767: o fundo das amostras fica abaixo de 100 e a fala, acima de 1000
/** Tira a espera do começo e deixa cada pausa em até `pausaMax` s. Nunca corta som: só tira do meio do silêncio. Áudio mudo volta vazio.
 *  `aperto` < 1 encurta também as pausas menores: o que passa de 0,16 s fica com essa fração (VOZ-INGLES-2612). */
export function enxugarPausas2212({ amostras, taxa }: Pcm2212, pausaMax = 0.5, aperto = 1): Pcm2212 {
  const q = Math.round(taxa * 0.02), quadros = Math.floor(amostras.length / q), fala: boolean[] = []
  for (let i = 0; i < quadros; i++) { let s = 0; for (let k = i * q; k < (i + 1) * q; k++) s += amostras[k] * amostras[k]; fala.push(Math.sqrt(s / q) > SILENCIO) }
  const primeira = fala.indexOf(true), ultima = fala.lastIndexOf(true)
  if (primeira < 0) return { amostras: new Int16Array(0), taxa }
  const max = Math.round(pausaMax / 0.02), curta = 8 /* quadros de 20 ms */, partes: Int16Array[] = []
  let de = Math.max(0, primeira - 5) // 100 ms: a consoante soprada do começo fica abaixo do limite de som
  for (let i = primeira; i <= ultima; i++) {
    if (fala[i]) continue
    let fim = i; while (!fala[fim]) fim++
    const n = fim - i, fica = Math.min(max, n > curta ? curta + Math.round((n - curta) * aperto) : n)
    if (n > fica) { const meia = fica >> 1; partes.push(amostras.subarray(de * q, (i + meia) * q)); de = fim - (fica - meia) }
    i = fim
  }
  partes.push(amostras.subarray(de * q, Math.min(amostras.length, (ultima + 4) * q)))
  return { amostras: juntar(partes, Math.round(taxa * 0.12)), taxa } // um respiro no fim: a última sílaba nunca encosta no corte
}
/** VOZ-INGLES-TEMPO-2612 — a fala cabe em `alvo` segundos: as pausas encurtam só o que for preciso, até `minimo`. Ainda passou: `passo` acelera o resto, até `passoMax`. Quem já cabe fica como a voz disse. */
export function caberNoTempo2612(x: Pcm2212, alvo: number, minimo = 0.3, passoMax = 1.1): Pcm2212 & { passo: number } {
  const dura = (p: Pcm2212) => p.amostras.length / p.taxa
  let r = enxugarPausas2212(x)
  if (dura(r) > alvo) {
    let de = minimo, ate = 1
    for (let k = 0; k < 7; k++) { const meio = (de + ate) / 2; if (dura(enxugarPausas2212(x, 0.5, meio)) > alvo) ate = meio; else de = meio }
    r = enxugarPausas2212(x, 0.5, de)
  }
  return { ...r, passo: Math.min(passoMax, Math.max(1, dura(r) / alvo)) }
}
function juntar(partes: readonly Int16Array[], sobra = 0): Int16Array {
  const r = new Int16Array(partes.reduce((n, p) => n + p.length, sobra)); let o = 0
  for (const p of partes) { r.set(p, o); o += p.length }
  return r
}

/** Mais rápido (> 1) ou mais devagar (< 1) no MESMO tom: soma janelas de 30 ms, cada uma encaixada onde a onda melhor continua a anterior (WSOLA). */
export function mudarRitmo2212({ amostras, taxa }: Pcm2212, ritmo: number): Pcm2212 {
  const n = amostras.length, janela = Math.round(taxa * 0.03) & ~1, salto = janela >> 1, busca = Math.round(taxa * 0.008)
  if (!(ritmo > 0) || Math.abs(ritmo - 1) < 0.01 || n < janela * 4) return { amostras, taxa }
  const total = Math.round(n / ritmo), soma = new Float32Array(total + janela), peso = new Float32Array(total + janela)
  const hann = Float32Array.from({ length: janela }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * (i + 0.5)) / janela))
  let continua = 0 // onde a janela anterior seguiria no original
  for (let saida = 0; saida < total; saida += salto) {
    const ideal = Math.round(saida * ritmo)
    let melhor = Math.min(ideal, n - janela)
    if (saida > 0 && continua + salto <= n) {
      let nota = -Infinity
      for (let c = Math.max(0, ideal - busca), fim = Math.min(n - janela, ideal + busca); c <= fim; c += 2) {
        let cruz = 0, energia = 1
        for (let k = 0; k < salto; k += 3) { const x = amostras[c + k]; cruz += x * amostras[continua + k]; energia += x * x }
        const v = cruz / Math.sqrt(energia)
        if (v > nota) { nota = v; melhor = c }
      }
    }
    for (let k = 0; k < janela; k++) { soma[saida + k] += amostras[melhor + k] * hann[k]; peso[saida + k] += hann[k] }
    continua = melhor + salto
  }
  const r = new Int16Array(total)
  for (let i = 0; i < total; i++) r[i] = Math.max(-32768, Math.min(32767, Math.round(peso[i] > 1e-3 ? soma[i] / peso[i] : 0)))
  return { amostras: r, taxa }
}

/** REDE-DE-JANEIRO-2512 — o mesmo som em WAV de um canal, 16 bits. */
export function gravarWav2512({ amostras, taxa }: Pcm2212): Buffer {
  const b = Buffer.alloc(44 + amostras.length * 2)
  b.write('RIFF', 0, 'latin1'); b.writeUInt32LE(36 + amostras.length * 2, 4); b.write('WAVEfmt ', 8, 'latin1'); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22)
  b.writeUInt32LE(taxa, 24); b.writeUInt32LE(taxa * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36, 'latin1'); b.writeUInt32LE(amostras.length * 2, 40)
  for (let i = 0; i < amostras.length; i++) b.writeInt16LE(amostras[i], 44 + i * 2)
  return b
}

export async function gravarMp32212({ amostras, taxa }: Pcm2212): Promise<Buffer> {
  const { Mp3Encoder } = await import('@breezystack/lamejs')
  const lame = new Mp3Encoder(1, taxa, 128), partes: Buffer[] = []
  for (let i = 0; i < amostras.length; i += 1152) partes.push(Buffer.from(lame.encodeBuffer(amostras.subarray(i, i + 1152))))
  partes.push(Buffer.from(lame.flush()))
  return Buffer.concat(partes)
}
