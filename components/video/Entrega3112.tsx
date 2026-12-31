'use client'

import { createContext, useContext, type ReactNode } from 'react'
import { usePathname } from 'next/navigation'

const Conta = createContext<string | null>(null)
const telas = new Set(['/', '/library', '/create/film', '/create/cartoon'])

// O servidor decide a exposição. Não envia a lista de contas ao navegador.
export function Entrega3112({ actor, children }: { actor: string; children: ReactNode }) {
  const aqui = telas.has(usePathname())
  // A sonda do painel vive entre rotas. Ao entrar na Library uma resposta
  // antiga ou a trava de 10 s da pergunta comum não pode ocupar o lugar dela.
  return <Conta.Provider key={aqui ? actor : 'normal'} value={aqui ? actor : null}>
    {aqui && <span hidden data-entrega-3112="" />}
    {children}
  </Conta.Provider>
}

export function useEntrega3112() {
  return useContext(Conta)
}
