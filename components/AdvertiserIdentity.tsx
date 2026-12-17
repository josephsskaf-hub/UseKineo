// KINEO-GOOGLE-FAXINA-1011 — a linha da identidade do anunciante (lib/legal/advertiser.ts) + o e-mail de suporte.
// Sem estado: serve a componente de servidor e de cliente.
import type { CSSProperties } from 'react'
import { ADVERTISER_IDENTITY_LINE, ADVERTISER_LOCATION, ADVERTISER_US_LOCATION, ADVERTISER_SUPPORT_EMAIL } from '@/lib/legal/advertiser'

export default function AdvertiserIdentity({ style, className, footer = false }: { style?: CSSProperties; className?: string; footer?: boolean }) {
  const contact = (
    <a href={`mailto:${ADVERTISER_SUPPORT_EMAIL}`} style={{ color: 'inherit', textDecoration: 'underline', ...(footer ? { display: 'inline-block', marginInlineStart: '0.4em' } : {}) }}>
      {ADVERTISER_SUPPORT_EMAIL}
    </a>
  )
  if (footer) return (
    <p data-advertiser-identity="" className={className} style={style}>
      <a href="/trust" style={{ color: 'inherit' }}>Kineo</a> · {ADVERTISER_LOCATION} · {ADVERTISER_US_LOCATION}{' '}
      {contact}
    </p>
  )
  return (
    <p data-advertiser-identity="" className={className} style={style}>
      {ADVERTISER_IDENTITY_LINE} Contact:{' '}
      {contact}
    </p>
  )
}
