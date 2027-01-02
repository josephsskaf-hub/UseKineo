import { Children, isValidElement, type ReactNode } from 'react'
import Link from 'next/link'
import Footer from '@/components/Footer'
import { PaginaClaraTopo } from '@/components/seo/PaginaClara'
import { ADVERTISER_SUPPORT_EMAIL } from '@/lib/legal/advertiser'
import LegalIndex from './LegalIndex'
import './legal.css'

type Item = { id: string; label: ReactNode }
type DocumentProps = {
  title: ReactNode
  date: string
  description: ReactNode
  children: ReactNode
  items?: Item[]
  numbered?: boolean
}

export const sectionId = (title: string) => title.replace(/^\d+\. /, '').toLowerCase().replace(/[^a-z0-9]+/g, '-')

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return <section id={sectionId(title)}><h2>{title}</h2><p>{children}</p></section>
}

export function LegalDocument({ title, date, description, children, items, numbered }: DocumentProps) {
  const links = items ?? Children.toArray(children).flatMap(child => {
    if (!isValidElement<{ title?: string; id?: string; 'data-label'?: string }>(child)) return []
    const label = child.props.title ?? child.props['data-label']
    return label ? [{ id: child.props.id ?? sectionId(label), label: label.replace(/^\d+\. /, '') }] : []
  })
  return (
    <div className="legal-document">
      <header className="legal-heading">
        <p className="legal-date">{date}</p>
        <h1>{title}</h1>
        <p className="legal-description">{description}</p>
      </header>
      <div className="legal-layout">
        <aside className="legal-index"><LegalIndex items={links} /></aside>
        <article className="legal-copy" data-numbered={numbered || undefined}>
          {children}
          <div className="legal-actions">
            <a href={`mailto:${ADVERTISER_SUPPORT_EMAIL}`}>Contact support</a>
            <Link href="/refund">Request a refund</Link>
          </div>
        </article>
      </div>
    </div>
  )
}

export default function LegalPage(props: DocumentProps) {
  return (
    <main className="kpl">
      <PaginaClaraTopo conta />
      <LegalDocument {...props} />
      <Footer />
    </main>
  )
}
