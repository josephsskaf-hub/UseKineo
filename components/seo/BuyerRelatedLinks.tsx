import BuyerRelatedAnchor from '@/components/seo/BuyerRelatedAnchor'
import { getBuyerRelatedLinks } from '@/lib/seo/buyerRelatedLinks'

export default function BuyerRelatedLinks({ origin }: { origin: string }) {
  const section = getBuyerRelatedLinks(origin)
  if (!section) return null

  return (
    <nav aria-label={section.heading} data-buyer-related-links style={{ margin: '40px 0' }}>
      <h2 style={{ margin: '0 0 12px', fontSize: '1.1rem' }}>{section.heading}</h2>
      <ul style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 24px', paddingInlineStart: 20 }}>
        {section.links.map(([href, label]) => (
          <li key={href}>
            <BuyerRelatedAnchor origin={origin} href={href} lang={/^\/(de|fr|es)\//.exec(href)?.[1] ?? 'en'}>{label}</BuyerRelatedAnchor>
          </li>
        ))}
      </ul>
    </nav>
  )
}
