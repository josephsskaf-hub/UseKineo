// Referência completa para os ensaios de idiomas e scripts/preview-ux-complete.mjs.
// No navegador importe apenas o tipo. InterfaceLanguage usa interfaceReservaIdioma,
// que carrega as mesmas frases de uma língua por vez.
import { INTERFACE_ES, MAIS_ES, canonicalCopySpanish } from '@/lib/ui/interfaceReservaEs'
import { INTERFACE_HI, canonicalCopyHindi } from '@/lib/ui/interfaceHindi'
import seriesCopy from '@/lib/ui/seriesCopy.json'
import refinementCopy from '@/lib/ui/refinementCopy.json'

type Tabela = Record<string, string>
export type InterfaceReserva = {
  es: Tabela
  maisEs: Tabela
  hi: Tabela
  frasesEs: (text: string) => string | undefined
  frasesHi: (text: string) => string | undefined
  series: Record<string, Tabela>
  refino: Record<string, Tabela>
}

export const RESERVA: InterfaceReserva = {
  es: INTERFACE_ES,
  maisEs: MAIS_ES,
  hi: INTERFACE_HI,
  frasesEs: canonicalCopySpanish,
  frasesHi: canonicalCopyHindi,
  series: seriesCopy,
  refino: refinementCopy,
}
