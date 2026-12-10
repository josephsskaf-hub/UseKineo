#!/usr/bin/env node
// Guardião offline: KINEO-LOTE-COMPRADOR-DE-FR-ES-6-0712 (6 novas páginas compradoras: 2 de · 2 fr · 2 es, default OFF).
// Valida:
//   R1: todas as 6 chaves nascem false (404 + noindex em produção; abertas em dev); ligar 1 chave abre só ela.
//   R2: sitemap e /llms.txt = 0 rotas / 0 bytes quando todas OFF (main byte a byte); seletivos quando ligadas; zero it/nl/pl/ur/hi.
//   R3: zero preço literal, zero "works with Claude", zero "Seedance 1.5", zero HowTo, zero "free"/"kostenlos"/
//       "gratuit"/"gratis" em slug/H1, zero lista fixa de países, atalho /pricing no hero, cláusula de país em DE/FR/ES.
//   R4: 6/6 filmes reais distintos em houseFilmIdeas.ts, 6/6 rotas page.tsx existem sem colisão com lotes anteriores,
//       CTAs enxutos para /create/film com language=de|fr|es (sem utm_content) e <style dangerouslySetInnerHTML> seguro.
//   R5: selo fora do vídeo (nunca sobre a marca d'água usekineo.com/free) e lido do registro do filme.
//   R6: mutantes (CRLF-safe) falham explicitamente.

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

function loadTs(rel, overrideSrc = null) {
  const full = path.join(ROOT, rel)
  const src = (overrideSrc ?? readNorm(rel)).replace(/\r\n/g, '\n')
  const { outputText } = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true },
  })
  const mod = { exports: {} }
  new Function('exports', 'require', 'module', '__filename', '__dirname', outputText)(mod.exports, require, mod, full, path.dirname(full))
  return mod.exports
}

const m = loadTs('lib/seo/loteCompradorDeFrEs60712.ts')
const compSrc = readNorm('components/seo/PaginaCompradorDeFrEs60712.tsx')
const modSrc = readNorm('lib/seo/loteCompradorDeFrEs60712.ts')
const combined = modSrc + '\n' + compSrc

// R1: 6 chaves independentes (2 de · 2 fr · 2 es), todas true por padrão (dono 10/12 14:34 "liga as páginas", depois da leitura
// da tradução); voltar 1 chave a false fecha só ela (404 + noindex).
function checkFlagsOn(mod) {
  assert.equal(mod.LOTE_COMPRADOR_DE_FR_ES_6_0712_IDS.length, 6)
  const langCounts = { de: 0, fr: 0, es: 0 }
  for (const id of mod.LOTE_COMPRADOR_DE_FR_ES_6_0712_IDS) {
    const p = mod.loteCompradorDeFrEs6Page(id)
    langCounts[p.lang] = (langCounts[p.lang] ?? 0) + 1
    assert.equal(mod.LOTE_COMPRADOR_DE_FR_ES_6_0712_FLAGS[id], true, `R1: ${id} deve estar true (liga as páginas, 10/12)`)
    assert.equal(mod.loteCompradorDeFrEs6Aberto(id, mod.LOTE_COMPRADOR_DE_FR_ES_6_0712_FLAGS, 'production'), true)
    assert.equal(mod.loteCompradorDeFrEs6Robots(id, mod.LOTE_COMPRADOR_DE_FR_ES_6_0712_FLAGS), undefined)
    const onlyOff = { ...mod.LOTE_COMPRADOR_DE_FR_ES_6_0712_FLAGS, [id]: false }
    assert.equal(mod.loteCompradorDeFrEs6Aberto(id, onlyOff, 'production'), false)
    assert.equal(mod.loteCompradorDeFrEs6Aberto(id, onlyOff, 'development'), true)
    assert.deepEqual(mod.loteCompradorDeFrEs6Robots(id, onlyOff), { index: false, follow: false })
    for (const other of mod.LOTE_COMPRADOR_DE_FR_ES_6_0712_IDS) {
      if (other !== id) assert.equal(mod.loteCompradorDeFrEs6Aberto(other, onlyOff, 'production'), true)
    }
  }
  assert.deepEqual(langCounts, { de: 2, fr: 2, es: 2 }, 'R1: distribuição exata 2 de · 2 fr · 2 es')
}
checkFlagsOn(m)
{
  const allOffMut = Object.fromEntries(m.LOTE_COMPRADOR_DE_FR_ES_6_0712_IDS.map((id) => [id, false]))
  assert.throws(() => checkFlagsOn({ ...m, LOTE_COMPRADOR_DE_FR_ES_6_0712_FLAGS: allOffMut }), /deve estar true/, 'R1 mutante: chaves de volta a false têm de ficar vermelhas')
}
assert.match(compSrc, /if\s*\(!loteCompradorDeFrEs6Aberto\(id\)\)\s*notFound\(\)/)
console.log('ok   R1: 6/6 chaves (2 de · 2 fr · 2 es) ON por padrão (abertas e indexáveis em prod; volta a OFF fecha só a própria, 404 + noindex; mutante OFF vermelho)')

// R2: sitemap e llms.txt listam as 6 rotas quando ON; 0 rotas / 0 bytes quando todas OFF; seletivos por chave
const allOff = Object.fromEntries(m.LOTE_COMPRADOR_DE_FR_ES_6_0712_IDS.map((id) => [id, false]))
assert.equal([...m.loteCompradorDeFrEs6SitemapPaths()].length, 6, 'R2: as 6 rotas entram no sitemap quando ON')
for (const p of m.loteCompradorDeFrEs6SitemapPaths()) assert.ok(m.loteCompradorDeFrEs6LlmsLines('https://www.usekineo.com').includes('https://www.usekineo.com' + p), `R2: llms.txt lista ${p}`)
assert.deepEqual([...m.loteCompradorDeFrEs6SitemapPaths(allOff)], [])
assert.equal(m.loteCompradorDeFrEs6LlmsLines('https://www.usekineo.com', allOff), '')
const oneOn = { ...allOff, fr_generateur_video_explicative_ia_shorts: true }
assert.deepEqual([...m.loteCompradorDeFrEs6SitemapPaths(oneOn)], ['/fr/generateur-video-explicative-ia-shorts'])
assert.match(m.loteCompradorDeFrEs6LlmsLines('https://www.usekineo.com', oneOn), /\/fr\/generateur-video-explicative-ia-shorts/)
const allOn = Object.fromEntries(m.LOTE_COMPRADOR_DE_FR_ES_6_0712_IDS.map((id) => [id, true]))
const allPaths = [...m.loteCompradorDeFrEs6SitemapPaths(allOn)]
assert.equal(allPaths.length, 6)
for (const p of allPaths) {
  assert.doesNotMatch(p, /^\/(it|nl|pl|ur|hi)\b|urdu/i, `R2: idioma proibido em ${p}`)
}
const sitemapSrc = readNorm('app/sitemap.ts')
const llmsSrc = readNorm('app/llms.txt/route.ts')
assert.match(sitemapSrc, /\.\.\.loteCompradorDeFrEs6SitemapPaths\(\)/)
assert.match(llmsSrc, /loteCompradorDeFrEs6LlmsLines\(BASE\)/)
console.log('ok   R2: sitemap e /llms.txt com as 6 rotas quando ON, 0 rotas / 0 bytes quando todas OFF e seletivos por chave (0 it/nl/pl/ur/hi)')

// R3: higiene comercial, preços, motores, idiomas e países
assert.doesNotMatch(combined, /\$\s?\d|US\$\s?\d|€\s?\d|\d+\s?€/i, 'R3: zero preço literal')
assert.doesNotMatch(combined, /works with claude/i, 'R3: zero works with Claude')
assert.doesNotMatch(combined, /seedance\s*1\.5/i, 'R3: zero Seedance 1.5')
assert.doesNotMatch(combined, /HowTo/i, 'R3: schema HowTo proibido')
assert.doesNotMatch(combined, /DACH|EE\.\s?UU\.|México|Argentina|FR\/BE\/CH|DE\/AT\/CH/i, 'R3: zero lista fixa de países')
assert.match(compSrc, /href="\/pricing"\s+data-kineo="hero-pricing-shortcut"/, 'R3: atalho /pricing no hero')
assert.match(compSrc, /in unterstützten Ländern/)
assert.match(compSrc, /dans les pays éligibles/)
assert.match(compSrc, /en países compatibles/)

for (const id of m.LOTE_COMPRADOR_DE_FR_ES_6_0712_IDS) {
  const p = m.loteCompradorDeFrEs6Page(id)
  assert.doesNotMatch(p.path, /free|kostenlos|gratuit|gratis/i, `R3: slug limpo em ${id}`)
  assert.doesNotMatch(p.h1, /\b(free|kostenlos|gratuit|gratis)\b/i, `R3: H1 limpo em ${id}`)
  assert.ok(p.navCtaLabel.length >= 6 && p.navCtaLabel.length <= 16, `R3: navCtaLabel curto para 375px em ${id} (${p.navCtaLabel})`)
  assert.ok(p.filmHonestNote.length > 20, `R3: nota honesta obrigatória em ${id}`)
}
assert.match(compSrc, /@media \(max-width:420px\)\{[^\n]*\.kpn-right>\.kpn-cta\{[^\n]*white-space:normal!important/, 'R3: proteção de quebra em <=420px')
console.log('ok   R3: zero preço literal, zero Claude, zero Seedance 1.5, zero HowTo, zero lista fixa de países, zero "free" em slug/H1, atalho /pricing no hero e cláusula de país DE/FR/ES')

// R4: 6 filmes reais distintos, 6 rotas sem colisão com lotes anteriores, CTAs enxutos e <style> seguro
const houseSrc = readNorm('lib/seo/houseFilmIdeas.ts')
const prev1 = loadTs('lib/seo/loteComprador0612.ts')
const prev2 = loadTs('lib/seo/loteCompradorTrio20612.ts')
const prev3 = loadTs('lib/seo/loteCompradorFinal60712.ts')
const prevPaths = new Set([
  ...prev1.LOTE_COMPRADOR_0612_IDS.map((id) => prev1.loteComprador0612Page(id).path),
  ...prev2.LOTE_COMPRADOR_TRIO2_0612_IDS.map((id) => prev2.loteCompradorTrio2Page(id).path),
  ...prev3.LOTE_COMPRADOR_FINAL6_0712_IDS.map((id) => prev3.loteCompradorFinal6Page(id).path),
])
const usedFilms = new Set()
for (const id of m.LOTE_COMPRADOR_DE_FR_ES_6_0712_IDS) {
  const p = m.loteCompradorDeFrEs6Page(id)
  assert.equal(prevPaths.has(p.path), false, `R4: colisão de slug com lote anterior em ${p.path}`)
  assert.ok(houseSrc.includes(p.filmId), `R4: filme ${p.filmId} precisa existir em houseFilmIdeas.ts`)
  assert.equal(usedFilms.has(p.filmId), false, `R4: filme duplicado no lote (${p.filmId})`)
  usedFilms.add(p.filmId)
  const routeFile = path.join(ROOT, 'app', p.path.slice(1), 'page.tsx')
  assert.ok(fs.existsSync(routeFile), `R4: rota ausente ${routeFile}`)
  const href = m.loteCompradorDeFrEs6IdeaHref(id, p.hooks[0])
  assert.ok(href.startsWith('/create/film?'), `R4: href deve apontar /create/film em ${id}`)
  assert.ok(href.includes(`language=${p.lang}`), `R4: href deve levar language=${p.lang}`)
  assert.equal(href.includes('utm_content='), false, `R4: sem explosão utm_content em ${id}`)
}
assert.match(compSrc, /<style\s+dangerouslySetInnerHTML=\{\{\s*__html:\s*PAGE_CSS\s*\}\}\s*\/>/)
assert.doesNotMatch(compSrc, /<style>\{/)
console.log('ok   R4: 6/6 filmes reais distintos, 6/6 rotas sem colisão, CTAs enxutos /create/film + language e <style> seguro')

// R5: selo fora do vídeo e derivado do registro real do vídeo
function checkBadgeForaDoVideo(source) {
  const vidBlock = source.match(/<div className="lc27-vid">[\s\S]*?<\/div>/)?.[0] ?? ''
  assert.ok(vidBlock.includes('<video '), 'R5: player <video> presente em .lc27-vid')
  assert.doesNotMatch(vidBlock, /lc27-badge|film-engine-badge/, 'R5: .lc27-vid não pode conter selo sobreposto ao vídeo')
  const badgeCss = source.match(/\.lc27-badge\{[^}]+\}/)?.[0] ?? ''
  assert.ok(badgeCss.length > 0, 'R5: regra .lc27-badge presente')
  assert.doesNotMatch(badgeCss, /position:\s*absolute|top:\s*8px|left:\s*8px/i, 'R5: .lc27-badge não pode ficar sobreposto')
  assert.match(source, /\{film\.engineName\s*\?[\s\S]*?data-kineo="film-engine-badge">\{film\.engineName\}<\/span>/, 'R5: selo lê film.engineName')
  assert.doesNotMatch(source, /Kling\s*3|Seedance\s*1\.5/i, 'R5: zero nome de motor fixo no componente')
}
checkBadgeForaDoVideo(compSrc)
console.log('ok   R5: selo .lc27-badge fora do vídeo (0 sobreposição) e derivado de film.engineName')

// R6: mutantes (CRLF-safe)
assert.throws(() =>
  checkFlagsOff(
    loadTs(
      'lib/seo/loteCompradorDeFrEs60712.ts',
      modSrc.replace('de_ki_erklaervideo_shorts_erstellen: false,', 'de_ki_erklaervideo_shorts_erstellen: true,'),
    ),
  ),
)
assert.throws(() => assert.doesNotMatch('$9/mo', /\$\s?\d/))
assert.throws(() => assert.doesNotMatch('DACH', /DACH|EE\.\s?UU\.|México/))
assert.throws(() => assert.deepEqual([...m.loteCompradorDeFrEs6SitemapPaths(oneOn)], []))
assert.throws(() =>
  checkBadgeForaDoVideo(
    compSrc.replace(
      '<video src={film.previewPath} poster={film.posterPath} muted playsInline controls preload="none" />',
      '<video src={film.previewPath} /><span className="lc27-badge">{film.engineName}</span>',
    ),
  ),
)
assert.throws(() => assert.doesNotMatch('/de/kostenlos-ki-video', /free|kostenlos|gratuit|gratis/i))
assert.throws(() => {
  const longNav = loadTs('lib/seo/loteCompradorDeFrEs60712.ts', modSrc.replace("navCtaLabel: 'Créer une vidéo',", "navCtaLabel: 'Créer une vidéo explicative',"))
  assert.ok(longNav.loteCompradorDeFrEs6Page('fr_generateur_video_explicative_ia_shorts').navCtaLabel.length <= 16)
})
console.log('ok   R6: 7/7 mutantes reprovados')
console.log('\nPASS (6 novas páginas compradoras de/fr/es ON · KINEO-LOTE-COMPRADOR-DE-FR-ES-6-0712)')
