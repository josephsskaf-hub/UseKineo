'use client'

import { createContext, useContext, type ReactNode } from 'react'

type Tabelas = { motores: ReactNode; referencia: ReactNode }
const Contexto = createContext<Tabelas>({ motores: null, referencia: null })

export function TabelasDosPlanos({ children, ...tabelas }: Tabelas & { children: ReactNode }) {
  return <Contexto.Provider value={tabelas}>{children}</Contexto.Provider>
}

export function CreditosPorMotor() { return <>{useContext(Contexto).motores}</> }
export function ReferenciaDosPlanos() { return <>{useContext(Contexto).referencia}</> }
