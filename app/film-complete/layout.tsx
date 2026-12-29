import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { contaDaCasaExata } from '@/lib/internalAccounts'
import { portaDoFilmeAtiva } from '@/lib/growth/portaDoFilme2912'
import { PortaDaConta } from './RegrasDaVersaoCompleta'
import { RegrasDoCredito } from './RegrasDaVersaoCompleta' // KINEO-CREDITO-POR-SEGUNDO-2612
import { regrasNaTela } from '@/lib/credits/regraNaTelaServer2701' // KINEO-CREDITO-POR-SEGUNDO-2612

export const metadata: Metadata = { robots: { index: false, follow: false } }

export default async function FilmCompleteLayout({ children }: { children: React.ReactNode }) {
  const db = createClient()
  const user = await db.auth.getUser().then(({ data }) => data.user).catch(() => null)
  return <RegrasDoCredito valor={await regrasNaTela(db, user)}>
    <PortaDaConta actor={user && portaDoFilmeAtiva(contaDaCasaExata(user.email)) ? user.id : null}>{children}</PortaDaConta>
  </RegrasDoCredito>
}
