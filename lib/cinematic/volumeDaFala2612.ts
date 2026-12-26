// KINEO-VOLUME-DA-FALA-2612 — o filme FALADO sai no volume das redes. A fala mora no som do clipe do motor e a montagem tocava esse som a 100%, sem ajuste: nove filmes medidos em 26/12 saíram entre
// -17,5 e -23,3 LUFS (as redes tocam perto de -14; o filme narrado já sai certo por lib/audioVolume2412). O servidor não abre MP4, então são duas camadas:
//   1. sempre: o clipe toca a 160% (+4 dB). Nos nove filmes o pico mais alto era -4,6 dBTP, então nenhum passa de -0,5: mais alto e sem distorcer.
//   2. com o interruptor: a fal (ffmpeg loudnorm) mede cada clipe, leva a -14 LUFS e segura os picos; o clipe fica mudo e o som nivelado toca no lugar, no mesmo tempo. Qualquer falha = camada 1.

/** 'internal' até o 1º filme da casa confirmar o som e a sincronia da boca; depois 'public'. 'off' = só a camada 1. */
export const FALA_NIVELADA_2612: 'off' | 'internal' | 'public' = 'internal'
export const falaNiveladaLigada2612 = (contaDaCasa: boolean, modo: 'off' | 'internal' | 'public' = FALA_NIVELADA_2612): boolean => modo === 'public' || (modo === 'internal' && contaDaCasa === true)
/** Volume do clipe falado sem o nivelador. O Creatomate aceita de 0% a 200%. */
export const VOLUME_DO_CLIPE_FALADO_2612 = '160%'
export const ALVO_DA_FALA_LUFS_2612 = -14
export const TETO_DA_FALA_DBTP_2612 = -1.5
export const FAL_LOUDNORM_2612 = 'fal-ai/ffmpeg-api/loudnorm'
/** Fora desta faixa o resultado não é o pedido, e o filme fica com o som do clipe. */
const FAIXA_LUFS: readonly [number, number] = [-16.5, -11.5]

/** Copia o som para o nosso bucket e devolve a URL de lá (lib/cinematic/volumeDaFalaGuardar2612). */
export type GuardarAudio2612 = (a: { userId: string; nome: string; origem: string }) => Promise<string | null>
export type FalaNivelada2612 = { url: string; antes: number | null; depois: number | null }
const numero = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null)

/** O som de UM clipe, a -14 LUFS, guardado no nosso bucket. null = não deu (o clipe toca a 160%). Nunca lança. */
export async function nivelarClipeFalado2612(a: { clipe: string; userId: string; nome: string; guardar: GuardarAudio2612; falKey?: string; fetchImpl?: typeof fetch; prazoMs?: number }): Promise<FalaNivelada2612 | null> {
  const chave = a.falKey ?? process.env.FAL_KEY ?? process.env.FAL_API_KEY
  if (!chave || !/^https:\/\//u.test(a.clipe)) return null
  try {
    const res = await (a.fetchImpl ?? fetch)(`https://fal.run/${FAL_LOUDNORM_2612}`, {
      method: 'POST', signal: AbortSignal.timeout(a.prazoMs ?? 30_000), headers: { Authorization: `Key ${chave}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ audio_url: a.clipe, integrated_loudness: ALVO_DA_FALA_LUFS_2612, true_peak: TETO_DA_FALA_DBTP_2612, loudness_range: 11, print_summary: true }),
    })
    if (!res.ok) { console.warn(`[volume-da-fala] a fal respondeu ${res.status}`); return null }
    const d = (await res.json()) as { audio?: { url?: unknown }; summary?: { input_integrated?: unknown; output_integrated?: unknown } | null }
    const saida = typeof d.audio?.url === 'string' ? d.audio.url : '', antes = numero(d.summary?.input_integrated), depois = numero(d.summary?.output_integrated)
    if (!/^https:\/\//u.test(saida) || depois === null || depois < FAIXA_LUFS[0] || depois > FAIXA_LUFS[1]) { console.warn(`[volume-da-fala] resultado fora do pedido: ${antes} → ${depois} LUFS`); return null }
    const url = await a.guardar({ userId: a.userId, nome: a.nome, origem: saida })
    if (!url) return null
    console.log(`[volume-da-fala] ${antes?.toFixed(1) ?? '?'} → ${depois.toFixed(1)} LUFS`)
    return { url, antes, depois }
  } catch (e) {
    console.warn('[volume-da-fala] segue o som do clipe:', e instanceof Error ? e.message : String(e))
    return null
  }
}
/** O som de todos os clipes do filme, ou null: metade nivelada e metade não daria um salto de volume na emenda. */
export async function nivelarFala2612(clipes: readonly string[], a: Omit<Parameters<typeof nivelarClipeFalado2612>[0], 'clipe'>): Promise<FalaNivelada2612[] | null> {
  const prontos = await Promise.all(clipes.map((clipe, k) => nivelarClipeFalado2612({ ...a, clipe, nome: `${a.nome}-${k + 1}` })))
  return prontos.length > 0 && prontos.every((p): p is FalaNivelada2612 => p !== null) ? prontos : null
}
