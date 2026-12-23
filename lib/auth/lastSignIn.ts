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

/** The part of a signed-in session this hint reads. */
type SignedIn = { access_token?: string; user?: Pick<User, 'app_metadata' | 'identities' | 'last_sign_in_at'> | null }
export type LoginTry = { method: LoginMethod; at: number }

/** How this session was opened, as recorded in its own token: a password, an email link or a provider. */
function sessionEntry(token: string | undefined) {
  try {
    const part = (token ?? '').split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const amr: unknown = JSON.parse(atob(part + '==='.slice((part.length + 3) % 4))).amr
    if (!Array.isArray(amr)) return null
    const entries = amr.filter(entry => typeof entry?.method === 'string' && typeof entry?.timestamp === 'number')
    return entries.sort((a, b) => b.timestamp - a.timestamp)[0] as { method: string; timestamp: number } | undefined ?? null
  } catch { return null }
}

/**
 * The method that opened this session. Identity dates do not move when a person signs in again, so a linked account
 * (email and Google) needs the session record. Without proof the answer is null: nothing is guessed.
 */
export function sessionMethod(session: SignedIn | null | undefined, tried?: LoginTry | null): LoginMethod | null {
  const user = session?.user
  if (!user) return null
  const entry = sessionEntry(session.access_token)
  if (!entry) return callbackMethod({ ...user, app_metadata: user.app_metadata ?? {} })
  if (['password', 'otp', 'magiclink', 'recovery', 'email/signup'].includes(entry.method)) return 'email'
  if (entry.method !== 'oauth') return null
  const linked = new Set<unknown>((user.identities ?? []).map(identity => identity?.provider))
  linked.add(user.app_metadata?.provider)
  for (const provider of Array.isArray(user.app_metadata?.providers) ? user.app_metadata.providers : []) linked.add(provider)
  const accounts = [...linked].map(loginMethod).filter((method): method is LoginMethod => !!method && method !== 'email')
  if (accounts.length === 1) return accounts[0]
  // Two providers on one account: only the button pressed right before this session can tell them apart.
  const wait = tried ? entry.timestamp * 1000 - tried.at : NaN
  return tried && accounts.includes(tried.method) && wait > -60_000 && wait < 15 * 60_000 ? tried.method : null
}

const LOGIN_TRY_KEY = 'kineo:login-try:v1'

/** Remembers the pressed provider button in this tab, until the session confirms it. */
export function rememberLoginTry(method: LoginMethod) {
  try { sessionStorage.setItem(LOGIN_TRY_KEY, JSON.stringify({ method, at: Date.now() })) } catch { /* optional hint */ }
}

function readLoginTry(): LoginTry | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(LOGIN_TRY_KEY) ?? 'null')
    const method = loginMethod(saved?.method)
    return method && typeof saved.at === 'number' ? { method, at: saved.at } : null
  } catch { return null }
}

/** Runs with a confirmed session already in hand. It never reads, renews or changes the session. */
export function rememberSessionLogin(session: SignedIn | null | undefined) {
  if (!session?.user) return
  try {
    const method = sessionMethod(session, readLoginTry())
    if (method) writeLastLogin(method)
  } catch { /* A disabled preference must never interrupt the page. */ }
}

export function readLastLogin() {
  try {
    const key = LAST_LOGIN_COOKIE + '='
    const pair = document.cookie.split(';').map(part => part.trim()).find(part => part.startsWith(key))
    return loginMethod(pair?.slice(key.length))
  } catch { return null }
}

function writeLastLogin(method: LoginMethod) {
  try {
    const secure = window.location.protocol === 'https:' ? '; Secure' : ''
    document.cookie = LAST_LOGIN_COOKIE + '=' + method + '; Path=/; SameSite=Lax; Max-Age=' + LAST_LOGIN_AGE + secure
  } catch { /* A disabled preference must never interrupt sign-in. */ }
}

export function rememberEmailLogin() {
  writeLastLogin('email')
}
