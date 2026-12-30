'use client'

import KineoBolt from '@/components/KineoBolt'
import AccountMenuTrigger from '@/components/AccountMenuTrigger'
import { useAccountActor } from '@/components/AccountActorContext'
import { readAccountMenuCredits, useAccountCreditsScope, useAccountMenuScope } from '@/components/AccountMenuScope'
import { shouldFetchCreditsForBrowser } from '@/lib/growth/visitorCreditsGuard'

// Nav credits badge for the public Kineo landing (app/KineoLanding.tsx).
// Mirrors the dashboard TopBar's CreditsBadge (components/TopBar.tsx) so
// logged-in visitors see their real balance next to "Open app" instead of
// the button just sitting there with no account context. Only rendered
// when initialUser is present (KineoLanding decides that), but it does its
// own client-side fetch/realtime so the number stays live after signup,
// purchases, or generations elsewhere in the app.
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { trackEvent } from '@/lib/analytics'
import { useUiCopy } from '@/components/InterfaceLanguage'
import { isCreditsReadFailure, READ_FAILED_EVENT } from '@/lib/creditsReadFailure'

export default function NavCreditsBadge({ labelOnly = false, opensAccount = false }: { labelOnly?: boolean; opensAccount?: boolean } = {}) {
  const t = useUiCopy(), actor = useAccountActor()
  const menuScope = useAccountMenuScope()
  const creditsScope = useAccountCreditsScope()
  const [credits, setCredits] = useState<number | null>(null)
  const lastBalance = useRef<number | null>(null)
  const signedInHint = actor === null ? false : undefined

  useEffect(() => {
    let cancelled = false
    async function fetchCredits(refresh = false) {
      if (!shouldFetchCreditsForBrowser({ signedIn: signedInHint })) {
        if (!cancelled) setCredits(null)
        return
      }
      try {
        const res = creditsScope ? await readAccountMenuCredits(creditsScope, refresh) : await fetch('/api/credits', { cache: 'no-store' })
        if (res.status === 401) {
          if (!cancelled) setCredits(null)
          return
        }
        const data = await res.json()
        // KINEO-TELA-QUE-NAO-MENTE-2026-09-08 (M10) — sem isto, um 500 caia
        // no `: 0` da linha abaixo e este badge pintava uma pilula VERMELHA
        // de "0 credits" apontando para /pricing. A porta da loja aberta por
        // uma leitura que falhou. `credits === null` ja esconde o badge (mais
        // abaixo): esconder e honesto, inventar zero nao e.
        if (isCreditsReadFailure(res.status, data)) {
          if (!cancelled) {
            setCredits(null)
            void trackEvent(READ_FAILED_EVENT, { surface: 'landing_nav_badge', status: res.status })
          }
          return
        }
        if (!cancelled) {
          // Bug fix 30/06: /api/credits responds with the field `credits`
          // (see app/api/credits/route.ts), not `video_credits` (that's the
          // underlying Postgres column name) — this badge was always
          // falling through to 0 regardless of the real balance. TopBar's
          // CreditsBadge already reads `data.credits` correctly; matched here.
          lastBalance.current = typeof data.credits === 'number' ? data.credits : null
          setCredits(lastBalance.current)
        }
      } catch {
        if (!cancelled) setCredits(null)
      }
    }
    void fetchCredits()
    const refreshCredits = () => { void fetchCredits(true) }
    window.addEventListener('creditsChanged', refreshCredits)
    return () => {
      cancelled = true
      window.removeEventListener('creditsChanged', refreshCredits)
    }
  }, [creditsScope, signedInHint])

  useEffect(() => {
    if (!shouldFetchCreditsForBrowser({ signedIn: signedInHint })) return
    const supabase = createClient()
    let channel: ReturnType<typeof supabase.channel> | null = null
    let cancelled = false
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (cancelled || !user) return
      channel = supabase
        .channel('credits-realtime-nav')
        .on(
          'postgres_changes',
          { event: 'UPDATE', schema: 'public', table: 'profiles', filter: `id=eq.${user.id}` },
          (payload) => {
            const row = payload.new as { video_credits?: number }
            if (cancelled || typeof row.video_credits !== 'number' || row.video_credits === lastBalance.current) return
            lastBalance.current = row.video_credits
            setCredits(row.video_credits)
            // A profile update can also come from a balance read. Only a new value invalidates the menu.
            if (creditsScope) creditsScope.credits = undefined
          },
        )
        .subscribe()
    })
    return () => {
      cancelled = true
      if (channel) supabase.removeChannel(channel)
    }
  }, [creditsScope, signedInHint])

  if (opensAccount && menuScope) return <AccountMenuTrigger label={t('Credits and account')} signedIn
    style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, whiteSpace: 'nowrap',
      borderRadius: 980, padding: '4px 10px', border: '1px solid var(--border)', background: 'var(--card)',
      color: 'var(--text)', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>
    <KineoBolt /> <span data-saldo-frase="">{t(credits === null ? 'Credits' : `${credits} credit${credits === 1 ? '' : 's'}`)}</span>
    {/* TOPO-NO-CELULAR-2712 — só o número, para o alto estreito que também traz o botão de comprar (components/create/studio-panel.css) */}
    {credits !== null && <span data-saldo-curto="" hidden aria-hidden="true">{credits}</span>}
  </AccountMenuTrigger>

  if (labelOnly) return credits === null ? <>Credits</> : <span key={credits}><KineoBolt /> {credits} credit{credits === 1 ? '' : 's'}</span>
  if (credits === null) return null

  const isZero = credits <= 0

  return (
    <Link key={credits}
      // KINEO-BUY-DOOR-2026-08-17 — o badge de creditos e a porta permanente
      // da loja (padrao ElevenLabs/Leonardo): clicou, ve pacotes — com saldo
      // ou sem.
      href={'/pricing'}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        fontSize: 13,
        fontWeight: 600,
        padding: '8px 14px',
        borderRadius: 980,
        border: `1px solid ${isZero ? 'rgba(248,113,113,.35)' : 'rgba(41,151,255,.3)'}`,
        background: isZero ? 'rgba(248,113,113,.1)' : 'rgba(41,151,255,.1)',
        color: isZero ? '#f87171' : '#2997ff',
        whiteSpace: 'nowrap',
      }}
    >
      <KineoBolt /> {credits} credit{credits === 1 ? '' : 's'}
    </Link>
  )
}
