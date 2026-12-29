// KINEO-IDIOMAS-FORMATOS-2410 — catálogo único de fala, separado do idioma da interface.
// Schema fal consultado 24/10/2026: 37 idiomas explícitos; Urdu/Bengali seguem legados, sem alegação de suporte MiniMax.
// Os 3 motores de voz própria preservam o gate en/pt/es; este catálogo serve a narração TTS.
export type NarrationLanguage = 'en' | 'pt' | 'es' | 'hi' | 'fr' | 'de' | 'it' | 'nl' | 'pl' | 'tr' | 'ru' | 'uk' | 'ar' | 'ur' | 'id' | 'vi' | 'bn' | 'zh' | 'yue' | 'ja' | 'ko' | 'th' | 'ro' | 'el' | 'cs' | 'fi' | 'bg' | 'da' | 'he' | 'ms' | 'sk' | 'sv' | 'hr' | 'hu' | 'no' | 'sl' | 'ca' | 'nn' | 'af' // KINEO-IDIOMAS-FORMATOS-2410
export type MiniMaxLanguageBoost = 'English' | 'Portuguese' | 'Spanish' | 'Hindi' | 'French' | 'German' | 'Italian' | 'Dutch' | 'Polish' | 'Turkish' | 'Russian' | 'Ukrainian' | 'Arabic' | 'Indonesian' | 'Vietnamese' | 'Chinese' | 'Chinese,Yue' | 'Japanese' | 'Korean' | 'Thai' | 'Romanian' | 'Greek' | 'Czech' | 'Finnish' | 'Bulgarian' | 'Danish' | 'Hebrew' | 'Malay' | 'Slovak' | 'Swedish' | 'Croatian' | 'Hungarian' | 'Norwegian' | 'Slovenian' | 'Catalan' | 'Nynorsk' | 'Afrikaans' | 'auto' // KINEO-IDIOMAS-FORMATOS-2410 — schema fal
export interface NarrationLanguageSpec {
  code: NarrationLanguage
  /** Nome que vai na instrução ao roteirista ("Write all voiceover sentences in …"). */
  name: string
  /** Nome na própria língua, para o seletor. */
  native: string
  /** Fonte das legendas no Creatomate (Google Fonts). Montserrat não tem devanágari nem árabe. */
  captionFont: string
  minimaxBoost?: MiniMaxLanguageBoost // KINEO-IDIOMAS-FORMATOS-2410 — enum oficial fal, ausente nos legados Urdu/Bengali
  minimaxPrimary?: true // KINEO-IDIOMAS-FORMATOS-2410 — línguas novas usam Speech 2.8 HD
  rtl: boolean
}
export const DEFAULT_CAPTION_FONT = 'Montserrat'
export const NARRATION_LANGUAGES: readonly NarrationLanguageSpec[] = [
  { code: 'en', name: 'English', native: 'English', captionFont: DEFAULT_CAPTION_FONT, minimaxBoost: 'English', rtl: false }, // KINEO-IDIOMAS-FORMATOS-2410
  { code: 'pt', name: 'Brazilian Portuguese (pt-BR)', native: 'Português', captionFont: DEFAULT_CAPTION_FONT, minimaxBoost: 'Portuguese', minimaxPrimary: true, rtl: false }, // KINEO-IDIOMAS-FORMATOS-2410 · KINEO-VOZ-NATIVA-2610 — voz nativa MiniMax (Portuguese_ConfidentWoman); a tts-1-hd americana lia português com sotaque (chave azul 26/10: "a menina" ouvida como "o menino")
  { code: 'es', name: 'Spanish (es-419, Latin American)', native: 'Español', captionFont: DEFAULT_CAPTION_FONT, minimaxBoost: 'Spanish', minimaxPrimary: true, rtl: false }, // KINEO-IDIOMAS-FORMATOS-2410 · KINEO-VOZ-NATIVA-2610 — voz nativa MiniMax (Spanish_ConfidentWoman)
  { code: 'hi', name: 'Hindi (Devanagari script)', native: 'हिन्दी', captionFont: 'Noto Sans Devanagari', minimaxBoost: 'Hindi', rtl: false }, // KINEO-IDIOMAS-FORMATOS-2410
  { code: 'bn', name: 'Bengali', native: 'বাংলা', captionFont: 'Noto Sans Bengali', rtl: false }, // KINEO-LEGENDA-BENGALI-2010 — mesma estrada Google Fonts já usada pelo hindi
  { code: 'fr', name: 'French', native: 'Français', captionFont: DEFAULT_CAPTION_FONT, minimaxBoost: 'French', rtl: false }, // KINEO-IDIOMAS-FORMATOS-2410
  { code: 'de', name: 'German', native: 'Deutsch', captionFont: DEFAULT_CAPTION_FONT, minimaxBoost: 'German', rtl: false }, // KINEO-IDIOMAS-FORMATOS-2410
  { code: 'it', name: 'Italian', native: 'Italiano', captionFont: DEFAULT_CAPTION_FONT, minimaxBoost: 'Italian', rtl: false }, // KINEO-IDIOMAS-FORMATOS-2410
  { code: 'nl', name: 'Dutch', native: 'Nederlands', captionFont: DEFAULT_CAPTION_FONT, minimaxBoost: 'Dutch', rtl: false }, // KINEO-IDIOMAS-FORMATOS-2410
  { code: 'pl', name: 'Polish', native: 'Polski', captionFont: DEFAULT_CAPTION_FONT, minimaxBoost: 'Polish', rtl: false }, // KINEO-IDIOMAS-FORMATOS-2410
  { code: 'tr', name: 'Turkish', native: 'Türkçe', captionFont: DEFAULT_CAPTION_FONT, minimaxBoost: 'Turkish', rtl: false }, // KINEO-IDIOMAS-FORMATOS-2410
  { code: 'ru', name: 'Russian', native: 'Русский', captionFont: DEFAULT_CAPTION_FONT, minimaxBoost: 'Russian', rtl: false }, // KINEO-IDIOMAS-FORMATOS-2410
  { code: 'uk', name: 'Ukrainian', native: 'Українська', captionFont: DEFAULT_CAPTION_FONT, minimaxBoost: 'Ukrainian', rtl: false }, // KINEO-IDIOMAS-FORMATOS-2410
  { code: 'ar', name: 'Arabic (Modern Standard)', native: 'العربية', captionFont: 'Noto Sans Arabic', minimaxBoost: 'Arabic', rtl: true }, // KINEO-IDIOMAS-FORMATOS-2410
  { code: 'ur', name: 'Urdu', native: 'اردو', captionFont: 'Noto Sans Arabic', rtl: true },
  { code: 'id', name: 'Indonesian', native: 'Bahasa Indonesia', captionFont: DEFAULT_CAPTION_FONT, minimaxBoost: 'Indonesian', rtl: false }, // KINEO-IDIOMAS-FORMATOS-2410
  { code: 'vi', name: 'Vietnamese', native: 'Tiếng Việt', captionFont: DEFAULT_CAPTION_FONT, minimaxBoost: 'Vietnamese', rtl: false }, // KINEO-IDIOMAS-FORMATOS-2410
  { code: 'zh', name: 'Mandarin Chinese', native: '普通话', captionFont: 'Noto Sans SC', minimaxBoost: 'Chinese', minimaxPrimary: true, rtl: false }, // KINEO-IDIOMAS-FORMATOS-2410
  { code: 'yue', name: 'Cantonese', native: '粵語', captionFont: 'Noto Sans TC', minimaxBoost: 'Chinese,Yue', minimaxPrimary: true, rtl: false }, // KINEO-IDIOMAS-FORMATOS-2410
  { code: 'ja', name: 'Japanese', native: '日本語', captionFont: 'Noto Sans JP', minimaxBoost: 'Japanese', minimaxPrimary: true, rtl: false }, // KINEO-IDIOMAS-FORMATOS-2410
  { code: 'ko', name: 'Korean', native: '한국어', captionFont: 'Noto Sans KR', minimaxBoost: 'Korean', minimaxPrimary: true, rtl: false }, // KINEO-IDIOMAS-FORMATOS-2410
  { code: 'th', name: 'Thai', native: 'ไทย', captionFont: 'Noto Sans Thai', minimaxBoost: 'Thai', minimaxPrimary: true, rtl: false }, // KINEO-IDIOMAS-FORMATOS-2410
  { code: 'ro', name: 'Romanian', native: 'Română', captionFont: DEFAULT_CAPTION_FONT, minimaxBoost: 'Romanian', minimaxPrimary: true, rtl: false }, // KINEO-IDIOMAS-FORMATOS-2410
  { code: 'el', name: 'Greek', native: 'Ελληνικά', captionFont: 'Noto Sans', minimaxBoost: 'Greek', minimaxPrimary: true, rtl: false }, // KINEO-IDIOMAS-FORMATOS-2410
  { code: 'cs', name: 'Czech', native: 'Čeština', captionFont: DEFAULT_CAPTION_FONT, minimaxBoost: 'Czech', minimaxPrimary: true, rtl: false }, // KINEO-IDIOMAS-FORMATOS-2410
  { code: 'fi', name: 'Finnish', native: 'Suomi', captionFont: DEFAULT_CAPTION_FONT, minimaxBoost: 'Finnish', minimaxPrimary: true, rtl: false }, // KINEO-IDIOMAS-FORMATOS-2410
  { code: 'bg', name: 'Bulgarian', native: 'Български', captionFont: DEFAULT_CAPTION_FONT, minimaxBoost: 'Bulgarian', minimaxPrimary: true, rtl: false }, // KINEO-IDIOMAS-FORMATOS-2410
  { code: 'da', name: 'Danish', native: 'Dansk', captionFont: DEFAULT_CAPTION_FONT, minimaxBoost: 'Danish', minimaxPrimary: true, rtl: false }, // KINEO-IDIOMAS-FORMATOS-2410
  { code: 'he', name: 'Hebrew', native: 'עברית', captionFont: 'Noto Sans Hebrew', minimaxBoost: 'Hebrew', minimaxPrimary: true, rtl: true }, // KINEO-IDIOMAS-FORMATOS-2410
  { code: 'ms', name: 'Malay', native: 'Bahasa Melayu', captionFont: DEFAULT_CAPTION_FONT, minimaxBoost: 'Malay', minimaxPrimary: true, rtl: false }, // KINEO-IDIOMAS-FORMATOS-2410
  { code: 'sk', name: 'Slovak', native: 'Slovenčina', captionFont: DEFAULT_CAPTION_FONT, minimaxBoost: 'Slovak', minimaxPrimary: true, rtl: false }, // KINEO-IDIOMAS-FORMATOS-2410
  { code: 'sv', name: 'Swedish', native: 'Svenska', captionFont: DEFAULT_CAPTION_FONT, minimaxBoost: 'Swedish', minimaxPrimary: true, rtl: false }, // KINEO-IDIOMAS-FORMATOS-2410
  { code: 'hr', name: 'Croatian', native: 'Hrvatski', captionFont: DEFAULT_CAPTION_FONT, minimaxBoost: 'Croatian', minimaxPrimary: true, rtl: false }, // KINEO-IDIOMAS-FORMATOS-2410
  { code: 'hu', name: 'Hungarian', native: 'Magyar', captionFont: DEFAULT_CAPTION_FONT, minimaxBoost: 'Hungarian', minimaxPrimary: true, rtl: false }, // KINEO-IDIOMAS-FORMATOS-2410
  { code: 'no', name: 'Norwegian (Bokmål)', native: 'Norsk bokmål', captionFont: DEFAULT_CAPTION_FONT, minimaxBoost: 'Norwegian', minimaxPrimary: true, rtl: false }, // KINEO-IDIOMAS-FORMATOS-2410
  { code: 'sl', name: 'Slovenian', native: 'Slovenščina', captionFont: DEFAULT_CAPTION_FONT, minimaxBoost: 'Slovenian', minimaxPrimary: true, rtl: false }, // KINEO-IDIOMAS-FORMATOS-2410
  { code: 'ca', name: 'Catalan', native: 'Català', captionFont: DEFAULT_CAPTION_FONT, minimaxBoost: 'Catalan', minimaxPrimary: true, rtl: false }, // KINEO-IDIOMAS-FORMATOS-2410
  { code: 'nn', name: 'Norwegian Nynorsk', native: 'Norsk nynorsk', captionFont: DEFAULT_CAPTION_FONT, minimaxBoost: 'Nynorsk', minimaxPrimary: true, rtl: false }, // KINEO-IDIOMAS-FORMATOS-2410
  { code: 'af', name: 'Afrikaans', native: 'Afrikaans', captionFont: DEFAULT_CAPTION_FONT, minimaxBoost: 'Afrikaans', minimaxPrimary: true, rtl: false }, // KINEO-IDIOMAS-FORMATOS-2410
]
export const NARRATION_LANGUAGE_CODES: readonly NarrationLanguage[] = NARRATION_LANGUAGES.map((l) => l.code)
/** Código válido do catálogo ou null — NUNCA cai em 'en' sozinho: quem chama decide o padrão. */
export function narrationLanguage(raw: unknown): NarrationLanguage | null {
  const v = typeof raw === 'string' ? raw.trim().toLowerCase() : ''
  return (NARRATION_LANGUAGE_CODES as readonly string[]).includes(v) ? (v as NarrationLanguage) : null
}

/** Espaços preservam a régua anterior. CJK/Thai usam palavras Unicode, sem cortar grafemas ou fingir que a frase inteira é uma palavra. */
export function narrationTokens(text: string, language?: unknown): string[] {
  const value = String(text ?? '').trim()
  if (!value) return []
  const code = narrationLanguage(language)
  const compact = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u.test(value)
  if (!['zh', 'yue', 'ja', 'th'].includes(code ?? '') && !compact) return value.split(/\s+/u).filter(Boolean)
  const locale = code === 'yue' ? 'zh-Hant' : code === 'zh' ? 'zh-Hans' : code ?? (/\p{Script=Thai}/u.test(value) ? 'th' : /[\p{Script=Hiragana}\p{Script=Katakana}]/u.test(value) ? 'ja' : 'zh')
  const result: string[] = []
  let prefix = ''
  for (const item of new Intl.Segmenter(locale, { granularity: 'word' }).segment(value)) {
    if (item.isWordLike) { result.push(prefix + item.segment); prefix = '' }
    else if (item.segment) { // KINEO-IDIOMAS-FORMATOS-2410 — preserve spaces in mixed CJK/Thai product names, e.g. Apple Watch.
      if (result.length) result[result.length - 1] += item.segment
      else prefix += item.segment
    }
  }
  return result.length ? result : [value]
}
export function narrationWordCount(text: string, language?: unknown): number { return narrationTokens(text, language).length }
export function joinNarrationTokens(tokens: readonly string[], language?: unknown): string {
  return tokens.join(['zh', 'yue', 'ja', 'th'].includes(narrationLanguage(language) ?? '') || tokens.some(t => /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]|^\s|\s$/u.test(t)) ? '' : ' ')
}
