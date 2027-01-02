'use client'

import { useMensagem, useTelaCoordenada } from '@/components/Maestro2912'

// KINEO-CHECKOUT-REDIRECT-2026-08-08 — o botão que a venda de 07/08 não teve.
//
// Contexto curto (o longo está em lib/checkoutTelemetry.ts e em
// docs/CHECKOUT-REDIRECT-2026-08-08.md): um comprador em trial, na África do
// Sul, clicou em Creator; o servidor criou a sessão Stripe em 1,5 s
// (cs_live_b16buI2…) e devolveu o 307; o navegador recebeu o 307 (o cookie de
// resume foi gravado) mas o salto final para checkout.stripe.com nunca
// terminou. Aos 15 s o watchdog gravava um evento e escrevia "tente de novo" —
// e era só isso. A sessão existia, paga e pronta, e a tela não tinha UM link
// para ela.
//
// Três regras de desenho, nesta ordem:
//
//   1. É UMA ÂNCORA DE VERDADE. `<a href>` com a URL da Stripe, sem onClick que
//      chame preventDefault, sem window.location, sem stripe-js, sem promessa
//      que possa não resolver. Se o JS desta página estiver quebrado, o link
//      continua funcionando; se um adblock matar nosso bundle, o link continua
//      funcionando. O clique também é um gesto direto do usuário, o que é
//      exatamente o que Safari/iOS exige para permitir a navegação (o gesto do
//      clique original já tinha "expirado" depois de segundos de espera).
//
//   2. NUNCA APARECE EM CIMA DE UM CHECKOUT QUE FUNCIONOU. O card só NASCE pelo
//      watchdog de 15 s, e `pageshow` (volta do bfcache, volta do Stripe) limpa
//      o store. Se a navegação tivesse acontecido, `pagehide` já teria
//      cancelado o watchdog antes.
//      KINEO-CHECKOUT-RESCUE-BLIND-2026-08-09: existe um SEGUNDO publicador,
//      `upgradeStalledCheckout`, que troca a URL de um card já visível. Ele não
//      viola a regra porque recusa quando não há card ('no_card') — promover
//      não é criar.
//
//   3. NUNCA OFERECE LINK EXPIRADO. A URL preferida vem de
//      /api/stripe/checkout/resume, que RECARREGA a sessão da Stripe no
//      instante da sonda e só entrega `directUrl` quando `session.status ===
//      'open'`. Se a sessão já morreu, o fallback é a própria URL do clique,
//      que cria/reusa uma sessão válida no servidor.

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import { isNonCommercialSurface } from '@/lib/nonCommercialSurface'
import { trackEvent } from '@/lib/analytics'
import { useInterfaceLanguage } from '@/components/InterfaceLanguage'
import { clearStalledCheckout, useStalledCheckout, type StalledCheckoutKind } from '@/lib/checkoutTelemetry'
import {
  CHECKOUT_FALLBACK_COPY_VERSION,
  checkoutFallbackCopy,
} from '@/lib/growth/checkoutFallbackTruth'

export default function CheckoutStalledCta() {
  const stalled = useStalledCheckout()
  const language = useInterfaceLanguage('avisos')
  // ONDA4 #16 (14/08) — mesmo racional do CheckoutResumeBanner: /v/[id] e
  // superficie de aquisicao anonima, nao de resgate de checkout.
  const pathname = usePathname()
  const hideCheckout = pathname.startsWith('/v/') || pathname === '/login' || isNonCommercialSurface(pathname)
  const shownKeyRef = useRef<string | null>(null)
  // Tipo do link NO MOMENTO DA IMPRESSÃO. Sem ele, um card impresso como
  // `server_retry` e promovido a `stripe_direct` antes do clique daria 1
  // impressão a um tipo e 1 clique ao outro — e o CTR por tipo, que é a única
  // pergunta que este trabalho existe para responder ("o link direto converte
  // melhor?"), sairia 0% de um lado e divisão por zero do outro.
  const shownKindRef = useRef<StalledCheckoutKind | null>(null)

  useEffect(() => {
    if (!stalled || hideCheckout) {
      shownKeyRef.current = null
      shownKindRef.current = null
      return
    }
    // KINEO-CHECKOUT-RESCUE-BLIND-2026-08-09 — a chave NÃO inclui mais a URL.
    // O card agora pode ser promovido no lugar (`server_retry` → `stripe_direct`)
    // sem desmontar, e com a URL na chave essa troca emitiria um SEGUNDO
    // `checkout_fallback_shown` — o mesmo card viraria duas impressões e a razão
    // view→clique desta superfície nasceria pela metade. Quem conta a promoção é
    // `checkout_fallback_upgraded`. Um clique novo limpa o store, o efeito zera
    // esta ref, e um stall realmente novo volta a contar.
    const key = `${stalled.surface}:${stalled.selection}`
    if (shownKeyRef.current === key) return
    shownKeyRef.current = key
    shownKindRef.current = stalled.kind
    try {
      void trackEvent('checkout_fallback_shown', {
        version: CHECKOUT_FALLBACK_COPY_VERSION,
        surface: stalled.surface,
        selection: stalled.selection,
        fallback_kind: shownKindRef.current,
      })
    } catch {
      // A recuperação nunca pode quebrar por causa de telemetria.
    }
  }, [stalled, hideCheckout])

  const coordenada = useTelaCoordenada()
  useMensagem('dinheiro', !!stalled && !hideCheckout)
  if (!stalled || hideCheckout) return null

  const copy = checkoutFallbackCopy({
    kind: stalled.kind,
    language,
    planLabel: stalled.planLabel,
    priceLabel: stalled.priceLabel,
  })

  return (
    <aside
      className="checkout-stalled-card"
      data-maestro-strip={coordenada ? 'stalled' : undefined}
      aria-label={copy.regionAriaLabel}
      aria-live="assertive"
      style={coordenada ? { position: 'relative', display: 'flex', alignItems: 'center', gap: 12 } : {
        position: 'fixed',
        // Acima do CheckoutResumeBanner (10050), que se esconde sozinho
        // enquanto isto está no ar — dois cards no mesmo canto seriam dois
        // pedidos concorrentes na hora mais sensível da jornada.
        zIndex: 10060,
        left: '50%',
        bottom: 'calc(12px + env(safe-area-inset-bottom, 0px))',
        transform: 'translateX(-50%)',
        width: 'min(736px, calc(100vw - 24px))',
        boxSizing: 'border-box',
        maxHeight: 'calc(100dvh - 32px - env(safe-area-inset-bottom, 0px))',
        overflowY: 'auto',
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '16px 12px 16px 20px',
        border: '1px solid #46433e',
        borderRadius: 18,
        background: 'linear-gradient(112deg,#27241f,#181b1f 55%)',
        color: '#f8fafc',
        boxShadow: '0 18px 55px rgba(0,0,0,.55)',
        backdropFilter: 'blur(14px)',
        fontFamily: 'var(--font-inter), Inter, system-ui, sans-serif',
      }} data-legacy-block="demora"
    >
      <div className="checkout-stalled-copy" style={{ minWidth: 0, flex: 1 }}>
        <div style={{ fontSize: '1rem', lineHeight: 1.32, fontWeight: 730, letterSpacing: '-0.015em' }}>
          {copy.title}
        </div>
        <div style={{ marginTop: 5, color: '#d6d5d1', fontSize: '0.875rem', lineHeight: 1.45, overflowWrap: 'anywhere' }}>
          {copy.detail}
        </div>
      </div>
      {/* Âncora pura de propósito: sem preventDefault, sem navegação por JS.
          O trackEvent abaixo é fire-and-forget e NÃO é aguardado — awaitar
          telemetria antes de navegar é uma das formas de perder a venda que
          este componente existe para consertar. */}
      <a
        className="checkout-stalled-action"
        href={stalled.url}
        aria-label={copy.actionAriaLabel}
        onClick={() => {
          try {
            void trackEvent('checkout_fallback_clicked', {
              version: CHECKOUT_FALLBACK_COPY_VERSION,
              surface: stalled.surface,
              selection: stalled.selection,
              // O tipo no CLIQUE (pode ter sido promovido depois da impressão)…
              fallback_kind: stalled.kind,
              // …e o tipo na IMPRESSÃO, que é o que fecha a razão view→clique.
              // Nome com o instante embutido: campo cujo valor depende de QUANDO
              // foi medido leva o quando no nome, senão a análise conclui o
              // oposto.
              shown_kind: shownKindRef.current,
            })
          } catch {
            /* never block the navigation */
          }
        }}
        style={{
          flex: '0 0 auto',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          boxSizing: 'border-box',
          minHeight: 46,
          borderRadius: 12,
          padding: '12px 16px',
          background: '#ffb657',
          color: '#211608',
          fontSize: '0.9rem',
          fontWeight: 750,
          lineHeight: 1.35,
          textAlign: 'center',
          maxWidth: '44%',
          overflowWrap: 'anywhere',
          textDecoration: 'none',
          whiteSpace: 'normal',
        }}
      >
        {copy.actionLabel}
      </a>
      <button
        className="checkout-stalled-dismiss"
        type="button"
        aria-label={copy.dismiss}
        onClick={() => {
          try {
            void trackEvent('checkout_fallback_dismissed', {
              version: CHECKOUT_FALLBACK_COPY_VERSION,
              surface: stalled.surface,
              selection: stalled.selection,
              fallback_kind: stalled.kind,
              shown_kind: shownKindRef.current,
            })
          } catch {
            /* never block dismissal */
          }
          clearStalledCheckout()
        }}
        style={{
          flex: '0 0 auto',
          width: 44,
          height: 44,
          padding: 0,
          border: 0,
          borderRadius: 8,
          background: 'transparent',
          color: '#d6d5d1',
          cursor: 'pointer',
          fontSize: 20,
          lineHeight: 1,
        }}
      >
        ×
      </button>
      <style jsx>{`
        .checkout-stalled-action:focus-visible, .checkout-stalled-dismiss:focus-visible {
          outline: 2px solid white;
          outline-offset: 3px;
        }
        .checkout-stalled-action:hover { filter: brightness(1.08); }
        @media (max-width: 520px) {
          .checkout-stalled-card {
            align-items: stretch !important;
            flex-wrap: wrap;
            padding: 16px !important;
          }
          .checkout-stalled-copy {
            flex-basis: 100% !important;
            padding-right: 32px;
            box-sizing: border-box;
          }
          .checkout-stalled-action {
            width: 100%;
            max-width: none !important;
            text-align: center;
            white-space: normal !important;
          }
          .checkout-stalled-dismiss {
            position: absolute;
            top: 4px;
            right: 4px;
          }
        }
      `}</style>
    </aside>
  )
}
