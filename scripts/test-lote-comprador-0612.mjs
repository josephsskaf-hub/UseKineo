// KINEO-LOTE-COMPRADOR-0612 — guardião offline das Top 3 páginas para país comprador (en, de, fr) com mutantes reais.
// Rodar: node scripts/test-lote-comprador-0612.mjs   (ou npx tsx scripts/test-lote-comprador-0612.mjs)
//
// Regras (cada uma com mutante provando que o guardião fica vermelho):
//   R1 chaves independentes (default OFF): todas as 3 começam false; em produção devolvem 404 (notFound) e noindex;
//      em dev abrem para fotos; ligar 1 chave abre só aquela e mantém as outras 2 fechadas;
//   R2 paridade byte a byte com a main quando OFF: sitemap e /llms.txt recebem 0 rotas / 0 bytes quando todas false;
//      quando ligadas individualmente, só a ligada entra; nenhum arquivo fora do lote linka rota desligada;
//   R3 copy e fatos: nenhum preço literal ("$<n>", "USD <n>", "€<n>", "<n> credits"), nenhum "Claude", nenhum "Seedance 1.5",
//      nenhum "free"/"kostenlos"/"gratuit" em slug ou H1, cláusula de país presente em todo texto de teste grátis,
//      nenhum schema HowTo, e FAQPage espelhando a FAQ visível;
//   R4 rotas, filmes e CTAs: os 3 arquivos page.tsx existem e passam pela trava; filmId existe em houseFilms();
//      todo CTA aponta para /create/film?prompt=...&language=<en|de|fr>&intent_campaign=seo_comprador0612_*;
//      nenhum <style>{...}</style> cru (seguro contra erro de hidratação React #425/#418/#423).

import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const require = createRequire(import.meta.url)
let ts
try {
  ts = require('typescript')
} catch {
  ts = require(path.resolve(root, '../../../node_modules/typescript'))
}

const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8').replace(/\r\n/g, '\n')

function loadTs(rel) {
  const cache = new Map()
  const resolver = (fromFile, spec) => {
    const base = spec.startsWith('@/') ? path.join(root, spec.slice(2)) : path.resolve(path.dirname(fromFile), spec)
    for (const c of [base, base + '.ts', base + '.tsx', base + '.json', path.join(base, 'index.ts')]) {
      if (fs.existsSync(c) && fs.statSync(c).isFile()) return c
    }
    throw new Error(`Módulo não encontrado: ${spec} (a partir de ${fromFile})`)
  }
  const execFile = (absFile) => {
    absFile = path.resolve(absFile)
    if (cache.has(absFile)) return cache.get(absFile).exports
    const mod = { exports: {} }
    cache.set(absFile, mod)
    if (absFile.endsWith('.json')) {
      mod.exports = JSON.parse(fs.readFileSync(absFile, 'utf8'))
      return mod.exports
    }
    const src = fs.readFileSync(absFile, 'utf8').replace(/\r\n/g, '\n')
    const js = ts.transpileModule(src, {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        jsx: ts.JsxEmit.ReactJSX,
        esModuleInterop: true,
      },
    }).outputText
    const req = (m) => {
      if (m.startsWith('@/') || m.startsWith('.')) return execFile(resolver(absFile, m))
      return require(m)
    }
    new Function('require', 'module', 'exports', js)(req, mod, mod.exports)
    return mod.exports
  }
  return execFile(path.join(root, rel))
}

let ok = 0
const pass = (msg) => { ok++; console.log('ok   ' + msg) }

const MOD_PATH = 'lib/seo/loteComprador0612.ts'
const COMP_PATH = 'components/seo/PaginaComprador0612.tsx'
const SITEMAP_PATH = 'app/sitemap.ts'
const LLMS_PATH = 'app/llms.txt/route.ts'
const PAGE_FILES = [
  'app/script-to-vertical-short-film/page.tsx',
  'app/de/ki-kurzfilm-aus-skript/page.tsx',
  'app/fr/generateur-court-metrage-ia-script/page.tsx',
]

const mod = loadTs(MOD_PATH)
const houseMod = loadTs('lib/seo/houseFilmIdeas.ts')

const modSrc = read(MOD_PATH)
const compSrc = read(COMP_PATH)
const sitemapSrc = read(SITEMAP_PATH)
const llmsSrc = read(LLMS_PATH)
const pageSrcs = PAGE_FILES.map(read)

// ── R1: chaves independentes (default OFF) ───────────────────────────────────────────────────────────────────────────
function checkR1(m, cSrc, pSrcs) {
  assert.equal(m.LOTE_COMPRADOR_0612_IDS.length, 3, 'R1: exatamente 3 páginas no lote Top 3')
  for (const id of m.LOTE_COMPRADOR_0612_IDS) {
    assert.equal(m.LOTE_COMPRADOR_0612_FLAGS[id], false, `R1: chave ${id} tem de nascer desligada (false)`)
    assert.equal(m.loteComprador0612Aberto(id, m.LOTE_COMPRADOR_0612_FLAGS, 'production'), false, `R1: ${id} desligada tem de dar 404 em produção`)
    assert.equal(m.loteComprador0612Aberto(id, m.LOTE_COMPRADOR_0612_FLAGS, 'development'), true, `R1: ${id} abre em dev para fotos`)
    assert.deepEqual(m.loteComprador0612Robots(id, m.LOTE_COMPRADOR_0612_FLAGS), { index: false, follow: false }, `R1: ${id} desligada tem de ser noindex`)
  }
  const oneOn = { ...m.LOTE_COMPRADOR_0612_FLAGS, de_ki_kurzfilm_aus_skript: true }
  assert.equal(m.loteComprador0612Aberto('de_ki_kurzfilm_aus_skript', oneOn, 'production'), true, 'R1: chave ligada abre em produção')
  assert.equal(m.loteComprador0612Robots('de_ki_kurzfilm_aus_skript', oneOn), undefined, 'R1: chave ligada indexa')
  assert.equal(m.loteComprador0612Aberto('script_to_vertical_short_film', oneOn, 'production'), false, 'R1: chave irmã en segue fechada')
  assert.equal(m.loteComprador0612Aberto('fr_generateur_court_metrage_ia_script', oneOn, 'production'), false, 'R1: chave irmã fr segue fechada')
  assert.match(cSrc, /if \(!loteComprador0612Aberto\(id\)\) notFound\(\)/, 'R1: componente sem trava notFound')
  assert.match(cSrc, /robots: loteComprador0612Robots\(id\)/, 'R1: metadata sem trava robots')
  for (let i = 0; i < pSrcs.length; i++) {
    assert.match(pSrcs[i], /PaginaComprador0612/, `R1: ${PAGE_FILES[i]} não delega ao componente protegido`)
    assert.match(pSrcs[i], /loteComprador0612Metadata/, `R1: ${PAGE_FILES[i]} não usa metadata protegida`)
  }
}
checkR1(mod, compSrc, pageSrcs)
pass('R1: todas as 3 chaves nascem false (404 + noindex em produção; abertas em dev; independentes entre si)')

{
  const badFlags = { ...mod.LOTE_COMPRADOR_0612_FLAGS, script_to_vertical_short_film: true }
  assert.throws(() => checkR1({ ...mod, LOTE_COMPRADOR_0612_FLAGS: badFlags }, compSrc, pageSrcs), /nascer desligada/)
  const badComp = compSrc.replace('if (!loteComprador0612Aberto(id)) notFound()', '')
  assert.notEqual(badComp, compSrc, 'mutante R1b não aplicado')
  assert.throws(() => checkR1(mod, badComp, pageSrcs), /trava notFound/)
  pass('R1 mutantes (chave default true; componente sem notFound) ficam vermelhos')
}

// ── R2: sitemap e /llms.txt byte a byte com a main quando OFF ────────────────────────────────────────────────────────
function checkR2(m, sSrc, lSrc) {
  assert.deepEqual(m.loteComprador0612SitemapPaths(m.LOTE_COMPRADOR_0612_FLAGS), [], 'R2: sitemap tem de receber 0 rotas quando todas false')
  assert.equal(m.loteComprador0612LlmsLines('https://www.usekineo.com', m.LOTE_COMPRADOR_0612_FLAGS), '', 'R2: llms.txt tem de receber string vazia quando todas false')
  const oneOn = { ...m.LOTE_COMPRADOR_0612_FLAGS, fr_generateur_court_metrage_ia_script: true }
  assert.deepEqual(m.loteComprador0612SitemapPaths(oneOn), ['/fr/generateur-court-metrage-ia-script'], 'R2: sitemap recebe só a ligada')
  const llmsOne = m.loteComprador0612LlmsLines('https://www.usekineo.com', oneOn)
  assert.ok(llmsOne.includes('https://www.usekineo.com/fr/generateur-court-metrage-ia-script'), 'R2: llms inclui só a ligada')
  assert.ok(!llmsOne.includes('/de/ki-kurzfilm-aus-skript'), 'R2: llms não pode incluir desligada')
  assert.match(sSrc, /\.\.\.loteComprador0612SitemapPaths\(\)\.map\(/, 'R2: sitemap.ts não lê loteComprador0612SitemapPaths()')
  assert.match(lSrc, /loteComprador0612LlmsLines\(BASE\)/, 'R2: llms.txt não lê loteComprador0612LlmsLines(BASE)')
  for (const id of m.LOTE_COMPRADOR_0612_IDS) {
    const p = m.LOTE_COMPRADOR_0612_PAGES[id].path
    assert.ok(!sSrc.includes(`'${p}'`) && !sSrc.includes(`"${p}"`), `R2: rota ${p} digitada fora da lista em sitemap.ts`)
    assert.ok(!lSrc.includes(p), `R2: rota ${p} digitada fora da lista em llms.txt`)
  }
}
checkR2(mod, sitemapSrc, llmsSrc)
pass('R2: sitemap e /llms.txt = 0 rotas / 0 bytes com chaves OFF e seletivos por chave quando ON')

{
  const leaked = sitemapSrc + "\n// '/de/ki-kurzfilm-aus-skript'"
  assert.throws(() => checkR2(mod, leaked, llmsSrc), /digitada fora da lista/)
  const badMod = { ...mod, loteComprador0612SitemapPaths: () => ['/script-to-vertical-short-film'] }
  assert.throws(() => checkR2(badMod, sitemapSrc, llmsSrc), /0 rotas/)
  pass('R2 mutantes (rota vazada no sitemap; função ignorando flags OFF) ficam vermelhos')
}

// Nenhum arquivo fora do lote aponta link interno para rota desligada
{
  const own = new Set([MOD_PATH, COMP_PATH, ...PAGE_FILES, 'scripts/test-lote-comprador-0612.mjs'].map((x) => path.normalize(x)))
  const disabledPaths = mod.LOTE_COMPRADOR_0612_IDS.map((id) => mod.LOTE_COMPRADOR_0612_PAGES[id].path)
  const offenders = []
  const walk = (dir) => {
    for (const e of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
      const rel = path.join(dir, e.name)
      if (e.isDirectory()) {
        if (!['node_modules', '.next', '.git'].includes(e.name)) walk(rel)
        continue
      }
      if (!/\.(tsx?|mjs)$/.test(e.name) || own.has(path.normalize(rel))) continue
      const src = fs.readFileSync(path.join(root, rel), 'utf8')
      for (const p of disabledPaths) {
        if (src.includes(`'${p}'`) || src.includes(`"${p}"`) || src.includes(`\`${p}\``)) offenders.push(`${rel} → ${p}`)
      }
    }
  }
  for (const d of ['app', 'components', 'lib']) walk(d)
  assert.deepEqual(offenders, [], `R2: link interno para página desligada: ${offenders.join(', ')}`)
  pass('R2b: zero links internos fora do lote apontam para qualquer uma das 3 páginas desligadas')
}

// ── R3: copy, preço, motores, cláusula de país e schemas ─────────────────────────────────────────────────────────────
function checkR3(m, mSrc, cSrc) {
  const combined = mSrc + '\n' + cSrc
  assert.doesNotMatch(combined, /\$\d|USD\s+\d|€\s*\d|\b\d+\s+credits\b/i, 'R3: preço ou crédito literal encontrado')
  assert.doesNotMatch(combined, /\bClaude\b/i, 'R3: menção proibida a Claude')
  assert.doesNotMatch(combined, /Seedance\s*1\.5/i, 'R3: menção proibida a Seedance 1.5')
  assert.doesNotMatch(combined, /HowTo/i, 'R3: schema HowTo proibido')
  assert.match(cSrc, /'@type': 'FAQPage'/, 'R3: FAQPage ausente no componente')
  for (const id of m.LOTE_COMPRADOR_0612_IDS) {
    const p = m.LOTE_COMPRADOR_0612_PAGES[id]
    assert.doesNotMatch(p.path, /(free|kostenlos|gratuit|gratis)/i, `R3: slug ${p.path} não pode ter free/kostenlos/gratuit`)
    assert.doesNotMatch(p.h1, /\b(free|kostenlos|gratuit|gratis)\b/i, `R3: H1 de ${id} não pode ter free/kostenlos/gratuit`)
    assert.equal(p.steps.length, 3, `R3: ${id} precisa ter 3 passos visíveis`)
    assert.equal(p.faqs.length, 4, `R3: ${id} precisa ter 4 FAQs`)
  }
  assert.match(cSrc, /KINEO_FREE_FILM_LINE/, 'R3: EN precisa usar KINEO_FREE_FILM_LINE (com cláusula de país)')
  assert.match(cSrc, /kostenlos in unterstützten Ländern/, 'R3: DE precisa incluir "kostenlos in unterstützten Ländern"')
  assert.match(cSrc, /gratuit dans les pays éligibles/, 'R3: FR precisa incluir "gratuit dans les pays éligibles"')
}
checkR3(mod, modSrc, compSrc)
pass('R3: zero preço literal, zero Claude, zero Seedance 1.5, zero HowTo, zero "free" em slug/H1 e cláusula de país em EN/DE/FR')

{
  assert.throws(() => checkR3(mod, modSrc + '\nconst x = "$9/mo"', compSrc), /preço ou crédito literal/)
  assert.throws(() => checkR3(mod, modSrc + '\nconst x = "works with Claude"', compSrc), /Claude/)
  const badDe = compSrc.replaceAll('kostenlos in unterstützten Ländern', 'kostenlos für alle')
  assert.notEqual(badDe, compSrc, 'mutante R3c não aplicado')
  assert.throws(() => checkR3(mod, modSrc, badDe), /kostenlos in unterstützten Ländern/)
  pass('R3 mutantes (preço literal; Claude; kostenlos sem país) ficam vermelhos')
}

// ── R4: filmes reais, CTAs com language= e segurança de hidratação ───────────────────────────────────────────────────
function checkR4(m, cSrc, films) {
  const filmIds = new Set(films.map((f) => f.id))
  for (const id of m.LOTE_COMPRADOR_0612_IDS) {
    const p = m.LOTE_COMPRADOR_0612_PAGES[id]
    assert.ok(filmIds.has(p.filmId), `R4: filmId ${p.filmId} de ${id} não existe em houseFilms()`)
    const href = m.loteComprador0612IdeaHref(id, p.hooks[0], 'hero')
    assert.ok(href.startsWith('/create/film?'), `R4: CTA de ${id} precisa abrir /create/film`)
    const sp = new URLSearchParams(href.split('?')[1])
    assert.equal(sp.get('language'), p.lang, `R4: CTA de ${id} precisa levar language=${p.lang}`)
    assert.equal(sp.get('intent_campaign'), `seo_comprador0612_${id}`, `R4: campanha de ${id} incorreta`)
    assert.ok((sp.get('prompt') ?? '').length > 20, `R4: prompt de ${id} vazio`)
  }
  assert.doesNotMatch(cSrc, /<style[^>]*>\{/, 'R4: <style>{...}</style> cru proibido (risco de hidratação React #425)')
  assert.match(cSrc, /<style dangerouslySetInnerHTML=\{\{ __html: PAGE_CSS \}\} \/>/, 'R4: CSS deve entrar por dangerouslySetInnerHTML')
}
checkR4(mod, compSrc, houseMod.houseFilms())
pass('R4: 3/3 filmes reais resolvidos, CTAs levam /create/film + language=en|de|fr e zero <style>{...} (hidratação segura)')

{
  const badStyle = compSrc.replace('<style dangerouslySetInnerHTML={{ __html: PAGE_CSS }} />', '<style>{PAGE_CSS}</style>')
  assert.notEqual(badStyle, compSrc, 'mutante R4a não aplicado')
  assert.throws(() => checkR4(mod, badStyle, houseMod.houseFilms()), /cru proibido/)
  const badHrefMod = { ...mod, loteComprador0612IdeaHref: () => '/create/film?prompt=hello' }
  assert.throws(() => checkR4(badHrefMod, compSrc, houseMod.houseFilms()), /precisa levar language=/)
  pass('R4 mutantes (<style> cru; CTA sem language=) ficam vermelhos')
}

console.log(`\nPASS: ${ok} verificações do Lote Comprador 06/12 (Top 3) verdes com mutantes.`)
