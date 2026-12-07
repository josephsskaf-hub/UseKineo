#!/usr/bin/env node
// Guardião offline: KINEO-LOTE-COMPRADOR-FINAL6-0712 (6 páginas finais do lote de 12: en/de/fr/es, chaves OFF).
// Valida:
//   R1: todas as 6 chaves nascem false (404 + noindex em produção, abertas em dev, independentes entre si).
//   R2: sitemap e /llms.txt = 0 rotas / 0 bytes quando OFF, seletivos por chave quando ON, 0 links vazados.
//   R3: zero preço literal, zero "works with Claude", zero "Seedance 1.5", zero HowTo, zero "free"/"kostenlos"/
//       "gratuit"/"gratis" em slug/H1, zero lista fixa de países (DACH/EE. UU./México), atalho /pricing no hero,
//       e cláusula de país em EN/DE/FR/ES.
//   R4: 6/6 filmes reais presentes em houseFilmIdeas.ts, 6/6 rotas page.tsx existem, CTAs enxutos para
//       /create/film com language=en|de|fr|es (sem utm_content) e <style dangerouslySetInnerHTML> seguro.
//   R5: mutantes falham explicitamente.

import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import ts from 'typescript'

const ROOT = process.cwd()
const require = createRequire(import.meta.url)

function loadTs(rel) {
  const full = path.join(ROOT, rel)
  const src = fs.readFileSync(full, 'utf8')
  const { outputText } = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true },
  })
  const mod = { exports: {} }
  new Function('exports', 'require', 'module', '__filename', '__dirname', outputText)(mod.exports, require, mod, full, path.dirname(full))
  return mod.exports
}

const m = loadTs('lib/seo/loteCompradorFinal60712.ts')
const compSrc = fs.readFileSync(path.join(ROOT, 'components/seo/PaginaCompradorFinal60712.tsx'), 'utf8')
const modSrc = fs.readFileSync(path.join(ROOT, 'lib/seo/loteCompradorFinal60712.ts'), 'utf8')
const combined = modSrc + '\n' + compSrc

// R1: flags independentes, todas false por padrão
assert.equal(m.LOTE_COMPRADOR_FINAL6_0712_IDS.length, 6)
for (const id of m.LOTE_COMPRADOR_FINAL6_0712_IDS) {
  assert.equal(m.LOTE_COMPRADOR_FINAL6_0712_FLAGS[id], false, `R1: ${id} deve nascer false`)
  assert.equal(m.loteCompradorFinal6Aberto(id, m.LOTE_COMPRADOR_FINAL6_0712_FLAGS, 'production'), false)
  assert.equal(m.loteCompradorFinal6Aberto(id, m.LOTE_COMPRADOR_FINAL6_0712_FLAGS, 'development'), true)
  assert.deepEqual(m.loteCompradorFinal6Robots(id), { index: false, follow: false })
  const onlyOne = { ...m.LOTE_COMPRADOR_FINAL6_0712_FLAGS, [id]: true }
  assert.equal(m.loteCompradorFinal6Aberto(id, onlyOne, 'production'), true)
  assert.equal(m.loteCompradorFinal6Robots(id, onlyOne), undefined)
  for (const other of m.LOTE_COMPRADOR_FINAL6_0712_IDS) {
    if (other !== id) assert.equal(m.loteCompradorFinal6Aberto(other, onlyOne, 'production'), false)
  }
}
assert.match(compSrc, /if\s*\(!loteCompradorFinal6Aberto\(id\)\)\s*notFound\(\)/)
console.log('ok   R1: 6/6 chaves nascem false (404 + noindex em produção; abertas em dev; independentes entre si)')

// R2: sitemap e llms.txt = 0 quando OFF, seletivos quando ON
assert.deepEqual(m.loteCompradorFinal6SitemapPaths(), [])
assert.equal(m.loteCompradorFinal6LlmsLines('https://www.usekineo.com'), '')
const oneOn = { ...m.LOTE_COMPRADOR_FINAL6_0712_FLAGS, fr_video_histoire_ia_faceless: true }
assert.deepEqual(m.loteCompradorFinal6SitemapPaths(oneOn), ['/fr/video-histoire-ia-faceless'])
assert.match(m.loteCompradorFinal6LlmsLines('https://www.usekineo.com', oneOn), /\/fr\/video-histoire-ia-faceless/)
const sitemapSrc = fs.readFileSync(path.join(ROOT, 'app/sitemap.ts'), 'utf8')
const llmsSrc = fs.readFileSync(path.join(ROOT, 'app/llms.txt/route.ts'), 'utf8')
assert.match(sitemapSrc, /\.\.\.loteCompradorFinal6SitemapPaths\(\)/)
assert.match(llmsSrc, /loteCompradorFinal6LlmsLines\(BASE\)/)
console.log('ok   R2: sitemap e /llms.txt = 0 rotas / 0 bytes com chaves OFF e seletivos quando ON')

// R3: higiene comercial, preços, motores, idiomas e países
assert.doesNotMatch(combined, /\$\s?\d|US\$\s?\d|€\s?\d|\d+\s?€/i, 'R3: zero preço literal')
assert.doesNotMatch(combined, /works with claude/i, 'R3: zero works with Claude')
assert.doesNotMatch(combined, /seedance\s*1\.5/i, 'R3: zero Seedance 1.5')
assert.doesNotMatch(combined, /HowTo/i, 'R3: schema HowTo proibido')
assert.doesNotMatch(combined, /DACH eingeschlossen|EE\.\s?UU\.|México|Argentina|FR\/BE\/CH/i, 'R3: zero lista fixa de países')
assert.match(compSrc, /href="\/pricing"\s+data-kineo="hero-pricing-shortcut"/, 'R3: atalho /pricing no hero')
assert.match(compSrc, /in unterstützten Ländern/)
assert.match(compSrc, /dans les pays éligibles/)
assert.match(compSrc, /en países compatibles/)
assert.match(compSrc, /KINEO_FREE_FILM_LINE/)

for (const id of m.LOTE_COMPRADOR_FINAL6_0712_IDS) {
  const p = m.loteCompradorFinal6Page(id)
  assert.doesNotMatch(p.path, /free|kostenlos|gratuit|gratis/i, `R3: slug limpo em ${id}`)
  assert.doesNotMatch(p.h1, /\b(free|kostenlos|gratuit|gratis)\b/i, `R3: H1 limpo em ${id}`)
}
console.log('ok   R3: zero preço literal, zero Claude, zero Seedance 1.5, zero HowTo, zero lista fixa de países, zero "free" em slug/H1, atalho /pricing no hero e cláusula de país EN/DE/FR/ES')

// R4: filmes reais, rotas no disco, CTAs enxutos sem utm_content e hidratação segura
const houseSrc = fs.readFileSync(path.join(ROOT, 'lib/seo/houseFilmIdeas.ts'), 'utf8')
for (const id of m.LOTE_COMPRADOR_FINAL6_0712_IDS) {
  const p = m.loteCompradorFinal6Page(id)
  assert.ok(houseSrc.includes(p.filmId), `R4: filme ${p.filmId} precisa existir em houseFilmIdeas.ts`)
  const routeFile = path.join(ROOT, 'app', p.path.slice(1), 'page.tsx')
  assert.ok(fs.existsSync(routeFile), `R4: rota ausente ${routeFile}`)
  const href = m.loteCompradorFinal6IdeaHref(id, p.hooks[0])
  assert.ok(href.startsWith('/create/film?'), `R4: href deve apontar /create/film em ${id}`)
  assert.ok(href.includes(`language=${p.lang}`), `R4: href deve levar language=${p.lang}`)
  assert.equal(href.includes('utm_content='), false, `R4: sem explosão utm_content em ${id}`)
}
assert.match(compSrc, /<style\s+dangerouslySetInnerHTML=\{\{\s*__html:\s*PAGE_CSS\s*\}\}\s*\/>/)
assert.doesNotMatch(compSrc, /<style>\{/)
console.log('ok   R4: 6/6 filmes reais, 6/6 rotas, CTAs enxutos /create/film + language e <style> seguro para hidratação')

// R5: selo fora do vídeo (nunca sobre a marca d'água usekineo.com/free) e lido do registro do filme (nunca texto fixo)
function checkBadgeForaDoVideo(source) {
  const vidBlock = source.match(/<div className="lc27-vid">[\s\S]*?<\/div>/)?.[0] ?? ''
  assert.ok(vidBlock.includes('<video '), 'R5: player <video> presente em .lc27-vid')
  assert.doesNotMatch(vidBlock, /lc27-badge|film-engine-badge/, 'R5: .lc27-vid não pode conter selo sobreposto ao vídeo')
  const badgeCss = source.match(/\.lc27-badge\{[^}]+\}/)?.[0] ?? ''
  assert.ok(badgeCss.length > 0, 'R5: regra .lc27-badge presente')
  assert.doesNotMatch(badgeCss, /position:\s*absolute|top:\s*8px|left:\s*8px/i, 'R5: .lc27-badge não pode ficar sobreposto em position:absolute')
  assert.match(source, /\{film\.engineName\s*\?[\s\S]*?data-kineo="film-engine-badge">\{film\.engineName\}<\/span>/, 'R5: selo lê film.engineName do registro do vídeo')
  assert.doesNotMatch(source, /Kling\s*3|Seedance\s*1\.5/i, 'R5: zero nome de motor fixo no componente')
}
checkBadgeForaDoVideo(compSrc)
console.log('ok   R5: selo .lc27-badge fora do vídeo (0 sobreposição na marca d’água) e derivado do registro real do vídeo')

// R6: mutantes
assert.throws(() => assert.doesNotMatch('$9/mo', /\$\s?\d/))
assert.throws(() => assert.doesNotMatch('DACH eingeschlossen', /DACH eingeschlossen|EE\.\s?UU\.|México/))
assert.throws(() => assert.equal(m.loteCompradorFinal6SitemapPaths(oneOn).length, 0))
assert.throws(() => checkBadgeForaDoVideo(compSrc.replace('<video src={film.previewPath} poster={film.posterPath} muted playsInline controls preload="none" />', '<video src={film.previewPath} /><span className="lc27-badge">{film.engineName}</span>')))
console.log('ok   R6: 4/4 mutantes reprovados')
console.log('\nPASS (6 páginas finais do lote de 12 · KINEO-LOTE-COMPRADOR-FINAL6-0712)')
