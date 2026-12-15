/** Localized UI only. Never changes narration, prompts, currency or URLs. */
// KINEO-INTERFACE-16-LINGUAS-2026-09-21 — o site falava 3 línguas (en/es/hi) enquanto o filme
// já sai em 16. Agora a interface aceita as mesmas 16 do narrador: es/hi seguem no bundle;
// as 13 novas carregam o dicionário sob demanda (lib/ui/interface/<code>.ts) só quando escolhidas.
export type InterfaceLanguage = 'en' | 'es' | 'hi' | 'pt' | 'fr' | 'de' | 'it' | 'nl' | 'pl' | 'tr' | 'ru' | 'uk' | 'ar' | 'ur' | 'id' | 'vi'
export const INTERFACE_LANGUAGE_KEY = 'kineo:interface-language:v1'
export const INTERFACE_LANGUAGE_OPTIONS: ReadonlyArray<{ code: InterfaceLanguage; native: string; rtl?: true }> = [
  { code: 'en', native: 'English' },
  { code: 'pt', native: 'Português' },
  { code: 'es', native: 'Español' },
  { code: 'fr', native: 'Français' },
  { code: 'de', native: 'Deutsch' },
  { code: 'it', native: 'Italiano' },
  { code: 'nl', native: 'Nederlands' },
  { code: 'pl', native: 'Polski' },
  { code: 'tr', native: 'Türkçe' },
  { code: 'ru', native: 'Русский' },
  { code: 'uk', native: 'Українська' },
  { code: 'ar', native: 'العربية', rtl: true },
  { code: 'ur', native: 'اردو', rtl: true },
  { code: 'hi', native: 'हिन्दी' },
  { code: 'id', native: 'Bahasa Indonesia' },
  { code: 'vi', native: 'Tiếng Việt' },
]
const CODES = new Set<string>(INTERFACE_LANGUAGE_OPTIONS.map((o) => o.code))
/** Languages whose dictionary is bundled (synchronous); the rest load on demand. */
export const BUNDLED_INTERFACE_LANGUAGES: readonly InterfaceLanguage[] = ['en', 'es', 'hi']
export function parseInterfaceLanguage(value: unknown): InterfaceLanguage {
  return typeof value === 'string' && CODES.has(value) ? (value as InterfaceLanguage) : 'en'
}
const initialLanguages = ['en','es','de','pt','fr','it'] as const

// Keep saved choices readable, including RTL. This is a menu filter only.
// Voice, caption and creative-language pickers use their own full catalogues.
export function menuLanguages(active: InterfaceLanguage) {
  return INTERFACE_LANGUAGE_OPTIONS.filter(o => o.code === active || initialLanguages.some(code => code === o.code))
}
const regional: Record<string, typeof initialLanguages[number]> = {
  DE:'de', AT:'de', FR:'fr', IT:'it', BR:'pt', PT:'pt', ES:'es', MX:'es', AR:'es', BO:'es',
  CO:'es', CL:'es', EC:'es', PE:'es', UY:'es', PY:'es', CR:'es', GT:'es', DO:'es',
}

// A manual selection, including English, wins across tabs. Do not infer narration
// or billing country from the language. Missing preference is deliberately null.
export function preferredInterface(saved: unknown, tags: readonly string[], country?: unknown): InterfaceLanguage | null {
  if (typeof saved === 'string' && INTERFACE_LANGUAGE_OPTIONS.some(o => o.code === saved)) return parseInterfaceLanguage(saved)
  for (const tag of tags) {
    if (typeof tag !== 'string' || !/^[a-z]{2}(?:[-_][a-z0-9]{1,8})*$/i.test(tag)) continue
    const match = initialLanguages.find(l => l === tag.toLowerCase().slice(0,2))
    if (match) return match
  }
  if (typeof country !== 'string' || !/^[a-z]{2}$/i.test(country)) return null
  return regional[country.toUpperCase()] ?? 'en'
}

// Only the primary language code and an explicit, supported override. Never send
// a regional tag, the full browser preference list or the text of a film.
export function landingLanguages(browser: unknown, saved: unknown) {
  const browser_language = typeof browser === 'string' ? /^([a-z]{2})(?:[-_][a-z0-9]{1,8})*$/i.exec(browser)?.[1].toLowerCase() : undefined
  const ui_language = typeof saved === 'string' && CODES.has(saved) ? saved : undefined
  return { browser_language, ui_language }
}
export function interfaceLanguageIsRtl(language: InterfaceLanguage): boolean {
  return INTERFACE_LANGUAGE_OPTIONS.some((o) => o.code === language && o.rtl === true)
}
/** Tabela por língua (en obrigatório). Língua sem entrada revisada cai em inglês — nunca em texto inventado. */
export function pickInterfaceCopy<T>(table: { en: T } & Partial<Record<InterfaceLanguage, T>>, language: InterfaceLanguage): T {
  return table[language] ?? table.en
}
export function normalizeInterfaceCopy(value: string): string {
  return value.replace(/\s+/g, ' ').trim()
}
