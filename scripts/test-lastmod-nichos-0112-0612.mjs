// Guardião offline (Faixa 1 · T3 LASTMOD-PAGINAS-DE-HOJE-0612):
// Garante que os 10 nichos vivos de seoLote0112 (alterados em 06/12/2026 com atalho /pricing na 1ª dobra)
// emitem lastmod = 2026-12-06 no app/sitemap.ts (para o cron submit-indexnow avisar o Bing),
// enquanto as 6 comparações /vs/* preservam honestamente SEO_LOTE_0112_CHECKED_ISO = 2026-12-01,
// mantendo 100% intacto o contrato R2/R3 de scripts/test-seo-lote-0112.mjs.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const require = createRequire(path.join(root, 'package.json'))
const ts = require('typescript')

function loadTs(rel) {
  const cache = new Map()
  const exec = (abs) => {
    abs = path.resolve(abs)
    if (cache.has(abs)) return cache.get(abs).exports
    const mod = { exports: {} }
    cache.set(abs, mod)
    const src = fs.readFileSync(abs, 'utf8').replace(/\r\n/g, '\n')
    const js = ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
    const req = (m) => {
      if (m.startsWith('.')) {
        const base = path.resolve(path.dirname(abs), m)
        for (const c of [base, base + '.ts', base + '.tsx']) if (fs.existsSync(c)) return exec(c)
      }
      return require(m)
    }
    new Function('require', 'module', 'exports', js)(req, mod, mod.exports)
    return mod.exports
  }
  return exec(path.join(root, rel))
}

const mod = loadTs('lib/seo/seoLote0112.ts')
const sitemapSrc = fs.readFileSync(path.join(root, 'app/sitemap.ts'), 'utf8').replace(/\r\n/g, '\n')

function validate(m, sm) {
  assert.equal(m.SEO_LOTE_0112_CHECKED_ISO, '2026-12-01', 'R1: data de leitura dos rivais deve permanecer 2026-12-01')
  assert.equal(m.NICHOS_LOTE_0112_UPDATED_ISO, '2026-12-06', 'R1: data dos 10 nichos atualizados hoje deve ser 2026-12-06')
  const vsPaths = m.SEO_LOTE_0112_LIGADAS_PATHS.filter((p) => p.startsWith('/vs/'))
  const nichoPaths = m.SEO_LOTE_0112_LIGADAS_PATHS.filter((p) => !p.startsWith('/vs/'))
  assert.equal(vsPaths.length, 6, 'R2: devem existir 6 comparações ligadas')
  assert.equal(nichoPaths.length, 10, 'R2: devem existir 10 nichos ligados')
  for (const p of vsPaths) {
    assert.equal(m.seoLote0112Lastmod(p), '2026-12-01', `R2: comparação ${p} deve manter 2026-12-01`)
  }
  for (const p of nichoPaths) {
    assert.equal(m.seoLote0112Lastmod(p), '2026-12-06', `R2: nicho ${p} alterado hoje deve emitir 2026-12-06`)
  }
  assert.match(sm, /\.\.\.SEO_LOTE_0112_LIGADAS_PATHS\.map\(\(path\) => \(\{/, 'R3: sitemap deve manter o map de SEO_LOTE_0112_LIGADAS_PATHS (contrato test-seo-lote-0112)')
  assert.match(sm, /lastModified:\s*seoLote0112Lastmod\(path\)/, 'R3: sitemap deve chamar seoLote0112Lastmod(path)')
}

validate(mod, sitemapSrc)
console.log('PASS: 10/10 nichos emitem lastmod 2026-12-06; 6/6 /vs/* preservam 2026-12-01; sitemap preserva contrato R2/R3')

// Mutante 1: regressão de volta para 2026-12-01 nos nichos falha
assert.throws(
  () => validate({ ...mod, seoLote0112Lastmod: () => '2026-12-01' }, sitemapSrc),
  /deve emitir 2026-12-06/,
)
// Mutante 2: sitemap ignorando seoLote0112Lastmod(path) falha
assert.throws(
  () => validate(mod, sitemapSrc.replace('lastModified: seoLote0112Lastmod(path)', 'lastModified: SEO_LOTE_0112_CHECKED_ISO')),
  /deve chamar seoLote0112Lastmod/,
)
console.log('PASS: mutantes (nicho preso em 2026-12-01; sitemap ignorando helper) ficam vermelhos')
