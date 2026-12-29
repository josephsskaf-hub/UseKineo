import { tabelaLocal } from '@/lib/ui/cargaLocal'
import type { InterfaceLanguage } from '@/lib/ui/interfaceLanguage'

// Só as telas que usam estas frases pedem o complemento. Inglês usa o próprio
// texto. Russo, hebraico, holandês e polonês já estão no dicionário do site.
export type Tabela = Readonly<Record<string, string>>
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
    pedido = tabelaLocal('Inicio', idioma, fonte).then(({ DICT }) => {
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

export function textoZeroPronto(idioma: InterfaceLanguage) {
  return prontas.get(idioma)
}
