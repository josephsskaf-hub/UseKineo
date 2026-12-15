/** Localized UI only. Never changes narration, prompts, currency or URLs. */
// Full catalogue for existing translations, shared pages and their explicit URLs.
// The public UI uses the smaller menu below, independently of film languages.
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
const menu = INTERFACE_LANGUAGE_OPTIONS.filter(({ code }) => ['en', 'es', 'de', 'fr', 'it'].includes(code))
export function menuLanguages(): typeof INTERFACE_LANGUAGE_OPTIONS { return menu }

// Only a manual choice from the current menu overrides English. Older saved
// choices stay in storage and never add an extra option or change narration.
export function preferredInterface(saved: unknown): InterfaceLanguage {
  return menu.find(({ code }) => code === saved)?.code ?? 'en'
}

// Only the primary language code and an explicit, supported override. Never send
// a regional tag, the full browser preference list or the text of a film.
export function landingLanguages(browser: unknown, saved: unknown) {
  const browser_language = typeof browser === 'string' ? /^([a-z]{2})(?:[-_][a-z0-9]{1,8})*$/i.exec(browser)?.[1].toLowerCase() : undefined
  const ui_language = menu.find(({ code }) => code === saved)?.code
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
