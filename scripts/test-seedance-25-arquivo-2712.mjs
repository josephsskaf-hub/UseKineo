// Render the actual static route offline. The global header and footer have their own navigation.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import * as jsx from 'react/jsx-runtime'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const slug = 'seedance-2-5'
const path = '/ai-video-generator/' + slug
const file = 'app' + path + '/page.tsx'
const read = p => readFileSync(p, 'utf8').replace(/\r\n/g, '\n')
const load = createOfflineLoader()
const catalog = load('@/lib/growth/enginePageCatalog')

// Both sitemap.ts and llms.txt consume these lists. An old URL is still readable.
assert.equal(catalog.ENGINES[slug].qualityMode, 'cinematic_s25')
assert.equal(catalog.ENGINE_GEO[slug], null)
assert.equal(catalog.isIndexableEngineSlug(slug), false)
for (const list of [catalog.ENGINE_SLUGS, catalog.INDEXABLE_ENGINE_SLUGS]) {
  assert.ok(!list.includes(slug))
  assert.ok(list.includes('seedance'))
}
assert.doesNotMatch(JSON.stringify(catalog.ENGINES.seedance.faq), /Seedance 2\.5/i)
assert.doesNotMatch(read('app/sitemap.ts'), /\/ai-video-generator\/seedance-2-5/)
assert.match(read('app/api/generate-video-cinematic/route.ts'), /body\.engine === 's25'\) \{\s*return NextResponse\.json\(unavailableFilm, \{ status: 422 \}\)/)

const code = ts.transpileModule(read(file), {
  fileName: file,
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
}).outputText
const mocks = {
  'react/jsx-runtime': jsx,
  'next/link': { default: 'a' },
  '@/components/seo/PaginaClara': { PaginaClaraTopo: () => null },
  '@/components/Footer': { default: () => null },
}
const page = {}
new Function('exports', 'require', code)(page, name => Object.hasOwn(mocks, name) ? mocks[name] : load(name))
assert.equal(page.metadata.alternates.canonical, 'https://www.usekineo.com' + path)
assert.deepEqual(page.metadata.robots, { index: false, follow: true })
assert.match(page.metadata.title, /Seedance 2\.5.*archive/i)
assert.match(page.metadata.description, /no longer offers Seedance 2\.5 for new films/)
const html = renderToStaticMarkup(page.default())
assert.match(html, /<h1[^>]*>Seedance 2\.5 on Kineo<\/h1>/)
assert.match(html, /<header[^>]*display:grid;gap:20px/)
assert.match(html, /no longer offers Seedance 2\.5 for new films/)
assert.deepEqual([...html.matchAll(/\bhref="([^"]+)"/g)].map(m => m[1]), ['/ai-video-generator/seedance'])
assert.match(html, /Explore Standard films/)
assert.doesNotMatch(html + JSON.stringify(page.metadata), /\/pricing|\/signup|\/checkout|engine=s25|see paid plans|on paid plans only|<button|<form/i)
const scripts = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
assert.equal(scripts.length, 1)
const schema = JSON.parse(scripts[0][1])
assert.equal(schema['@type'], 'FAQPage')
const visible = [...html.matchAll(/<summary[^>]*>([^<]+)<\/summary><p[^>]*>([^<]+)<\/p>/g)]
assert.ok(visible.length >= 2)
assert.deepEqual(schema.mainEntity.map(item => [item.name, item.acceptedAnswer.text]), visible.map(m => [m[1], m[2]]))
assert.doesNotMatch(scripts[0][1], /"@type":"(?:Offer|Product)"/)
console.log('OK · Seedance 2.5 archive, Standard link, visible FAQ and search metadata')
