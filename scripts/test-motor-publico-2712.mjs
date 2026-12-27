import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const read = p => readFileSync(p, 'utf8')
const load = createOfflineLoader()
const { STANDARD_FILM_NAME: model, STANDARD_FILM_ROUTE: route } = load('@/lib/seo/citacoesRotina1711')
const { engineName } = load('@/lib/growth/planFit')
assert.equal(model, 'Gemini Omni Flash 1.2')
assert.equal(route, model + ' first, with Kling 4.0 as backup')
assert.equal(engineName('cinematic_ai'), model)
assert.equal(engineName('cinematic_h3'), 'MiniMax H3')
assert.equal(engineName('cinematic_h3max'), 'MiniMax H3 Max')
const { buildPublicPlanFitLink: build, readPublicPlanFitHandoff: restore } = load('@/lib/growth/publicPlanFitHandoff')
const { STANDARD_DURATIONS } = load('@/lib/standardDurations')
assert.deepEqual(Array.from(STANDARD_DURATIONS), [15,30,35,45,60])
for (const seconds of [...STANDARD_DURATIONS,90]) {
  const data = build({shortsPerWeek:3, quality:'cinematic_h3', seconds})
  const u = new URL(data.href, 'https://example.org')
  u.searchParams.set('seconds', String(seconds))
  const restored = restore(u.searchParams)
  assert.equal(data.seconds, seconds === 90 ? 60 : seconds)
  assert.equal(restored.seconds, data.seconds)
  assert.equal(restored.monthlyVideos, data.monthlyVideos)
  assert.equal(restored.quality,'cinematic_ai')
  u.searchParams.set('seconds','16')
  assert.equal(restore(u.searchParams),null)
}
const calculator = read('app/cheapest-ai-shorts-maker/ShortCostCalculator.tsx')
assert.match(calculator,/PUBLIC_DURATIONS = STANDARD_DURATIONS/)
assert.match(calculator,/PUBLIC_DURATIONS\.map/)
assert.match(calculator,/PUBLIC_DURATIONS\.length/)
const archive = read('app/ai-video-generator/[engine]/page.tsx')
assert.match(archive,/if \(retiredMiniMax\(params\.engine\)\) return <MiniMaxArchive/)
assert.match(archive,/engine: 'seedance', campaign/)
const catalog = read('lib/growth/enginePageCatalog.ts')
for (const slug of ['minimax-h3','minimax-h3-max']) {
  const retired = catalog.split('export const OFFER_RETIRED_ENGINE_SLUGS')[1].split('\n')[0]
  assert.ok(retired.includes("'"+slug+"'"))
  assert.ok(archive.includes("slug === '"+slug+"'"))
  const entry = catalog.split("'"+slug+"': {")[1].split('bestFor:')[0]
  assert.match(entry,/no longer offered for new/)
  assert.ok(entry.includes('STANDARD_FILM_ROUTE'))
}
const index = read('app/seedance-vs-veo-vs-kling/page.tsx')
assert.match(index,/cinematic_h3: 'minimax-h3', cinematic_h3max: 'minimax-h3-max'/)
assert.match(index,/href: retiredSlug \? null/)
assert.match(read('lib/seo/vitrinePaginas1011.ts'),/archival single-scene clips were rendered on MiniMax H3 Turbo/)
const api = JSON.stringify(JSON.parse(read('public/gpt/openapi.json')))
assert.match(api,/MiniMax H3[^"]*Retired for new films/)
assert.ok(api.includes('"h3"'))
const langs=read('lib/seo/enginePageLangs.ts').split('\n').filter(l=>l.trim().startsWith('seedance:'))
assert.ok(langs.length>=13)
assert.ok(langs.every(l=>l.includes('{ engine }') && !l.includes('Seedance 1.5')))
const { INTENT_PAGES, intentPagePath } = load('@/lib/seo/intentPages')
const forbidden = /(?:standard(?: narrated)? film.{0,30}(?:uses|runs on|:|is|via)|(?:Kineo|we) (?:use|run)s?(?: on)?|select|choose|pick|engine for new films:)\s*(?:<[^>]+>\s*)*MiniMax H3(?: Turbo)?(?![^.\n]{0,40}(?:retired|no longer))|MiniMax H3(?: Turbo)?\s*[·•]\s*\d+ credits per 60-second film|MiniMax H3 Turbo, the engine that animates/i
for (const example of ['MiniMax H3 Turbo · 35 credits per 60-second film','Standard film uses MiniMax H3','Choose MiniMax H3 Max']) assert.ok(forbidden.test(example))
assert.doesNotMatch('Made with MiniMax H3 Turbo',forbidden)
for (const p of INTENT_PAGES) assert.doesNotMatch(JSON.stringify(p),forbidden,intentPagePath(p.slug))
assert.ok(INTENT_PAGES.some(p=>p.slug.includes('faceless')))
for(const dir of ['app','components','lib/growth','lib/seo']) {
  for (const f of readdirSync(dir,{recursive:true})) {
    if (!/\.tsx?$/.test(f) || /(^|[/\\])(?:api|admin|\(dashboard\))[/\\]/.test(f)) continue
    const src = read(dir+'/'+f)
    for (const line of src.split('\n')) if (!line.trim().startsWith('//') && line.includes('MiniMax H3')) assert.doesNotMatch(line,forbidden,dir+'/'+f)
  }
}
console.log('Standard, archives, calculators, localized copy, API and '+INTENT_PAGES.length+' intent pages OK')
