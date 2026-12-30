import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { pedidoLocal } from '@/lib/ui/cargaLocal'
import { temCookieDeSessao } from '@/lib/growth/visitanteEscreveAntes'
import { RECARGA_ASSINANTE_BACK_PREFIXES } from '@/lib/billing/recargaAssinante'
import { useStalledCheckout } from '@/lib/checkoutTelemetry'
import { useAccountActor } from './AccountActorContext'
import { useMensagem } from './Maestro2912'
import { useAvisoDaEntrada } from './useAvisoDaEntrada'

const retomar = pedidoLocal(() => import('./CheckoutResumeBanner'))
const saldo = pedidoLocal(() => import('./billing/CreditBalanceNotice'))

export function CheckoutResumeBanner() {
  const path = usePathname()
  const actor = useAccountActor()
  const stalled = useStalledCheckout()
  // Mesma condição necessária de withCheckoutSession. O componente ainda
  // confirma a sessão e a entrega no servidor, inclusive na volta do histórico.
  // Consultar o cookie só depois dos sinais de visita. Um WebView pode negar
  // a leitura: a sondagem opcional nunca deve derrubar a árvore da página.
  const [sessao, setSessao] = useState<{ path: string; presente: boolean }>()
  useEffect(() => {
    let presente = false
    try { presente = temCookieDeSessao(document.cookie) } catch {}
    setSessao({ path, presente })
  }, [path, actor])
  const precisa = !!actor || (sessao?.path === path && sessao.presente)
  const { modulo, aguardando } = useAvisoDaEntrada(retomar, precisa)
  // Das telas coordenadas, só /pricing tem sua própria retomada.
  const verificando = !modulo && sessao?.path !== path
  useMensagem('retomada', (verificando || aguardando) && !stalled && path !== '/pricing' ? 'aguarde' : false)
  return modulo ? <modulo.default /> : null
}

export function CreditBalanceNotice() {
  const path = usePathname() ?? '/'
  const precisa = RECARGA_ASSINANTE_BACK_PREFIXES.some(prefix =>
    prefix.endsWith('/') ? path.startsWith(prefix) : path === prefix || path.startsWith(prefix + '/'))
  const { modulo } = useAvisoDaEntrada(saldo, precisa)
  return modulo ? <modulo.default /> : null
}
