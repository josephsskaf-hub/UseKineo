import { createOfflineLoader } from './offline-ts-loader.mjs'

const limite = createOfflineLoader()('@/lib/limiteCampanha3012')

// A conta do teste comporta os envios. Registre a confirmação antes de cada POST.
export function tetoFolgado0201() {
  const ordem = []
  const mock = { ...limite, async reservarEnvio0201({ userId, generationId }, etapa) {
    if (!userId || !generationId) return false
    await Promise.resolve()
    ordem.push(etapa)
    return true
  } }
  return { ordem, mock }
}
