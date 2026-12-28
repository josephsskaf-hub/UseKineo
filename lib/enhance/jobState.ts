import { fal } from '@fal-ai/client'

export const ENHANCE_SLUG = 'fal-ai/topaz/upscale/video'

/** LIMITES-2812 — a resposta do fornecedor que encerra o pedido: não há vídeo nem vai haver. Rede, chave e fila cheia não encerram. */
export function enhanceJobOver(error: unknown): boolean {
  const status = (error as { status?: unknown } | null)?.status
  return status === 400 || status === 404 || status === 410 || status === 422
}

/** O que o fornecedor diz do pedido, para a varredura de estorno. Sem conseguir perguntar = 'unknown': ninguém decide por isso. */
export async function enhanceJobState(requestId: string): Promise<'running' | 'ready' | 'over' | 'unknown'> {
  const credentials = process.env.FAL_KEY || process.env.FAL_API_KEY
  if (!credentials) return 'unknown'
  fal.config({ credentials })
  const abortSignal = AbortSignal.timeout(20_000) // o fornecedor parado não segura a rodada
  try {
    const { status } = (await fal.queue.status(ENHANCE_SLUG, { requestId, logs: false, abortSignal })) as { status?: string }
    if (status === 'IN_QUEUE' || status === 'IN_PROGRESS') return 'running'
    if (status !== 'COMPLETED') return 'unknown'
    const result = (await fal.queue.result(ENHANCE_SLUG, { requestId, abortSignal })) as { data?: { video?: { url?: string } }; video?: { url?: string } }
    return result?.data?.video?.url || result?.video?.url ? 'ready' : 'over'
  } catch (e) {
    return enhanceJobOver(e) ? 'over' : 'unknown'
  }
}
