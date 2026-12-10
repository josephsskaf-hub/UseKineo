import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { offlineModules, root, source } from './gpt24h-offline-support.mjs'

const load = offlineModules()
const modules = [
  ['lib/seo/loteComprador0612.ts', 'loteComprador0612'],
  ['lib/seo/loteCompradorTrio20612.ts', 'loteCompradorTrio2'],
  ['lib/seo/loteCompradorDeFrEs60712.ts', 'loteCompradorDeFrEs6'],
  ['lib/seo/loteCompradorFinal60712.ts', 'loteCompradorFinal6'],
].map(([file, prefix]) => {
  const catalog = load(file)
  return {
    pages: Object.values(Object.entries(catalog).find(([key]) => key.endsWith('_PAGES'))[1]),
    flags: Object.entries(catalog).find(([key]) => key.endsWith('_FLAGS'))[1],
    publicPaths: catalog[prefix + 'SitemapPaths'],
  }
})
const pages = new Map(modules.flatMap(({ pages }) => pages.map(page => [page.path, page])))
const publicPaths = modules.flatMap(mod => mod.publicPaths())
const { getIntentPage } = load('lib/seo/intentPages.ts')
const doc = source('docs/semana-3/LINKS-PARA-AS-18-1012.md')
const rows = Array.from(doc.matchAll(/^\| `(\/[^|]+)` \| (\d+) \| [^|]+ \| (.+) \|$/gm))
const seen = new Set()
const labels = { en: '(English)', de: '(Deutsch)', fr: '(français)', es: '(español)' }
assert.equal(rows.length, 6)

for (const [, from, visits, related] of rows) {
  assert.ok(Number(visits) > 0, from)
  const intentPrefix = '/ai-video-generator/for/'
  const sourceExists = from.startsWith(intentPrefix)
    ? getIntentPage(from.slice(intentPrefix.length))
    : existsSync(resolve(root, 'app' + from + '/page.tsx'))
  assert.ok(sourceExists, from)
  const links = Array.from(related.matchAll(/\[([^\]]+)\]\((\/[^)]+)\)/g))
  assert.ok(links.length > 0, from)
  for (const [, title, to] of links) {
    assert.notEqual(from, to)
    assert.ok(!seen.has(to), 'Destino duplicado: ' + to)
    assert.ok(pages.has(to) && publicPaths.includes(to), 'Destino fora do catálogo público: ' + to)
    assert.ok(existsSync(resolve(root, 'app' + to + '/page.tsx')), to)
    assert.ok(title.endsWith(labels[pages.get(to).lang]), 'Idioma divergente: ' + to)
    const catalog = modules.find(mod => mod.pages.some(page => page.path === to))
    assert.ok(!catalog.publicPaths({ ...catalog.flags, [pages.get(to).id]: false }).includes(to), to)
    seen.add(to)
  }
}
assert.equal(seen.size, 18)
assert.deepEqual([...seen].sort(), [...publicPaths].sort())
console.log('6 origens existentes, 18 links distintos e públicos, 18 simulações de destino OFF')
