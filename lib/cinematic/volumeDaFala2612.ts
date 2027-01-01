// KINEO-VOLUME-DA-FALA-2612 — o filme FALADO sai no volume das redes. A fala mora no som do clipe do motor e a montagem tocava esse som como ele vem: nove filmes medidos em 26/12 saíram entre
// -17,5 e -23,3 LUFS (as redes tocam perto de -14; o filme narrado já sai certo por lib/audioVolume2412). O servidor não abre MP4: quem mede é a fal (ffmpeg loudnorm). Nada sobe sem medida:
//   1. o som de cada clipe vai a -14 LUFS com os picos seguros; conferida a duração, ele toca no lugar do som do clipe, no mesmo tempo;
//   2. mediu, mas o som novo não serve (cópia, duração, volume fora do pedido): o clipe sobe só até onde o pico dele deixa;
//   3. não mediu: o clipe toca como sempre, a 100%.

/** Aberta em 31/12: quatro filmes da casa saíram entre -13,7 e -14,7 LUFS, com a boca certa; sem ela, entre -18 e -20,5. 'off' = 100% para todos. */
export const FALA_NIVELADA_2612: 'off' | 'internal' | 'public' = 'public'
export const falaNiveladaLigada2612 = (contaDaCasa: boolean, modo: 'off' | 'internal' | 'public' = FALA_NIVELADA_2612): boolean => modo === 'public' || (modo === 'internal' && contaDaCasa === true)
export const ALVO_DA_FALA_LUFS_2612 = -14
export const TETO_DA_FALA_DBTP_2612 = -1.5
export const FAL_LOUDNORM_2612 = 'fal-ai/ffmpeg-api/loudnorm'
/** O Creatomate aceita de 0% a 200%. */
const VOLUME_MAX = 200
const FAIXA_LUFS: readonly [number, number] = [-16.5, -11.5]

/** Copia o som para o nosso bucket e lê a duração dele (lib/cinematic/volumeDaFalaGuardar2612). null = não é um áudio que se leia. */
export type GuardarAudio2612 = (a: { userId: string; nome: string; origem: string; signal?: AbortSignal }) => Promise<{ url: string; segundos: number } | null>
type Medida = { som: string | null; volume: number }
export type FalaNivelada2612 = { sons: string[] } | { volumes: number[] }
const numero = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null)
/** Quanto o clipe pode subir (em % do volume) sem passar do alvo nem do teto de pico. */
export const volumePelaFolga2612 = (lufs: number, picoDbtp: number): number => Math.max(100, Math.min(VOLUME_MAX, Math.floor(100 * 10 ** (Math.min(ALVO_DA_FALA_LUFS_2612 - lufs, TETO_DA_FALA_DBTP_2612 - picoDbtp) / 20))))

export function loudnorm2612(clipe: string, chave: string, alvo: number, teto: number, signal: AbortSignal, enviar = fetch) {
  return enviar(`https://fal.run/${FAL_LOUDNORM_2612}`, {
    method: 'POST', signal, headers: { Authorization: `Key ${chave}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ audio_url: clipe, integrated_loudness: alvo, true_peak: teto, loudness_range: 11, print_summary: true }),
  })
}

async function medirClipe(a: { clipe: string; segundos: number; userId: string; nome: string; guardar: GuardarAudio2612; falKey?: string; fetchImpl?: typeof fetch; prazoMs?: number }): Promise<Medida | null> {
  const chave = a.falKey ?? process.env.FAL_KEY ?? process.env.FAL_API_KEY
  if (!chave || !/^https:\/\//u.test(a.clipe)) return null
  try {
    const res = await loudnorm2612(a.clipe, chave, ALVO_DA_FALA_LUFS_2612, TETO_DA_FALA_DBTP_2612, AbortSignal.timeout(a.prazoMs ?? 30_000), a.fetchImpl)
    if (!res.ok) { console.warn(`[volume-da-fala] a fal respondeu ${res.status}`); return null }
    const d = (await res.json()) as { audio?: { url?: unknown } | null; summary?: Record<string, unknown> | null }
    const saida = typeof d.audio?.url === 'string' ? d.audio.url : '', antes = numero(d.summary?.input_integrated), pico = numero(d.summary?.input_true_peak), depois = numero(d.summary?.output_integrated)
    if (antes === null || pico === null) return null
    const servido = /^https:\/\//u.test(saida) && depois !== null && depois >= FAIXA_LUFS[0] && depois <= FAIXA_LUFS[1] ? await a.guardar({ userId: a.userId, nome: a.nome, origem: saida }).catch(() => null) : null
    const inteiro = servido !== null && servido.segundos >= a.segundos - 0.3 && servido.segundos <= a.segundos + 1
    console.log(`[volume-da-fala] ${antes.toFixed(1)} → ${depois?.toFixed(1) ?? '?'} LUFS, ${servido?.segundos.toFixed(2) ?? '?'} s de ${a.segundos} s: ${inteiro ? 'som nivelado' : 'só a folga'}`)
    return { som: inteiro ? servido.url : null, volume: volumePelaFolga2612(antes, pico) }
  } catch (e) {
    console.warn('[volume-da-fala] segue o som do clipe:', e instanceof Error ? e.message : String(e))
    return null
  }
}
/** Os clipes do filme, todos pelo mesmo caminho: som nivelado em todos, ou a folga em todos, ou nada (null). Nunca lança. */
export async function nivelarFala2612(clipes: ReadonlyArray<{ url: string; segundos: number }>, a: { userId: string; nome: string; guardar: GuardarAudio2612; falKey?: string; fetchImpl?: typeof fetch; prazoMs?: number }): Promise<FalaNivelada2612 | null> {
  const lidos = await Promise.all(clipes.map((c, k) => medirClipe({ ...a, clipe: c.url, segundos: c.segundos, nome: `${a.nome}-${k + 1}` }))), ok = lidos.filter((x): x is Medida => x !== null)
  if (!ok.length || ok.length !== clipes.length) return null
  const sons = ok.map((x) => x.som).filter((x): x is string => x !== null)
  return sons.length === ok.length ? { sons } : { volumes: ok.map((x) => x.volume) }
}
/** O volume do clipe na montagem: 0% com o som nivelado no lugar; a folga medida; senão 100%. */
export const volumeDoClipeFalado2612 = (som: boolean, volumes: ReadonlyArray<number> | null | undefined, k: number, clipes: number): string => som ? '0%'
  : Array.isArray(volumes) && volumes.length === clipes && volumes.every((v) => Number.isInteger(v) && v >= 100 && v <= VOLUME_MAX) ? `${volumes[k]}%` : '100%'
