'use client'

import { useInterfaceLanguage, useUiCopy } from '@/components/InterfaceLanguage'
import textos from '@/lib/ui/temporadaCopy.json'

const DICIONARIO: Record<string, Record<string, string>> = textos
/** As frases das telas da temporada, na língua do site; sem tradução própria, a do site. */
export function useTexto() {
  const lingua = useInterfaceLanguage('avisos'), t = useUiCopy()
  return (en: string): string => DICIONARIO[lingua]?.[en] ?? t(en)
}
