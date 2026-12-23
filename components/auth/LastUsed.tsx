'use client'

import { useSyncExternalStore } from 'react'
import { readLastLogin, type LoginMethod } from '@/lib/auth/lastSignIn'
import { useAccountCopy } from './useGuestReturn'

function subscribe(refresh: () => void) {
  window.addEventListener('pageshow', refresh)
  window.addEventListener('focus', refresh)
  return () => {
    window.removeEventListener('pageshow', refresh)
    window.removeEventListener('focus', refresh)
  }
}

/** O último jeito de entrar confirmado neste navegador, ou null. */
export function useLastLogin() {
  return useSyncExternalStore(subscribe, readLastLogin, () => null)
}

export default function LastUsed({ method }: { method: LoginMethod }) {
  const last = useLastLogin()
  const { words } = useAccountCopy()
  if (last !== method) return null
  return (
    <span className="auth-last-used" data-last-used={method} title={words('lastBrowser')}>
      <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
        <circle cx="8" cy="8" r="6.25" />
        <path d="M8 4.6V8l2.4 1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {words('lastUsed')}
    </span>
  )
}
