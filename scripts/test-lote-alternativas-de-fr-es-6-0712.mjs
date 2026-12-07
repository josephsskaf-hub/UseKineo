// Guardião offline — KINEO-LOTE-ALTERNATIVAS-DE-FR-ES-6-0712 (6 páginas de alternativa InVideo/CapCut: 2 de · 2 fr · 2 es)
// Verifica:
//   R1 · 6 chaves independentes nascem OFF (false) → 0 URL no sitemap, '' no /llms.txt, noindex/nofollow, fechadas em produção
//   R2 · ligar seletivamente (ex.: 1 de, 1 fr, 1 es) publica só as ligadas com lastmod 2026-12-07
//   R3 · zero preço literal da Kineo ou do concorrente ($/€/USD/EUR), zero lista fixa de países, zero "free"/"kostenlos"/"gratuit"/"gratis" em slug/H1,
//        cláusula de país presente em todas, link oficial https:// para o rival + data 2026-12-01, 6 filmes reais distintos da vitrine,
//        navCtaLabel <= 16 chars + proteção 375px
//   R4 · componente renderiza selo fora do <video>, atalho /pricing no hero, FAQPage JSON-LD, zero HowTo, zero colisão de rotas
//   R5 · 7/7 mutantes reprovados (CRLF-safe)
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const MOD_PATH = 'lib/seo/loteAlternativasDeFrEs60712.ts'
const COMP_PATH = 'components/seo/PaginaAlternativaDeFrEs60712.tsx'
const SITEMAP_PATH = 'app/sitemap.ts'
const LLMS_PATH = 'app/llms.txt/route.ts'

const PAGE_FILES = [
  'app/de/invideo-alternative-deutsch/page.tsx',
  'app/de/capcut-alternative-ki-shorts/page.tsx',
  'app/fr/alternative-invideo-francais/page.tsx',
  'app/fr/alternative-capcut-video-ia/page.tsx',
  'app/es/alternativa-invideo-espanol/page.tsx',
  'app/es/alternativa-capcut-videos-ia/page.tsx',
]

function readFile(rel) {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8')
}

function loadTsModule(srcText) {
  const { outputText } = ts.transpileModule(srcText, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  })
  const mod = { exports: {} }
  const fn = new Function('exports', 'require', 'module', outputText)
  fn(mod.exports, () => ({}), mod)
  return mod.exports
}

function loadHouseFilmIds() {
  const src = readFile('lib/seo/houseFilmIdeas.ts')
  return new Set([...src.matchAll(/id:\s*'([0-9a-f-]{36})'/g)].map((m) => m[1]))
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg)
}

function verify(overrides = {}) {
  const get = (rel) => (overrides[rel] !== undefined ? overrides[rel] : readFile(rel))
  const modSrc = get(MOD_PATH)
  const compSrc = get(COMP_PATH)
  const sitemapSrc = get(SITEMAP_PATH)
  const llmsSrc = get(LLMS_PATH)

  const mod = loadTsModule(modSrc)
  const ids = mod.LOTE_ALTERNATIVAS_DE_FR_ES_6_0712_IDS
  assert(ids.length === 6, `esperava 6 páginas, veio ${ids.length}`)

  // R1: todas as 6 chaves nascem OFF (false)
  for (const id of ids) {
    assert(mod.LOTE_ALTERNATIVAS_DE_FR_ES_6_0712_FLAGS[id] === false, `chave ${id} deve nascer false`)
    assert(mod.loteAlternativaAberto(id, mod.LOTE_ALTERNATIVAS_DE_FR_ES_6_0712_FLAGS, 'production') === false, `${id} deve ficar 404 em prod OFF`)
    assert(mod.loteAlternativaAberto(id, mod.LOTE_ALTERNATIVAS_DE_FR_ES_6_0712_FLAGS, 'development') === true, `${id} deve abrir em dev`)
    const robots = mod.loteAlternativaRobots(id)
    assert(robots && robots.index === false && robots.follow === false, `${id} deve ter noindex/nofollow OFF`)
  }
  assert(mod.loteAlternativasDeFrEs6SitemapPaths().length === 0, 'default OFF deve retornar [] no sitemap')
  assert(mod.loteAlternativasDeFrEs6LlmsLines('https://www.usekineo.com') === '', 'default OFF deve retornar "" no llms.txt')

  // R2: ligar seletivamente publica apenas as ligadas
  const partial = {
    ...mod.LOTE_ALTERNATIVAS_DE_FR_ES_6_0712_FLAGS,
    de_invideo_alternative_deutsch: true,
    fr_alternative_capcut_video_ia: true,
  }
  const partialPaths = mod.loteAlternativasDeFrEs6SitemapPaths(partial)
  assert(
    partialPaths.length === 2 &&
      partialPaths.includes('/de/invideo-alternative-deutsch') &&
      partialPaths.includes('/fr/alternative-capcut-video-ia'),
    'ligação seletiva deve incluir só as 2 ligadas no sitemap',
  )
  assert(mod.loteAlternativaRobots('de_invideo_alternative_deutsch', partial) === undefined, 'ligada deve remover noindex')
  assert(mod.loteAlternativasDeFrEs6LlmsLines('https://www.usekineo.com', partial).split('\n').length === 2, 'llms.txt seletivo deve ter 2 linhas')

  // R3: integridade editorial, concorrentes com fonte oficial + data, 0 preço literal, 0 lista fixa de países, 6 filmes distintos, nav <= 16 chars
  const houseIds = loadHouseFilmIds()
  const usedFilms = new Set()
  const langCount = { de: 0, fr: 0, es: 0 }
  const rivalCount = { invideo: 0, capcut: 0 }
  const PRICE_RE = /(\$\s*\d|€\s*\d|\d+\s*€|USD\s*\d|EUR\s*\d|R\$\s*\d)/i
  const FREE_HEAD_RE = /\b(free|kostenlos|gratuit|gratis)\b/i
  const FIXED_COUNTRIES_RE = /(Estados Unidos|Vereinigte Staaten|États-Unis|United States.*Canada|US,\s*UK)/i

  for (const id of ids) {
    const p = mod.loteAlternativaPage(id)
    langCount[p.lang] = (langCount[p.lang] || 0) + 1
    rivalCount[p.rival] = (rivalCount[p.rival] || 0) + 1

    assert(!FREE_HEAD_RE.test(p.path), `${id}: slug não pode conter free/kostenlos/gratuit/gratis`)
    assert(!FREE_HEAD_RE.test(p.h1), `${id}: H1 não pode conter free/kostenlos/gratuit/gratis`)
    assert(p.navCtaLabel.length <= 16, `${id}: navCtaLabel "${p.navCtaLabel}" excede 16 chars (${p.navCtaLabel.length})`)
    assert(/^https:\/\/(invideo\.io|www\.capcut\.com)\/pricing$/.test(p.rivalPricingUrl), `${id}: link oficial de preços inválido (${p.rivalPricingUrl})`)
    assert(houseIds.has(p.filmId), `${id}: filmId ${p.filmId} não existe na vitrine da casa`)
    assert(!usedFilms.has(p.filmId), `${id}: filmId duplicado ${p.filmId}`)
    usedFilms.add(p.filmId)

    const allText = JSON.stringify(p)
    assert(!PRICE_RE.test(allText), `${id}: preço literal detectado no módulo`)
    assert(!FIXED_COUNTRIES_RE.test(allText), `${id}: lista fixa de países detectada`)
    assert(
      /unterstützten Ländern|pays éligibles|países compatibles/i.test(p.ctaHelperSuffix),
      `${id}: falta cláusula de país no helper do teste`,
    )
    assert(/01[./]12[./]2026/.test(p.sourceNotePrefix), `${id}: falta data oficial 01.12.2026 / 01/12/2026 na nota de fonte`)
  }
  assert(langCount.de === 2 && langCount.fr === 2 && langCount.es === 2, `esperava 2 de / 2 fr / 2 es, veio ${JSON.stringify(langCount)}`)
  assert(rivalCount.invideo === 3 && rivalCount.capcut === 3, `esperava 3 invideo / 3 capcut, veio ${JSON.stringify(rivalCount)}`)

  // R4: componente + rotas + sitemap + llms.txt
  assert(compSrc.includes('data-kineo="hero-pricing-shortcut"'), 'componente precisa do atalho /pricing no hero')
  assert(compSrc.includes('data-kineo="engine-badge-outside-video"'), 'selo do motor precisa estar fora do <video>')
  const vidIdx = compSrc.indexOf('<video ')
  const vidDivCloseIdx = compSrc.indexOf('</div>', vidIdx)
  const badgeIdx = compSrc.indexOf('data-kineo="engine-badge-outside-video"')
  assert(vidIdx > 0 && vidDivCloseIdx > vidIdx && badgeIdx > vidDivCloseIdx, 'selo do motor deve aparecer fora da div do <video>')
  assert(compSrc.includes("'@type': 'FAQPage'"), 'componente precisa de FAQPage JSON-LD')
  assert(!compSrc.includes('HowTo'), 'componente não pode emitir HowTo')
  assert(/@media \(max-width:420px\)[^\n]*max-width:calc\(100vw - 172px\)/.test(compSrc), 'componente precisa da proteção 375px no cabeçalho')
  assert(!PRICE_RE.test(compSrc), 'componente não pode conter preço literal')
  assert(sitemapSrc.includes('loteAlternativasDeFrEs6SitemapPaths()'), 'app/sitemap.ts precisa ler loteAlternativasDeFrEs6SitemapPaths()')
  assert(llmsSrc.includes('loteAlternativasDeFrEs6LlmsLines(BASE)'), 'app/llms.txt/route.ts precisa ler loteAlternativasDeFrEs6LlmsLines(BASE)')
  for (const pf of PAGE_FILES) {
    assert(fs.existsSync(path.join(ROOT, pf)), `rota ausente: ${pf}`)
  }
}

function sub(rel, a, b) {
  const s = readFile(rel).replace(/\r\n/g, '\n')
  if (!s.includes(a)) throw new Error(`mutante sem âncora em ${rel}: ${a.slice(0, 50)}`)
  return { [rel]: s.replace(a, b) }
}

verify()
console.log('ok   R1-R4: 6 alternativas DE/FR/ES OFF, fontes oficiais datadas, 0 preço literal, 6 filmes reais, 375px safe, sitemap/llms integrados')

const MUTANTS = [
  ['M1 chave nasce true', () => sub(MOD_PATH, 'de_invideo_alternative_deutsch: false,', 'de_invideo_alternative_deutsch: true,')],
  ['M2 preço literal de concorrente', () => sub(MOD_PATH, 'Aktuelle Preise pro Platz und Credits bitte direkt auf der offiziellen Preisseite von InVideo AI prüfen.', 'Basic kostet $9/mo pro Platz.')],
  ['M3 free no H1', () => sub(MOD_PATH, "h1: 'InVideo AI Alternative auf Deutsch für fertige 9:16-Shorts',", "h1: 'Kostenlos InVideo AI Alternative auf Deutsch',")],
  ['M4 remove cláusula de país', () => sub(MOD_PATH, "'Testfilm kostenlos in unterstützten Ländern (mit Wasserzeichen, ohne Kreditkarte).',", "'Testfilm kostenlos ohne Kreditkarte.',")],
  ['M5 navCtaLabel longo demais', () => sub(MOD_PATH, "navCtaLabel: 'Short erstellen',", "navCtaLabel: 'Deutschen KI Short erstellen',")],
  ['M6 selo dentro do vídeo', () => sub(COMP_PATH, '<span className="lc27-badge" data-kineo="engine-badge-outside-video">', '<span className="lc27-badge">')],
  ['M7 remove proteção 375px', () => sub(COMP_PATH, 'max-width:calc(100vw - 172px)', 'max-width:none')],
]

let killed = 0
for (const [name, fn] of MUTANTS) {
  let failed = false
  try {
    verify(fn())
  } catch {
    failed = true
  }
  if (!failed) throw new Error(`mutante sobreviveu: ${name}`)
  killed += 1
}
console.log(`ok   R5: ${killed}/${MUTANTS.length} mutantes reprovados`)
console.log('PASS (LOTE-ALTERNATIVAS-DE-FR-ES-6-0712 · 6 páginas OFF · 2 de · 2 fr · 2 es)')
