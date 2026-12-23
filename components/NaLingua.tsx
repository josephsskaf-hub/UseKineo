'use client'

import Link from 'next/link'
import { Fragment, cloneElement, createElement, isValidElement, type ReactElement, type ReactNode } from 'react'
import { interfaceLanguageIsRtl } from '@/lib/ui/interfaceLanguage'
import { useInterfaceLanguage, useUiCopy } from './InterfaceLanguage'

/**
 * Passa pelo dicionário do site os textos escritos por nós dentro de um pedaço de tela já montado.
 * Em inglês devolve o pedaço como veio. Só entra em tags comuns, fragmentos e links: componente cuida do próprio texto,
 * e campo de escrever, estilo e opção sem valor próprio ficam como estão. Frase fora do dicionário continua igual,
 * então a ideia, o roteiro e o título da pessoa não mudam. Nada daqui vai ao servidor.
 */
const PULA = new Set(['style', 'script', 'textarea', 'svg'])
const ATRIBUTOS = ['aria-label', 'placeholder', 'title', 'alt', 'data-label'] as const
type Traduz = (texto: string) => string

const viraSetas = (s: string) => s.replace(/[→←]/g, (x) => (x === '→' ? '←' : '→'))
/** Sem tradução, só a seta da ponta vira: a do meio pode ser da pessoa. */
const viraPonta = (s: string) => s.replace(/^\s*[→←](?=\s)|\s[→←]\s*$/g, viraSetas)

/** Um trecho: primeiro a frase inteira; se ela não está no dicionário, só as palavras, sem o sinal do começo e do fim. */
export function trechoNaLingua(texto: string, t: Traduz, rtl = false): string {
  const miolo = texto.replace(/\s+/g, ' ').trim()
  if (!/\p{L}/u.test(miolo)) return rtl ? viraSetas(texto) : texto
  let novo = t(miolo)
  if (novo === miolo) {
    const m = miolo.match(/^([^\p{L}\p{N}]*)([\s\S]*?)([^\p{L}\p{N}.!?)”"’%…]*)$/u)
    const so = m ? t(m[2]) : ''
    if (!m || so === m[2]) return rtl ? viraPonta(texto) : texto
    novo = m[1] + so + m[3]
    if (rtl) novo = viraSetas(novo)
  }
  return (texto.match(/^\s+/)?.[0] ?? '') + novo + (texto.match(/\s+$/)?.[0] ?? '')
}

export function montaNaLingua(no: ReactNode, t: Traduz, rtl = false): ReactNode {
  const eTexto = (n: ReactNode): n is string | number => typeof n === 'string' || typeof n === 'number'
  const junta = (lista: readonly ReactNode[]): ReactNode[] => {
    const saida: ReactNode[] = []
    for (let i = 0; i < lista.length;) {
      let fim = i
      while (fim < lista.length && eTexto(lista[fim])) fim++
      if (fim === i) { saida.push(anda(lista[i])); i++; continue }
      const parte = lista.slice(i, fim).map(String), inteira = parte.join('')
      const nova = fim - i > 1 ? trechoNaLingua(inteira, t, rtl) : inteira
      // A frase quebrada em pedaços vira uma só; os lugares vazios ficam, para o React não remontar os vizinhos.
      saida.push(...(nova !== inteira ? [nova, ...parte.slice(1).map(() => null)] : parte.map((p) => trechoNaLingua(p, t, rtl))))
      i = fim
    }
    return saida
  }
  const anda = (n: ReactNode): ReactNode => {
    if (typeof n === 'string') return trechoNaLingua(n, t, rtl)
    // Do servidor, um grupo de irmãos chega como lista sem chave: aqui ele volta a ser um grupo.
    if (Array.isArray(n)) return n.some((x) => isValidElement(x) && x.key === null) ? createElement(Fragment, null, ...junta(n)) : junta(n)
    if (!isValidElement(n)) return n
    const el = n as ReactElement<Record<string, unknown> & { children?: ReactNode }>
    if (typeof el.type === 'string' ? PULA.has(el.type) || (el.type === 'option' && el.props.value === undefined) : el.type !== Fragment && el.type !== Link) return n
    const novas: Record<string, string> = {}
    for (const a of ATRIBUTOS) { const v = el.props[a]; if (typeof v === 'string') novas[a] = trechoNaLingua(v, t, rtl) }
    const filhos = el.props.children
    if (filhos === undefined) return cloneElement(el, novas)
    return Array.isArray(filhos) ? cloneElement(el, novas, ...junta(filhos)) : cloneElement(el, novas, anda(filhos))
  }
  return anda(no)
}

export function useNaLingua(): <T extends ReactNode>(no: T) => T {
  const lingua = useInterfaceLanguage('avisos'), t = useUiCopy()
  return (no) => (lingua === 'en' ? no : montaNaLingua(no, t, interfaceLanguageIsRtl(lingua)) as typeof no)
}

export default function NaLingua({ children }: { children: ReactNode }) {
  return <>{useNaLingua()(children)}</>
}
