import { useEffect, useState } from 'react'
import { useInterfaceLanguage, useUiCopy } from '@/components/InterfaceLanguage'
import type { InterfaceLanguage } from '@/lib/ui/interfaceLanguage'

// Só as telas que usam estas frases pedem o complemento. Inglês usa o próprio
// texto. Russo, hebraico, holandês e polonês já estão no dicionário do site.
type Tabela = Readonly<Record<string, string>>
type Fonte = () => Promise<{ DICT: Tabela }>
const fontes: Partial<Record<InterfaceLanguage, Fonte>> = {
  es: () => import('@/lib/ui/homeZero/es'),
  de: () => import('@/lib/ui/homeZero/de'),
  fr: () => import('@/lib/ui/homeZero/fr'),
  it: () => import('@/lib/ui/homeZero/it'),
}

// Os vários componentes da mesma tela compartilham o pedido. Uma troca de
// volta ou uma navegação para os planos reaproveita a tradução já recebida.
const pedidos = new Map<InterfaceLanguage, Promise<Tabela>>()
const prontas = new Map<InterfaceLanguage, Tabela>()
export function carregaTextoZero(idioma: InterfaceLanguage) {
  const fonte = fontes[idioma]
  if (!fonte) return null
  let pedido = pedidos.get(idioma)
  if (!pedido) {
    pedido = fonte().then(({ DICT }) => {
      prontas.set(idioma, DICT)
      return DICT
    }).catch(erro => {
      pedidos.delete(idioma)
      throw erro
    })
    pedidos.set(idioma, pedido)
  }
  return pedido
}

export function useTextoZero() {
  const idioma = useInterfaceLanguage()
  const copia = useUiCopy()
  const [recebida, setRecebida] = useState<{ idioma: InterfaceLanguage; textos: Tabela } | null>(null)
  const textos = recebida?.idioma === idioma ? recebida.textos : prontas.get(idioma)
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
