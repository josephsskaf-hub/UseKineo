import { buildKling4TrialInput, KLING4_REFERENCE_MODEL, cabeComProtecao2611 } from '@/lib/kling4Trial'
import type { BlocoOmni0612 } from './omniMultiBloco0612'
import type { Pedido3112 } from './longoNaoCai3112'

export function reservaLongo3112(b: BlocoOmni0612, usado: Record<string, unknown>,
  cenas: readonly { stillUrl?: string | null }[]): Pedido3112 | null {
  // Um plano do Omni pode durar menos de 3 s. Agrupe vizinhos sem mudar a duração do bloco.
  const n = Math.min(5, Math.floor(b.duration / 3), b.planosCurtos.length)
  if (!n) return null
  const grupos = Array.from({ length: n }, (_, i) => b.planosCurtos.slice(
    Math.floor(i * b.planosCurtos.length / n), Math.floor((i + 1) * b.planosCurtos.length / n)))
  const fotos = grupos.map(([p]) => p.foraDaFoto ? null : cenas[p.cenaIndice]?.stillUrl ?? null)
  if (typeof usado.image_url === 'string') fotos[0] = usado.image_url
  const refs = [...new Set([b.input.image_urls, usado.image_urls].flatMap(v => Array.isArray(v) ? v : [])
    .filter((v): v is string => typeof v === 'string' && v.startsWith('https://')))]
  const aprovadas = b.planosCurtos.flatMap(p => p.foraDaFoto ? [] : [cenas[p.cenaIndice]?.stillUrl])
  const imagens = [...new Set([...refs, ...[...fotos, ...aprovadas].filter((v): v is string => !!v)])].slice(0, 9)
  const referencia = refs.length > 0 || imagens.some(url => !fotos.includes(url)) || (!fotos[0] && imagens.length > 0)
  const prompts = grupos.map((g, i) => {
    const fotosDoGrupo = new Set([fotos[i], ...g.map(p => p.foraDaFoto ? null : cenas[p.cenaIndice]?.stillUrl)])
    const guia = referencia ? [
      ...refs.slice(0, imagens.length).map((_, j) => '@Image' + (j + 1)),
      ...imagens.flatMap((url, j) => j >= refs.length && fotosDoGrupo.has(url) ? ['@Image' + (j + 1)] : []),
    ].join(' ') : ''
    return (guia ? guia + ' visual references. ' : '') + g.map(p => p.prompt).join(' Cut to: ')
  })
  const k = buildKling4TrialInput(prompts, referencia ? [] : fotos, {
    manualShots: true, aspectRatio: b.aspectRatio, voiceovers: prompts.map(() => ''), wordsPerSecond: 1,
  })
  // O construtor de 15 s tem piso de 15. Conserve os cortes originais onde couberem.
  let inicio = 0
  const multi_prompt = (k.input.multi_prompt as { prompt: string }[]).map(({ prompt }, i) => {
    const fim = i === n - 1 ? b.duration : Math.max(inicio + 3, Math.min(b.duration - 3 * (n - i - 1), Math.round(grupos[i + 1][0].start)))
    const duration = fim - inicio
    inicio = fim
    return { prompt: cabeComProtecao2611(prompt), duration }
  })
  const model = referencia ? KLING4_REFERENCE_MODEL : k.model
  // A foto de abertura já dá o formato: o image-to-video não leva aspect_ratio (como em buildKling4TrialInput).
  return { model, input: { ...k.input, multi_prompt, ...(referencia ? { image_urls: imagens } : {}), duration: b.duration,
    ...(model.endsWith('/image-to-video') ? {} : { aspect_ratio: b.aspectRatio }), generate_audio: false } }
}
