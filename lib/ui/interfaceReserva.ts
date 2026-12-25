// KINEO-IDIOMA-SO-O-SEU-2512 — as tabelas que só servem a quem NÃO usa inglês: espanhol, hindi, e as frases de séries e de refino em até 16 línguas.
// Iam para o navegador de todo visitante, em toda página (840 KB abertos), e em 14 dias quase ninguém trocou o idioma. Agora moram neste pedaço,
// pedido só quando a pessoa escolhe outra língua (components/InterfaceLanguage.tsx). Enquanto não chega, a interface fica em inglês, como já era
// nas outras 13 línguas. NÃO importar daqui direto numa tela: use o provedor.
import { INTERFACE_ES } from '@/lib/ui/interfaceLabels'
import { DICT as MAIS_ES } from '@/lib/ui/interface/mais/es'
import { canonicalCopySpanish } from '@/lib/ui/canonicalCopySpanish'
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
