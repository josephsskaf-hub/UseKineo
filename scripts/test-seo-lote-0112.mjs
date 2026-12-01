// KINEO-SEO-LOTE-0112 — guardião das 10 comparações "Kineo vs X" e das 10 páginas de nicho do 14E (6 comparações + 10 nichos ligados; 4 escondidas).
// Rodar: npx tsx scripts/test-seo-lote-0112.mjs   (offline: só lê arquivos e executa os módulos PUROS do lote)
//
// Regras (cada uma com mutante que TEM de ficar vermelho, com prova de que o mutante foi aplicado):
//   R1 lista do que está ligado (dono 01/12 ~19:15, opção A): InVideo, Revid, AutoShorts, CapCut, Pika, Hailuo e os 10 nichos abrem
//      em produção e indexam; Higgsfield, OpusClip, HeyGen e "best" dão 404 (notFound) e noindex; as 20 páginas passam pelo componente;
//   R2 sitemap, /llms.txt e hub /vs levam exatamente as 16 ligadas; as 4 escondidas ficam fora deles e de qualquer link interno;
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
// Decisão do dono (01/12 ~19:15, pela CEO): "A: 6 comparações + 10 nichos". As 4 com página antiga de mesma intenção ficam fora.
const LIGADAS_VS = ['invideo', 'revid', 'autoshorts', 'capcut', 'pika', 'hailuo']
const ESCONDIDAS_VS = ['higgsfield', 'opusclip', 'heygen', 'best']
function r1(mod, compSrcs, pageSrcs) {
  assert.deepEqual([...mod.VS_LOTE_0112_LIGADAS].sort(), [...LIGADAS_VS].sort(), 'R1: as comparações ligadas têm de ser exatamente as 6 da opção A')
  assert.deepEqual([...mod.NICHOS_LOTE_0112_LIGADOS].sort(), nichos.NICHOS_LOTE_0112.map((n) => n.slug).sort(), 'R1: os 10 nichos do 14E ligados')
  const env = process.env.NODE_ENV
  try {
    process.env.NODE_ENV = 'production'
    for (const id of LIGADAS_VS) {
      assert.equal(mod.seoLote0112Aberto(mod.vsLote0112Ligada(id)), true, `R1: ${id} ligada tem de abrir em produção`)
      assert.equal(mod.seoLote0112Robots(mod.vsLote0112Ligada(id)), undefined, `R1: ${id} ligada tem de ser indexável`)
    }
    for (const id of ESCONDIDAS_VS) {
      assert.equal(mod.seoLote0112Aberto(mod.vsLote0112Ligada(id)), false, `R1: ${id} escondida tem de dar 404 em produção`)
      assert.deepEqual(mod.seoLote0112Robots(mod.vsLote0112Ligada(id)), { index: false, follow: false }, `R1: ${id} escondida tem de ser noindex`)
    }
    for (const n of nichos.NICHOS_LOTE_0112) assert.equal(mod.seoLote0112Aberto(mod.nichoLote0112Ligado(n.slug)), true, `R1: nicho ${n.slug} tem de abrir`)
    process.env.NODE_ENV = 'development'
    for (const id of ESCONDIDAS_VS) assert.equal(mod.seoLote0112Aberto(mod.vsLote0112Ligada(id)), true, `R1: em dev a escondida abre (fotos)`)
  } finally { process.env.NODE_ENV = env }
  assert.match(compSrcs[0], /if \(!seoLote0112Aberto\(vsLote0112Ligada\(id\)\)\) notFound\(\)/, 'R1: comparação sem a trava da lista')
  assert.match(compSrcs[0], /robots: seoLote0112Robots\(vsLote0112Ligada\(id\)\)/, 'R1: comparação sem o robots da lista')
  assert.match(compSrcs[1], /if \(!seoLote0112Aberto\(nichoLote0112Ligado\(slug\)\)\) notFound\(\)/, 'R1: nicho sem a trava da lista')
  assert.match(compSrcs[1], /robots: seoLote0112Robots\(nichoLote0112Ligado\(slug\)\)/, 'R1: nicho sem o robots da lista')
  for (const [rel, src] of pageSrcs) {
    assert.match(src, /(VsLote0112Page|NichoLote0112Page)/, `R1: ${rel} não usa o componente do lote`)
    assert.match(src, /export const metadata = (vsLote0112Metadata|nichoLote0112Metadata)\(/, `R1: ${rel} sem o metadata (robots) do lote`)
  }
}
const vsPaths = Object.values(facts.VS_LOTE_0112_PAGES).map((p) => p.path)
const nichoPaths = nichos.NICHOS_LOTE_0112_PATHS
const ligadasPaths = [...LIGADAS_VS.map((id) => facts.VS_LOTE_0112_PAGES[id].path), ...nichoPaths]
const escondidasPaths = ESCONDIDAS_VS.map((id) => facts.VS_LOTE_0112_PAGES[id].path)
const pageFiles = [...vsPaths, ...nichoPaths].map((p) => `app${p}/page.tsx`)
const pageSrcs = pageFiles.map((rel) => [rel, read(rel)])
const compSrcs = [read(VS_COMP), read(NICHO_COMP)]
assert.equal(vsPaths.length, 10, 'R1: são 10 comparações')
assert.equal(nichoPaths.length, 10, 'R1: são 10 páginas de nicho')
assert.equal(ligadasPaths.length, 16, 'R1: 16 ligadas')
r1(facts, compSrcs, pageSrcs)
pass('R1 lista: as 16 ligadas abrem em produção e indexam; Higgsfield, OpusClip, HeyGen e "best" dão 404 e noindex')
{ // mutantes: uma escondida entra na lista; a comparação perde a trava
  const m = { ...facts, VS_LOTE_0112_LIGADAS: [...facts.VS_LOTE_0112_LIGADAS, 'heygen'], vsLote0112Ligada: (id) => [...facts.VS_LOTE_0112_LIGADAS, 'heygen'].includes(id) }
  assert.throws(() => r1(m, compSrcs, pageSrcs), /exatamente as 6/)
  const m2 = { ...facts, vsLote0112Ligada: (id) => id === 'heygen' || facts.vsLote0112Ligada(id) }
  assert.throws(() => r1(m2, compSrcs, pageSrcs), /heygen escondida tem de dar 404/)
  const c = compSrcs[0].replace('if (!seoLote0112Aberto(vsLote0112Ligada(id))) notFound()', '')
  assert.notEqual(c, compSrcs[0], 'mutante R1c não aplicado')
  assert.throws(() => r1(facts, [c, compSrcs[1]], pageSrcs), /trava/)
  pass('R1 mutantes (HeyGen na lista, HeyGen aberta em produção, comparação sem trava) ficam vermelhos')
}

// ── R2 ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const HUB = 'app/vs/page.tsx'
function r2(mod, sitemapSrc, llmsSrc, hubSrc) {
  assert.match(sitemapSrc, /\.\.\.SEO_LOTE_0112_LIGADAS_PATHS\.map\(\(path\) => \(\{/, 'R2: o sitemap tem de ler a lista das ligadas')
  assert.deepEqual([...mod.SEO_LOTE_0112_LIGADAS_PATHS].sort(), [...ligadasPaths].sort(), 'R2: o sitemap tem de levar exatamente as 16 ligadas')
  assert.match(llmsSrc, /seoLote0112LlmsLines\(BASE\)/, 'R2: o /llms.txt tem de ler as linhas das ligadas')
  const lines = mod.seoLote0112LlmsLines('https://www.usekineo.com')
  for (const p of ligadasPaths) assert.ok(lines.includes(`(https://www.usekineo.com${p})`), `R2: /llms.txt sem ${p}`)
  for (const p of escondidasPaths) assert.ok(!lines.includes(p + ')'), `R2: escondida ${p} no /llms.txt`)
  assert.match(hubSrc, /\.\.\.VS_LOTE_0112_LIGADAS_LINKS,/, 'R2: hub /vs sem as comparações ligadas')
  assert.deepEqual(mod.VS_LOTE_0112_LIGADAS_LINKS.map((l) => l.path).sort(), LIGADAS_VS.map((id) => facts.VS_LOTE_0112_PAGES[id].path).sort(), 'R2: hub /vs tem de levar só as 6 ligadas')
  for (const p of escondidasPaths) {
    assert.ok(!sitemapSrc.includes(`'${p}'`), `R2: escondida ${p} digitada no sitemap`)
    assert.ok(!llmsSrc.includes(p), `R2: escondida ${p} digitada no /llms.txt`)
  }
}
r2(facts, read(SITEMAP), read(LLMS), read(HUB))
{ // nenhum arquivo fora do lote linka uma página ESCONDIDA; e nenhuma página LIGADA do lote linka uma escondida
  const own = new Set([FACTS, NICHOS, ANSWERS, VS_COMP, NICHO_COMP, ...pageFiles, 'scripts/test-seo-lote-0112.mjs'].map((x) => path.normalize(x)))
  const offenders = []
  const walk = (dir) => { for (const e of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
    const rel = path.join(dir, e.name)
    if (e.isDirectory()) { if (!['node_modules', '.next', '.git'].includes(e.name)) walk(rel); continue }
    if (!/\.(tsx?|mjs)$/.test(e.name) || own.has(path.normalize(rel))) continue
    const src = fs.readFileSync(path.join(root, rel), 'utf8')
    for (const p of escondidasPaths) if (src.includes(`'${p}'`) || src.includes(`"${p}"`) || src.includes(`\`${p}\``)) offenders.push(`${rel} → ${p}`)
  } }
  for (const d of ['app', 'components', 'lib']) walk(d)
  assert.deepEqual(offenders, [], 'R2: link interno para página escondida')
  const { VS_LOTE_0112_ANSWERS } = await load(ANSWERS)
  for (const id of LIGADAS_VS) for (const l of VS_LOTE_0112_ANSWERS[id].links) assert.ok(!escondidasPaths.includes(l.href), `R2: ${id} ligada linka a escondida ${l.href}`)
}
pass('R2 sitemap, /llms.txt e hub /vs com as 16 ligadas; as 4 escondidas fora de tudo e sem link interno')
{
  const m = read(SITEMAP).replace('...SEO_LOTE_0112_LIGADAS_PATHS.map((path) => ({', "...[...SEO_LOTE_0112_LIGADAS_PATHS, '/vs/kineo-vs-heygen-faceless-shorts'].map((path) => ({")
  assert.notEqual(m, read(SITEMAP), 'mutante R2 não aplicado')
  assert.throws(() => r2(facts, m, read(LLMS), read(HUB)), /escondida .* digitada no sitemap|ler a lista/)
  const mod = { ...facts, seoLote0112LlmsLines: (b) => facts.seoLote0112LlmsLines(b) + `\n- [Kineo vs HeyGen](${b}/vs/kineo-vs-heygen-faceless-shorts): x` }
  assert.throws(() => r2(mod, read(SITEMAP), read(LLMS), read(HUB)), /escondida .* no \/llms\.txt/)
  pass('R2 mutantes (escondida no sitemap, escondida no /llms.txt) ficam vermelhos')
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
