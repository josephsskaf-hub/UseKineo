// KINEO-FOTOS-QUE-COMBINAM-2612 — o lado de SERVIDOR da folha do objeto (a régua mora em fotosQueCombinam2612.ts). O mesmo modelo, os mesmos passos e o mesmo filtro de segurança da folha da personagem.
// Não passa por generateCinematicSceneStill porque ele abre todo pedido com a frase da figura vestida ("Any person who appears is clothed…"): numa foto que é só de um objeto, ela chama gente. lib/hollywood/ é
// caminho protegido e não muda; daqui só se importam os passos. Quadro 4:3 em pé: menos de 1 megapixel, o mesmo preço da folha em 9:16, e o objeto maior.
// UM POST (submitFalQueueOnce nunca repete) e só leitura depois. Qualquer falha = null, e o filme segue sem a folha.
import { fal } from '@fal-ai/client'
import { submitFalQueueOnce } from '@/lib/falQueue'
import { ANCHOR_IMAGE_STEPS } from '@/lib/hollywood/anchors'

/** ESPELHO de ANCHOR_IMAGE_MODEL em lib/hollywood/anchors.ts (não exportado lá; o guardião compara os dois textos). */
export const MODELO_DA_FOLHA_2612 = 'fal-ai/flux/dev'

export async function gerarFolhaDoObjeto2612(args: { prompt: string; seed: number; aspect?: string | null; pollWindowMs?: number }): Promise<string | null> {
  const key = process.env.FAL_KEY
  if (!key || !args.prompt.trim()) return null
  try {
    fal.config({ credentials: key })
    const requestId = await submitFalQueueOnce(MODELO_DA_FOLHA_2612, { prompt: args.prompt, image_size: args.aspect === '16:9' ? 'landscape_4_3' : 'portrait_4_3', num_images: 1, num_inference_steps: ANCHOR_IMAGE_STEPS, enable_safety_checker: true, seed: args.seed })
    for (const prazo = Date.now() + (args.pollWindowMs ?? 25_000); Date.now() < prazo; await new Promise((ok) => setTimeout(ok, 750))) {
      const st = (await fal.queue.status(MODELO_DA_FOLHA_2612, { requestId }).catch(() => null)) as { status?: string } | null
      if (st?.status === 'FAILED') return null
      if (st?.status !== 'COMPLETED') continue
      type Saida = { images?: Array<{ url?: string }>; has_nsfw_concepts?: boolean[] }
      const r = (await fal.queue.result(MODELO_DA_FOLHA_2612, { requestId })) as Saida & { data?: Saida }, saida = r?.data ?? r, url = saida?.images?.[0]?.url
      return typeof url === 'string' && url.startsWith('https://') && !saida.has_nsfw_concepts?.some(Boolean) ? url : null
    }
  } catch (err) {
    console.warn('[folha-do-objeto] não saiu, o filme segue sem ela:', err instanceof Error ? err.message : String(err))
  }
  return null
}
