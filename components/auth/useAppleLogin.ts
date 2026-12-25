'use client'
import { useEffect, useState } from 'react'
import { APPLE_LOGIN_LIVE as defaultApple, APPLE_LOGIN_WEB_LIVE } from '@/lib/authProviders'

// Use the same public project as the browser client, without a user's session.
// Supabase is the source of truth. A failed discovery takes Apple away.
let pending: Promise<boolean> | undefined
let validUntil = 0
function discoverApple() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) return Promise.resolve(false)
  if (!pending || Date.now() >= validUntil) {
    validUntil = Date.now() + 5 * 60_000
    const abort = new AbortController()
    const timer = setTimeout(() => abort.abort(), 4000)
    pending = fetch(url.replace(/\/$/, '') + '/auth/v1/settings', {
      method:'GET', headers:{ apikey:key }, signal:abort.signal, redirect:'error',
      credentials:'omit', cache:'no-store', referrerPolicy:'no-referrer',
    }).then(async response => response.ok && (await response.json())?.external?.apple === true)
      .catch(() => false).finally(() => clearTimeout(timer))
  }
  return pending
}
/** null: ainda perguntando. */
function useAppleAnswer() {
  const [answer, setAnswer] = useState<boolean | null>(defaultApple || null)
  useEffect(() => {
    if (!APPLE_LOGIN_WEB_LIVE) return
    let alive = true
    void discoverApple().then(active => { if (alive) setAnswer(active) })
    return () => { alive = false }
  }, [])
  return APPLE_LOGIN_WEB_LIVE && answer
}
/** A fila das contas guarda o lugar da Apple desde o começo: se ela chegasse depois, empurraria as outras para baixo do dedo. */
export function useAppleLogin() {
  return useAppleAnswer() !== false
}
/** O botão só aparece e só responde depois da confirmação. */
export function useAppleConfirmed() {
  return useAppleAnswer() === true
}
