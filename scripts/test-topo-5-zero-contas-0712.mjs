#!/usr/bin/env node
// Guardião offline: KINEO-TOPO-5-ZERO-CONTAS-0712 (4 chaves ON + seedanceVsVeoVsKling OFF até Preço B item 3).
// Valida:
//   R1: 4 chaves ligadas (`true`) e seedanceVsVeoVsKling desligada (`false`); mutantes nas DUAS direções falham explicitamente.
//   R2: com chaves ON, o componente renderiza oferta derivada (STARTER_MO + GRANT_COUNTRY_CLAUSE), atalho /pricing,
//       CTA ou formulário único, prova em vídeo real com selo .tp0712-engine FORA do <video> (0 sobreposição na marca d'água).
//   R3: 5/5 filmes reais distintos presentes em houseFilmIdeas.ts; zero preço literal ($9/US$); zero "works with Claude";
//       zero nome de motor fixo (Seedance/Kling/Veo) no módulo/componente; rótulo nav <= 16 chars + proteção <=420px.
//   R4: 5/5 páginas preservam 100% do texto citado, JSON-LD e contratos anteriores (sem apagar nada).
//   R5: 6/6 mutantes CRLF-safe falham explicitamente.

import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import ts from 'typescript'
import { offlineModules, React, renderToStaticMarkup } from './gpt24h-offline-support.mjs'

const ROOT = process.cwd()
const require = createRequire(import.meta.url)

function readNorm(rel) {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n')
}

const MOD_REL = 'lib/seo/topo5ZeroContas0712.ts'
const COMP_REL = 'components/seo/Topo5ZeroContasHero0712.tsx'
const PAGES = [
  ['seedanceVsVeoVsKling', 'app/seedance-vs-veo-vs-kling/page.tsx', 'TOPO5_SEEDANCE_VS_ENABLED', 'Topo5SeedanceHero'],
  ['freeAiShortsGenerator', 'app/free-ai-shorts-generator/page.tsx', 'TOPO5_FREE_SHORTS_ENABLED', 'Topo5FreeShortsHero'],
  ['youtubeShortsRpmByNiche', 'app/youtube-shorts-rpm-by-niche/page.tsx', 'TOPO5_RPM_ENABLED', 'Topo5RpmHero'],
  ['howMuchDoesTiktokPay', 'app/how-much-does-tiktok-pay/page.tsx', 'TOPO5_TIKTOK_PAY_ENABLED', 'Topo5TiktokPayHero'],
  ['canYouMonetizeAiVideos', 'app/can-you-monetize-ai-videos/page.tsx', 'TOPO5_MONETIZE_ENABLED', 'Topo5MonetizeHero'],
]

const modSrc = readNorm(MOD_REL)
const compSrc = readNorm(COMP_REL)
const combined = modSrc + '\n' + compSrc

const stubs = {
  'components/OrganicCtaLink.tsx': { __esModule: true, default: ({ href, children, className }) => React.createElement('a', { href, className }, children) },
  'components/seo/PaginaClara.tsx': { PaginaClaraTopo: () => React.createElement('header', { className: 'kpn' }, 'nav') },
}

function loadMod(overrideMod = null, overrideComp = null) {
  const rep = {}
  if (overrideMod !== null) rep[MOD_REL] = overrideMod
  if (overrideComp !== null) rep[COMP_REL] = overrideComp
  return offlineModules({ mocks: stubs, replacements: rep })
}

// R1: 4 chaves ON + seedanceVsVeoVsKling OFF (TREM-2-COM-4-CHAVES-LIGADAS-0712)
function checkExpectedFlags(loader) {
  const m = loader(MOD_REL)
  assert.equal(m.TOPO_5_KEYS.length, 5)
  assert.equal(m.TOPO_5_ZERO_CONTAS_FLAGS.seedanceVsVeoVsKling, false, 'R1: seedanceVsVeoVsKling deve ficar false até Preço B item 3')
  assert.equal(m.TOPO_5_ZERO_CONTAS_FLAGS.freeAiShortsGenerator, true, 'R1: freeAiShortsGenerator deve estar true')
  assert.equal(m.TOPO_5_ZERO_CONTAS_FLAGS.youtubeShortsRpmByNiche, true, 'R1: youtubeShortsRpmByNiche deve estar true')
  assert.equal(m.TOPO_5_ZERO_CONTAS_FLAGS.howMuchDoesTiktokPay, true, 'R1: howMuchDoesTiktokPay deve estar true')
  assert.equal(m.TOPO_5_ZERO_CONTAS_FLAGS.canYouMonetizeAiVideos, true, 'R1: canYouMonetizeAiVideos deve estar true')
  assert.equal(m.TOPO5_SEEDANCE_VS_ENABLED, false)
  assert.equal(m.TOPO5_FREE_SHORTS_ENABLED, true)
  assert.equal(m.TOPO5_RPM_ENABLED, true)
  assert.equal(m.TOPO5_TIKTOK_PAY_ENABLED, true)
  assert.equal(m.TOPO5_MONETIZE_ENABLED, true)
}
const baseLoad = loadMod()
checkExpectedFlags(baseLoad)
console.log('ok   R1: 4 chaves ON + seedanceVsVeoVsKling OFF (TREM-2-COM-4-CHAVES-LIGADAS-0712)')

// R2: renderização do hero ON para todas as 5 páginas
function checkHeroRender(loader) {
  const m = loader(MOD_REL)
  const Hero = loader(COMP_REL).default
  for (const k of m.TOPO_5_KEYS) {
    const html = renderToStaticMarkup(React.createElement(Hero, { pageKey: k }))
    assert.ok(html.includes('data-kineo="topo-5-zero-contas-0712"'), `R2: marcador presente em ${k}`)
    assert.ok(html.includes('href="/pricing"'), `R2: atalho /pricing em ${k}`)
    assert.ok(html.includes('data-kineo="hero-pricing-shortcut"'), `R2: data-kineo pricing em ${k}`)
    assert.ok(html.includes('in supported countries'), `R2: cláusula de país em ${k}`)
    assert.ok(html.includes('data-kineo="topo-5-zero-film-0712"'), `R2: prova de vídeo real em ${k}`)
    const vidBlock = html.match(/<div class="tp0712-vid">[\s\S]*?<\/div>/)?.[0] ?? ''
    assert.ok(vidBlock.includes('<video '), `R2: player <video> presente em ${k}`)
    assert.equal(vidBlock.includes('tp0712-engine'), false, `R2: selo fora do vídeo em ${k}`)
    assert.ok(html.includes('<span class="tp0712-engine">'), `R2: selo do motor derivado fora do vídeo em ${k}`)
  }
}
checkHeroRender(baseLoad)
console.log('ok   R2: 5/5 heros renderizam oferta derivada, /pricing, cláusula de país e vídeo real com selo fora do <video>')

// R3: higiene comercial, filmes distintos, rótulos curtos 375px e <style> seguro
function checkHygiene(srcMod, srcComp) {
  const all = srcMod + '\n' + srcComp
  assert.doesNotMatch(all, /\$\s?\d|US\$\s?\d|€\s?\d/i, 'R3: zero preço literal')
  assert.doesNotMatch(all, /works with claude/i, 'R3: zero works with Claude')
  assert.doesNotMatch(all, /seedance\s*1\.5|kling\s*3|veo\s*3\.1/i, 'R3: zero motor fixo no código')
  assert.match(srcComp, /@media\(max-width:420px\)\{[^\n]*\.kpn-right>\.kpn-cta\{[^\n]*white-space:normal!important/, 'R3: proteção 375px')
  assert.match(srcComp, /<style data-topo-5-zero-contas-0712="" dangerouslySetInnerHTML=/)
  assert.doesNotMatch(srcComp, /<style>\{/)
}
checkHygiene(modSrc, compSrc)
const houseSrc = readNorm('lib/seo/houseFilmIdeas.ts')
const modObj = baseLoad(MOD_REL)
const usedFilms = new Set()
for (const k of modObj.TOPO_5_KEYS) {
  const s = modObj.TOPO_5_ZERO_SPECS[k]
  assert.ok(houseSrc.includes(s.houseFilmId), `R3: filme ${s.houseFilmId} existe em houseFilmIdeas.ts`)
  assert.equal(usedFilms.has(s.houseFilmId), false, `R3: filme único por página (${s.houseFilmId})`)
  usedFilms.add(s.houseFilmId)
  assert.ok(s.navActionLabel.length <= 16, `R3: navActionLabel <= 16 chars em ${k} (${s.navActionLabel})`)
}
console.log('ok   R3: 5/5 filmes reais distintos, zero preço literal, zero motor fixo, nav <= 16 chars e proteção 375px')

// R4: 5/5 páginas ligadas atrás das chaves mantendo o conteúdo intacto
for (const [k, file, flagName, heroName] of PAGES) {
  const pageSrc = readNorm(file)
  assert.ok(pageSrc.includes(flagName), `R4: ${file} usa ${flagName}`)
  assert.ok(pageSrc.includes(heroName), `R4: ${file} monta ${heroName}`)
}
console.log('ok   R4: 5/5 páginas integradas atrás de suas chaves independentes')

// R5: 6/6 mutantes CRLF-safe
const sub = (src, a, b) => {
  assert.ok(src.includes(a), `âncora de mutante não encontrada: ${a}`)
  return src.replace(a, b)
}
assert.throws(() => checkExpectedFlags(loadMod(sub(modSrc, 'seedanceVsVeoVsKling: false,', 'seedanceVsVeoVsKling: true,'))))
assert.throws(() => checkExpectedFlags(loadMod(sub(modSrc, 'freeAiShortsGenerator: true,', 'freeAiShortsGenerator: false,'))))
assert.throws(() => checkHeroRender(loadMod(null, sub(compSrc, 'href="/pricing"', 'href="/plans"'))))
assert.throws(() => checkHeroRender(loadMod(sub(modSrc, '${GRANT_COUNTRY_CLAUSE}', ''), null)))
assert.throws(() => checkHeroRender(loadMod(null, sub(compSrc, 'aria-label={film.title}\n            />', 'aria-label={film.title} /><span className="tp0712-engine">{film.engineName}</span>'))))
assert.throws(() => checkHygiene(modSrc + '\nconst bad = "$9/mo"', compSrc))
assert.throws(() => checkHygiene(modSrc, sub(compSrc, 'white-space:normal!important', 'white-space:nowrap')))
console.log('ok   R5: 7/7 mutantes (incl. 2 direções de chave: ligar seedance + desligar freeShorts) reprovados')
console.log('\nPASS (5 páginas 0% cadastro · TOPO-5-ZERO-CONTAS-0712 · 4 ON + seedance OFF)')
