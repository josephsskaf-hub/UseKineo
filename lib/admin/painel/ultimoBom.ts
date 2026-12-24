// KINEO-ADMIN-NOVO-2312 — cada bloco da tela guarda a última leitura boa. Se a leitura nova falha, o bloco mostra a
// anterior com a hora dela e o aviso de atraso: nunca um zero inventado e nunca um número velho passando por novo.
import { createLiveCache } from '../liveCache'

export type Leitura<T> = { dados: T; lidoEm: number; atrasado: boolean }

export function comUltimoBom<T>(validadeMs = 60_000) {
  const cache = createLiveCache<{ dados: T; lidoEm: number }>(validadeMs)
  let ultima: { dados: T; lidoEm: number } | undefined
  return async (ler: () => Promise<T>): Promise<Leitura<T>> => {
    try {
      ultima = await cache.get(async () => ({ dados: await ler(), lidoEm: Date.now() }))
      return { ...ultima, atrasado: false }
    } catch (erro) {
      if (!ultima) throw erro
      return { ...ultima, atrasado: true }
    }
  }
}
