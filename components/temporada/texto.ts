'use client'

import { useInterfaceLanguage, useUiCopy } from '@/components/InterfaceLanguage'
import { useTextosCriacao } from '@/lib/ui/useTextosCriacao'
/** As frases das telas da temporada, na língua do site; sem tradução própria, a do site. */
export function useTexto() {
  const lingua = useInterfaceLanguage('avisos'), t = useUiCopy()
  const textos = useTextosCriacao(lingua)?.temporada
  return (en: string): string => textos?.[en] ?? t(en)
}
