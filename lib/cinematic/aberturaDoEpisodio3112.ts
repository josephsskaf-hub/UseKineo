import { PERSONAGEM_STILL_USD } from './folhaDePersonagem'

export function pedido3112(cena: string, pedido: string) {
  return [
    'Create a NEW moment in the film shown in the reference frames. Include every person and animal mentioned in the opening scene together, and only those present. Show their exact interaction.',
    'Opening scene: ' + cena,
    'Keep the same characters, faces, hair, animals and markings, makeup, clothes, house and lighting from the film. Never copy the pose or framing. No text, captions, logos or watermarks.',
    'Use a different outfit or location only if requested in the new episode. Preserve identity and pets even then. Introduce new characters as described.',
    pedido && 'New episode context (not on-screen text): ' + pedido,
  ].filter(Boolean).join('\n')
}

export const prazo3112 = 25_000
export const custo3112 = (pedidas: number) => Math.round(pedidas * PERSONAGEM_STILL_USD * 100) / 100

export async function abertura3112(
  gerar: (janela: number) => Promise<{ url: string | null }>,
  aprovar: (url: string, prazo: number) => Promise<boolean>,
) {
  const fim = Date.now() + prazo3112
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    return await Promise.race([
      new Promise<null>(resolve => { timer = setTimeout(() => resolve(null), prazo3112) }),
      (async () => {
        const { url } = await gerar(prazo3112)
        if (!url || Date.now() >= fim) return null
        return await aprovar(url, fim) && Date.now() < fim ? url : null
      })(),
    ])
  } catch { return null } finally { clearTimeout(timer) }
}
