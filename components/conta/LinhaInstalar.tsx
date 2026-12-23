'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { useInterfaceLanguage, useUiCopy } from '@/components/InterfaceLanguage'
import { esteAparelho, podeInstalar } from '@/lib/ui/instalar'

const NA_LINGUA: Record<string, string> = { es: 'Instalar Kineo', de: 'Kineo installieren', fr: 'Installer Kineo', it: 'Installa Kineo' }

/** Só aparece no celular em que instalar funciona. Abre o guia em outra aba para não derrubar um filme em edição. */
export default function LinhaInstalar({ className, onClick, children }: { className: string; onClick?: () => void; children?: ReactNode }) {
  const t = useUiCopy()
  const language = useInterfaceLanguage()
  const [cabe, setCabe] = useState(false)
  useEffect(() => setCabe(podeInstalar(esteAparelho())), [])
  if (!cabe) return null
  return <a href="/install" target="_blank" rel="noopener" onClick={onClick} className={className} data-kineo="instalar">
    {children}<span>{NA_LINGUA[language] ?? t('Install Kineo')}</span>
  </a>
}
