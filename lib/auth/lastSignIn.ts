import type { User } from '@supabase/supabase-js'

// Presentation only. Never use this preference for routing, account lookup or authentication.
export const LAST_LOGIN_COOKIE = 'kineo_last_login'
export const LAST_LOGIN_AGE = 30 * 24 * 60 * 60

export function loginMethod(value: unknown) {
  return value === 'google' || value === 'azure' || value === 'apple' || value === 'email' ? value : null
}
export type LoginMethod = NonNullable<ReturnType<typeof loginMethod>>

export function callbackMethod(user: Pick<User, 'app_metadata' | 'identities' | 'last_sign_in_at'>) {
  const identities = Array.isArray(user.identities) ? user.identities : []
  const providers = new Set<unknown>(identities.map(identity => identity?.provider))
  for (const provider of [user.app_metadata?.provider, ...(Array.isArray(user.app_metadata?.providers) ? user.app_metadata.providers : [])]) {
    if (provider) providers.add(provider)
  }
  if (providers.size === 1) return loginMethod([...providers][0])

  // A linked account's primary provider may differ from the current sign-in.
  // Show nothing if there isn't exactly one identity matching this login.
  const at = Date.parse(user.last_sign_in_at ?? '')
  const matches = identities.filter(identity => Math.abs(Date.parse(identity?.last_sign_in_at ?? '') - at) < 10_000)
  return matches.length === 1 ? loginMethod(matches[0].provider) : null
}

export function readLastLogin() {
  try {
    const key = LAST_LOGIN_COOKIE + '='
    const pair = document.cookie.split(';').map(part => part.trim()).find(part => part.startsWith(key))
    return loginMethod(pair?.slice(key.length))
  } catch { return null }
}

export function rememberEmailLogin() {
  try {
    const secure = window.location.protocol === 'https:' ? '; Secure' : ''
    document.cookie = LAST_LOGIN_COOKIE + '=email; Path=/; SameSite=Lax; Max-Age=' + LAST_LOGIN_AGE + secure
  } catch { /* A disabled preference must never interrupt sign-in. */ }
}
