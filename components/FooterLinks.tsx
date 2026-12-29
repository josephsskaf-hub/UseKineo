'use client'

import Link from 'next/link'
import { UiLabel } from '@/components/InterfaceLanguage'
import ShowcaseLabel from '@/components/showcase/ShowcaseLabel'
import CostCalculatorLink from '@/components/CostCalculatorLink'
import FooterBusinessLink from '@/components/FooterBusinessLink'
import { footerBusinessDestinationForHref } from '@/lib/growth/footerBusinessDiscovery'

const linkStyle: React.CSSProperties = {
  color: 'var(--muted)',
  textDecoration: 'none',
}

type Item = { href: string; label: string }
export type FooterItem = Item & { costCalculator?: boolean; sublist?: { title: string; links: Item[] } }

// O HTML de todos os links continua no servidor. A hidratação recebe só os dados,
// sem repetir os elementos, estilos e referências dos componentes em cada linha.
export default function FooterLinks({ links }: { links: FooterItem[] }) {
  return (
    <ul className="kf-links">
      {links.map((link) => {
        const businessDestination = footerBusinessDestinationForHref(link.href)
        return (
          <li key={link.href}>
            {link.costCalculator ? (
              <CostCalculatorLink placement="global_footer" style={linkStyle}>
                <UiLabel>{link.label}</UiLabel>
              </CostCalculatorLink>
            ) : businessDestination ? (
              <FooterBusinessLink
                destination={businessDestination}
                href={link.href}
                style={linkStyle}
              >
                <UiLabel>{link.label}</UiLabel>
              </FooterBusinessLink>
            ) : (
              <Link href={link.href}>
                {link.href === '/showcase' ? <ShowcaseLabel /> : <UiLabel>{link.label}</UiLabel>}
              </Link>
            )}
            {link.sublist && (
              <div className="footer-sublist" style={{ margin: '4px 0 0 12px' }}>
                <span style={{ display: 'block', fontSize: 12 }}><UiLabel>{link.sublist.title}</UiLabel></span>
                <ul>
                  {link.sublist.links.map((item) => (
                    <li key={item.href}>
                      <Link href={item.href}>
                        <UiLabel>{item.label}</UiLabel>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </li>
        )
      })}
    </ul>
  )
}
