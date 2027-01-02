import { contaDaCasaExata } from '@/lib/internalAccounts'
import { secondEnabled } from '@/lib/growth/segundoFilme0101'
import { accountSuspended } from '@/lib/safety/accountSuspension'

export const ROTEIRO_PRONTO_NA_LIBRARY_0201 = 'internal' as 'off' | 'internal' | 'public'

export function mostraRoteiro(user: { id: string; email?: string; email_confirmed_at?: string | null } | null) {
  if (!user?.id || accountSuspended(user)) return false
  const house = !!user.email_confirmed_at && contaDaCasaExata(user.email)
  return secondEnabled(house) && secondEnabled(house, ROTEIRO_PRONTO_NA_LIBRARY_0201)
}
