// KINEO-LOTE-COMPRADOR-TRIO2-0612 — guardião offline do 2º trio para país comprador (en, de, es) com mutantes reais.
// Rodar: node scripts/test-lote-comprador-trio2-0612.mjs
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
  ts = require('C:/kineo/node_modules/typescript')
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

const MOD_PATH = 'lib/seo/loteCompradorTrio20612.ts'
const COMP_PATH = 'components/seo/PaginaCompradorTrio20612.tsx'
const SITEMAP_PATH = 'app/sitemap.ts'
const LLMS_PATH = 'app/llms.txt/route.ts'
const PAGE_FILES = [
  'app/ai-narrated-documentary-shorts/page.tsx',
  'app/de/ki-story-videos-erstellen/page.tsx',
  'app/es/generador-cortometrajes-ia-guion/page.tsx',
]

const mod = loadTs(MOD_PATH)
const houseMod = loadTs('lib/seo/houseFilmIdeas.ts')
const modSrc = read(MOD_PATH)
const compSrc = read(COMP_PATH)
const sitemapSrc = read(SITEMAP_PATH)
const llmsSrc = read(LLMS_PATH)
const pageSrcs = PAGE_FILES.map(read)

// R1: chaves independentes (default ON desde 10/12, dono "liga as páginas", depois da leitura da tradução)
function checkR1(m, cSrc, pSrcs) {
  assert.equal(m.LOTE_COMPRADOR_TRIO2_0612_IDS.length, 3, 'R1: exatamente 3 páginas no Trio 2')
  for (const id of m.LOTE_COMPRADOR_TRIO2_0612_IDS) {
    assert.equal(m.LOTE_COMPRADOR_TRIO2_0612_FLAGS[id], true, `R1: chave ${id} tem de estar ligada (true) — dono 10/12 "liga as páginas"`)
    assert.equal(m.loteCompradorTrio2Aberto(id, m.LOTE_COMPRADOR_TRIO2_0612_FLAGS, 'production'), true, `R1: ${id} ligada tem de abrir em produção`)
    assert.equal(m.loteCompradorTrio2Robots(id, m.LOTE_COMPRADOR_TRIO2_0612_FLAGS), undefined, `R1: ${id} ligada tem de ser indexável`)
    const onlyOff = { ...m.LOTE_COMPRADOR_TRIO2_0612_FLAGS, [id]: false }
    assert.equal(m.loteCompradorTrio2Aberto(id, onlyOff, 'production'), false, `R1: ${id} de volta a false tem de dar 404 em produção`)
    assert.equal(m.loteCompradorTrio2Aberto(id, onlyOff, 'development'), true, `R1: ${id} abre em dev para fotos`)
    assert.deepEqual(m.loteCompradorTrio2Robots(id, onlyOff), { index: false, follow: false }, `R1: ${id} de volta a false tem de ser noindex`)
    for (const other of m.LOTE_COMPRADOR_TRIO2_0612_IDS) {
      if (other !== id) assert.equal(m.loteCompradorTrio2Aberto(other, onlyOff, 'production'), true, `R1: irmã ${other} segue aberta quando só ${id} fecha`)
    }
  }
  assert.match(cSrc, /if \(!loteCompradorTrio2Aberto\(id\)\) notFound\(\)/, 'R1: componente sem trava notFound')
  assert.match(cSrc, /robots: loteCompradorTrio2Robots\(id\)/, 'R1: metadata sem trava robots')
  for (let i = 0; i < pSrcs.length; i++) {
    assert.match(pSrcs[i], /PaginaCompradorTrio20612/, `R1: ${PAGE_FILES[i]} não delega ao componente protegido`)
    assert.match(pSrcs[i], /loteCompradorTrio2Metadata/, `R1: ${PAGE_FILES[i]} não usa metadata protegida`)
  }
}
checkR1(mod, compSrc, pageSrcs)
pass('R1: as 3 chaves estão true (abertas e indexáveis em produção); voltar uma a false fecha só ela (404 + noindex) e as irmãs seguem abertas')

{
  const badFlags = { ...mod.LOTE_COMPRADOR_TRIO2_0612_FLAGS, ai_narrated_documentary_shorts: false }
  assert.throws(() => checkR1({ ...mod, LOTE_COMPRADOR_TRIO2_0612_FLAGS: badFlags }, compSrc, pageSrcs), /tem de estar ligada/)
  const badComp = compSrc.replace('if (!loteCompradorTrio2Aberto(id)) notFound()', '')
  assert.throws(() => checkR1(mod, badComp, pageSrcs), /trava notFound/)
  pass('R1 mutantes (chave de volta para OFF; componente sem notFound) ficam vermelhos')
}

// R2: sitemap e /llms.txt byte a byte com a main quando OFF
function checkR2(m, sSrc, lSrc) {
  const allOff = Object.fromEntries(m.LOTE_COMPRADOR_TRIO2_0612_IDS.map((id) => [id, false]))
  const onPaths = m.loteCompradorTrio2SitemapPaths(m.LOTE_COMPRADOR_TRIO2_0612_FLAGS)
  assert.equal(onPaths.length, 3, 'R2: sitemap tem de listar as 3 rotas ligadas')
  const llmsOn = m.loteCompradorTrio2LlmsLines('https://www.usekineo.com', m.LOTE_COMPRADOR_TRIO2_0612_FLAGS)
  for (const p of onPaths) assert.ok(llmsOn.includes('https://www.usekineo.com' + p), `R2: llms.txt tem de listar ${p} ligada`)
  assert.deepEqual(m.loteCompradorTrio2SitemapPaths(allOff), [], 'R2: sitemap tem de receber 0 rotas quando todas false')
  assert.equal(m.loteCompradorTrio2LlmsLines('https://www.usekineo.com', allOff), '', 'R2: llms.txt tem de receber string vazia quando todas false')
  const oneOn = { ...allOff, de_ki_story_videos_erstellen: true }
  assert.deepEqual(m.loteCompradorTrio2SitemapPaths(oneOn), ['/de/ki-story-videos-erstellen'], 'R2: sitemap recebe só a ligada')
  const llmsOne = m.loteCompradorTrio2LlmsLines('https://www.usekineo.com', oneOn)
  assert.ok(llmsOne.includes('https://www.usekineo.com/de/ki-story-videos-erstellen'), 'R2: llms inclui só a ligada')
  assert.ok(!llmsOne.includes('/es/generador-cortometrajes-ia-guion'), 'R2: llms não inclui desligada')
  assert.match(sSrc, /\.\.\.loteCompradorTrio2SitemapPaths\(\)\.map\(/, 'R2: sitemap.ts lê loteCompradorTrio2SitemapPaths()')
  assert.match(lSrc, /loteCompradorTrio2LlmsLines\(BASE\)/, 'R2: llms.txt lê loteCompradorTrio2LlmsLines(BASE)')
}
checkR2(mod, sitemapSrc, llmsSrc)
pass('R2: sitemap e /llms.txt listam as 3 rotas ligadas; 0 rotas / 0 bytes com todas OFF e seletivos por chave')

{
  const badMod = { ...mod, loteCompradorTrio2SitemapPaths: () => mod.loteCompradorTrio2SitemapPaths(mod.LOTE_COMPRADOR_TRIO2_0612_FLAGS) } // ignora as flags: devolve as 3 rotas mesmo com todas OFF
  assert.throws(() => checkR2(badMod, sitemapSrc, llmsSrc), /0 rotas/)
  const emptyMod = { ...mod, loteCompradorTrio2SitemapPaths: () => [] }
  assert.throws(() => checkR2(emptyMod, sitemapSrc, llmsSrc), /3 rotas ligadas/)
  pass('R2 mutante (função ignorando flags OFF) fica vermelho')
}

// R3: copy, preço, motores, cláusula de país, atalho /pricing no hero e schemas
function checkR3(m, mSrc, cSrc) {
  const combined = mSrc + '\n' + cSrc
  assert.doesNotMatch(combined, /\$\d|USD\s+\d|€\s*\d|\b\d+\s+credits\b/i, 'R3: preço ou crédito literal encontrado')
  assert.doesNotMatch(combined, /\bClaude\b/i, 'R3: menção proibida a Claude')
  assert.doesNotMatch(combined, /Seedance\s*1\.5/i, 'R3: menção proibida a Seedance 1.5')
  assert.doesNotMatch(combined, /HowTo/i, 'R3: schema HowTo proibido')
  assert.match(cSrc, /'@type': 'FAQPage'/, 'R3: FAQPage ausente')
  assert.match(cSrc, /href="\/pricing"\s+data-kineo="hero-pricing-shortcut"/, 'R3: atalho /pricing no hero ausente')
  for (const id of m.LOTE_COMPRADOR_TRIO2_0612_IDS) {
    const p = m.LOTE_COMPRADOR_TRIO2_0612_PAGES[id]
    assert.doesNotMatch(p.path, /(free|kostenlos|gratuit|gratis)/i, `R3: slug ${p.path} não pode ter free/kostenlos/gratis`)
    assert.doesNotMatch(p.h1, /\b(free|kostenlos|gratuit|gratis)\b/i, `R3: H1 de ${id} não pode ter free/kostenlos/gratis`)
    assert.equal(p.steps.length, 3, `R3: ${id} precisa ter 3 passos`)
    assert.equal(p.faqs.length, 4, `R3: ${id} precisa ter 4 FAQs`)
  }
  assert.match(cSrc, /KINEO_FREE_FILM_LINE/, 'R3: EN precisa usar KINEO_FREE_FILM_LINE')
  assert.match(cSrc, /kostenlos in unterstützten Ländern/, 'R3: DE precisa incluir cláusula de país')
  assert.match(cSrc, /gratis en países compatibles/, 'R3: ES precisa incluir cláusula de país')
  assert.doesNotMatch(cSrc, /\((DACH|España|México|Argentina)/i, 'R3: não fixar lista de países à mão no texto (derivar só da política)')
}
checkR3(mod, modSrc, compSrc)
pass('R3: zero preço literal, zero Claude, zero Seedance 1.5, zero HowTo, zero "free" em slug/H1, atalho /pricing no hero e cláusula de país EN/DE/ES')

{
  assert.throws(() => checkR3(mod, modSrc + '\nconst x = "$9/mo"', compSrc), /preço ou crédito literal/)
  const badEs = compSrc.replaceAll('gratis en países compatibles', 'gratis para todos')
  assert.throws(() => checkR3(mod, modSrc, badEs), /cláusula de país/)
  pass('R3 mutantes (preço literal; gratis sem país) ficam vermelhos')
}

// R4: filmes reais, CTAs enxutos com language= e segurança de hidratação
function checkR4(m, cSrc, films) {
  const filmIds = new Set(films.map((f) => f.id))
  for (const id of m.LOTE_COMPRADOR_TRIO2_0612_IDS) {
    const p = m.LOTE_COMPRADOR_TRIO2_0612_PAGES[id]
    assert.ok(filmIds.has(p.filmId), `R4: filmId ${p.filmId} de ${id} não existe em houseFilms()`)
    const href = m.loteCompradorTrio2IdeaHref(id, p.hooks[0])
    const u = new URL('https://www.usekineo.com' + href)
    assert.equal(u.pathname, '/create/film', `R4: CTA de ${id} deve abrir /create/film`)
    assert.equal(u.searchParams.get('language'), p.lang, `R4: CTA de ${id} deve levar language=${p.lang}`)
    assert.equal(u.searchParams.get('intent_campaign'), `seo_comprador0612_${id}`, `R4: campanha errada em ${id}`)
    assert.equal(u.searchParams.has('utm_content'), false, `R4: CTA de ${id} deve ser enxuto (sem multiplicar utm_content)`)
  }
  assert.doesNotMatch(cSrc, /<style>\{/, 'R4: nunca usar <style>{...}</style> cru')
}
checkR4(mod, compSrc, houseMod.houseFilms())
pass('R4: filmes reais em houseFilms(), CTAs enxutos para /create/film com language=en/de/es e <style> seguro para hidratação')

// R5 (KINEO-LIGA-PAGINAS-COMPRADOR-1012): leitura de tradução e honestidade antes de ligar
function checkR5(m, mSrc, cSrc) {
  assert.doesNotMatch(mSrc + '\n' + cSrc, /\(language=/, 'R5: parâmetro "(language=xx)" vazando no texto público')
  for (const fn of ['starterPorMes(lang)', 'motoresNoIdioma(lang)', 'precoDeReferencia(lang)', 'starterPorMes(p.lang)']) {
    assert.ok(cSrc.includes(fn), `R5: componente precisa usar ${fn} (preço e motores no idioma da página)`)
  }
  assert.doesNotMatch(cSrc, /<strong>\{STARTER_MO\}<\/strong>/, 'R5: faixa de preço com "/mo" em inglês nas páginas de/es')
  assert.match(cSrc, /notaMotorAnterior\(p\.lang, film\.engineName\)/, 'R5: selo de motor anterior ausente no filme de exemplo')
  assert.doesNotMatch(cSrc, /First film: \$\{KINEO_FREE_FILM_LINE\}/, 'R5: "First film: the first one is" redundante')
  const en = m.LOTE_COMPRADOR_TRIO2_0612_PAGES.ai_narrated_documentary_shorts
  assert.doesNotMatch(en.hooks.join(' '), /In 1914, Ernest Shackleton/, 'R5: Endurance ficou preso em 1915, não 1914')
  assert.doesNotMatch(en.filmSectionSub, /single premise/, 'R5: o filme saiu de um roteiro, não de uma premissa')
  const de = m.LOTE_COMPRADOR_TRIO2_0612_PAGES.de_ki_story_videos_erstellen
  assert.doesNotMatch(de.hooks.join(' '), /Alpen-Dorf/, 'R5: "Alpen-Dorf" → "Alpendorf"')
  const es = m.LOTE_COMPRADOR_TRIO2_0612_PAGES.es_generador_cortometrajes_ia_guion
  assert.doesNotMatch(mSrc, /subtítulos quemados/, 'R5: "subtítulos quemados" → "subtítulos incrustados"')
  assert.doesNotMatch(es.hooks.join(' '), /mesa seguía servida/, 'R5: lenda da mesa posta nas ilhas Flannan')
}
checkR5(mod, modSrc, compSrc)
{
  const helper = loadTs('lib/seo/compradorLocal1012.ts')
  assert.equal(helper.motoresNoIdioma('es', 'Kling 4.0, MiniMax H3 and Seedance 2.5 (paid plans)'), 'Kling 4.0, MiniMax H3 y Seedance 2.5 (planes de pago)')
  assert.doesNotMatch(helper.starterPorMes('de') + helper.starterPorMes('es'), /\/mo\b/, 'R5: "/mo" em de/es')
}
pass('R5: sem "(language=xx)", preço e motores no idioma, selo de motor anterior, Endurance 1915 e sem lendas')

{
  assert.throws(() => checkR5(mod, modSrc + "\nconst x = '(language=es)'", compSrc), /language=xx/)
  assert.throws(() => checkR5(mod, modSrc, compSrc.replaceAll('motoresNoIdioma(lang)', 'KINEO_ENGINE_LIST')), /motoresNoIdioma/)
  const badEn = { ...mod.LOTE_COMPRADOR_TRIO2_0612_PAGES.ai_narrated_documentary_shorts, hooks: ['a', 'In 1914, Ernest Shackleton’s ship', 'c'] }
  assert.throws(() => checkR5({ ...mod, LOTE_COMPRADOR_TRIO2_0612_PAGES: { ...mod.LOTE_COMPRADOR_TRIO2_0612_PAGES, ai_narrated_documentary_shorts: badEn } }, modSrc, compSrc), /1915/)
  pass('R5 mutantes (language= vazando; motores sem idioma; Endurance 1914) ficam vermelhos')
}

console.log(`\nPASS (${ok} verificações com mutantes) — KINEO-LOTE-COMPRADOR-TRIO2-0612`)
