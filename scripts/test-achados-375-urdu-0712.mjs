#!/usr/bin/env node
// Guardião offline: KINEO-NO-AR-TRAFEGO-ACHADOS-0712 (Faixa 1 sobre dc39ad3608cad93ff098bd725ad41f85b5d235be).
// Valida os dois achados reportados pela CEO após a entrada no ar das 3 frentes do Tráfego:
//   R1 (375px): todas as 6 páginas do lote final têm navCtaLabel curto (<= 16 chars) + proteção @media (max-width:420px) em PaginaCompradorFinal60712.tsx.
//   R2 (Urdu fora do índice): caminhoForaDasLinguas bloqueia /ai-video-generator/for/urdu-story-videos e
//       /ai-video-generator/for/urdu-moral-story-videos (mantendo german-faceless-shorts e portuguese-story-shorts indexados).
//   R3 (Sitemap): filtrarSitemapPorLingua remove as duas URLs em urdu e mantém as outras 8 ferramentas + /de, /fr, /es.
//   R4 (Noindex sem apagar página): citationToolMetadata devolve robots { index: false, follow: false } para as duas em urdu
//       e undefined para as de língua indexada; ambas continuam presentes em CITATION_TOOLS (páginas não apagadas).
//   R5 (Mutantes CRLF-safe): 6/6 mutantes falham explicitamente.

import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import ts from 'typescript'

const ROOT = process.cwd()
const require = createRequire(import.meta.url)

function readNorm(rel) {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n')
}

function loadTs(rel, overrideSrc = null, mocks = {}) {
  const full = path.join(ROOT, rel)
  const src = (overrideSrc ?? readNorm(rel)).replace(/\r\n/g, '\n')
  const { outputText } = ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      jsx: ts.JsxEmit.ReactJSX,
      esModuleInterop: true,
    },
  })
  const mod = { exports: {} }
  const req = (spec) => {
    if (Object.prototype.hasOwnProperty.call(mocks, spec)) return mocks[spec]
    return require(spec)
  }
  new Function('exports', 'require', 'module', '__filename', '__dirname', outputText)(mod.exports, req, mod, full, path.dirname(full))
  return mod.exports
}

const final6Src = readNorm('lib/seo/loteCompradorFinal60712.ts')
const final6CompSrc = readNorm('components/seo/PaginaCompradorFinal60712.tsx')
const linguasSrc = readNorm('lib/seo/linguasPublicas0311.ts')
const toolPageSrc = readNorm('components/seo/CitationToolPage2411.tsx')
const toolsDataSrc = readNorm('lib/seo/citationTools2411.ts')

const final6 = loadTs('lib/seo/loteCompradorFinal60712.ts')
const linguas = loadTs('lib/seo/linguasPublicas0311.ts')
const toolsData = loadTs('lib/seo/citationTools2411.ts')

function loadToolPage(overrideSrc = null, linguasMod = linguas) {
  const noop = () => null
  return loadTs('components/seo/CitationToolPage2411.tsx', overrideSrc, {
    'next/link': { __esModule: true, default: noop },
    '@/components/seo/PaginaClara': { PaginaClaraTopo: noop },
    './CitationToolForm2411': { __esModule: true, default: noop },
    '@/lib/growth/citationFormatHero2411': { CITATION_FORMAT_CSS: '', CITATION_FORMAT_HERO: {} },
    '@/lib/seo/citationTools2411': toolsData,
    '@/lib/seo/standardFilmFaq0212': { standardFilmFaq0212: () => null },
    '@/lib/seo/citacoesRotina1711': { STANDARD_FILM_NAME: 'Standard' },
    '@/lib/freeFilmEngine': { FREE_FILM_ENGINE_NAME: 'Standard' },
    '@/lib/marketingPrice': { STARTER_MONTH: '$9', STARTER_CREDITS: 60, creditsPerReferenceVideo: () => 25 },
    '@/lib/freeTierOffer': { TRIAL_CREDITS_SHOWN: 10 },
    '@/lib/credits/vitrine2701': { TRIAL_CREDITS_SHOWN: 10, STARTER_CREDITS: 60, creditsPerReferenceVideo: () => 25 }, // KINEO-CREDITO-VITRINE-2612 — os mesmos números, pelo módulo que segue a regra
    '@/lib/seo/linguasPublicas0311': linguasMod,
  })
}

const toolPage = loadToolPage()

// R1: 6/6 rótulos curtos + proteção 375px em PaginaCompradorFinal60712.tsx
function checkNav375(mod, compSrc) {
  for (const id of mod.LOTE_COMPRADOR_FINAL6_0712_IDS) {
    const p = mod.loteCompradorFinal6Page(id)
    assert.ok(
      p.navCtaLabel.length >= 6 && p.navCtaLabel.length <= 16,
      `R1: navCtaLabel em ${id} deve ter <= 16 chars para não cortar em 375px (atual: "${p.navCtaLabel}" = ${p.navCtaLabel.length})`,
    )
  }
  assert.match(compSrc, /@media \(max-width:420px\)\{[^\n]*\.kpn-right>\.kpn-cta\{[^\n]*white-space:normal!important/, 'R1: proteção de quebra em <=420px')
}
checkNav375(final6, final6CompSrc)
console.log('ok   R1: 6/6 páginas do lote final com navCtaLabel <= 16 chars + proteção CSS <=420px (zero corte em 375px)')

// R2: caminhoForaDasLinguas bloqueia slugs compostos em urdu e preserva 5 línguas indexadas
function checkUrduRule(mod) {
  assert.equal(mod.caminhoForaDasLinguas('/ai-video-generator/for/urdu'), true)
  assert.equal(mod.caminhoForaDasLinguas('/ai-video-generator/for/urdu-story-videos'), true)
  assert.equal(mod.caminhoForaDasLinguas('/ai-video-generator/for/urdu-moral-story-videos'), true)
  assert.equal(mod.caminhoForaDasLinguas('/ai-video-generator/for/hindi-story-videos'), true)
  assert.equal(mod.caminhoForaDasLinguas('/ai-video-generator/for/german-faceless-shorts'), false)
  assert.equal(mod.caminhoForaDasLinguas('/ai-video-generator/for/portuguese-story-shorts'), false)
  assert.equal(mod.caminhoForaDasLinguas('/ai-video-generator/for/bedtime-story-videos'), false)
  assert.equal(mod.caminhoForaDasLinguas('/ai-video-generator/for/story-videos'), false)
}
checkUrduRule(linguas)
console.log('ok   R2: caminhoForaDasLinguas bloqueia urdu-story-videos e urdu-moral-story-videos e preserva german/portuguese/en')

// R3: filtrarSitemapPorLingua remove exatamente as 2 URLs em urdu das 10 ferramentas
const toolEntries = toolsData.CITATION_TOOLS.map((t) => ({
  url: `https://www.usekineo.com/ai-video-generator/for/${t.slug}`,
}))
const filteredTools = linguas.filtrarSitemapPorLingua(toolEntries)
assert.equal(toolEntries.length, 10)
assert.equal(filteredTools.length, 8)
assert.equal(filteredTools.some((e) => e.url.includes('urdu')), false, 'R3: zero URL com urdu no sitemap filtrado')
assert.ok(filteredTools.some((e) => e.url.endsWith('/german-faceless-shorts')))
assert.ok(filteredTools.some((e) => e.url.endsWith('/portuguese-story-shorts')))
console.log('ok   R3: filtrarSitemapPorLingua tira as 2 páginas em urdu do sitemap e mantém as outras 8 ferramentas')

// R4: noindex em metadata sem apagar as páginas em CITATION_TOOLS
function checkToolMetadata(tpMod) {
  const u1 = toolsData.getCitationTool('urdu-story-videos')
  const u2 = toolsData.getCitationTool('urdu-moral-story-videos')
  const de = toolsData.getCitationTool('german-faceless-shorts')
  const pt = toolsData.getCitationTool('portuguese-story-shorts')
  assert.ok(u1 && u2, 'R4: páginas em urdu seguem existentes (não apagadas)')
  assert.deepEqual(tpMod.citationToolMetadata(u1).robots, { index: false, follow: false }, 'R4: urdu-story-videos com robots noindex')
  assert.deepEqual(tpMod.citationToolMetadata(u2).robots, { index: false, follow: false }, 'R4: urdu-moral-story-videos com robots noindex')
  assert.equal(tpMod.citationToolMetadata(de).robots, undefined, 'R4: german-faceless-shorts segue indexável')
  assert.equal(tpMod.citationToolMetadata(pt).robots, undefined, 'R4: portuguese-story-shorts segue indexável')
}
checkToolMetadata(toolPage)
console.log('ok   R4: citationToolMetadata marca noindex nas 2 páginas em urdu sem apagá-las e mantém german/portuguese indexáveis')

// R5: 6/6 mutantes CRLF-safe
assert.throws(() =>
  checkNav375(
    loadTs('lib/seo/loteCompradorFinal60712.ts', final6Src.replace("navCtaLabel: 'Short erstellen',", "navCtaLabel: 'Deutschen Short erstellen',")),
    final6CompSrc,
  ),
)
assert.throws(() =>
  checkNav375(final6, final6CompSrc.replace('white-space:normal!important', 'white-space:nowrap')),
)
assert.throws(() =>
  checkUrduRule(
    loadTs(
      'lib/seo/linguasPublicas0311.ts',
      linguasSrc.replace('if (NOMES_DE_LINGUA.has(prefixo) && !NOMES_INDEXADOS.has(prefixo)) return true', 'if (false) return true'),
    ),
  ),
)
assert.throws(() =>
  checkUrduRule(
    loadTs(
      'lib/seo/linguasPublicas0311.ts',
      linguasSrc.replace('!NOMES_INDEXADOS.has(prefixo)', 'true'),
    ),
  ),
)
assert.throws(() =>
  checkToolMetadata(
    loadToolPage(toolPageSrc.replace('const robots=caminhoForaDasLinguas(slugPath)?{index:false,follow:false}:undefined', 'const robots=undefined')),
  ),
)
assert.throws(() => {
  const broken = loadTs(
    'lib/seo/linguasPublicas0311.ts',
    linguasSrc.replace("if (NOMES_DE_LINGUA.has(prefixo) && !NOMES_INDEXADOS.has(prefixo)) return true", 'if (false) return true'),
  )
  assert.equal(broken.filtrarSitemapPorLingua(toolEntries).length, 8)
})
console.log('ok   R5: 6/6 mutantes reprovados')
console.log('\nPASS (NO-AR-TRAFEGO-ACHADOS-0712 · 375px header + urdu-story/moral fora do sitemap e noindex)')
