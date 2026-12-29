import { tabelaLocal } from '@/lib/ui/cargaLocal'
// KINEO-INTERFACE-16-LINGUAS-2026-09-21 — carregadores sob demanda dos dicionários das 13 línguas novas.
// Um arquivo por língua em lib/ui/interface/<code>.ts, gerado de lib/ui/interface/_corpus (frases vivas do site).
// en/es/hi não passam por aqui (es/hi já vêm no bundle em interfaceLabels/interfaceHindi).
import type { MenuLanguage } from '@/lib/ui/interfaceLanguage'
import { INTERFACE_BOTOES_0411 } from '@/lib/ui/interfaceBotoes0411' // KINEO-BOTOES-SEM-FREE-0411

export type InterfaceDictionary = Record<string, string>
type Loader = () => Promise<{ DICT: InterfaceDictionary }>

export const INTERFACE_DICTIONARY_LOADERS: Partial<Record<MenuLanguage, Loader>> = {
  pt: () => import('@/lib/ui/interface/pt'),
  fr: () => import('@/lib/ui/interface/fr'),
  de: () => import('@/lib/ui/interface/de'),
  it: () => import('@/lib/ui/interface/it'),
  nl: () => import('@/lib/ui/interface/nl'),
  pl: () => import('@/lib/ui/interface/pl'),
  tr: () => import('@/lib/ui/interface/tr'),
  ru: () => import('@/lib/ui/interface/ru'),
  uk: () => import('@/lib/ui/interface/uk'),
  ar: () => import('@/lib/ui/interface/ar'),
  ur: () => import('@/lib/ui/interface/ur'),
  id: () => import('@/lib/ui/interface/id'),
  vi: () => import('@/lib/ui/interface/vi'),
  he: () => import('@/lib/ui/interface/he'),
}
// O que veio depois das tabelas aprovadas: home nova, criação e séries. Se este pedaço falhar, fica a tabela de sempre.
const MAIS: Partial<Record<MenuLanguage, Loader>> = {
  de: () => import('@/lib/ui/interface/mais/de'),
  fr: () => import('@/lib/ui/interface/mais/fr'),
  it: () => import('@/lib/ui/interface/mais/it'),
  ru: () => import('@/lib/ui/interface/mais/ru'),
  nl: () => import('@/lib/ui/interface/mais/nl'),
  pl: () => import('@/lib/ui/interface/mais/pl'),
}

const cache = new Map<MenuLanguage, Promise<InterfaceDictionary>>()
export function loadInterfaceDictionary(language: MenuLanguage): Promise<InterfaceDictionary> | null {
  const loader = INTERFACE_DICTIONARY_LOADERS[language]
  if (!loader) return null
  let p = cache.get(language)
  if (!p) {
    const extra = MAIS[language]
    const mais = extra ? tabelaLocal('Complemento', language, extra).then(m => m.DICT) : {}
    p = Promise.all([tabelaLocal('Idioma', language, loader), mais]).then(([m, novo]) => ({ ...novo, ...m.DICT, ...INTERFACE_BOTOES_0411[language] }))
    cache.set(language, p)
  }
  return p
}
