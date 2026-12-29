'use client'

import { createContext, useContext, type ReactNode } from 'react'

// The layouts already know the signed-in user. No client email list or brief
// direct-to-checkout link while the per-account quote is on its way.
const Porta = createContext<string | null>(null)

export function PortaDaConta({ actor, children }: { actor: string | null; children: ReactNode }) {
  return <Porta.Provider value={actor}>{children}</Porta.Provider>
}

export function usePortaDaConta(actor: string) {
  return useContext(Porta) === actor && !!actor
}
