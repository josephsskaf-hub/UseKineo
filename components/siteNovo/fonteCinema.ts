import { Instrument_Serif } from 'next/font/google'

// KINEO-TOPO-CINEMA-0812 — a letra de cinema do topo da home (o Georgia do sistema saía genérico). Só o título do topo usa.
export const fonteCinema = Instrument_Serif({
  subsets: ['latin'],
  weight: '400',
  style: ['normal', 'italic'],
  variable: '--font-cinema',
  display: 'swap',
  preload: false, // KINEO-HOME-RAPIDA-2512 — só o título antigo usa; toda página baixava os dois arquivos antes do resto
})
