'use client'

import { useInterfaceLanguage } from '@/components/InterfaceLanguage'
import { useFluxoCopy } from '@/components/fluxoA/useFluxoCopy'
import { useTextoZero } from './homeZeroTexto'
import { TEXTO_DA_VITRINE } from './vitrineTexto'

const COLUNA: Readonly<Record<string, number>> = { es: 0, de: 1, fr: 2, it: 3, ru: 4, he: 5, nl: 6, pl: 7 }

/** Texto desta página: o dela, depois o da home, depois o do fluxo de criação e, por fim, o do site. */
export function useTextoDaVitrine() {
  const coluna = COLUNA[useInterfaceLanguage('avisos')], zero = useTextoZero(), fluxo = useFluxoCopy()
  return (en: string): string => {
    const daqui = coluna === undefined ? undefined : TEXTO_DA_VITRINE[en]?.[coluna]
    if (daqui) return daqui
    const daHome = zero(en)
    return daHome === en ? fluxo(en) : daHome
  }
}
