import { EVENT_SESSION_COOKIE, normalizeEventSessionId } from './checkoutAuthSessionBridge'

/** The callback carries only a one-use cookie name. Each tab pins its own landing session. */
export function signupLandingCookie(pin: unknown): string | null {
  return typeof pin === 'string' && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(pin)
    ? 'kineo_signup_landing_' + pin : null
}

export function pinSignupLanding(): string | undefined {
  try {
    const id = normalizeEventSessionId(window.sessionStorage.getItem(EVENT_SESSION_COOKIE))
    if (!id) return
    const pin = window.crypto.randomUUID()
    const cookie = signupLandingCookie(pin)
    if (!cookie) return
    const secure = window.location.protocol === 'https:' ? '; Secure' : ''
    document.cookie = cookie + '=' + id + '; Path=/; SameSite=Lax; Max-Age=86400' + secure
    return pin
  } catch {
    return undefined
  }
}

export function signupLandingCallback(callback: string, pin = pinSignupLanding()): string {
  if (!pin) return callback
  return callback + (callback.includes('?') ? '&' : '?') + 'landing_pin=' + pin
}

export function signupLandingFromCookies(pin: unknown, cookies: { get(name: string): { value: string } | undefined }): string | null {
  const name = signupLandingCookie(pin)
  return name ? normalizeEventSessionId(cookies.get(name)?.value) : null
}
