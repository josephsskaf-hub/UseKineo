// Mesmo modelo, tamanho e moderação de saída de app/api/images/generate.
// A rota limita a espera de fora também. Não repetir um envio ambíguo.
import { fal } from '@fal-ai/client'
import { submitFalQueueOnce } from '@/lib/falQueue'
import { moderateContent } from '@/lib/safety/contentModeration'
import { cinematicSceneStillPrompt } from '@/lib/hollywood/anchors'

const modelo = 'bytedance/seedream/v5/pro/text-to-image'
export async function terceiraFoto2912(scenePrompt: string, aspect: string | null | undefined, userId: string, fim: number): Promise<string | null> {
  const key = process.env.FAL_KEY
  const prompt = cinematicSceneStillPrompt({ scenePrompt, aspect, styleSuffix: '' })
  if (!key || !prompt || Date.now() >= fim) return null
  fal.config({ credentials: key })
  const requestId = await submitFalQueueOnce(modelo, { prompt, image_size: aspect === '16:9' ? 'landscape_16_9' : 'portrait_16_9', num_images: 1, enable_safety_checker: true })
  while (Date.now() < fim) {
    const res = await fal.queue.status(modelo, { requestId })
    if (res.status === 'COMPLETED' && Date.now() < fim) {
      type Imagem = { images?: { url?: string }[]; has_nsfw_concepts?: boolean[] }
      const r = await fal.queue.result(modelo, { requestId }) as Imagem & { data?: Imagem }
      const foto = r.data ?? r, url = foto.images?.[0]?.url
      if (!url?.startsWith('https://') || foto.has_nsfw_concepts?.some(Boolean) || Date.now() >= fim) return null
      const check = await moderateContent({ surface: 'images', stage: 'output', userId, text: prompt, imageUrls: [url], meta: { model: 'seedream', reference_count: 0 } })
      return check.ok && Date.now() < fim ? url : null
    }
    if (String(res.status) === 'FAILED') return null
    await new Promise(ok => setTimeout(ok, 300))
  }
  return null
}
