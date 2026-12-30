'use client'

import { startTransition, createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import type { User } from '@supabase/supabase-js'
import { AccountActorContext } from './AccountActorContext'
import { semPressa } from '@/lib/ui/semPressa3012'
import { createClient } from '@/lib/supabase/client'
import { ACCOUNT_MENU_RELEASE, ACCOUNT_MENU_VISIBILITY_API } from '@/lib/ui/unifiedAccountMenu'
import { rememberSessionLogin } from '@/lib/auth/lastSignIn'
import type { RecargaAssinanteOffer } from '@/lib/billing/recargaAssinante'

export type AccountOffer = RecargaAssinanteOffer & { shownToken?: string }

/** Quem está na conta, já confirmado pelo servidor. */
export type AccountPerson = { id: string; displayName: string; plan: string | null }

export type AccountMenuScope = {
  /** Vale enquanto a conta for a mesma, de uma página para a outra. */
  person: { known?: AccountPerson; read?: Promise<User | null> }
  credits?: Promise<Response>
  offer?: Promise<AccountOffer | null>
  seen: Set<string>
}

const Scope = createContext<{ scope: AccountMenuScope; enabled: boolean } | null>(null)

export function useAccountMenuScope() {
  const context = useContext(Scope)
  return context?.enabled ? context.scope : null
}

export function useAccountCreditsScope() {
  return useContext(Scope)?.scope ?? null
}

export function AccountMenuScopeProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const [actor, setActor] = useState<string | null>()
  const [accountVersion, setAccountVersion] = useState(0)
  const [confirmedActor, setConfirmedActor] = useState<string | null>(null)
  const person = useMemo<AccountMenuScope['person']>(() => ({}), [accountVersion])
  const scope = useMemo<AccountMenuScope>(() => ({ seen: new Set(), person }), [pathname, person])

  useEffect(() => {
    let last: string | null | undefined
    const { data: { subscription } } = createClient().auth.onAuthStateChange((event, session) => {
      const id = session?.user.id ?? null
      if (last !== undefined && id !== last) {
        setAccountVersion(version => version + 1)
        setConfirmedActor(null)
      } else if (event === 'USER_UPDATED') setAccountVersion(version => version + 1) // trocou o nome no Profile
      // TELA-PRETA-3012 — a página de criar chega pronta do servidor enquanto o editor ainda baixa. Uma atualização urgente aqui em cima joga essa
      // página fora (React 421): a tela ficava preta de 0,5 a 4,6 s. A primeira resposta entra como transição; a mesma conta de novo (sessão renovada,
      // aba que volta) não muda nada; trocar de conta continua urgente.
      if (last === undefined && semPressa()) startTransition(() => setActor(id))
      else if (id !== last) setActor(id)
      last = id
      rememberSessionLogin(session) // só a marca "Last used" da tela de entrada; não lê nem muda a sessão
    })
    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (ACCOUNT_MENU_RELEASE !== 'internal' || !actor) return
    const controller = new AbortController()
    void fetch(ACCOUNT_MENU_VISIBILITY_API, { cache: 'no-store', signal: controller.signal })
      .then(response => response.ok ? response.json() : null)
      .then((result: { enabled?: boolean } | null) => {
        if (!controller.signal.aborted) setConfirmedActor(result?.enabled === true ? actor : null)
      })
      .catch(() => { if (!controller.signal.aborted) setConfirmedActor(null) })
    return () => controller.abort()
  }, [actor])

  const enabled = ACCOUNT_MENU_RELEASE === 'public' || (ACCOUNT_MENU_RELEASE === 'internal' && typeof actor === 'string' && confirmedActor === actor)
  return <AccountActorContext.Provider value={actor}><Scope.Provider value={{ scope, enabled }}>{children}</Scope.Provider></AccountActorContext.Provider>
}

/** O botão do topo e o menu aberto usam a mesma confirmação de quem está na conta. */
export function readAccountMenuUser(scope: AccountMenuScope): Promise<User | null> {
  const { person } = scope
  if (!person.read) {
    const read = createClient().auth.getUser().then(({ data }) => data.user)
    person.read = read
    const clear = () => { if (person.read === read) person.read = undefined }
    void read.then(user => { if (!user) clear() }, clear)
  }
  return person.read
}

/** The badge and its open panel can independently consume the same read. */
export function readAccountMenuCredits(scope: AccountMenuScope, refresh = false): Promise<Response> {
  if (!scope.credits || refresh) {
    const read = fetch('/api/credits', { cache: 'no-store' })
    scope.credits = read
    const clear = () => { if (scope.credits === read) scope.credits = undefined }
    void read.then(response => { if (!response.ok) clear() }, clear)
  }
  return scope.credits.then(response => response.clone())
}
