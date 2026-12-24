// Quem vê o diretor. Nasce só para a conta de fundador; para abrir a todos, trocar DIRETOR_RELEASE por 'public'.
// A página e a rota perguntam aqui, sempre no servidor, com o usuário da sessão.
import { isConfirmedFounder } from '@/lib/internalAccounts'

export type DiretorRelease = 'founder' | 'public'
export const DIRETOR_RELEASE: DiretorRelease = 'founder'

export function diretorVisivel(user: { email?: string | null; email_confirmed_at?: string | null } | null, release: DiretorRelease = DIRETOR_RELEASE): boolean {
  return release === 'public' || isConfirmedFounder(user)
}
