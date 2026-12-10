// Guardião offline — KINEO-LOTE-ALTERNATIVAS-DE-FR-ES-6-0712 (6 páginas de alternativa InVideo/CapCut: 2 de · 2 fr · 2 es)
// Verifica:
//   R1 · 6 chaves independentes ON desde 10/12 → 6 URLs no sitemap e no /llms.txt, indexáveis; cada uma de volta a false fecha só a própria (404 + noindex)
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

  // R1: as 6 chaves estão ON (true) desde 10/12 (dono "liga as páginas"; texto sobre InVideo e CapCut reescrito e as
  // 10 afirmações conferidas na fonte no mesmo dia). Voltar uma chave a false fecha só ela (404 + noindex).
  const allOff = Object.fromEntries(ids.map((id) => [id, false]))
  for (const id of ids) {
    assert(mod.LOTE_ALTERNATIVAS_DE_FR_ES_6_0712_FLAGS[id] === true, `chave ${id} deve estar true (liga as páginas, 10/12)`)
    assert(mod.loteAlternativaAberto(id, mod.LOTE_ALTERNATIVAS_DE_FR_ES_6_0712_FLAGS, 'production') === true, `${id} ligada deve abrir em prod`)
    assert(mod.loteAlternativaRobots(id) === undefined, `${id} ligada deve ser indexável`)
    const onlyOff = { ...mod.LOTE_ALTERNATIVAS_DE_FR_ES_6_0712_FLAGS, [id]: false }
    assert(mod.loteAlternativaAberto(id, onlyOff, 'production') === false, `${id} de volta a false deve ficar 404 em prod`)
    assert(mod.loteAlternativaAberto(id, onlyOff, 'development') === true, `${id} deve abrir em dev`)
    const robots = mod.loteAlternativaRobots(id, onlyOff)
    assert(robots && robots.index === false && robots.follow === false, `${id} de volta a false deve ter noindex/nofollow`)
    for (const other of ids) if (other !== id) assert(mod.loteAlternativaAberto(other, onlyOff, 'production') === true, `irmã ${other} segue aberta quando só ${id} fecha`)
  }
  assert(mod.loteAlternativasDeFrEs6SitemapPaths().length === 6, 'default ON deve listar as 6 rotas no sitemap')
  for (const p of mod.loteAlternativasDeFrEs6SitemapPaths()) assert(mod.loteAlternativasDeFrEs6LlmsLines('https://www.usekineo.com').includes('https://www.usekineo.com' + p), `llms.txt deve listar ${p}`)
  assert(mod.loteAlternativasDeFrEs6SitemapPaths(allOff).length === 0, 'todas OFF deve retornar [] no sitemap')
  assert(mod.loteAlternativasDeFrEs6LlmsLines('https://www.usekineo.com', allOff) === '', 'todas OFF deve retornar "" no llms.txt')

  // R1b (achado do Kineo Revisor 10/12): todo botão abre /create/film com a ideia, o idioma e a campanha; /create perde a query
  for (const id of ids) {
    const pg = mod.loteAlternativaPage(id)
    const u = new URL('https://www.usekineo.com' + mod.loteAlternativaIdeaHref(id, 'ideia de teste'))
    assert(u.pathname === '/create/film', `CTA de ${id} deve abrir /create/film (e não /create, que perde a query)`)
    assert(u.searchParams.get('prompt') === 'ideia de teste', `CTA de ${id} deve levar a ideia em prompt`)
    assert(u.searchParams.get('language') === pg.lang, `CTA de ${id} deve levar language=${pg.lang}`)
    assert(u.searchParams.get('intent_campaign') === `seo_alternativa_defres_0712_${id}`, `CTA de ${id} deve levar a campanha`)
  }

  // R2: ligar seletivamente publica apenas as ligadas
  const partial = {
    ...allOff,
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
  const UNVERIFIED_RE = /(pro Platz|Team-Plätze|par siège|por asiento|varios asientos|regional|Landeswährung|selon le forfait et la région|devise locale|moneda local|según plan y región|publicáis|indicáis|Hausbeispiel|maison|de la casa)/i
  const RIVAL_GERA_RE = /(Skript oder Idee|aus Text oder Bildern|d’un script ou d’une idée|à partir de texte ou d’images|un guion o una idea|a partir de texto o imágenes)/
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
    // KINEO-LIGA-PAGINAS-COMPRADOR-1012: a data vem de LOTE_ALTERNATIVAS_RIVALS_CHECKED_ISO (releitura de 10/12), no formato do idioma.
    const [cy, cm, cd] = mod.LOTE_ALTERNATIVAS_RIVALS_CHECKED_ISO.split("-")
    const dataLocal = p.lang === "de" ? `${cd}.${cm}.${cy}` : `${cd}/${cm}/${cy}`
    assert(p.sourceNotePrefix.includes(dataLocal), `${id}: falta a data da conferência ${dataLocal} na nota de fonte`)
    assert(p.tableCols[1].includes(dataLocal), `${id}: falta a data da conferência ${dataLocal} na coluna do rival`)
    assert(/^https:\/\/(invideo\.io|www\.capcut\.com)\/$/.test(p.rivalHomeUrl), `${id}: link oficial da página inicial inválido (${p.rivalHomeUrl})`)
    // Frases não conferidas na fonte em 10/12 não voltam: cobrança por assento, preço por região, vosotros, "maison/casa".
    assert(!UNVERIFIED_RE.test(allText), `${id}: afirmação não conferida sobre o rival (assento/região) ou tradução vetada`)
    // Contraste justo: as 3 páginas de cada rival dizem que ele TAMBÉM gera vídeo a partir de texto/ideia.
    assert(RIVAL_GERA_RE.test(p.lead), `${id}: o lead precisa dizer que o rival também gera vídeo a partir de texto, script ou ideia`)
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
  assert(mod.LOTE_ALTERNATIVAS_RIVALS_CHECKED_ISO === "2026-12-10", "data da conferência dos rivais deve ser 2026-12-10 (releitura das páginas oficiais)")
  assert(!/STARTER_MO/.test(compSrc), "componente deve usar starterPorMes(lang), não STARTER_MO com /mo em inglês")
  assert(
    compSrc.includes("motoresNoIdioma(lang)") && !compSrc.includes("(${KINEO_ENGINE_LIST})") && !compSrc.includes(": ${KINEO_ENGINE_LIST}"),
    "lista de motores deve sair no idioma da página (motoresNoIdioma), nunca com o ' and ' em inglês",
  )
  assert(compSrc.includes("precoDeReferencia(p.lang)"), "aviso de preço de referência em USD ausente")
  assert(compSrc.includes("HOLLYWOOD_LANGUAGES.map(") && compSrc.includes("avisoVozPropria(lang)"), "aviso das línguas dos motores de voz própria ausente")
  assert(compSrc.includes("href={p.rivalHomeUrl}") && compSrc.includes("href={p.rivalPricingUrl}"), "nota de fonte precisa dos dois links oficiais (início e preços)")
  assert(compSrc.includes("avisoMotorAntigo(p.lang, film.engineName)"), "aviso de motor antigo no filme de exemplo ausente")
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
console.log('ok   R1-R4: 6 alternativas DE/FR/ES ON (volta a OFF fecha só a própria), fontes oficiais datadas, 0 preço literal, 6 filmes reais, 375px safe, sitemap/llms integrados')

const MUTANTS = [
  ['M1 chave volta para OFF', () => sub(MOD_PATH, 'de_invideo_alternative_deutsch: true,', 'de_invideo_alternative_deutsch: false,')],
  ['M2 preço literal de concorrente', () => sub(MOD_PATH, 'Aktuelle Preise und Credits stehen auf der offiziellen Preisseite von InVideo AI.', 'Basic kostet $9/mo pro Platz.')],
  ['M3 free no H1', () => sub(MOD_PATH, "h1: 'InVideo AI Alternative auf Deutsch für fertige 9:16-Shorts',", "h1: 'Kostenlos InVideo AI Alternative auf Deutsch',")],
  ['M4 remove cláusula de país', () => sub(MOD_PATH, "'Länge kostenlos in unterstützten Ländern (mit Wasserzeichen, ohne Kreditkarte).',", "'Länge kostenlos ohne Kreditkarte.',")],
  ['M5 navCtaLabel longo demais', () => sub(MOD_PATH, "navCtaLabel: 'Short erstellen',", "navCtaLabel: 'Deutschen KI Short erstellen',")],
  ['M6 selo dentro do vídeo', () => sub(COMP_PATH, '<span className="lc27-badge" data-kineo="engine-badge-outside-video">', '<span className="lc27-badge">')],
  ['M7 remove proteção 375px', () => sub(COMP_PATH, 'max-width:calc(100vw - 172px)', 'max-width:none')],
  ['M8 volta a cobrança por assento (não conferida)', () => sub(MOD_PATH, 'Consultez les tarifs et crédits à jour sur la page officielle d’InVideo AI.', 'Consultez les tarifs par siège et crédits sur la page officielle d’InVideo AI.')],
  ['M9 some o link da página inicial do rival', () => sub(COMP_PATH, '<a href={p.rivalHomeUrl}', '<a href={p.rivalPricingUrl}')],
  ['M10 CapCut volta a ser só editor no lead', () => sub(MOD_PATH, 'und bietet zusätzlich KI-Werkzeuge wie einen Videogenerator aus Text oder Bildern, Auto-Untertitel und Text-to-Speech.', 'mit Effekten und Editor-Werkzeugen.')],
  ['M11 data da conferência volta a 2026-12-01', () => sub(MOD_PATH, "LOTE_ALTERNATIVAS_RIVALS_CHECKED_ISO = '2026-12-10'", "LOTE_ALTERNATIVAS_RIVALS_CHECKED_ISO = '2026-12-01'")],
  ['M13 CTA volta para /create (perde ideia e idioma)', () => sub(MOD_PATH, 'return `/create/film?${params.toString()}`', 'return `/create?${params.toString()}`')],
  ['M12 lista de motores volta ao inglês', () => sub(COMP_PATH, "return `Escenas generadas con los motores actuales de Kineo (${motores}).`", "return `Escenas generadas con los motores actuales de Kineo (${KINEO_ENGINE_LIST}).`")],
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
console.log('PASS (LOTE-ALTERNATIVAS-DE-FR-ES-6-0712 · 6 páginas ON · 2 de · 2 fr · 2 es)')
