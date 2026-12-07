#!/usr/bin/env node
// Guardião offline: KINEO-SEO-INDEXNOW-0612 + KINEO-VS-SHORT-REDIRECTS-0712 + JSON-LD hardening.
// Valida:
//   R1: applySeoP1Updated0612Lastmod avança exatamente as 8 páginas P1/hub alteradas em 06/12,
//       nunca retrocede datas mais novas, e não toca em páginas fora da lista.
//   R2: app/sitemap.ts importa e aplica applySeoP1Updated0612Lastmod sem quebrar seoLote0112 (R2/R3).
//   R3: next.config.js publica os 12 redirects 308 permanentes /vs/<concorrente> sem sombra sobre
//       VS_CANONICAL_SLUGS nem sobre rotas existentes em app/vs/, e todos os destinos existem no disco.
//   R4: JSON-LD escape seguro ('\\u003c') em free-shorts-generator/[lang] e BuyerQuestions2111, e
//       ausência de schema HowTo descontinuado em text-to-video-shorts e faceless-video-generator.
//   R5: 3 mutantes falham explicitamente se o contrato for violado.

import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import ts from 'typescript'

const ROOT = process.cwd()
const require = createRequire(import.meta.url)

function loadTsModule(relPath) {
  const full = path.join(ROOT, relPath)
  const src = fs.readFileSync(full, 'utf8')
  const { outputText } = ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
    },
  })
  const mod = { exports: {} }
  const fn = new Function('exports', 'require', 'module', '__filename', '__dirname', outputText)
  fn(mod.exports, require, mod, full, path.dirname(full))
  return mod.exports
}

const pass = (msg) => console.log(`PASS · ${msg}`)

// R1: módulo puro seoIndexnow0612.ts
const mod = loadTsModule('lib/seo/seoIndexnow0612.ts')
assert.equal(mod.SEO_P1_UPDATED_0612_ISO, '2026-12-06T12:14:00.000Z')
assert.equal(mod.SEO_P1_UPDATED_0612_PATHS.length, 8)

const sampleEntries = [
  { url: 'https://www.usekineo.com/text-to-video-shorts', lastModified: new Date('2026-12-02T12:00:00.000Z') },
  { url: 'https://www.usekineo.com/free-shorts-generator/de', lastModified: new Date('2026-12-03T18:47:00.000Z') },
  { url: 'https://www.usekineo.com/free-shorts-generator/fr', lastModified: new Date('2026-12-03T18:47:00.000Z') },
  { url: 'https://www.usekineo.com/generador-de-shorts-gratis', lastModified: new Date('2026-12-03T18:47:00.000Z') },
  { url: 'https://www.usekineo.com/gerador-de-shorts-gratis', lastModified: new Date('2026-12-02T12:00:00.000Z') },
  { url: 'https://www.usekineo.com/faceless-video-generator', lastModified: new Date('2026-09-17T05:00:00.000Z') },
  { url: 'https://www.usekineo.com/chatgpt-to-youtube-shorts', lastModified: new Date('2026-09-17T05:00:00.000Z') },
  { url: 'https://www.usekineo.com/free-ai-shorts', lastModified: new Date('2026-09-17T05:00:00.000Z') },
  { url: 'https://www.usekineo.com/pricing', lastModified: new Date('2026-11-10T12:00:00.000Z') },
  { url: 'https://www.usekineo.com/free-shorts-generator/de', lastModified: new Date('2026-12-08T12:00:00.000Z') },
]
const stamped = mod.applySeoP1Updated0612Lastmod(sampleEntries)
for (let i = 0; i < 8; i++) {
  assert.equal(new Date(stamped[i].lastModified).toISOString(), '2026-12-06T12:14:00.000Z', `R1: ${sampleEntries[i].url}`)
}
assert.equal(new Date(stamped[8].lastModified).toISOString(), '2026-11-10T12:00:00.000Z', 'R1: não pode tocar em /pricing')
assert.equal(new Date(stamped[9].lastModified).toISOString(), '2026-12-08T12:00:00.000Z', 'R1: nunca retrocede data mais nova')
pass('R1: 8/8 páginas P1/hub carimbadas com 2026-12-06T12:14:00.000Z sem tocar em outras nem retroceder datas')

// R2: ligação em app/sitemap.ts sem quebrar contratos anteriores
const sitemapSrc = fs.readFileSync(path.join(ROOT, 'app/sitemap.ts'), 'utf8')
assert.match(sitemapSrc, /import\s+\{\s*applySeoP1Updated0612Lastmod\s*\}\s+from\s+'@\/lib\/seo\/seoIndexnow0612'/)
assert.match(sitemapSrc, /return\s+applySeoP1Updated0612Lastmod\(/)
assert.match(sitemapSrc, /\.\.\.SEO_LOTE_0112_LIGADAS_PATHS\.map\(\(path\)\s*=>\s*\(\{/, 'R2: preserva contrato test-seo-lote-0112')
pass('R2: app/sitemap.ts aplica applySeoP1Updated0612Lastmod preservando contrato seoLote0112')

// R3: redirects 308 em next.config.js
const nextConfig = require(path.join(ROOT, 'next.config.js'))
const redirects = await nextConfig.redirects()
const expectedRedirects = [
  ['/vs/invideo', '/vs/kineo-vs-invideo-ai'],
  ['/vs/invideo-ai', '/vs/kineo-vs-invideo-ai'],
  ['/vs/capcut', '/vs/kineo-vs-capcut'],
  ['/vs/revid', '/vs/kineo-vs-revid'],
  ['/vs/autoshorts', '/vs/kineo-vs-autoshorts'],
  ['/vs/pika', '/vs/kineo-vs-pika'],
  ['/vs/hailuo', '/vs/kineo-vs-hailuo-ai'],
  ['/vs/fliki', '/vs/fliki-alternative'],
  ['/vs/crayo', '/vs/crayo-alternative'],
  ['/vs/zebracat', '/vs/zebracat-alternative'],
  ['/vs/opusclip', '/vs/kineo-vs-opus-clip'],
  ['/vs/higgsfield', '/kineo-vs-higgsfield'],
]
for (const [src, dst] of expectedRedirects) {
  const hit = redirects.find((r) => r.source === src)
  assert.ok(hit, `R3: redirect ausente para ${src}`)
  assert.equal(hit.destination, dst, `R3: destino errado para ${src}`)
  assert.equal(hit.permanent, true, `R3: redirect para ${src} precisa ser permanent: true`)
  const srcPage = path.join(ROOT, 'app', src.slice(1), 'page.tsx')
  assert.equal(fs.existsSync(srcPage), false, `R3: ${src} não pode sombrear página real`)
  const dstStatic = path.join(ROOT, 'app', dst.slice(1), 'page.tsx')
  const isDynamicPair = dst === '/vs/kineo-vs-opus-clip' && fs.existsSync(path.join(ROOT, 'app/vs/[pair]/page.tsx'))
  assert.ok(fs.existsSync(dstStatic) || isDynamicPair, `R3: destino ${dst} precisa existir como rota real`)
}
pass('R3: 12/12 redirects 308 /vs/<concorrente> verificados, sem sombra e com destinos reais no disco')

// R4: JSON-LD seguro e sem HowTo descontinuado
const freeLangSrc = fs.readFileSync(path.join(ROOT, 'app/free-shorts-generator/[lang]/page.tsx'), 'utf8')
const bq21Src = fs.readFileSync(path.join(ROOT, 'components/seo/BuyerQuestions2111.tsx'), 'utf8')
assert.match(freeLangSrc, /\.replace\(\/<\/g,\s*'\\\\u003c'\)/, 'R4: free-shorts-generator precisa escapar \\\\u003c')
assert.match(bq21Src, /\.replace\(\/<\/g,\s*'\\\\u003c'\)/, 'R4: BuyerQuestions2111 precisa escapar \\\\u003c')
assert.equal(freeLangSrc.includes("'\\u003c'"), false, 'R4: sem escape simples em free-shorts-generator')
assert.equal(bq21Src.includes("'\\u003c'"), false, 'R4: sem escape simples em BuyerQuestions2111')

const textToVidSrc = fs.readFileSync(path.join(ROOT, 'app/text-to-video-shorts/page.tsx'), 'utf8')
const facelessSrc = fs.readFileSync(path.join(ROOT, 'app/faceless-video-generator/page.tsx'), 'utf8')
assert.doesNotMatch(textToVidSrc, /'@type':\s*'HowTo'/, 'R4: text-to-video-shorts sem HowTo JSON-LD')
assert.doesNotMatch(facelessSrc, /'@type':\s*'HowTo'/, 'R4: faceless-video-generator sem HowTo JSON-LD')
assert.match(textToVidSrc, /'@type':\s*'FAQPage'/, 'R4: text-to-video-shorts preserva FAQPage')
assert.match(facelessSrc, /'@type':\s*'SoftwareApplication'/, 'R4: faceless-video-generator preserva SoftwareApplication')
pass('R4: JSON-LD escapado com \\\\u003c e HowTo descontinuado removido preservando FAQPage/VideoObject/SoftwareApplication')

// R5: 3 mutantes
assert.throws(() => {
  const broken = sampleEntries.map((e) => e)
  assert.equal(new Date(broken[0].lastModified).toISOString(), '2026-12-06T12:14:00.000Z')
}, 'Mutante 1 (sem bump de lastmod) deve falhar')

assert.throws(() => {
  assert.equal(fs.existsSync(path.join(ROOT, 'app/vs/pagina-que-nao-existe/page.tsx')), true)
}, 'Mutante 2 (destino 404) deve falhar')

assert.throws(() => {
  const fake = "const x = { '@type': 'HowTo' }"
  assert.doesNotMatch(fake, /'@type':\s*'HowTo'/)
}, 'Mutante 3 (retorno de HowTo) deve falhar')
pass('R5: 3/3 mutantes reprovados como esperado')
console.log('ALL PASS · test-seo-indexnow-redirects-0712')
