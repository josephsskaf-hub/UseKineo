// KINEO-SEO-LOTE-0112 — guardião das 10 comparações "Kineo vs X" e das 10 páginas de nicho do 14E (PRÉVIA ESCONDIDA).
// Rodar: npx tsx scripts/test-seo-lote-0112.mjs   (offline: só lê arquivos e executa os módulos PUROS do lote)
//
// Regras (cada uma com mutante que TEM de ficar vermelho, com prova de que o mutante foi aplicado):
//   R1 interruptor fechado: SEO_LOTE_0112_PUBLICO = false; em produção a página não abre (notFound) e o robots é noindex/nofollow;
//      cada uma das 20 páginas chama o componente do lote (que checa o interruptor) e exporta o metadata com o robots do lote;
//   R2 sitemap: as URLs do lote só entram atrás de SEO_LOTE_0112_PUBLICO; nenhuma página do lote aparece em /llms.txt nem em link
//      interno fora do próprio lote;
//   R3 todo fato de concorrente tem `// fonte: <URL> (lido em 2026-12-01)` logo acima, com a MESMA URL no campo url, URL do site do
//      próprio concorrente e checkedOn = data da leitura;
//   R4 nenhum preço da Kineo digitado e nenhum "Claude" no texto das páginas: os módulos de texto e os componentes do lote não têm
//      "$<n>", "USD <n>", "<n> credits" nem "Claude";
//   R5 nicho: o filme de cada página resolve na vitrine da casa (houseFilms), o CTA é "Use this idea" e leva a /create/film?prompt=,
//      a FAQ tem 4 perguntas e vai como FAQPage; as 10 URLs são novas (não colidem com outra rota) e as 10 comparações não colidem
//      com o /vs/[pair].
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8').replace(/\r\n/g, '\n')
const load = async (rel) => import(pathToFileURL(path.join(root, rel)).href + '?t=' + Math.random())
let ok = 0
const pass = (msg) => { ok++; console.log('ok   ' + msg) }

const FACTS = 'lib/seo/seoLote0112.ts'
const NICHOS = 'lib/seo/nichosLote0112.ts'
const ANSWERS = 'lib/growth/vsLote0112Answers.ts'
const VS_COMP = 'components/VsLote0112.tsx'
const NICHO_COMP = 'components/NichoLote0112Page.tsx'
const SITEMAP = 'app/sitemap.ts'
const LLMS = 'app/llms.txt/route.ts'
const DAY = '2026-12-01'

const facts = await load(FACTS)
const nichos = await load(NICHOS)

// ── R1 ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
function r1(factsSrc, compSrcs, pageSrcs) {
  assert.match(factsSrc, /export const SEO_LOTE_0112_PUBLICO = false\n/, 'R1: interruptor tem de nascer FECHADO')
  assert.match(factsSrc, /return SEO_LOTE_0112_PUBLICO \|\| process\.env\.NODE_ENV !== 'production'/, 'R1: em produção só abre com o interruptor')
  assert.match(factsSrc, /return SEO_LOTE_0112_PUBLICO \? undefined : \{ index: false, follow: false \}/, 'R1: robots noindex com o interruptor fechado')
  for (const src of compSrcs) assert.match(src, /if \(!seoLote0112Aberto\(\)\) notFound\(\)/, 'R1: componente sem a trava do interruptor')
  for (const [rel, src] of pageSrcs) {
    assert.match(src, /(VsLote0112Page|NichoLote0112Page)/, `R1: ${rel} não usa o componente do lote`)
    assert.match(src, /export const metadata = (vsLote0112Metadata|nichoLote0112Metadata)\(/, `R1: ${rel} sem o metadata (robots) do lote`)
  }
}
const vsPaths = Object.values(facts.VS_LOTE_0112_PAGES).map((p) => p.path)
const nichoPaths = nichos.NICHOS_LOTE_0112_PATHS
const pageFiles = [...vsPaths, ...nichoPaths].map((p) => `app${p}/page.tsx`)
const pageSrcs = pageFiles.map((rel) => [rel, read(rel)])
const compSrcs = [read(VS_COMP), read(NICHO_COMP)]
assert.equal(vsPaths.length, 10, 'R1: são 10 comparações')
assert.equal(nichoPaths.length, 10, 'R1: são 10 páginas de nicho')
r1(read(FACTS), compSrcs, pageSrcs)
assert.equal(facts.SEO_LOTE_0112_PUBLICO, false)
assert.deepEqual(facts.seoLote0112Robots(), { index: false, follow: false })
{ const env = process.env.NODE_ENV; process.env.NODE_ENV = 'production'; assert.equal(facts.seoLote0112Aberto(), false, 'R1: em produção a prévia não abre'); process.env.NODE_ENV = 'development'; assert.equal(facts.seoLote0112Aberto(), true, 'R1: em dev a prévia abre (fotos)'); process.env.NODE_ENV = env }
pass('R1 interruptor fechado, noindex, 404 em produção, 20 páginas pelo componente do lote')
{ // mutante: interruptor aberto
  const m = read(FACTS).replace('export const SEO_LOTE_0112_PUBLICO = false', 'export const SEO_LOTE_0112_PUBLICO = true')
  assert.notEqual(m, read(FACTS), 'mutante R1 não aplicado')
  assert.throws(() => r1(m, compSrcs, pageSrcs), /FECHADO/)
  // mutante: página sem trava
  const c = compSrcs[1].replace('if (!seoLote0112Aberto()) notFound()', '')
  assert.notEqual(c, compSrcs[1], 'mutante R1b não aplicado')
  assert.throws(() => r1(read(FACTS), [compSrcs[0], c], pageSrcs), /trava/)
  pass('R1 mutantes (interruptor aberto, componente sem trava) ficam vermelhos')
}

// ── R2 ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
function r2(sitemapSrc, llmsSrc) {
  assert.match(sitemapSrc, /\.\.\.\(SEO_LOTE_0112_PUBLICO \? \[\.\.\.Object\.values\(VS_LOTE_0112_PAGES\)\.map\(\(\{ path \}\) => path\), \.\.\.NICHOS_LOTE_0112_PATHS\] : \[\]\)/, 'R2: sitemap sem a trava do interruptor')
  for (const p of [...vsPaths, ...nichoPaths]) {
    assert.ok(!sitemapSrc.includes(`'${p}'`), `R2: ${p} digitada no sitemap fora da trava`)
    assert.ok(!llmsSrc.includes(p), `R2: ${p} no /llms.txt`)
  }
}
r2(read(SITEMAP), read(LLMS))
{ // nenhum arquivo fora do lote linka as páginas novas
  const own = new Set([FACTS, NICHOS, ANSWERS, VS_COMP, NICHO_COMP, SITEMAP, ...pageFiles, 'scripts/test-seo-lote-0112.mjs'].map((x) => path.normalize(x)))
  const offenders = []
  const walk = (dir) => { for (const e of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
    const rel = path.join(dir, e.name)
    if (e.isDirectory()) { if (!['node_modules', '.next', '.git'].includes(e.name)) walk(rel); continue }
    if (!/\.(tsx?|mjs)$/.test(e.name) || own.has(path.normalize(rel))) continue
    const src = fs.readFileSync(path.join(root, rel), 'utf8')
    for (const p of [...vsPaths, ...nichoPaths]) if (src.includes(`'${p}'`) || src.includes(`"${p}"`) || src.includes(`\`${p}\``)) offenders.push(`${rel} → ${p}`)
  } }
  for (const d of ['app', 'components', 'lib']) walk(d)
  assert.deepEqual(offenders, [], 'R2: link interno para página escondida')
}
pass('R2 sitemap só com o interruptor; fora do /llms.txt e de qualquer link interno')
{
  const m = read(SITEMAP).replace('...(SEO_LOTE_0112_PUBLICO ? [', '...(true ? [')
  assert.notEqual(m, read(SITEMAP), 'mutante R2 não aplicado')
  assert.throws(() => r2(m, read(LLMS)), /trava/)
  pass('R2 mutante (sitemap sem a trava) fica vermelho')
}

// ── R3 ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
function r3(src, rivals) {
  const lines = src.split('\n')
  let n = 0
  lines.forEach((line, i) => {
    const m = line.match(/^\s*(start|output|visuals|publish|price|plans|free): \{ text: .*url: '([^']+)', checkedOn: D \}/)
    if (!m) return
    n++
    const prev = lines[i - 1] ?? ''
    const fonte = prev.match(/\/\/ fonte: (\S+) \(lido em (\d{4}-\d{2}-\d{2})\)/)
    assert.ok(fonte, `R3: fato sem "// fonte:" na linha ${i + 1}`)
    assert.equal(fonte[1], m[2], `R3: fonte divergente na linha ${i + 1}`)
    assert.equal(fonte[2], DAY, `R3: data de leitura divergente na linha ${i + 1}`)
  })
  assert.ok(n >= 56, `R3: esperava os 8 rivais × 7 fatos com fonte, achei ${n}`)
  for (const [id, r] of Object.entries(rivals)) {
    const host = new URL(r.homepage).hostname.replace(/^www\./, '')
    for (const k of ['start', 'output', 'visuals', 'publish', 'price', 'plans', 'free']) {
      const f = r[k]
      assert.ok(f && f.text && f.url && f.label, `R3: ${id}.${k} incompleto`)
      assert.equal(new URL(f.url).hostname.replace(/^www\./, ''), host, `R3: ${id}.${k} com fonte fora do site do próprio concorrente`)
      assert.equal(f.checkedOn, DAY, `R3: ${id}.${k} sem a data da leitura`)
      assert.ok(!/claude/i.test(f.text), `R3: ${id}.${k} cita Claude`)
    }
  }
}
r3(read(FACTS), facts.VS_LOTE_0112_RIVALS)
pass('R3 os 63 fatos dos 9 rivais com fonte oficial, mesma URL e data 2026-12-01')
{
  const m = read(FACTS).replace("// fonte: https://invideo.io/pricing (lido em 2026-12-01)\n    price:", "// fonte: https://invideo.io/ (lido em 2026-12-01)\n    price:")
  assert.notEqual(m, read(FACTS), 'mutante R3 não aplicado')
  assert.throws(() => r3(m, facts.VS_LOTE_0112_RIVALS), /fonte divergente/)
  const bad = { ...facts.VS_LOTE_0112_RIVALS, capcut: { ...facts.VS_LOTE_0112_RIVALS.capcut, price: { ...facts.VS_LOTE_0112_RIVALS.capcut.price, url: 'https://solaraai.com/blog/capcut-pricing' } } }
  assert.throws(() => r3(read(FACTS), bad), /fora do site/)
  pass('R3 mutantes (fonte trocada, blog de terceiro) ficam vermelhos')
}

// ── R4 ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const strip = (src) => src.split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n')
function r4(files) {
  for (const [rel, src] of files) {
    const code = strip(src)
    assert.ok(!/\$\d/.test(code.replace(/\$\{/g, '')), `R4: preço "$<n>" digitado em ${rel}`)
    assert.ok(!/USD ?\d/.test(code), `R4: "USD <n>" digitado em ${rel}`)
    assert.ok(!/\b\d[\d,]* credits\b/.test(code), `R4: "<n> credits" digitado em ${rel}`)
    assert.ok(!/claude/i.test(code), `R4: "Claude" no texto de ${rel}`)
  }
}
const textFiles = [ANSWERS, NICHOS, VS_COMP, NICHO_COMP].map((rel) => [rel, read(rel)])
r4(textFiles)
pass('R4 nenhum preço da Kineo digitado e nenhum "Claude" no texto do lote')
{
  const m = [[ANSWERS, read(ANSWERS).replace("question: 'Does Kineo have a timeline editor like InVideo AI?'", "question: 'Is Kineo only $9 like InVideo AI?'")]]
  assert.notEqual(m[0][1], read(ANSWERS), 'mutante R4 não aplicado')
  assert.throws(() => r4(m), /\$<n>/)
  const c = [[NICHOS, read(NICHOS).replace("'A sleepy owl who helps the stars find their way home.'", "'A sleepy owl, made with Claude.'")]]
  assert.notEqual(c[0][1], read(NICHOS), 'mutante R4b não aplicado')
  assert.throws(() => r4(c), /Claude/)
  pass('R4 mutantes (preço digitado, "Claude") ficam vermelhos')
}

// ── R5 ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const { houseFilms } = await load('lib/seo/houseFilmIdeas.ts')
const films = houseFilms()
function r5(list, nichoSrc) {
  for (const n of list) {
    assert.ok(films.some((f) => f.id === n.filmId), `R5: o filme de ${n.slug} não está na vitrine da casa`)
    assert.ok(n.title.length <= 60, `R5: título de ${n.slug} passa de 60`)
    assert.ok(n.description.length <= 160, `R5: descrição de ${n.slug} passa de 160`)
    assert.equal(n.hooks.length, 3, `R5: ${n.slug} sem 3 ganchos`)
    assert.ok(n.faq && n.faq.q && n.faq.a, `R5: ${n.slug} sem a pergunta própria`)
  }
  assert.match(nichoSrc, /export const NICHO_LOTE_0112_CTA = 'Use this idea →'/, 'R5: CTA não é "Use this idea"')
  assert.match(nichoSrc, /return `\/create\/film\?\$\{q\.toString\(\)\}`/, 'R5: CTA não leva a /create/film')
  assert.match(nichoSrc, /'@type': 'FAQPage'/, 'R5: sem FAQPage')
  assert.match(nichoSrc, /function faqs\(n: NichoLote0112\)[\s\S]*?n\.faq,\n  \]/, 'R5: FAQ não tem as 4 perguntas')
}
r5(nichos.NICHOS_LOTE_0112, read(NICHO_COMP))
for (const p of nichoPaths) {
  const dir = path.join(root, 'app', p)
  assert.deepEqual(fs.readdirSync(dir), ['page.tsx'], `R5: ${p} já tinha outra coisa`)
}
{ // as comparações não podem cair em cima de um par do /vs/[pair] (canônico ou invertido)
  const cmp = read('lib/comparisons.ts')
  for (const p of vsPaths) {
    const slug = p.replace('/vs/', '')
    assert.ok(!cmp.includes(`slug: '${slug}'`), `R5: ${slug} já é um par do /vs/[pair]`)
    const [a, b] = slug.split('-vs-')
    if (b) assert.ok(!cmp.includes(`slug: '${b}-vs-${a}'`), `R5: ${slug} é o inverso de um par do /vs/[pair]`)
  }
}
pass('R5 nichos: filme real da casa, título ≤60, 3 ganchos, "Use this idea" → /create/film, FAQPage de 4; URLs sem colisão')
{
  const m = nichos.NICHOS_LOTE_0112.map((n, i) => (i === 0 ? { ...n, filmId: 'b8c50f61-2843-41f3-a803-ac5a4bb509f5' } : n)) // Pompeia: na vitrine, mas sem ideia registrada
  assert.throws(() => r5(m, read(NICHO_COMP)), /vitrine/)
  const c = read(NICHO_COMP).replace('return `/create/film?${q.toString()}`', 'return `/studio?${q.toString()}`')
  assert.notEqual(c, read(NICHO_COMP), 'mutante R5 não aplicado')
  assert.throws(() => r5(nichos.NICHOS_LOTE_0112, c), /create\/film/)
  pass('R5 mutantes (filme sem ideia registrada, CTA para o Studio antigo) ficam vermelhos')
}

console.log(`\n${ok} verificações · KINEO-SEO-LOTE-0112 verde`)
