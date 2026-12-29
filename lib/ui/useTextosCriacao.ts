'use client'

import { tabelaLocal } from '@/lib/ui/cargaLocal'
import { useEffect, useState } from 'react'
import type { MenuLanguage } from './interfaceLanguage'
import type ingles from './criacao/en.json'

type Textos = { fluxo: Record<string, string>; temporada: Record<string, string>; roteiro: typeof ingles.roteiro }
type Fonte = () => Promise<{ default: Textos }>

// A tabela de cada idioma é gerada e verificada por test-dicionarios-criacao-2912.
const fontes: Partial<Record<MenuLanguage, Fonte>> = {
  de: () => import('./criacao/de.json'),
  es: () => import('./criacao/es.json'),
  fr: () => import('./criacao/fr.json'),
  it: () => import('./criacao/it.json'),
  he: () => import('./criacao/he.json'),
  ru: () => import('./criacao/ru.json'),
  nl: () => import('./criacao/nl.json'),
  pl: () => import('./criacao/pl.json'),
}

const pedidos = new Map<MenuLanguage, Promise<Textos>>()
const prontas = new Map<MenuLanguage, Textos>()
export function useTextosCriacao(idioma: MenuLanguage) {
  const [tabela, receber] = useState<{ idioma: MenuLanguage; textos: Textos } | null>(null)
  const atual = tabela?.idioma === idioma ? tabela.textos : prontas.get(idioma)
  useEffect(() => {
    const fonte = fontes[idioma]
    if (!fonte || atual) return
    let ativo = true
    let pedido = pedidos.get(idioma)
    if (!pedido) {
      pedido = tabelaLocal('Criacao', idioma, fonte).then(({ default: textos }) => {
        prontas.set(idioma, textos)
        return textos
      }).finally(() => pedidos.delete(idioma))
      pedidos.set(idioma, pedido)
    }
    pedido.then(textos => { if (ativo) receber({ idioma, textos }) }).catch(() => {
      // O dicionário geral ou o original continuam disponíveis sem conexão.
    })
    return () => { ativo = false }
  }, [idioma, atual])
  return atual
}
