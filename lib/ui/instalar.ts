/** Quando "Install Kineo" faz sentido: celular de verdade, ainda no navegador, e num navegador que sabe instalar.
 *  Computador, app da loja, app já instalado e Chrome do iPhone (que manda abrir o Safari) ficam sem a linha. */
export type Aparelho = { celular: boolean; instalado: boolean; nativo: boolean; ua: string }

export function podeInstalar({ celular, instalado, nativo, ua }: Aparelho): boolean {
  if (!celular || instalado || nativo) return false
  if (/iPhone|iPod|iPad/.test(ua)) return /Version\/.*Safari\//.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua)
  return /Android/.test(ua) && !/; wv\)/.test(ua)
}

export function esteAparelho(): Aparelho {
  const w = window as Window & { Capacitor?: { isNativePlatform?: () => boolean } }
  const n = navigator as Navigator & { standalone?: boolean }
  return {
    celular: matchMedia('(max-width: 767px) and (pointer: coarse)').matches,
    instalado: matchMedia('(display-mode: standalone)').matches || n.standalone === true,
    nativo: w.Capacitor?.isNativePlatform?.() === true,
    ua: n.userAgent,
  }
}
