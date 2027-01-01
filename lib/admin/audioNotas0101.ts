import { probeMp4DurationSeconds } from '@/lib/mp4Duration'

// O MediaRecorder pode omitir a duração no cabeçalho do WebM.
// Ler os tempos dos blocos sem procurar sequências dentro do áudio comprimido.
function tempoWebm(b: Buffer) {
  let i = 0, escala = 1000000, base = 0, ultimo = 0
  function inteiro(n: number) {
    if (n < 1 || n > 6 || i + n > b.length) throw Error()
    const x = b.readUIntBE(i, n)
    i += n
    return x
  }
  function vint(id = false) {
    const n = Math.clz32(b[i]) - 23
    if (n < 1 || n > 8 || i + n > b.length) throw Error()
    let x = id ? b[i++] : b[i++] & (255 >> n)
    for (let k = 1; k < n; k++) x = x * 256 + b[i++]
    return x
  }
  while (i < b.length) {
    const id = vint(true), tamanho = vint(), fim = i + tamanho
    if (id === 0x18538067 || id === 0x1549a966 || id === 0x1f43b675 || id === 0xa0) continue
    if (fim > b.length) throw Error()
    if (id === 0x2ad7b1) escala = inteiro(tamanho)
    if (id === 0xe7) base = inteiro(tamanho)
    if (id === 0x4489 && (tamanho === 4 || tamanho === 8)) {
      ultimo = Math.max(ultimo, tamanho === 4 ? b.readFloatBE(i) : b.readDoubleBE(i))
    }
    if (id === 0xa3 || id === 0xa1) {
      vint()
      if (i + 3 > fim) throw Error()
      ultimo = Math.max(ultimo, base + b.readInt16BE(i))
    }
    i = fim
  }
  return ultimo * escala / 1e9
}

function tempoAac(b: Buffer) {
  const taxas = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000, 7350]
  let segundos = 0
  for (let i = 0; i < b.length;) {
    if (i + 7 > b.length || b[i] !== 255 || (b[i + 1] & 246) !== 240) throw Error()
    const tamanho = ((b[i + 3] & 3) << 11) | (b[i + 4] << 3) | (b[i + 5] >> 5)
    if (tamanho < 7 || i + tamanho > b.length) throw Error()
    segundos += 1024 * (1 + (b[i + 6] & 3)) / taxas[(b[i + 2] >> 2) & 15]
    i += tamanho
  }
  return segundos
}

export function tempoAudio(b: Buffer, mime: string) {
  if (mime === 'audio/mp4' && b.toString('ascii', 4, 8) === 'ftyp') {
    // Em MP4 fragmentado a duração pode vir só na leitura do decodificador.
    return probeMp4DurationSeconds(b) ?? 0
  }
  if (mime === 'audio/webm' && b.readUInt32BE(0) === 0x1a45dfa3) return tempoWebm(b)
  if (mime === 'audio/aac') return tempoAac(b)
  if (mime === 'audio/ogg' && b.toString('ascii', 0, 4) === 'OggS') {
    const opus = b.indexOf('OpusHead'), vorbis = b.indexOf('vorbis')
    const taxa = opus >= 0 ? 48000 : vorbis >= 0 ? b.readUInt32LE(vorbis + 11) : 0
    const amostras = Number(b.readBigUInt64LE(b.lastIndexOf('OggS') + 6))
    return (amostras - (opus >= 0 ? b.readUInt16LE(opus + 10) : 0)) / taxa
  }
  throw Error()
}
