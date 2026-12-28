import { fal } from '@fal-ai/client'

export const ENHANCE_SLUG = 'fal-ai/topaz/upscale/video'

/** LIMITES-2812 — a resposta do fornecedor que encerra o pedido: não há vídeo nem vai haver. Rede, chave e fila cheia não encerram. */
export function enhanceJobOver(error: unknown): boolean {
  const status = (error as { status?: unknown } | null)?.status
  return status === 400 || status === 404 || status === 410 || status === 422
}

/** Cada pedido grava no seu próprio arquivo: a cópia atrasada de um pedido antigo não passa por cima do novo. */
export const enhancedPath = (userId: string, videoId: string, requestId: string): string =>
  `enhanced/${userId}/${videoId}-${requestId.replace(/[^a-z0-9]/gi, '').slice(0, 12)}.mp4`

export type EnhanceJob = { state: 'running' | 'ready' | 'over' | 'unknown'; url: string | null }

/** O que o fornecedor diz do pedido e, pronto, onde está o arquivo. Sem conseguir perguntar = 'unknown': ninguém decide por isso. */
export async function enhanceJob(requestId: string): Promise<EnhanceJob> {
  const so = (state: EnhanceJob['state']): EnhanceJob => ({ state, url: null })
  const credentials = process.env.FAL_KEY || process.env.FAL_API_KEY
  if (!credentials) return so('unknown')
  fal.config({ credentials })
  const abortSignal = AbortSignal.timeout(20_000) // o fornecedor parado não segura a rodada
  try {
    const { status } = (await fal.queue.status(ENHANCE_SLUG, { requestId, logs: false, abortSignal })) as { status?: string }
    if (status === 'IN_QUEUE' || status === 'IN_PROGRESS') return so('running')
    if (status !== 'COMPLETED') return so('unknown')
    const result = (await fal.queue.result(ENHANCE_SLUG, { requestId, abortSignal })) as { data?: { video?: { url?: string } }; video?: { url?: string } }
    const url = result?.data?.video?.url || result?.video?.url
    return url ? { state: 'ready', url } : so('over')
  } catch (e) {
    return so(enhanceJobOver(e) ? 'over' : 'unknown')
  }
}
export const enhanceJobState = async (requestId: string): Promise<EnhanceJob['state']> => (await enhanceJob(requestId)).state
