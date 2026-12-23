'use client'

import { useInterfaceLanguage, useUiCopy } from '@/components/InterfaceLanguage'
import textos from '@/lib/ui/fluxoACopy.json'

const DICIONARIO: Record<string, Record<string, string>> = textos

/**
 * Os textos do fluxo de criação. A chave é a frase em inglês e todos os textos novos moram em lib/ui/fluxoACopy.json.
 * Língua nova entra lá, com as mesmas chaves. Frase sem tradução usa o dicionário do site e, por fim, o inglês.
 */
export function useFluxoCopy() {
  const lingua = useInterfaceLanguage(), t = useUiCopy()
  return (en: string): string => DICIONARIO[lingua]?.[en] ?? t(en)
}

/** Frase com números ("Filming scene 2 of 4"): traduz o molde e devolve os números na mesma ordem. */
export function comNumeros(t: (en: string) => string, frase: string): string {
  const numeros = frase.match(/\d+/g)
  if (!numeros) return t(frase)
  const molde = frase.replace(/\d+/g, '{n}'), traduzido = t(molde)
  if (traduzido === molde) return frase
  let i = 0
  return traduzido.replace(/\{n\}/g, () => numeros[i++] ?? '')
}
