#!/usr/bin/env node
/**
 * Guardião offline — KINEO-SNIPPETS-18-PAGINAS-COMPRADOR-1012
 *
 * Garante (sem rede, sem banco) que todas as 18 páginas de país comprador
 * ligadas em produção (Trio 1, Trio 2, DeFrEs6 e Alternativas6) mantêm:
 *  1. <title> renderizado (`${title} | Kineo`) entre 30 e 60 caracteres e sem '&'
 *     (evita corte de `| Kineo` na SERP do Google/Bing e inflação `&amp;`).
 *  2. <meta description> entre 120 e 160 caracteres (sem corte de snippet).
 *  3. Títulos e descrições únicos entre as 18 rotas, sem promessa "free/gratis/
 *     gratuit/kostenlos" e sem preço literal.
 *  4. Contraste honesto preservado nas 6 páginas de alternativa InVideo/CapCut
 *     (nome do rival no title e menção a IA/KI do rival na description).
 *  5. 6 mutantes reais mortos.
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

const ROOT = path.resolve(import.meta.dirname, '..')

const LIVE_CATALOGS = [
  'lib/seo/loteComprador0612.ts',
  'lib/seo/loteCompradorTrio20612.ts',
  'lib/seo/loteCompradorDeFrEs60712.ts',
  'lib/seo/loteAlternativasDeFrEs60712.ts',
]

const LIVE_COMPONENTS = [
  'components/seo/PaginaComprador0612.tsx',
  'components/seo/PaginaCompradorTrio20612.tsx',
  'components/seo/PaginaCompradorDeFrEs60712.tsx',
  'components/seo/PaginaAlternativaDeFrEs60712.tsx',
]

const FREE_RE = /\b(free|kostenlos|gratuit|gratis)\b/i
const PRICE_RE = /(\$\s*\d|€\s*\d|\d+\s*€|USD\s*\d|EUR\s*\d|R\$\s*\d)/i

function extractPages(src) {
  const re = /path:\s*'([^']+)'[\s\S]*?title:\s*'([^']+)'[\s\S]*?description:\s*\r?\n?\s*'([^']+)'/g
  const out = []
  let m
  while ((m = re.exec(src)) !== null) {
    out.push({ path: m[1], title: m[2], description: m[3] })
  }
  return out
}

function loadFiles() {
  const map = new Map()
  for (const rel of [...LIVE_CATALOGS, ...LIVE_COMPONENTS]) {
    map.set(rel, fs.readFileSync(path.join(ROOT, rel), 'utf8'))
  }
  return map
}

function assertInvariants(filesMap) {
  for (const rel of LIVE_COMPONENTS) {
    const src = filesMap.get(rel)
    assert.ok(src, `componente ausente: ${rel}`)
    assert.match(
      src,
      /title:\s*\{\s*absolute:\s*`\$\{p\.title\} \| Kineo`\s*\}/,
      `[${rel}] deve manter template absolute \`\${p.title} | Kineo\``,
    )
    assert.match(src, /description:\s*p\.description/, `[${rel}] deve usar p.description`)
  }

  const allPages = []
  for (const rel of LIVE_CATALOGS) {
    const src = filesMap.get(rel)
    assert.ok(src, `catálogo ausente: ${rel}`)
    const pages = extractPages(src)
    for (const p of pages) allPages.push({ ...p, catalog: rel })
  }

  assert.equal(allPages.length, 18, `esperava exatamente 18 páginas vivas, achei ${allPages.length}`)

  const seenTitles = new Set()
  const seenDescs = new Set()

  for (const p of allPages) {
    const renderedTitle = `${p.title} | Kineo`
    assert.ok(
      renderedTitle.length >= 30 && renderedTitle.length <= 60,
      `[${p.path}] <title> renderizado fora de 30..60 chars (${renderedTitle.length}): "${renderedTitle}"`,
    )
    assert.ok(!p.title.includes('&'), `[${p.path}] title não deve conter '&' (infla para &amp; na SERP): "${p.title}"`)
    assert.ok(
      p.description.length >= 120 && p.description.length <= 160,
      `[${p.path}] <meta description> fora de 120..160 chars (${p.description.length}): "${p.description}"`,
    )
    assert.ok(!FREE_RE.test(p.title), `[${p.path}] title não pode conter free/kostenlos/gratuit/gratis`)
    assert.ok(!FREE_RE.test(p.description), `[${p.path}] description não pode conter free/kostenlos/gratuit/gratis`)
    assert.ok(!PRICE_RE.test(p.title) && !PRICE_RE.test(p.description), `[${p.path}] preço literal vetado no snippet`)

    assert.ok(!seenTitles.has(p.title), `[${p.path}] title duplicado: "${p.title}"`)
    assert.ok(!seenDescs.has(p.description), `[${p.path}] description duplicada: "${p.description}"`)
    seenTitles.add(p.title)
    seenDescs.add(p.description)

    if (p.catalog === 'lib/seo/loteAlternativasDeFrEs60712.ts') {
      const isInvideo = /invideo/i.test(p.path)
      const rivalName = isInvideo ? 'InVideo AI' : 'CapCut'
      assert.ok(p.title.includes(rivalName), `[${p.path}] title deve citar ${rivalName}`)
      assert.ok(p.description.includes(rivalName), `[${p.path}] description deve citar ${rivalName}`)
      // Contraste justo na description: a cláusula antes do ';' descreve o rival e reconhece IA/KI dele
      const rivalClause = p.description.split(';')[0] ?? ''
      assert.match(
        rivalClause,
        /\b(KI|IA)\b|KI-Videogenerator|KI-Videos/i,
        `[${p.path}] cláusula do rival na description deve reconhecer recurso IA/KI do rival: "${rivalClause}"`,
      )
    }
  }
}

const base = loadFiles()
assertInvariants(base)
console.log('PASS base: 18/18 páginas vivas · <title> <= 60 · <meta description> 120..160 · 0 duplicatas · contraste justo')

function mutate(baseMap, rel, target, replacement) {
  const src = baseMap.get(rel)
  assert.ok(src, `mutante: arquivo ausente ${rel}`)
  const count = src.split(target).length - 1
  assert.equal(count, 1, `mutante: âncora deve aparecer 1x em ${rel}, achei ${count}`)
  const next = new Map(baseMap)
  next.set(rel, src.replace(target, replacement))
  return next
}

const mutants = [
  [
    'M1: /fr/alternative-invideo-francais volta para title de 78 chars',
    () => mutate(
      base,
      'lib/seo/loteAlternativasDeFrEs60712.ts',
      "title: 'Alternative InVideo AI en français : Shorts 9:16',",
      "title: 'Alternative à InVideo AI en français : Shorts 9:16 finis sans timeline',",
    ),
  ],
  [
    'M2: /de/invideo-alternative-deutsch volta para description de 181 chars',
    () => mutate(
      base,
      'lib/seo/loteAlternativasDeFrEs60712.ts',
      "'InVideo AI kombiniert KI-Videos, Timeline und Stock-Clips; Kineo erzeugt aus Idee oder Skript einen fertigen 9:16-Short auf Deutsch mit Stimme und Untertiteln.'",
      "'Vergleich auf Deutsch: InVideo AI verbindet KI-Generierung mit Mehrspur-Timeline und Stock-Clips; Kineo liefert aus einem Thema einen fertigen 9:16-Short mit Stimme und Untertiteln.'",
    ),
  ],
  [
    'M3: /de/ki-story-videos-erstellen volta a ter & no title',
    () => mutate(
      base,
      'lib/seo/loteCompradorTrio20612.ts',
      "title: 'KI-Story-Videos erstellen: Deutsch, Stimme, 9:16',",
      "title: 'KI-Story-Videos mit Stimme & Untertiteln (9:16)',",
    ),
  ],
  [
    'M4: kostenlos vaza no title de /de/ki-instagram-reels-ohne-gesicht',
    () => mutate(
      base,
      'lib/seo/loteCompradorDeFrEs60712.ts',
      "title: 'KI Instagram Reels ohne Gesicht (Deutsch, 9:16)',",
      "title: 'KI Instagram Reels kostenlos (Deutsch, 9:16)',",
    ),
  ],
  [
    'M5: CapCut ES perde menção a IA na cláusula do rival',
    () => mutate(
      base,
      'lib/seo/loteAlternativasDeFrEs60712.ts',
      "'CapCut reúne editor y generador de video IA; Kineo crea tu Short 9:16 completo en español (escenas, voz y subtítulos) en un solo paso.'",
      "'CapCut es un editor manual de video para celular; Kineo crea tu Short 9:16 completo en español (escenas, voz y subtítulos) en un solo paso.'",
    ),
  ],
  [
    'M6: título duplicado entre duas rotas',
    () => mutate(
      base,
      'lib/seo/loteCompradorDeFrEs60712.ts',
      "title: 'Reels de Instagram IA faceless en español (9:16)',",
      "title: 'YouTube Shorts con IA sin cámara en español (9:16)',",
    ),
  ],
]

let killed = 0
for (const [label, build] of mutants) {
  let failed = false
  try {
    assertInvariants(build())
  } catch {
    failed = true
  }
  assert.equal(failed, true, `MUTANTE SOBREVIVEU: ${label}`)
  killed++
}

console.log(`PASS mutantes: ${killed}/${mutants.length} mortos`)
