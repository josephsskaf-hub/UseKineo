// KINEO-PRECOS-ECONOMIA-0911 [fundador 09/11: "Sim para as 5" — decisão 1: manter 30% e mudar só o texto]
// A economia do anual em DINHEIRO, por mês e por ano (Buzzy e InVideo vendem o anual assim). Nenhum número mora aqui:
// quem chama passa o mensal e o anual que já saem de lib/checkoutPricing.ts (TIER_PRICES / getAnnualPrice / ANNUAL_WELCOME_PRICES)
// ou de lib/settlementCurrency.ts (tabela em reais). Este módulo só faz a conta e escolhe as palavras.
import { parseInterfaceLanguage, type InterfaceLanguage } from '@/lib/ui/interfaceLanguage'

export type AnnualSaving = { perYearMinor: number; perMonthMinor: number }

/** economia = 12 × mensal − anual; por mês = economia ÷ 12 (o formatador da moeda arredonda os centavos). */
export function annualSavingMinor(monthlyMinor: number, annualMinor: number): AnnualSaving {
  const perYearMinor = monthlyMinor * 12 - annualMinor
  return { perYearMinor, perMonthMinor: perYearMinor / 12 }
}

type SavingWords = { save: string; month: string; year: string; vs: string }

/** As línguas do menu e o português; as outras caem em inglês, nunca em texto inventado. */
export const ANNUAL_SAVING_COPY: Partial<Record<InterfaceLanguage | 'he', SavingWords>> = {
  en: { save: 'Save', month: '/month', year: '/year', vs: 'vs monthly' },
  pt: { save: 'Economize', month: '/mês', year: '/ano', vs: 'vs. mensal' },
  es: { save: 'Ahorra', month: '/mes', year: '/año', vs: 'vs. mensual' },
  fr: { save: 'Économisez', month: '/mois', year: '/an', vs: 'vs mensuel' },
  de: { save: 'Spare', month: '/Monat', year: '/Jahr', vs: 'ggü. monatlich' },
  it: { save: 'Risparmi', month: '/mese', year: '/anno', vs: 'rispetto al mensile' },
  ru: { save: 'Экономия', month: '/мес.', year: '/год', vs: 'по сравнению с помесячной оплатой' },
  he: { save: 'חיסכון של', month: ' לחודש', year: ' לשנה', vs: 'לעומת חודשי' },
  nl: { save: 'Bespaar', month: '/maand', year: '/jaar', vs: 'vs. maandelijks' },
  pl: { save: 'Oszczędzasz', month: '/mies.', year: '/rok', vs: 'wobec płatności co miesiąc' },
}

export function annualSavingWords(language: string): SavingWords {
  const base = language.trim().toLowerCase().split(/[-_,;]/)[0]
  const code = base === 'he' ? base : parseInterfaceLanguage(base)
  return ANNUAL_SAVING_COPY[code] ?? (ANNUAL_SAVING_COPY.en as SavingWords)
}

/** A frase inteira em texto (o guardião confere esta mesma frase com os números da tabela). */
export function annualSavingText(language: string, perMonthLabel: string, perYearLabel: string): string {
  const w = annualSavingWords(language)
  return `${w.save} ${perMonthLabel}${w.month} · ${perYearLabel}${w.year} ${w.vs}`
}
