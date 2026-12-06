import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { offlineModules, React, renderToStaticMarkup, source } from './gpt24h-offline-support.mjs'

const base = '1335829cce70bf0554cf566f56415f0cae97f337'
const path = '/free-ai-shorts-generator'
const page = 'app' + path + '/page.tsx'
const gate = 'lib/seo/shortsTop0612.ts'
const sitemap = 'app/sitemap.ts'
const policy = 'lib/freeFilmPolicy.ts'
const stub = { __esModule: true, default: () => null }
const mocks = {
  'components/Footer.tsx':stub, 'components/SiteSettingsMenu.tsx':stub,
  'components/home/HomeThreeCards.tsx':stub, 'app/claude-connector/ShowcaseGrid.tsx':stub,
  'components/analytics/TrackLanding.tsx':stub, 'components/BuyCreatorCta.tsx':stub,
  'components/ExitIntentOffer.tsx':stub, 'components/PaidSeedanceBridge.tsx':stub,
  'lib/analytics.ts': { trackEvent() {}, trackClosedEvent() {}, rememberSignupCampaign() {} },
  'lib/supabase/client.ts': { createClient() { throw Error('Unexpected auth') } },
  'app/alternatives/[competitor]/page.tsx': { COMPETITOR_SLUGS: [] },
  'lib/scriptLibrary.ts': { SCRIPT_VERTICAL_SLUGS: [] },
  'lib/publicSurfacePolicy.ts': { CUSTOMER_VIDEO_PUBLIC_SURFACE_ENABLED: false },
  'app/examples/ExampleLiveMedia.tsx':stub,
}
const handoff = source('lib/gptHandoff.ts').replace("import { createHash } from 'node:crypto'", "const createHash = ()=>{throw Error('Unexpected digest')}")
function load(replacements = {}, country = null, reverseTrial = true) {
  const pageSource = replacements[page] ?? source(page)
  const headerImport = "import { headers } from 'next/headers'"
  assert.ok(pageSource.includes(headerImport))
  return offlineModules({ mocks, globals: { process: { env: { NODE_ENV: "production", KINEO_REVERSE_TRIAL_ENABLED: String(reverseTrial) } } }, replacements: {
    'lib/gptHandoff.ts': handoff, ...replacements,
    [page]: pageSource.replace(headerImport, 'const headers = () => ({ get: () => ' + JSON.stringify(country) + ' })'),
  } })
}
const historical = Object.fromEntries([page,sitemap].map(file => [file,execFileSync('git',['show',base+':'+file],{encoding:'utf8'})]))
const flag = source(gate).replace("= 'off'","= 'public'")
assert.notEqual(flag,source(gate))
const render = (loader, props = {}) => renderToStaticMarkup(React.createElement(loader(page).default, props))
const baseline = load(historical)
const before = render(baseline)
const off = load()
const on = load({ [gate]: flag })
const after = render(on)
const metadata = loader => JSON.parse(JSON.stringify(loader(page).metadata))
assert.equal(off(gate).SHORTS_TOP_RELEASE,'off')
assert.equal(render(off),before)
assert.deepEqual(metadata(off),metadata(baseline))
assert.deepEqual(metadata(on).alternates,metadata(baseline).alternates)
assert.equal(metadata(on).openGraph.url,metadata(baseline).openGraph.url)
assert.match(metadata(on).title,/Narrated AI Shorts Generator/)
assert.match(metadata(on).description,/15-second film in supported countries/)

const blocks = (html, tag) => [...html.matchAll(new RegExp('<' + tag + '\\b[\\s\\S]*?<\\/' + tag + '>', 'g'))].map(([match]) => match)
const forms = html => blocks(html,'form')
assert.equal(forms(before).length,1)
function formContracts(html) {
  return forms(html).map(form => [...form.matchAll(/<(?:form|input|textarea|button)[^>]*>/g)].map(([tag]) => tag))
}
assert.deepEqual(formContracts(after),formContracts(before))
assert.match(forms(after)[0],/Continue to Studio/)
assert.doesNotMatch(forms(after)[0],/Create my free Short|becomes your free/)
assert.deepEqual(blocks(after,'script'),blocks(before,'script'))
const affiliate = { searchParams: { utm_source:'affiliate', utm_medium:'partner', utm_campaign:on('lib/affiliateDestinations.ts').AFFILIATE_DESTINATIONS.find(x=>x.key==='video').campaign } }
for (const country of ['US','IN',null]) {
  const legacy = render(load(historical,country),affiliate)
  assert.equal(render(load({},country),affiliate),legacy)
  assert.equal(forms(legacy).length,1)
  const active = render(load({[gate]:flag},country),affiliate)
  assert.deepEqual(formContracts(active),formContracts(legacy))
  if (country === null) assert.doesNotMatch(active,/Your first 15-second film is free/)
}

function check(html) {
  assert.match(html,/<h1[^>]*>Create a Narrated Faceless AI Short<\/h1>/)
  const intro = html.match(/<\/h1>\s*<p[^>]*>([\s\S]*?)<\/p>/)?.[1]
  assert.match(intro,/Type one idea and Kineo generates a ready-to-post vertical Short/)
  assert.match(intro,/Eligible new accounts in supported countries can try a free 15-second narrated AI short film with a watermark/)
  assert.match(intro,/No credit card is required for that trial/)
  assert.doesNotMatch(intro,/Seedance when eligible/)
  const engine = on('lib/freeFilmEngine.ts').FREE_FILM_ENGINE_NAME
  assert.ok(intro.includes(engine),'canonical trial engine in first answer')
  const table = blocks(html,'table')[0]
  assert.ok(table?.includes(engine),'canonical engine in the displayed table')
  for (const phrase of ['15 seconds, vertical 9:16', 'Included on the trial film', 'Not required for the trial']) assert.ok(table.includes(phrase))
  assert.match(html,/<time dateTime="2026-12-06">December 6, 2026<\/time>/)
  assert.equal(blocks(html,'ol')[0].match(/<li[ >]/g)?.length,3)
  assert.doesNotMatch(html,/"@type":"HowTo"/)
}
check(after)
for (const [from,to] of [
  ['Eligible new accounts${FREE_FILM_COUNTRY_CLAUSE}', 'All accounts'],
  ['<td style={trialTableCell}>{FREE_FILM_ENGINE_NAME}</td>', '<td style={trialTableCell}>Seedance 1.5</td>'],
]) {
  const changed = source(page).replace(from, to)
  assert.notEqual(changed,source(page))
  assert.throws(() => check(render(load({[gate]:flag,[page]:changed}))), assert.AssertionError)
}
const noClause = source(policy).replace(/(export const FREE_FILM_COUNTRY_CLAUSE: string = )[^\r\n]+/,"$1''")
assert.doesNotMatch(render(load({[gate]:flag,[policy]:noClause})),/data-shorts-trial-facts|Eligible new accounts can try/)
assert.doesNotMatch(render(load({[gate]:flag},null,false)),/data-shorts-trial-facts|Eligible new accounts in supported countries can try/)
const entries = loader => Object.fromEntries(loader(sitemap).default().map(entry => [new URL(entry.url).pathname,new Date(entry.lastModified).toISOString()]))
const beforeSitemap=entries(baseline)
assert.deepEqual(entries(off),beforeSitemap)
const afterSitemap=entries(on)
assert.deepEqual(Object.keys(afterSitemap),Object.keys(beforeSitemap))
assert.deepEqual(Object.keys(afterSitemap).filter(path=>afterSitemap[path]!==beforeSitemap[path]),[path])
assert.equal(afterSitemap[path],on(gate).SHORTS_TOP_LASTMOD)
assert.ok(afterSitemap[path]>beforeSitemap[path])
const dir=process.env.CITATION_C5_SSR_DIR
if(dir) {
  mkdirSync(dir,{recursive:true})
  writeFileSync(join(dir,'SSR.json'),JSON.stringify({[path]:{before,after}},null,2))
}
console.log('PASS C5: OFF byte-for-byte, ON first answer and trial table, three steps, affiliate and form preserved, one lastmod, two mutants caught')
