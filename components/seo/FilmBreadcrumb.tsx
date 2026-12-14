export default function FilmBreadcrumb({ name, path }: { name: string; path: string }) {
  const home = 'https://www.usekineo.com'
  const trail = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Kineo', item: home + '/' },
      { '@type': 'ListItem', position: 2, name, item: home + path },
    ],
  }
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(trail).replace(/</g, '\\u003c') }} />
}
