'use client'

import { useCallback } from 'react'
import { useInterfaceLanguage, useUiCopy } from '@/components/InterfaceLanguage'
import copia from '@/lib/ui/contaCopy.json'

const TABELA: Record<string, Record<string, string>> = copia

/** As frases da tela Account e do menu curto. A tabela é só delas; o que não está aqui segue pela tradução do site.
 *  `{chaves}` na frase são trocadas depois de traduzir, então número e preço nunca entram na tabela. */
export function useContaCopy() {
  const t = useUiCopy()
  const language = useInterfaceLanguage('avisos')
  return useCallback((en: string, valores?: Record<string, string | number>) => {
    const frase = TABELA[language]?.[en] ?? t(en)
    return valores ? frase.replace(/\{(\w+)\}/g, (tudo, nome) => String(valores[nome] ?? tudo)) : frase
  }, [language, t])
}
