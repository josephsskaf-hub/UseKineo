import { createClient } from '@/lib/supabase/server'
import { contaDaCasaExata } from '@/lib/internalAccounts'
import { SITE_NOVO_SALVIA_0712 } from '@/lib/siteNovoSalvia0712'
import {
  resolveSiteNovoUiExposure,
  SITE_NOVO_SPLIT_MODE,
  type SiteNovoSplitMode,
} from '@/lib/siteNovoSplit0812'

export function isSiteNovoExposedForEmail(
  email: string | null | undefined,
  mode: SiteNovoSplitMode = SITE_NOVO_SPLIT_MODE,
  flag: boolean = SITE_NOVO_SALVIA_0712,
): boolean {
  return resolveSiteNovoUiExposure({
    mode,
    flag,
    exactHouse: contaDaCasaExata(email),
  })
}

export async function readSiteNovoServerActive(): Promise<boolean> {
  if (SITE_NOVO_SALVIA_0712 || SITE_NOVO_SPLIT_MODE === 'all') return true
  if (SITE_NOVO_SPLIT_MODE !== 'internal') return false
  try {
    const { data: { user }, error } = await createClient().auth.getUser()
    if (error || !user?.email) return false
    return isSiteNovoExposedForEmail(user.email)
  } catch {
    return false
  }
}
