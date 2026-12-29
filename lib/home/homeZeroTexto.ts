'use client'

import { useEffect, useState } from 'react'
import { useInterfaceLanguage, useUiCopy } from '@/components/InterfaceLanguage'
import type { InterfaceLanguage } from '@/lib/ui/interfaceLanguage'
import { carregaTextoZero, textoZeroPronto, type Tabela } from './homeZeroDicionarios'

export { carregaTextoZero }

export function useTextoZero() {
  const idioma = useInterfaceLanguage()
  const copia = useUiCopy()
  const [recebida, setRecebida] = useState<{ idioma: InterfaceLanguage; textos: Tabela } | null>(null)
  const textos = recebida?.idioma === idioma ? recebida.textos : textoZeroPronto(idioma)
  useEffect(() => {
    if (textos) return
    const pedido = carregaTextoZero(idioma)
    if (!pedido) return
    let ativo = true
    pedido.then(t => { if (ativo) setRecebida({ idioma, textos: t }) }).catch(() => {
      // Sem rede continua valendo a tradução geral, ou o original em inglês.
    })
    return () => { ativo = false }
  }, [idioma, textos])
  return (en: string) => textos?.[en] ?? copia(en)
}
