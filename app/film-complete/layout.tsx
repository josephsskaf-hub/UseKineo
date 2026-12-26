import type { Metadata } from 'next'
import { RegrasDoCredito } from '@/lib/credits/regraNaTela2701' // KINEO-CREDITO-POR-SEGUNDO-2612
import { regrasNaTela } from '@/lib/credits/regraNaTelaServer2701' // KINEO-CREDITO-POR-SEGUNDO-2612

export const metadata: Metadata = { robots: { index: false, follow: false } }

export default async function FilmCompleteLayout({ children }: { children: React.ReactNode }) {
  return <RegrasDoCredito valor={await regrasNaTela()}>{children}</RegrasDoCredito>
}
