import { createClient } from '@/lib/supabase/client'
import { temCookieDeSessao } from './visitanteEscreveAntes'

/** Skip the optional checkout lookup when the visitor has no current browser session. */
export async function withCheckoutSession(signal: AbortSignal, read: () => Promise<Response>) {
  if (signal.aborted || !temCookieDeSessao(document.cookie)) return null
  const { data, error } = await createClient().auth.getSession()
  if (signal.aborted || error || !data.session?.user?.id) return null
  return read()
}
