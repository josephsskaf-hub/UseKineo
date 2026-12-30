'use client'

// KINEO-PAGINAS-QUE-VENDEM-2026-10-12 — o botão de compra direta da primeira dobra das páginas citadas pelo ChatGPT.
// Um componente só, reaproveitado nas 6 páginas (ver lib/growth/buyCreatorOffer.ts para o porquê e a origem de cada número).
// Âncora de verdade (<a>, nunca next/link: o destino é a rota GET do checkout, não uma página) e o MESMO lançador de todo
// botão que leva à Stripe (useCheckoutLaunch: trava de clique duplo, "Opening secure checkout…", sondas de resgate e o
// evento checkout_cta_clicked com o mesmo session_id do checkout_attempted do servidor). Clique modificado (nova aba) segue
// a âncora nativa. O botão grátis de cada página continua ao lado, como secundário.
// KINEO-PAGINAS-IA-CLARAS-2110 — cores em var(--kpl-*, <cor de antes>): claras só dentro de <main className="kpl"> (as páginas de entrada do ChatGPT); nas outras páginas, a cor de antes.
import { usePlanPercent } from '@/components/pricing/usePrimeiroMes'
import type { MouseEvent, ReactNode } from 'react'
import { trackEvent } from '@/lib/analytics'
import { useCheckoutLaunch } from '@/lib/checkoutTelemetry'
import { useMetadeDeJaneiro } from '@/components/pricing/usePrimeiroMes'
import {
  BOTAO_COMPRAR_PUBLICO_0812,
  BUY_CREATOR_PRICING_VERSION_0812,
  BUY_CREATOR_VERSION,
  botaoComprarPublico0812Ativo,
  buyCreatorCampaign,
  buyCreatorCopy,
  buyCreatorHref,
  buyCreatorPrice,
  type BotaoComprarPublico0812Modo,
  type BuyCreatorLang,
} from '@/lib/growth/buyCreatorOffer'
import { WELCOME20_SITE_OFFER_LIVE } from '@/lib/growth/publicPromoTruth' // KINEO-CHECKOUT-CLAREZA-1610
import { useWelcome20OfferLive } from '@/lib/growth/useWelcome20Deadline' // KINEO-CHECKOUT-CLAREZA-1610

const PRIMARY_SLOT_CSS_0812 =
  '[data-kineo-cta-mode="pricing_0812"] .kbc0812-primary>a,[data-kineo-cta-mode="pricing_0812"] .kbc0812-primary>button,html[data-theme="dark"] .kpl [data-kineo-cta-mode="pricing_0812"] .kbc0812-primary>a{display:inline-block!important;background:var(--kpl-accent,#2997ff)!important;color:var(--kpl-on-accent,#001b33)!important;border:1px solid transparent!important;font-weight:900!important;padding:15px 26px!important;border-radius:980px!important;text-decoration:none!important;font-size:1.02rem!important;line-height:1.3!important}'

function isModifiedClick(event: MouseEvent<HTMLAnchorElement>): boolean {
  return event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey
}

export default function BuyCreatorCta({
  page,
  lang = 'en',
  align = 'center',
  secondary,
  modo0812 = BOTAO_COMPRAR_PUBLICO_0812,
  interno0812 = false,
}: {
  /** Nome curto da página (vira intent_campaign=buy_creator_<page>). */
  page: string
  lang?: BuyCreatorLang
  align?: 'center' | 'left'
  /** O botão grátis que já existia na página, renderizado ao lado como secundário (ou primário com a chave 08/12 ligada). */
  secondary?: ReactNode
  /** Sobrescrita opcional para testes/prévia local da chave BOTAO_COMPRAR_PUBLICO_0812. */
  modo0812?: BotaoComprarPublico0812Modo
  /** Sinalizador explícito para validar modo 'internal' sem liberar ao visitante público. */
  interno0812?: boolean
}) {
  const ativo0812 = botaoComprarPublico0812Ativo(modo0812, interno0812)
  const href = buyCreatorHref(page, modo0812, interno0812)
  const campaign = buyCreatorCampaign(page)
  // KINEO-CHECKOUT-CLAREZA-1610 — prazo de 48 h vencido nesta conta = sem os 20% (o checkout já cobra o cheio).
  const welcomeLive = useWelcome20OfferLive(WELCOME20_SITE_OFFER_LIVE)
  const copy = buyCreatorCopy(lang, welcomeLive, modo0812, interno0812, page)
  const price = buyCreatorPrice(welcomeLive, usePlanPercent(useMetadeDeJaneiro(!ativo0812), !ativo0812)('basic')) // em janeiro de 2027, a metade que este botão cobra hoje
  const checkout = useCheckoutLaunch(`buy_creator_${page}`)
  const pending = checkout.pending !== null
  const metadata = { version: BUY_CREATOR_VERSION, tier: 'basic', billing: 'monthly', intent_campaign: campaign, welcome20_shown: welcomeLive && price.firstMonth !== null }

  if (ativo0812) {
    const hasSecondary = Boolean(secondary)
    const pricingMetadata = {
      version: BUY_CREATOR_PRICING_VERSION_0812,
      destination: 'pricing',
      intent_campaign: campaign,
    }
    const plansButtonStyle = hasSecondary
      ? { display: 'inline-block', background: 'transparent', border: '1px solid var(--kpl-line2, #48484a)', color: 'var(--kpl-text, #f5f5f7)', fontWeight: 800, padding: '14px 22px', borderRadius: 980, textDecoration: 'none', fontSize: '0.96rem', lineHeight: 1.3 }
      : { display: 'inline-block', background: 'var(--kpl-accent, #2997ff)', color: 'var(--kpl-on-accent, #001b33)', fontWeight: 900, padding: '15px 26px', borderRadius: 980, textDecoration: 'none', fontSize: '1.02rem', lineHeight: 1.3 }

    return (
      <div data-kineo="buy-creator-cta" data-kineo-cta-mode="pricing_0812" style={{ margin: '22px 0 0', textAlign: align }}>
        {hasSecondary && <style dangerouslySetInnerHTML={{ __html: PRIMARY_SLOT_CSS_0812 }} />}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: align === 'center' ? 'center' : 'flex-start', alignItems: 'center' }}>
          {hasSecondary && <span className="kbc0812-primary">{secondary}</span>}
          <a
            href={href}
            data-kineo="buy-creator-plans-link"
            onClick={(event) => {
              const mode = isModifiedClick(event) ? 'native_modified' : 'pricing_handoff'
              void trackEvent('buy_creator_cta_clicked', { ...pricingMetadata, navigation_mode: mode })
            }}
            style={plansButtonStyle}
          >
            {copy.button}
          </a>
        </div>
        <p style={{ margin: '10px 0 0', color: 'var(--kpl-text, #f5f5f7)', fontSize: '.92rem', lineHeight: 1.5 }}>
          <strong>{copy.priceLine}</strong>
        </p>
        <p style={{ margin: '4px 0 0', color: 'var(--kpl-muted, #86868b)', fontSize: '.8rem', lineHeight: 1.5 }}>{copy.note}</p>
      </div>
    )
  }

  return (
    <div data-kineo="buy-creator-cta" style={{ margin: '22px 0 0', textAlign: align }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: align === 'center' ? 'center' : 'flex-start', alignItems: 'center' }}>
        <a
          href={href}
          rel="nofollow"
          aria-busy={pending}
          onClick={(event) => {
            if (isModifiedClick(event)) {
              void trackEvent('buy_creator_cta_clicked', { ...metadata, navigation_mode: 'native_modified' })
              return
            }
            event.preventDefault()
            if (!pending) void trackEvent('buy_creator_cta_clicked', { ...metadata, navigation_mode: 'protected_same_tab' })
            checkout.launch('basic', href, metadata)
          }}
          style={{ display: 'inline-block', background: 'var(--kpl-accent, #2997ff)', color: 'var(--kpl-on-accent, #001b33)', fontWeight: 900, padding: '15px 26px', borderRadius: 980, textDecoration: 'none', fontSize: '1.02rem', lineHeight: 1.3 }}
        >
          {pending ? (lang === 'pt' ? 'Abrindo o checkout seguro…' : lang === 'es' ? 'Abriendo el pago seguro…' : 'Opening secure checkout…') : copy.button}
        </a>
        {secondary}
      </div>
      <p style={{ margin: '10px 0 0', color: 'var(--kpl-text, #f5f5f7)', fontSize: '.92rem', lineHeight: 1.5 }}>
        {price.firstMonth ? (
          <>
            <s style={{ color: 'var(--kpl-muted, #86868b)' }}>{price.full}</s> <strong>{price.firstMonth}</strong>{' '}
            {lang === 'pt' ? `no 1º mês, depois ${price.full}/mês` : lang === 'es' ? `el primer mes, después ${price.full}/mes` : `for the first month, then ${price.full}/month`}
          </>
        ) : (
          <strong>{copy.priceLine}</strong>
        )}
      </p>
      <p style={{ margin: '4px 0 0', color: 'var(--kpl-muted, #86868b)', fontSize: '.8rem', lineHeight: 1.5 }}>{copy.note}</p>
      {checkout.error && (
        <p role="alert" style={{ margin: '8px 0 0', color: 'var(--kpl-warn, #ffb454)', fontSize: '.85rem' }}>{checkout.error}</p>
      )}
    </div>
  )
}
