// MUSICA-NO-PONTO-2712 — a trilha gerada tem uns 170 s e começa com uma introdução de 20 a 50 s, 8 a 12 dB mais baixa que o resto. O filme começava por ela: num de 15 s, a 14% de volume, quase não se ouvia música.
// Medido em 13 trilhas: os primeiros 17 s tinham -23 dB em média e o corpo da música tem -15. Agora o filme entra na música onde ela já está inteira. O volume, os fades e a voz não mudam.
// O nível vem do próprio MP3, sem decodificar: cada quadro traz o ganho global (ISO 11172-3, "global_gain", 1,5 dB por passo) logo depois do cabeçalho. É uma régua relativa: serve para comparar um trecho com
// outro da mesma música, não para dizer o volume dela. Não leu, demorou ou não coube: a música toca do começo, como antes.

/** O montador clássico omite a faixa 8 quando a voz é a do clipe.
 * Mesma cama baixa do diálogo Hollywood. Preserva o áudio nativo e a emenda da fala longa. */
export function trilhaNaFala3112(source: Record<string, unknown>, url: string): Record<string, unknown> {
  const duration = Number(source.duration)
  if (!Array.isArray(source.elements) || !(duration > 0) || source.elements.some(e => e?.type === 'audio' && Number(e.track) === 8)) return source
  return { ...source, elements: [...source.elements, {
    type: 'audio', track: 8, time: 0, duration, source: url, volume: '7%', loop: true,
    audio_fade_in: Math.min(0.8, duration / 2), audio_fade_out: Math.min(1.2, duration / 2),
  }] }
}

export type ModoDaMusica2712 = 'off' | 'internal' | 'public'
/** 'off' = toda música toca do começo. */
export const MUSICA_NO_PONTO_2712: ModoDaMusica2712 = 'public'
export const musicaNoPontoLigada2712 = (casa: boolean, modo: ModoDaMusica2712 = MUSICA_NO_PONTO_2712): boolean => modo === 'public' || (modo === 'internal' && casa)

const TAXAS: Record<number, number[]> = { 3: [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], 2: [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160] }
const AMOSTRAS: Record<number, number[]> = { 3: [44100, 48000, 32000], 2: [22050, 24000, 16000], 0: [11025, 12000, 8000] }
export interface LeituraDoMp3 { /** nível de cada segundo inteiro, em dB relativos à própria música */ niveis: number[]; segundos: number }

/** Lê o ganho de cada quadro (MPEG 1, 2 e 2.5, camada III). Não é MP3, ou tem menos de 5 s = null. */
export function lerNiveisDoMp3(b: Uint8Array): LeituraDoMp3 | null {
  let i = b[0] === 0x49 && b[1] === 0x44 && b[2] === 0x33 ? 10 + (((b[6] & 127) << 21) | ((b[7] & 127) << 14) | ((b[8] & 127) << 7) | (b[9] & 127)) : 0, t = 0, perdidos = 0
  const soma: number[] = [], conta: number[] = []
  while (i + 40 < b.length) {
    const versao = (b[i + 1] >> 3) & 3, taxa = b[i + 2] >> 4, hz = AMOSTRAS[versao]?.[(b[i + 2] >> 2) & 3]
    const quadro = b[i] === 0xff && (b[i + 1] & 0xe0) === 0xe0 && ((b[i + 1] >> 1) & 3) === 1 && taxa > 0 && taxa < 15 && hz ? Math.floor(((versao === 3 ? 144000 : 72000) * TAXAS[versao === 3 ? 3 : 2][taxa]) / hz) + ((b[i + 2] >> 1) & 1) : 0
    if (quadro < 24) { if (++perdidos > 200_000) return null; i++; continue }
    if (i + quadro > b.length) break
    const mono = b[i + 3] >> 6 === 3, canais = mono ? 1 : 2, partes = versao === 3 ? 2 : 1, lado = i + 4 + (b[i + 1] & 1 ? 0 : 2), comeco = versao === 3 ? (mono ? 18 : 20) : mono ? 9 : 10, tamanho = versao === 3 ? 59 : 63
    const bits = (p: number, n: number): number => { let x = 0; for (let k = p; k < p + n; k++) x = (x << 1) | ((b[lado + (k >> 3)] >> (7 - (k & 7))) & 1); return x }
    let energia = 0
    for (let k = 0; k < partes * canais; k++) { const p = comeco + k * tamanho; if (bits(p, 12) > 0) energia += 10 ** (bits(p + 21, 8) * 0.1505) }
    const s = Math.floor(t)
    soma[s] = (soma[s] ?? 0) + energia / (partes * canais); conta[s] = (conta[s] ?? 0) + 1
    t += (versao === 3 ? 1152 : 576) / hz; i += quadro
  }
  const inteiros = Math.floor(t)
  if (inteiros < 5) return null
  return { niveis: Array.from({ length: inteiros }, (_, s) => (conta[s] && soma[s] > 0 ? 10 * Math.log10(soma[s] / conta[s]) : -200)), segundos: t }
}

const media = (v: number[]): number => v.reduce((a, x) => a + x, 0) / v.length
/** Em que segundo o filme entra na música. O primeiro ponto em que ela já está no nível do corpo e fica nele até o fim do filme; não há um assim, o melhor trecho. null = a música não cobre o filme com folga: toca do começo, em laço, como antes. */
export function escolherPonto2712(m: LeituraDoMp3, filmeSegundos: number): number | null {
  const n = m.niveis.length, precisa = Math.ceil(filmeSegundos) + 1, ultimo = Math.min(n - precisa - 4, 110)
  if (!(filmeSegundos > 0) || ultimo < 1 || n < 30) return null
  const lisa = m.niveis.map((_, i) => media(m.niveis.slice(Math.max(0, i - 1), i + 2))), corpo = [...lisa.slice(15, n - 8)].sort((a, b) => a - b)[(n - 23) >> 1]
  let melhor = 0, nota = -Infinity
  for (let t = 0; t <= ultimo; t++) {
    const trecho = lisa.slice(t, t + precisa), nivel = media(trecho), fundo = Math.min(...trecho)
    if (lisa[t] >= corpo - 1 && nivel >= corpo - 0.5 && fundo >= corpo - 4) return t
    const p = nivel + 0.5 * Math.min(0, fundo - corpo + 4)
    if (p > nota) { nota = p; melhor = t }
  }
  return melhor
}

export interface PontoDaMusica2712 { entra: number | null; /** quanto a música dura */ segundos: number; ms: number; motivo: 'medido' | 'nao_cobre' | 'nao_leu' | 'demorou_ou_falhou' }
/** Baixa a música e escolhe o ponto. Nunca lança e nunca passa do prazo. */
export async function medirPonto2712(url: string, filmeSegundos: number, opcoes: { prazoMs?: number; buscar?: typeof fetch } = {}): Promise<PontoDaMusica2712> {
  const inicio = Date.now(), fim = (entra: number | null, motivo: PontoDaMusica2712['motivo'], segundos = 0): PontoDaMusica2712 => ({ entra, segundos: Math.floor(segundos), ms: Date.now() - inicio, motivo })
  try {
    const r = await (opcoes.buscar ?? fetch)(url, { cache: 'no-store', signal: AbortSignal.timeout(opcoes.prazoMs ?? 4000) })
    if (!r.ok || Number(r.headers.get('content-length') ?? 0) > 12_000_000) return fim(null, 'demorou_ou_falhou')
    const m = lerNiveisDoMp3(new Uint8Array(await r.arrayBuffer()))
    if (!m) return fim(null, 'nao_leu')
    const t = escolherPonto2712(m, filmeSegundos)
    return fim(t, t === null ? 'nao_cobre' : 'medido', m.segundos)
  } catch { return fim(null, 'demorou_ou_falhou') }
}

/** Só o elemento da trilha (faixa 8, com esta música) muda: começa no ponto escolhido e toca sem laço. O filme montado ficou maior do que a música cobre dali em diante = não mexe. */
export function entrarNaMusica2712(source: Record<string, unknown>, url: string, ponto: Pick<PontoDaMusica2712, 'entra' | 'segundos'>): Record<string, unknown> {
  const entra = ponto.entra, filme = Number(source.duration)
  if (!entra || !Array.isArray(source.elements) || !(filme > 0) || entra + filme + 1 > ponto.segundos) return source
  return { ...source, elements: source.elements.map((e) => (e && typeof e === 'object' && e.type === 'audio' && Number(e.track) === 8 && e.source === url && Number(e.time ?? 0) === 0 ? { ...e, trim_start: entra, loop: false } : e)) }
}
