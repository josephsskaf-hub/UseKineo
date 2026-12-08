'use client'

import React, { createContext, useContext, useEffect, type ReactNode } from 'react'
import { SITE_NOVO_SALVIA_0712 } from '@/lib/siteNovoSalvia0712'
import { SITE_NOVO_SPLIT_MODE } from '@/lib/siteNovoSplit0812'

// KINEO-SITE-NOVO-TODOS-0812 — com a chave em 'all', tela sem provedor (login, cadastro) também veste o Luz de set.
const TODOS = SITE_NOVO_SPLIT_MODE === 'all'

const SiteNovoContext = createContext<boolean>(false)

export function SiteNovoProvider({
  active,
  children,
}: {
  active: boolean
  children: ReactNode
}) {
  const effective = SITE_NOVO_SALVIA_0712 || TODOS || active
  if (typeof document !== 'undefined') {
    if (effective) document.documentElement.dataset.siteNovo = '1'
    else delete document.documentElement.dataset.siteNovo
  }
  useEffect(() => {
    if (effective) document.documentElement.dataset.siteNovo = '1'
    else delete document.documentElement.dataset.siteNovo
  }, [effective])

  return React.createElement(SiteNovoContext.Provider, { value: active }, children)
}

export function useSiteNovoActive(): boolean {
  const fromServer = useContext(SiteNovoContext)
  return SITE_NOVO_SALVIA_0712 || TODOS || fromServer
}
