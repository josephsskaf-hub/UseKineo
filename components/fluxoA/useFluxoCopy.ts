'use client'

import { useInterfaceLanguage, useUiCopy } from '@/components/InterfaceLanguage'
import { useTextosCriacao } from '@/lib/ui/useTextosCriacao'
import type { MenuLanguage } from '@/lib/ui/interfaceLanguage'
import ideias from '@/lib/ui/criacao/ideias.json'

// A screen can supply its own small set of labels before the async flow
// dictionary is available. Other screens keep the usual fluxoACopy fallback.
export function useFluxoCopy(immediate?: Record<MenuLanguage, Record<string, string>>) {
  const lingua = useInterfaceLanguage('avisos'), t = useUiCopy()
  const textos = useTextosCriacao(lingua)?.fluxo
  return (en: string): string => immediate?.[lingua]?.[en] ?? textos?.[en] ?? t(en)
}

/** A frase do exemplo que entra na caixa e vai ao servidor. O hebraico só traduz a tela: ali o pedido segue em inglês, como sempre. */
export function useIdeiaDoExemplo() {
  const envio = useInterfaceLanguage(), tela = useInterfaceLanguage('avisos'), t = useFluxoCopy()
  return (en: string): string => (envio === tela ? t(en) : en)
}

/** O texto é esta ideia nossa, em qualquer língua da tela? `comeco` aceita o que a pessoa acrescentou depois. */
export function mesmaIdeia(frase: string, texto: string, comeco = false): boolean {
  const v = texto.trim()
  return Boolean(v) && [frase, ...((ideias as Record<string, string[]>)[frase] ?? [])].some(f => f && (comeco ? v.startsWith(f) : v === f))
}

/** Frase com números ("Usually ready in 3–5 minutes."): traduz o molde e devolve os números na mesma ordem. */
export function comNumeros(t: (en: string) => string, frase: string): string {
  const numeros = frase.match(/\d+/g)
  if (!numeros) return t(frase)
  const molde = frase.replace(/\d+/g, '{n}'), traduzido = t(molde)
  if (traduzido === molde) return frase
  let i = 0
  return traduzido.replace(/\{n\}/g, () => numeros[i++] ?? '')
}
