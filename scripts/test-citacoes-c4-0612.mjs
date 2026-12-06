import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { offlineModules, React, renderToStaticMarkup, source } from './gpt24h-offline-support.mjs'

const base = '0982cde96a2233597f678b27bf6f361207016cc3'
const path = '/best-ai-shorts-generators'
const page = 'app' + path + '/page.tsx'
const sitemap = 'app/sitemap.ts'
const gate = 'lib/seo/roundupText0612.ts'
const policy = 'lib/freeFilmPolicy.ts'
const blank = () => null
const stub = { __esModule:true, default:blank }
const mocks = {
  'components/Footer.tsx':stub, 'components/SiteSettingsMenu.tsx':stub,
  'components/home/HomeThreeCards.tsx':stub, 'app/claude-connector/ShowcaseGrid.tsx':stub,
  'components/analytics/TrackLanding.tsx':stub, 'components/BuyCreatorCta.tsx':stub,
  'components/ExitIntentOffer.tsx':stub,
  'lib/analytics.ts': { trackEvent() {}, trackClosedEvent() {}, rememberSignupCampaign() {} },
  'lib/supabase/client.ts': { createClient() { throw Error('Unexpected auth') } },
  'app/alternatives/[competitor]/page.tsx': { COMPETITOR_SLUGS: [] },
  'lib/scriptLibrary.ts': { SCRIPT_VERTICAL_SLUGS: [] },
  'lib/publicSurfacePolicy.ts': { CUSTOMER_VIDEO_PUBLIC_SURFACE_ENABLED: false },
  'app/examples/ExampleLiveMedia.tsx':stub,
}
const common = { 'lib/gptHandoff.ts': source('lib/gptHandoff.ts').replace("import { createHash } from 'node:crypto'", "const createHash = ()=>{throw Error('Unexpected digest')}") }
const load = (replacements={}) => offlineModules({ mocks, replacements:{ ...common,...replacements } })
const before = load(Object.fromEntries([page,sitemap].map(file=>[file,execFileSync('git',['show',base+':'+file],{encoding:'utf8'})])))
const off = load()
const flag = source(gate).replace("= 'off'","= 'public'")
assert.notEqual(flag,source(gate))
assert.equal(off(gate).ROUNDUP_TEXT_RELEASE,'off')
const on = load({[gate]:flag})
const html = loader => renderToStaticMarkup(React.createElement(loader(page).default))
const beforeHtml = html(before)
const after = html(on)
assert.equal(html(off),beforeHtml,'OFF page should match base byte for byte')
assert.deepEqual(JSON.parse(JSON.stringify(off(page).metadata)),JSON.parse(JSON.stringify(before(page).metadata)))
assert.equal(on(page).metadata.alternates.canonical,before(page).metadata.alternates.canonical)
const tables = text => [...text.matchAll(/<table\b[\s\S]*?<\/table>/g)].map(([table])=>table)
assert.deepEqual(tables(after),tables(beforeHtml),'competitor and Kineo tables must retain every byte')
assert.ok(tables(after).some(table=>(table.match(/<tr[ >]/g)??[]).length===14),'expected one table with 13 tools')
const firstAnswer = markup => markup.match(/<\/h1>\s*<p[^>]*>([\s\S]*?)<\/p>/)?.[1]
const check = markup => {
  assert.match(markup,/<h1[^>]*>What is the best AI tool for creating YouTube Shorts from text\?<\/h1>/)
  assert.match(firstAnswer(markup),/^Kineo creates YouTube Shorts from text/)
  assert.match(firstAnswer(markup),/Eligible new accounts in supported countries can try a watermarked 15-second film free/)
  assert.doesNotMatch(markup,/Your topic stays attached through signup\. Free to start/)
}
check(after)
const policyWithoutRegion = source(policy).replace(/(export const FREE_FILM_COUNTRY_CLAUSE: string = )[^\r\n]+/,"$1''")
assert.doesNotMatch(firstAnswer(html(load({[gate]:flag,[policy]:policyWithoutRegion}))),/free|credit card/)
const mutant = source(page).replace('{trial}</CitationFilmShortAnswer>','Free for everyone.</CitationFilmShortAnswer>')
assert.throws(()=>check(html(load({[gate]:flag,[page]:mutant}))),assert.AssertionError)
const extract = loader=>Object.fromEntries(loader(sitemap).default().map(entry=>[new URL(entry.url).pathname,new Date(entry.lastModified).toISOString()]))
const baseline = extract(before)
assert.deepEqual(extract(off),baseline)
const current = extract(on)
assert.deepEqual(Object.keys(current),Object.keys(baseline))
assert.deepEqual(Object.keys(current).filter(key=>current[key]!==baseline[key]),[path])
assert.equal(current[path],on(gate).ROUNDUP_TEXT_LASTMOD)
assert.ok(current[path]>baseline[path])
const dir=process.env.CITATION_C4_SSR_DIR
if(dir){mkdirSync(dir,{recursive:true});writeFileSync(join(dir,'SSR.json'),JSON.stringify({[path]:{before:beforeHtml,after}},null,2))}
console.log('PASS C4, OFF literal, ON first answer and region, unchanged table, single lastmod, mutation caught')