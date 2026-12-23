'use client'

import { KineoBoltText } from '@/components/KineoBolt'
import { usePathname } from 'next/navigation'

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import { INTERFACE_LANGUAGE_KEY, menuLanguages, interfaceLanguageIsRtl, normalizeInterfaceCopy, preferredInterface, type InterfaceLanguage, type MenuLanguage } from '@/lib/ui/interfaceLanguage'
import { INTERFACE_ES } from '@/lib/ui/interfaceLabels'
import { DICT as MAIS_ES } from '@/lib/ui/interface/mais/es'
import { canonicalCopySpanish } from '@/lib/ui/canonicalCopySpanish'
import { INTERFACE_HI, canonicalCopyHindi } from '@/lib/ui/interfaceHindi'
import { loadInterfaceDictionary, type InterfaceDictionary } from '@/lib/ui/interfaceDictionaries'
import seriesCopy from '@/lib/ui/seriesCopy.json'
import refinementCopy from '@/lib/ui/refinementCopy.json'

const refinementDictionary: Record<string, Record<string, string>> = refinementCopy
const seriesDictionary: Record<string, Record<string, string>> = seriesCopy
function refinedCopy(language: string, text: string) { return refinementDictionary[language]?.[text] ?? (language === 'es' ? MAIS_ES[text] : undefined) }

// KINEO-INTERFACE-16-LINGUAS-2026-09-21 — o contexto carrega o dicionário da língua escolhida (13 novas, sob
// demanda) e expõe `dict`; es/hi continuam pelos dicionários já no bundle. Enquanto o dicionário carrega, a
// interface fica em inglês (nunca em branco); frase desconhecida cai em inglês, nunca em texto inventado.
const InterfaceLanguageContext = createContext({ language: 'en' as MenuLanguage, dict: null as InterfaceDictionary | null, choose: (_value: MenuLanguage) => {} })

export function InterfaceLanguageProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const contentLanguage = pathname?.match(/^\/(de|fr|es)(?:\/|$)/)?.[1]
  // Server and initial client render agree. Storage is optional and never read on the server.
  const [language, setLanguage] = useState<MenuLanguage>('en')
  const [loaded, setLoaded] = useState<{ language: MenuLanguage; dict: InterfaceDictionary } | null>(null)
  const dict = loaded?.language === language ? loaded.dict : null
  useEffect(() => {
    const sync = (event?: StorageEvent) => {
      if (event && (event.key !== INTERFACE_LANGUAGE_KEY && event.key !== null)) return
      try { setLanguage(preferredInterface(localStorage.getItem(INTERFACE_LANGUAGE_KEY))) }
      catch { /* Storage can be unavailable. Keep the current in-memory choice. */ }
    }
    sync()
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])
  useEffect(() => {
    // Metadata/accessibility follows the explicit preference; user-authored content stays untouched.
    document.documentElement.lang = contentLanguage ?? language
    document.documentElement.dir = !contentLanguage && interfaceLanguageIsRtl(language) ? 'rtl' : 'ltr'
  }, [contentLanguage, language])
  useEffect(() => {
    const p = loadInterfaceDictionary(language)
    if (!p) return
    let alive = true
    p.then((d) => { if (alive) setLoaded(d ? { language, dict: d } : null) }).catch(() => { if (alive) setLoaded(null) })
    return () => { alive = false }
  }, [language])
  const choose = useCallback((value: MenuLanguage) => {
    const next = preferredInterface(value)
    setLanguage(next)
    try { localStorage.setItem(INTERFACE_LANGUAGE_KEY, next) } catch { /* choice still works for this visit */ }
  }, [])
  const value = useMemo(() => ({ language, dict, choose }), [language, dict, choose])
  return <InterfaceLanguageContext.Provider value={value}>{children}</InterfaceLanguageContext.Provider>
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
function translateAuthoredCopy(language: MenuLanguage, dict: InterfaceDictionary | null, text: string): string | undefined {
  if (language === 'en') return undefined
  const normalized = normalizeInterfaceCopy(text)
  const translated = seriesDictionary[language]?.[normalized] ?? (language === 'es' ? (INTERFACE_ES[normalized] ?? canonicalCopySpanish(normalized))
    : language === 'hi' ? (INTERFACE_HI[normalized] ?? canonicalCopyHindi(normalized))
    : dict?.[normalized]) ?? refinedCopy(language, normalized)
    ?? pelaForma(normalized, (forma) => language === 'es' ? MAIS_ES[forma] : dict?.[forma])
  return translated === undefined ? undefined : (text.match(/^\s+/)?.[0] ?? '') + translated + (text.match(/\s+$/)?.[0] ?? '')
}

/** For authored placeholders, accessible names and dynamic UI templates only. */
export function useUiCopy() {
  const { language, dict } = useContext(InterfaceLanguageContext)
  return (en: string, es?: string): string => {
    if (language === 'es' && es !== undefined) return es
    return translateAuthoredCopy(language, dict, en) ?? en
  }
}

/** Translate only this authored UI copy. Never walk the DOM or translate user content. */
export function UiText({ children, es, hi }: { children: ReactNode; es: ReactNode; hi?: ReactNode }) {
  const { language, dict } = useContext(InterfaceLanguageContext)
  // A translation is text, not another badge/card: neutralize broad host span rules.
  if (language === 'en') return <KineoBoltText>{children}</KineoBoltText>
  if (language === 'es') return <span lang="es" style={{ all: 'unset' }}><KineoBoltText>{es}</KineoBoltText></span>
  if (language === 'hi') {
    const translated = hi ?? (typeof children === 'string' ? hindiInterfaceCopy(children) : undefined)
    return <span lang={translated === undefined ? 'en' : 'hi'} style={{ all: 'unset' }}><KineoBoltText>{translated ?? children}</KineoBoltText></span>
  }
  const translated = typeof children === 'string' ? translateAuthoredCopy(language, dict, children) : undefined
  return <span lang={translated === undefined ? 'en' : language} style={{ all: 'unset' }}><KineoBoltText>{translated ?? children}</KineoBoltText></span>
}

export function hindiInterfaceCopy(text: string): string | undefined {
  const normalized = normalizeInterfaceCopy(text)
  const translated = INTERFACE_HI[normalized] ?? canonicalCopyHindi(normalized) ?? refinedCopy('hi', normalized)
  return translated === undefined ? undefined : (text.match(/^\s+/)?.[0] ?? '') + translated + (text.match(/\s+$/)?.[0] ?? '')
}

export function UiLabel({ children }: { children: string }) {
  const normalized = normalizeInterfaceCopy(children)
  const translated = INTERFACE_ES[normalized] ?? canonicalCopySpanish(normalized) ?? refinedCopy('es', normalized) ?? pelaForma(normalized, (forma) => MAIS_ES[forma]) ?? seriesDictionary.es?.[normalized]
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
