import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Siga a montagem na raiz antes de inspecionar os ouvintes, inclusive sua ordem e a quantidade.
export function siteClient() {
  const source = file => readFileSync(new URL('../../' + file, import.meta.url), 'utf8')
  const layout = source('app/layout.tsx')
  assert.ok(layout.includes("import SiteClient, { InterfaceLanguageProvider, ConsentManager } from '@/components/SiteClient'"))
  assert.equal(layout.match(/<SiteClient\b/g)?.length, 1)
  assert.ok(layout.includes('<SiteClient offer={OFFER}>{children}</SiteClient>'))
  return source('components/SiteClient.tsx').replace(/>\s+</g, '><')
}
