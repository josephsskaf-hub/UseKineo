'use client'

import { tabelaLocal } from '@/lib/ui/cargaLocal'
import { AvisoIdioma } from '@/components/CargaLocal'
import { KineoBoltText } from '@/components/KineoBolt'
import { usePathname } from 'next/navigation'
import { semPressa } from '@/lib/ui/semPressa3012'

import { startTransition, createContext, useCallback, useContext, useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import { INTERFACE_LANGUAGE_KEY, menuLanguages, interfaceLanguageIsRtl, normalizeInterfaceCopy, preferredInterface, type InterfaceLanguage, type MenuLanguage } from '@/lib/ui/interfaceLanguage'
import { loadInterfaceDictionary, type InterfaceDictionary } from '@/lib/ui/interfaceDictionaries'
import type { InterfaceReserva } from '@/lib/ui/interfaceReserva' // KINEO-IDIOMA-SO-O-SEU-2512 — só o tipo: as tabelas chegam depois, e só fora do inglês

function refinedCopy(reserva: InterfaceReserva | null, language: string, text: string) { return reserva?.refino[language]?.[text] ?? (language === 'es' ? reserva?.maisEs[text] : undefined) }

// KINEO-INTERFACE-16-LINGUAS-2026-09-21 — o contexto carrega o dicionário da língua escolhida (13 novas, sob
// demanda) e expõe `dict`; es/hi, séries e refinos vêm em `reserva`, também sob demanda. Enquanto o dicionário carrega, a
// interface fica em inglês (nunca em branco); frase desconhecida cai em inglês, nunca em texto inventado.
const InterfaceLanguageContext = createContext({ language: 'en' as MenuLanguage, dict: null as InterfaceDictionary | null, reserva: null as InterfaceReserva | null, choose: (_value: MenuLanguage) => {} })

export function InterfaceLanguageProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const contentLanguage = pathname?.match(/^\/(de|fr|es)(?:\/|$)/)?.[1]
  // Server and initial client render agree. Storage is optional and never read on the server.
  const [language, setLanguage] = useState<MenuLanguage>('en')
  const [loaded, setLoaded] = useState<{ language: MenuLanguage; dict: InterfaceDictionary } | null>(null)
  const dict = loaded?.language === language ? loaded.dict : null
  const [complemento, setComplemento] = useState<{ language: MenuLanguage; valor: InterfaceReserva } | null>(null)
  const reserva = complemento?.language === language ? complemento.valor : null
  useEffect(() => {
    const sync = (event?: StorageEvent) => {
      if (event && (event.key !== INTERFACE_LANGUAGE_KEY && event.key !== null)) return
      try { setLanguage(preferredInterface(localStorage.getItem(INTERFACE_LANGUAGE_KEY))) }
      catch { /* Storage can be unavailable. Keep the current in-memory choice. */ }
    }
    // TELA-PRETA-3012 — na página de criar o idioma salvo entra sem derrubar a tela que veio pronta do servidor
    const aplicar = (event?: StorageEvent) => { if (semPressa()) startTransition(() => sync(event)); else sync(event) }
    aplicar()
    window.addEventListener('storage', aplicar)
    return () => window.removeEventListener('storage', aplicar)
  }, [])
  useEffect(() => {
    // Metadata/accessibility follows the explicit preference; user-authored content stays untouched.
    const root = document.documentElement
    const dir = !contentLanguage && interfaceLanguageIsRtl(language) ? 'rtl' : 'ltr'
    if (root.lang !== (contentLanguage ?? language)) document.documentElement.lang = contentLanguage ?? language
    if ((root.dir || 'ltr') !== dir) document.documentElement.dir = !contentLanguage && interfaceLanguageIsRtl(language) ? 'rtl' : 'ltr'
  }, [contentLanguage, language])
  useEffect(() => {
    const p = loadInterfaceDictionary(language)
    if (!p) return
    let alive = true
    p.then((d) => { if (alive) setLoaded(d ? { language, dict: d } : null) }).catch(() => { if (alive) setLoaded(null) })
    return () => { alive = false }
  }, [language])
  // Os JSONs não têm frases extras em hebraico. O dicionário dele já veio pelo carregador acima.
  useEffect(() => {
    if (language === 'en' || language === 'he') return
    const pedido = new AbortController()
    tabelaLocal('Reserva', language, () => import('@/lib/ui/interfaceReservaIdioma'), pedido.signal)
      .then(m => m.carregarReserva(language, pedido.signal, valor => setComplemento({ language, valor })))
      .catch(() => { /* O carregador pode estar indisponível. A tela mantém as frases originais. */ })
    return () => pedido.abort()
  }, [language])
  const choose = useCallback((value: MenuLanguage) => {
    const next = preferredInterface(value)
    setLanguage(next)
    try { localStorage.setItem(INTERFACE_LANGUAGE_KEY, next) } catch { /* choice still works for this visit */ }
  }, [])
  const value = useMemo(() => ({ language, dict, reserva, choose }), [language, dict, reserva, choose])
  return <InterfaceLanguageContext.Provider value={value}>{children}<AvisoIdioma idioma={language} /></InterfaceLanguageContext.Provider>
}

/** A língua para tabelas, filmes e endereços. O hebraico só traduz a interface, então aqui ele vale inglês.
 *  Quem só escolhe um aviso escrito pede 'avisos' e recebe a língua do menu, com o hebraico. */
export function useInterfaceLanguage(uso: 'avisos'): MenuLanguage
export function useInterfaceLanguage(): InterfaceLanguage
export function useInterfaceLanguage(uso?: 'avisos'): MenuLanguage {
  const { language } = useContext(InterfaceLanguageContext)
  return language === 'he' && uso !== 'avisos' ? 'en' : language
}

/** Frase com quantidades: procura a forma ('≈ {1} films') e devolve os mesmos números no lugar deles. */
function pelaForma(text: string, busca: (forma: string) => string | undefined): string | undefined {
  const numeros: string[] = []
  const forma = text.replace(/\d+/g, (n) => `{${numeros.push(n)}}`)
  return numeros.length ? busca(forma)?.replace(/\{(\d+)\}/g, (_, i) => numeros[Number(i) - 1] ?? '') : undefined
}

/** Authored UI copy in the chosen language, or undefined when there is no reviewed translation (caller keeps English). */
function translateAuthoredCopy(language: MenuLanguage, dict: InterfaceDictionary | null, reserva: InterfaceReserva | null, text: string): string | undefined {
  if (language === 'en') return undefined
  const normalized = normalizeInterfaceCopy(text)
  const translated = reserva?.series[language]?.[normalized] ?? (language === 'es' ? (reserva?.es[normalized] ?? reserva?.frasesEs(normalized))
    : language === 'hi' ? (reserva?.hi[normalized] ?? reserva?.frasesHi(normalized))
    : dict?.[normalized]) ?? refinedCopy(reserva, language, normalized)
    ?? pelaForma(normalized, (forma) => language === 'es' ? reserva?.maisEs[forma] : dict?.[forma])
  return translated === undefined ? undefined : (text.match(/^\s+/)?.[0] ?? '') + translated + (text.match(/\s+$/)?.[0] ?? '')
}

/** For authored placeholders, accessible names and dynamic UI templates only. */
export function useUiCopy() {
  const { language, dict, reserva } = useContext(InterfaceLanguageContext)
  return (en: string, es?: string): string => {
    if (language === 'es' && es !== undefined) return es
    return translateAuthoredCopy(language, dict, reserva, en) ?? en
  }
}

/** Translate only this authored UI copy. Never walk the DOM or translate user content. */
export function UiText({ children, es, hi }: { children: ReactNode; es: ReactNode; hi?: ReactNode }) {
  const { language, dict, reserva } = useContext(InterfaceLanguageContext)
  // A translation is text, not another badge/card: neutralize broad host span rules.
  if (language === 'en') return <KineoBoltText>{children}</KineoBoltText>
  if (language === 'es') return <span lang="es" style={{ all: 'unset' }}><KineoBoltText>{es}</KineoBoltText></span>
  if (language === 'hi') {
    const translated = hi ?? (typeof children === 'string' ? hindiInterfaceCopy(children, reserva) : undefined)
    return <span lang={translated === undefined ? 'en' : 'hi'} style={{ all: 'unset' }}><KineoBoltText>{translated ?? children}</KineoBoltText></span>
  }
  const translated = typeof children === 'string' ? translateAuthoredCopy(language, dict, reserva, children) : undefined
  return <span lang={translated === undefined ? 'en' : language} style={{ all: 'unset' }}><KineoBoltText>{translated ?? children}</KineoBoltText></span>
}

export function hindiInterfaceCopy(text: string, reserva: InterfaceReserva | null): string | undefined {
  const normalized = normalizeInterfaceCopy(text)
  const translated = reserva?.hi[normalized] ?? reserva?.frasesHi(normalized) ?? refinedCopy(reserva, 'hi', normalized)
  return translated === undefined ? undefined : (text.match(/^\s+/)?.[0] ?? '') + translated + (text.match(/\s+$/)?.[0] ?? '')
}

export function UiLabel({ children }: { children: string }) {
  const { language, reserva } = useContext(InterfaceLanguageContext)
  const normalized = language === 'es' ? normalizeInterfaceCopy(children) : '' // a tabela espanhola só é consultada por quem lê em espanhol
  const translated = language === 'es' && reserva ? reserva.es[normalized] ?? reserva.frasesEs(normalized) ?? refinedCopy(reserva, 'es', normalized) ?? pelaForma(normalized, (forma) => reserva.maisEs[forma]) ?? reserva.series.es?.[normalized] : undefined
  const es = translated ? (children.match(/^\s+/)?.[0] ?? '') + translated + (children.match(/\s+$/)?.[0] ?? '') : children
  return <UiText es={es}>{children}</UiText>
}

// KINEO-HOME-TOPO-0511 — emMenu: o mesmo seletor, com a letra do menu da home (o CSS mora em app/KineoLanding.tsx). A largura segue o nome do idioma atual, para não sobrar buraco depois de "English".
export function InterfaceLanguageSelect({ emMenu = false }: { emMenu?: boolean }) {
  const { language, choose } = useContext(InterfaceLanguageContext)
  const t = useUiCopy()
  const nome = menuLanguages().find((o) => o.code === language)?.native ?? ''
  return (
    <select className={emMenu ? 'kineo-interface-language kineo-idioma-menu' : 'kineo-interface-language'} aria-label={t('Language', 'Idioma')} value={language}
      onChange={event => choose(preferredInterface(event.target.value))}
      style={emMenu
        ? ({ '--idioma-letras': nome.length } as CSSProperties)
        : { color: 'var(--text)', background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 9, padding: '8px 6px', minHeight: 36, maxWidth: 110, fontSize: 12, cursor: 'pointer', colorScheme: 'inherit' }}>
      {menuLanguages().map((o) => (
        <option key={o.code} value={o.code} lang={o.code} dir={o.rtl ? 'rtl' : undefined}>{o.native}</option>
      ))}
    </select>
  )
}
