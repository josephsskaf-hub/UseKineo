#!/usr/bin/env node
import { renderPage, setCurrentFilter } from './preview-ux-complete.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import ts from 'typescript'

const root = process.cwd()
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8')
let checks = 0
const check = (value, message) => { assert.ok(value, message); checks++ }
const equal = (actual, expected, message) => { assert.equal(actual, expected, message); checks++ }

function executeTs(file, mocks = {}) {
  const compiled = ts.transpileModule(read(file), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
    },
  }).outputText
  const moduleBox = { exports: {} }
  vm.runInNewContext(compiled, {
    module: moduleBox,
    exports: moduleBox.exports,
    require: (id) => {
      if (Object.hasOwn(mocks, id)) return mocks[id]
      throw new Error(`unmocked import ${id}`)
    },
    URL,
    Set,
    Map,
    RegExp,
  }, { filename: file })
  return moduleBox.exports
}

const acquisition = executeTs('lib/acquisitionSource.ts')
const bridge = executeTs('lib/growth/homeReferralBridge.ts', {
  '@/lib/acquisitionSource': acquisition,
})
const resolve = bridge.homeReferralBridgeSource

equal(bridge.homeReferralCreationIntent('taaft'), 'fast', 'TAAFT first film uses the Kineo 1 rail')
equal(bridge.homeReferralCreationIntent('chatgpt'), 'trial_best', 'ChatGPT keeps its existing guarded trial rail')
equal(bridge.homeReferralCreationIntent(null), 'trial_best', 'ordinary and unknown traffic cannot receive the TAAFT override')

equal(resolve({ utm_source: 'chatgpt' }), 'chatgpt', 'canonical ChatGPT UTM activates bridge')
equal(resolve({ utm_source: 'chatgpt.com' }), 'chatgpt', 'ChatGPT hostname alias activates bridge')
equal(resolve({ utm_source: 'https://chatgpt.com/share/example' }), 'chatgpt', 'full ChatGPT URL activates bridge')
equal(resolve({ utm_source: ['ChatGPT', 'google'] }), 'chatgpt', 'first array value is authoritative')
equal(resolve({ utm_source: 'taaft' }), 'taaft', 'canonical TAAFT UTM activates bridge')
equal(resolve({ utm_source: 'theresanaiforthat.com' }), 'taaft', 'TAAFT hostname alias activates bridge')
equal(resolve({ utm_source: 'https://www.theresanaiforthat.com/ai/kineo/' }), 'taaft', 'full TAAFT URL activates bridge')
equal(resolve({ ref: 'taaft' }), 'taaft', 'legacy TAAFT ref activates bridge')
equal(resolve({ utm_source: 'chatgpt', ref: 'taaft' }), 'chatgpt', 'explicit UTM wins over legacy ref')
equal(resolve(undefined, 'https://chatgpt.com/c/abc123'), 'chatgpt', 'ordinary ChatGPT referrer activates bridge without UTM')
equal(resolve({}, 'https://www.theresanaiforthat.com/ai/kineo/'), 'taaft', 'ordinary TAAFT referrer activates bridge without UTM')
equal(resolve({ utm_source: 'google' }, 'https://chatgpt.com/c/abc123'), null, 'explicit non-target UTM remains authoritative over referrer')
equal(resolve({}, 'https://www.usekineo.com/pricing'), null, 'self-referrer never activates bridge')
equal(resolve({}, 'not a url'), null, 'malformed referrer fails closed')

for (const params of [
  undefined,
  {},
  { utm_source: 'google' },
  { utm_source: 'homepage' },
  { utm_source: 'www.usekineo.com' },
  { ref: 'producthunt' },
]) {
  equal(resolve(params), null, `non-target acquisition fails closed: ${JSON.stringify(params)}`)
}

equal(Object.keys(bridge.HOME_REFERRAL_BRIDGE_COPY).join(','), 'chatgpt,taaft', 'copy exists only for measured target channels')
for (const source of ['chatgpt', 'taaft']) {
  const copy = bridge.HOME_REFERRAL_BRIDGE_COPY[source]
  check(copy.eyebrow.length > 10, `${source} has explicit arrival context`)
  check(copy.headline.toLowerCase().includes('test'), `${source} promises a test, not a render`) 
  check(`${copy.headline} ${copy.body}`.toLowerCase().includes('script'), `${source} explains the pre-signup script value`)
  check(!/free video|finished video|render/i.test(copy.headline), `${source} does not promise free rendering`)
}

const page = read('app/page.tsx')
const landing = read('app/KineoLanding.tsx')
const form = read('app/HomeTopicForm.tsx')

check(page.includes("import { headers } from 'next/headers'"), 'server page can read the ordinary HTTP referrer')
check(page.includes("headers().get('referer')"), 'server page reads only the request referrer header')
check(/homeReferralBridgeSource\(\s*searchParams,/.test(page), 'server page resolves the bridge from query and referrer')
check(page.includes('initialAcquisitionSource={initialAcquisitionSource}'), 'server page passes canonical source to landing')
check(page.indexOf('homeReferralBridgeSource(') < page.indexOf('await supabase.auth.getUser()'), 'source resolution requires no Supabase result')

equal((landing.match(/<HomeTopicForm/g) ?? []).length, 1, 'landing has one pre-signup value form')
check(landing.includes('referralBridge ? ('), 'bridge is absent for direct and non-target traffic')
check(landing.includes('const referralBridge = !isSignedIn && initialAcquisitionSource'), 'signed-in visitors never receive pre-signup bridge copy')
check(landing.includes('data-acquisition-source={initialAcquisitionSource}'), 'bridge labels its acquisition source')
check(landing.includes('acquisitionSource={initialAcquisitionSource}'), 'form receives source for measurement')
// REANCORADO 23/12 (dono 12:43): a ponte mora em `boasVindas`; vale onde ela é usada, no site novo (depois do que se cria) e no antigo (depois do hero).
const welcome = landing.slice(landing.indexOf('const boasVindas ='), landing.indexOf('const resumoKineo ='))
check(welcome.includes('{referralBridge ? (') && landing.indexOf('{!homeZero && boasVindas}') > landing.indexOf('</header>') && /<HomeTwoFormatShowcase[^>]*\s+planos=\{homeZero \? <>[^\n]*\{boasVindas\}\{planosZero\}<\/>/.test(landing), 'bridge follows the founder-approved hero samples')
// REANCORADO 30/09 — fundador: "tira essa parte" (a grade "Video" com os tiles de motor saiu da home; os motores seguem no mega-menu e no /studio).
check(!landing.includes('{engineWall.length >= 4 && ('), 'engine grid section removed from the home (founder 30/09)')

for (const channel of [null, 'chatgpt', 'taaft']) {
  const html = renderPage('app/KineoLanding.tsx', false, {}, {initialUser: null, initialAcquisitionSource: channel})
  const nav = html.match(/<nav aria-label="Main">[\s\S]*?<\/nav>/)?.[0] ?? ''
  for (const surface of ['nav', 'nav-mobile']) {
    const target = '/create/film?utm_source=' + surface + '&amp;intent_campaign=studio_simple'
    equal(nav.split('href="' + target + '"').length - 1, 1, 'one public Film CTA for ' + surface + ' and ' + channel)
  }
}
check(!landing.includes('utm_source=final_cta'), 'the retired closing CTA does not return')
check(!landing.includes('utm_source=engine_bento'), 'full toolkit CTA removed from the home (KINEO-HOME-LIMPA-1410)')
function closedReferralTargets(change) {
  setCurrentFilter((text,file) => file === 'lib/create/publicEditorRelease.ts' ? text.replace('PUBLIC_CREATE_EDITORS = true','PUBLIC_CREATE_EDITORS = false') : file === 'app/KineoLanding.tsx' ? change(text) : text)
  try {
    const html = renderPage('app/KineoLanding.tsx', false, {}, { initialUser:null, initialAcquisitionSource:'chatgpt' })
    return (html.match(/<nav aria-label="Main">[\s\S]*?<\/nav>/)?.[0].match(/href="#try-kineo"/g) ?? []).length
  } finally { setCurrentFilter(text=>text) }
}
equal(closedReferralTargets(text=>text),2,'closed editor retains both value-first referral links')
equal(closedReferralTargets(text=>text.replace("target === legacy && referralBridge ? '#try-kineo' : target", 'target')),0,'mutant removes the two referral bridges')

check(landing.includes('<HomeFeaturedFilms />'), 'founder-approved September 24 film showcase opens the home')
// REANCORADO 30/09 — fundador: "tira essa parte" (a grade "Video" com os tiles de motor, e os vídeos do meio dela, saiu da home).
check(!landing.includes('tileVidLast('), 'engine tile grid (and its middle-row videos) removed from the home by the founder')

check(form.includes("const trackingPlacement = acquisitionSource ? 'home_referral_bridge' : 'home_hero'"), 'channel bridge has a distinct event placement')
// Reancorado 29/09 (KINEO-ENTRADA-SEEDANCE15, E2b): a política recebe o interruptor da entrada (K6 revogada quando ligado).
check(form.includes('homeReferralCreationIntent(acquisitionSource, SEEDANCE_15S_PUBLIC)'), 'form chooses creation intent from the canonical referral source')
check(form.includes('name="create_intent" value={creationIntent}'), 'native and JS handoffs share the selected intent')
check(form.includes("'home_referral_bridge_script_result'"), 'script result has a distinct bridge placement')
equal((form.match(/acquisition_source: acquisitionSource/g) ?? []).length, 10, 'every existing form event carries acquisition channel')
check(form.includes("fetch('/api/demo-script'"), 'bridge reuses the existing no-render demo route')
check(!form.includes('supabase'), 'form performs no direct Supabase operation')
check(!read('lib/growth/homeReferralBridge.ts').includes('supabase'), 'referral resolver performs no Supabase operation')
check(!read('lib/growth/homeReferralBridge.ts').includes('/api/'), 'referral resolver performs no API operation')

const preview = 'docs/previews/HOME-REFERRAL-BRIDGE-2026-08-28.html'
check(fs.existsSync(path.join(root, preview)), 'self-contained visual comparison exists')
const previewHtml = read(preview)
for (const marker of ['BEFORE', 'AFTER', 'DESKTOP', 'MOBILE', 'CHATGPT', 'TAAFT']) {
  check(previewHtml.includes(marker), `visual preview labels ${marker.toLowerCase()}`)
}
check(!/https?:\/\//i.test(previewHtml), 'visual preview has no external dependency')

console.log(`PASS — ${checks}/${checks} referral home bridge checks`)
