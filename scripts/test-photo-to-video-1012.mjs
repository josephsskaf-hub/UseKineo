// KINEO-PHOTO-TO-VIDEO-1012 — guardião offline da página pública /ai-photo-to-video + fluxo /animate + sitemap + llms.txt.
// Roda sem rede, sem banco, sem chave e sem gasto. Inclui 8 mutantes reais (todos precisam morrer).

import { loader } from './test-support/recreate-loader-2912.mjs'
import React from 'react'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const require = createRequire(import.meta.url)
const ts = require('typescript')

function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8')
}

function loadTsModule(rel, overrides = {}) {
  const cache = new Map()
  function resolveTs(spec, fromFile) {
    let target
    if (spec.startsWith('@/')) {
      target = path.join(ROOT, spec.slice(2))
    } else if (spec.startsWith('.')) {
      target = path.resolve(path.dirname(fromFile), spec)
    } else {
      return require(spec)
    }
    const candidates = [target, `${target}.ts`, `${target}.tsx`, path.join(target, 'index.ts')]
    const hit = candidates.find((c) => fs.existsSync(c) && fs.statSync(c).isFile())
    if (!hit) throw new Error(`Cannot resolve ${spec} from ${fromFile}`)
    return loadAbs(hit)
  }

  function loadAbs(absPath) {
    const relKey = path.relative(ROOT, absPath).replace(/\\/g, '/')
    if (cache.has(relKey)) return cache.get(relKey).exports
    const source = relKey in overrides ? overrides[relKey] : fs.readFileSync(absPath, 'utf8')
    const { outputText } = ts.transpileModule(source, {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        esModuleInterop: true,
      },
      fileName: absPath,
    })
    const mod = { exports: {} }
    cache.set(relKey, mod)
    const fn = new vm.Script(
      `(function (exports, require, module, __filename, __dirname) {\n${outputText}\n})`,
      { filename: absPath },
    ).runInThisContext()
    fn(mod.exports, (spec) => resolveTs(spec, absPath), mod, absPath, path.dirname(absPath))
    return mod.exports
  }

  return loadAbs(path.join(ROOT, rel))
}

const EXPECTED_FIRST_SENTENCE =
  'Kineo turns a photo into a short video: upload a picture, pick a motion, get a 5-second clip.'

function verifyAll(overrides = {}) {
  const get = (rel) => (rel in overrides ? overrides[rel] : read(rel))

  const modPath = 'lib/seo/photoToVideo1012.ts'
  const pagePath = 'app/ai-photo-to-video/page.tsx'
  const ctaPath = 'app/ai-photo-to-video/PhotoToVideoHeroCta.tsx'
  const animatePath = 'app/(dashboard)/animate/AnimateClient.tsx'
  const sitemapPath = 'app/sitemap.ts'
  const llmsPath = 'app/llms.txt/route.ts'

  const mod = loadTsModule(modPath, overrides)
  const animateCostMod = loadTsModule('lib/animate/cost.ts', overrides)
  const pricingMod = loadTsModule('lib/checkoutPricing.ts', overrides)
  const { TIER_CREDITS } = loadTsModule('lib/credits/vitrine2701.ts', overrides) // KINEO-CREDITO-POR-SEGUNDO-2612 — o plano de quem chega no dia em que o teste roda
  const clipEffectsMod = loadTsModule('lib/clips/clipEffects.ts', overrides)
  const clipCatalogMod = loadTsModule('lib/clips/clipCatalog.ts', overrides)

  const modSrc = get(modPath)
  const pageSrc = get(pagePath)
  const ctaSrc = get(ctaPath)
  const animateSrc = get(animatePath)
  const sitemapSrc = get(sitemapPath)
  const llmsSrc = get(llmsPath)

  // 1. Flag nascendo LIGADA + gate de reversão
  assert.equal(mod.PHOTO_TO_VIDEO_PAGE_LIVE, true, 'PHOTO_TO_VIDEO_PAGE_LIVE must be true by default')
  assert.equal(mod.PHOTO_TO_VIDEO_PATH, '/ai-photo-to-video')
  assert.equal(mod.PHOTO_TO_VIDEO_REVIEWED_ISO, '2026-12-10')
  assert.ok(pageSrc.includes('if (!PHOTO_TO_VIDEO_PAGE_LIVE) notFound()'), 'page must gate behind PHOTO_TO_VIDEO_PAGE_LIVE')

  // 2. Primeira frase exata
  assert.equal(mod.PHOTO_TO_VIDEO_FIRST_SENTENCE, EXPECTED_FIRST_SENTENCE, 'First sentence must match required buyer answer')
  assert.ok(pageSrc.includes('PHOTO_TO_VIDEO_FIRST_SENTENCE'), 'page must render PHOTO_TO_VIDEO_FIRST_SENTENCE')

  // 3. 3 passos + tabela comparativa + créditos/preços derivados do código (ZERO preço literal)
  assert.equal(mod.PHOTO_TO_VIDEO_STEPS.length, 3, 'Must have exactly 3 steps')
  const summary = mod.photoToVideoPlanSummary()
  assert.equal(summary.animateCost, animateCostMod.ANIMATE_COST)
  assert.equal(summary.starterCredits, TIER_CREDITS.starter)
  assert.equal(summary.creatorCredits, TIER_CREDITS.basic)
  assert.equal(summary.studioCredits, TIER_CREDITS.pro)
  assert.equal(
    summary.starterPrice,
    pricingMod.formatCheckoutMoney('usd', pricingMod.getTierPrice('starter', 'usd')),
  )
  assert.equal(
    summary.creatorPrice,
    pricingMod.formatCheckoutMoney('usd', pricingMod.getTierPrice('basic', 'usd')),
  )
  assert.equal(
    summary.studioPrice,
    pricingMod.formatCheckoutMoney('usd', pricingMod.getTierPrice('pro', 'usd')),
  )

  const rows = mod.photoToVideoComparisonRows()
  assert.ok(rows.length >= 3, 'Comparison table must have at least 3 rows')
  assert.ok(rows.some((r) => r.cost.includes(`${animateCostMod.ANIMATE_COST} credits`) && r.engine === 'Kling 2.5 Turbo Pro'))
  assert.ok(rows.some((r) => r.cost.includes(summary.starterPrice) && r.cost.includes(summary.creatorPrice) && r.cost.includes(summary.studioPrice)))
  assert.ok(pageSrc.includes('What it does') && pageSrc.includes('Cost') && pageSrc.includes('Real engine'))

  // Zero literal dollar prices ($9, $19, $39, etc.) in any of the 3 new files
  for (const [label, src] of [
    [modPath, modSrc],
    [pagePath, pageSrc],
    [ctaPath, ctaSrc],
  ]) {
    assert.equal(/\$\d/.test(src), false, `Literal price found in ${label}`)
  }

  // 4. Nunca prometer MiniMax H3 (ignora a tag HTML <h3> e seletor CSS h3)
  for (const [label, src] of [
    [modPath, modSrc],
    [pagePath, pageSrc],
    [ctaPath, ctaSrc],
  ]) {
    assert.equal(/\b(minimax|hailuo|h3\s*turbo|h3\s*max)\b/i.test(src) || /\bH3\b/.test(src), false, `Forbidden H3/MiniMax mention in ${label}`)
  }

  // 5. "Free" NUNCA prometido para clipe de foto
  const renderedTexts = [
    mod.PHOTO_TO_VIDEO_FIRST_SENTENCE,
    ...mod.PHOTO_TO_VIDEO_STEPS.flatMap((s) => [s.t, s.d]),
    ...rows.flatMap((r) => [r.whatItDoes, r.cost, r.engine]),
    ...mod.photoToVideoFaq().flatMap((f) => [f.q, f.a]),
    mod.photoToVideoLlmsLine('https://www.usekineo.com'),
    ctaSrc,
  ]
  for (const txt of renderedTexts) {
    const matches = txt.match(/.{0,32}\bfree\b.{0,32}/gi) ?? []
    for (const snippet of matches) {
      const negated = /\b(no|not|without|does not include)\b[^.]{0,32}\bfree\b/i.test(snippet)
      assert.ok(negated, `Unnegated "free" promise found in photo-to-video copy: "${snippet}"`)
    }
  }

  // 6. 2 ou 3 exemplos reais já no repositório (arquivos MP4 + WebP existem no disco) + selo real de motor
  const examples = mod.photoToVideoExamples()
  assert.ok(examples.length >= 2 && examples.length <= 3, `Expected 2-3 examples, got ${examples.length}`)
  for (const ex of examples) {
    const fx = clipEffectsMod.clipEffectByKey(ex.key)
    assert.ok(fx, `Unknown clip effect key: ${ex.key}`)
    assert.equal(ex.engineLabel, clipCatalogMod.clipShowcaseLabel(fx.engine), `Engine seal mismatch for ${ex.key}`)
    const videoAbs = path.join(ROOT, 'public', ex.video.replace(/^\/+/, ''))
    const posterAbs = path.join(ROOT, 'public', ex.poster.replace(/^\/+/, ''))
    assert.ok(fs.existsSync(videoAbs) && fs.statSync(videoAbs).size > 0, `Missing preview video on disk: ${ex.video}`)
    assert.ok(fs.existsSync(posterAbs) && fs.statSync(posterAbs).size > 0, `Missing preview poster on disk: ${ex.poster}`)
  }

  // 7. FAQ 4-6 perguntas + data visível + molde PaginaClara (claro e escuro)
  const faq = mod.photoToVideoFaq()
  assert.ok(faq.length >= 4 && faq.length <= 6, `Expected 4-6 FAQ items, got ${faq.length}`)
  assert.ok(pageSrc.includes('PAGINA_CLARA_CLASSE') && pageSrc.includes('<PaginaClaraTopo') && pageSrc.includes('<Footer />'))
  assert.ok(pageSrc.includes('<time dateTime={dataDoPreco(PHOTO_TO_VIDEO_REVIEWED_ISO)}>'))

  // 8. CTA leva ao /animate (logado direto; deslogado via /signup?redirect=...) com bring_to_life e restore_old_photo
  const signedInBring = mod.photoToVideoEntryHref(true, 'bring_to_life')
  const signedOutBring = mod.photoToVideoEntryHref(false, 'bring_to_life')
  const signedInRestore = mod.photoToVideoEntryHref(true, 'restore_old_photo')
  const signedOutRestore = mod.photoToVideoEntryHref(false, 'restore_old_photo')
  assert.ok(signedInBring.startsWith('/animate?') && signedInBring.includes('effect=bring_to_life'))
  assert.ok(signedOutBring.startsWith('/signup?redirect=') && decodeURIComponent(signedOutBring).includes('/animate?') && decodeURIComponent(signedOutBring).includes('effect=bring_to_life'))
  assert.ok(signedInRestore.startsWith('/animate?') && signedInRestore.includes('effect=restore_old_photo'))
  assert.ok(signedOutRestore.startsWith('/signup?redirect=') && decodeURIComponent(signedOutRestore).includes('effect=restore_old_photo'))

  assert.ok(animateSrc.includes('bring_to_life') && animateSrc.includes('restore_old_photo'), 'AnimateClient must wire bring_to_life and restore_old_photo')
  assert.ok(animateSrc.includes('clipEffectByKey') && animateSrc.includes('resolveEffectPresetFromHref'), 'AnimateClient must read prompts from clipEffects.ts')

  // 9. Sitemap e llms.txt ligados à mesma chave e data
  assert.ok(sitemapSrc.includes('PHOTO_TO_VIDEO_PAGE_LIVE') && sitemapSrc.includes('PHOTO_TO_VIDEO_PATH') && sitemapSrc.includes('PHOTO_TO_VIDEO_REVIEWED_ISO'))
  assert.ok(llmsSrc.includes('photoToVideoLlmsLine(BASE)'))
  const llmsBlock = mod.photoToVideoLlmsLine('https://www.usekineo.com')
  assert.ok(llmsBlock.includes('https://www.usekineo.com/ai-photo-to-video'))
  assert.ok(llmsBlock.includes(EXPECTED_FIRST_SENTENCE))
  assert.ok(llmsBlock.includes(summary.starterPrice))
}

// --- Execução principal (código real tem que passar) ---
// Run the real CTA, signup destination and Animate mount. Never authenticate or submit a job.
const origin = 'https://offline.invalid'
const stub = () => null
const nodes = (x, predicate) => Array.isArray(x) ? x.flatMap(v => nodes(v, predicate)) :
  !x?.props ? [] : [...(predicate(x) ? [x] : []), ...nodes(x.props.children, predicate)]
const signup = read('app/(auth)/signup/page.tsx')
const fn = ts.createSourceFile('signup.tsx', signup, ts.ScriptTarget.Latest, true).statements
  .find(s => ts.isFunctionDeclaration(s) && s.name?.text === 'activationRedirectFromSearch')
const destination = vm.runInNewContext('(' + ts.transpile(fn.getText(), { target: ts.ScriptTarget.ES2022 }).trim() + ')', {
  URLSearchParams, normalizeInternalRedirect: loadTsModule('lib/authRedirect.ts').normalizeInternalRedirect,
})
assert.match(signup, /const nextDestination = activationRedirectFromSearch\(window.location.search\)[\s\S]*window.location.assign\(destinoDaIdeia\(nextDestination\)\)/)
const { destinoDaIdeia } = loadTsModule('lib/growth/ideiaPousaNoStudio.ts')
const clientFile = 'app/(dashboard)/animate/AnimateClient.tsx'
async function journey(effect, signed, changes = {}) {
  let cursor = 0
  const state = [], mount = [], events = []
  const L = loader({
    'next/link': 'a', 'next/navigation': { notFound() { throw Error('not found') } },
    '@/lib/supabase/server': { createClient: () => ({auth:{ getUser: async () => ({data:{user:{id:'fixture'}}}) }}) },
    '@/components/AccountActorContext': {useAccountActor: () => signed ? 'fixture' : null},
    '@/lib/analytics': {trackEvent: (name, data) => events.push({name, data})},
    '@/components/Footer': stub, '@/components/seo/PaginaClara': {PaginaClaraTopo:stub},
    '@/components/InterfaceLanguage': {UiLabel:stub, useUiCopy:()=>s=>s},
    '@/components/billing/BuyCreditsEntry':stub, '@/components/premiere/Premiere':{usePremiereBeacon:stub},
    '@/components/KineoBolt':{KineoBoltText:stub}, '@/lib/videoDownload':{},
    '@/lib/create/useCreditReturn': {useCreditReturn:()=>({})},
    '@/lib/credits/regraNaTela2701':{useRegraDaCompra:stub},
    '@/components/pricing/usePrimeiroMes': { useMetadeDeJaneiro: () => 0 }, // fora de janeiro: o preço de sempre
    react:{...React, useState(value){const i=cursor++; if(!(i in state)) state[i]=value; return [state[i],v=>{state[i]=v}]},
      useEffect(cb){mount.push(cb)},useRef:current=>({current})},
  }, changes)
  const page = L('app/ai-photo-to-video/page').default()
  const hero = nodes(page,x=>x.type === L('app/ai-photo-to-video/PhotoToVideoHeroCta').default)[0]
  const label = effect === 'restore_old_photo' ? 'Restore & animate an old photo' : 'Bring my photo to life'
  const actions = hero.type(hero.props)
  const top = nodes(page,x=>x.props.primaryAction)[0]
  assert.equal(top.props.primaryAction.href,'#'+actions.props.id,'static header leads to both choices')
  const button = nodes(actions, x=>x.type==='a' && String(x.props.children).includes(label))[0]
  const examples = nodes(page,x=>x.props.effect===effect)
  assert.ok(examples.length>0)
  for(const link of examples) assert.equal(link.type(link.props).props.href,button.props.href)
  button.props.onClick()
  assert.equal(events[0].data.signed_in,signed)
  const click = new URL(button.props.href, origin)
  assert.equal(click.pathname, signed ? '/animate' : '/signup')
  const target = signed ? click : new URL(destinoDaIdeia(destination(click.search)), origin)
  assert.equal(target.origin,origin)
  assert.equal(target.pathname,'/animate')
  assert.equal(target.searchParams.get('effect'),effect)
  assert.equal(target.searchParams.get('intent_campaign'),'ai_photo_to_video_1012')
  const el = await L('app/(dashboard)/animate/page').default()
  assert.equal(el.props.isLoggedIn,true)
  const draw = () => {cursor=0;return el.type(el.props)}
  globalThis.window = {location:{href:target.href}}
  try {
    draw()
    // Only run the preset effect. Balance, storage and upload I/O are outside this test.
    mount.find(cb=>cb.toString().includes('resolveEffectPresetFromHref'))()
    const view = draw()
    const expected = L('lib/clips/clipEffects').clipEffectByKey(effect).prompt
    assert.equal(nodes(view,x=>x.type==='textarea')[0].props.value,expected,'preset on arrival')
    const selected = nodes(view,x=>x.type==='button' && x.props.className==='pill on' && /Restore old photo|Bring photo to life/.test(x.props.children?.props?.children))
    assert.equal(selected.length,1)
    assert.match(selected[0].props.children.props.children,effect === 'restore_old_photo' ? /Restore old photo/ : /Bring photo to life/)
    assert.equal(nodes(view,x=>x.type==='select' || x.props.name==='engine').length,0)
  } finally { delete globalThis.window }
}
for (const effect of ['bring_to_life','restore_old_photo']) {
  for (const signed of [false,true]) {
    await journey(effect,signed)
    console.log('PASS',effect,signed?'direct':'signup return','→ selected preset and prompt')
  }
}
await assert.rejects(journey('restore_old_photo',false,{[clientFile]:read(clientFile).replace('setPrompt(preset.prompt)',"setPrompt('wrong')")}),/preset on arrival/)

// The preset supplies only text. Inspect the actual model passed to a local queue spy.
const veed = read('lib/avatar/veed.ts')
const animate = ts.createSourceFile('veed.ts',veed,ts.ScriptTarget.Latest,true).statements
  .filter(s=>s.name?.text==='submitAnimateJob' || s.declarationList?.declarations[0].name.getText()==='ANIMATE_MODEL')
  .map(s=>s.getText().replace(/^export /,'')).join('\n')
const send = vm.runInNewContext(ts.transpile(animate,{target:ts.ScriptTarget.ES2022})+'\nsubmitAnimateJob', {
  process:{env:{FAL_KEY:'fixture'}},submitQueueOnce:async model=>model,
})
const engine = await send({imageUrl:'local',prompt:'sample'})
assert.equal(engine,'fal-ai/kling-video/v2.5-turbo/pro/image-to-video')
assert.equal(loadTsModule('lib/cinematic/newFilmPolicy.ts').retiredVideoModel(engine),false)
assert.match(read('lib/animate/service.ts'),/await submitAnimateJob\(\{/)
console.log('PASS active Kling model, no vendor call')
verifyAll()
console.log('PASS: base checks on /ai-photo-to-video, /animate, sitemap.ts and llms.txt')

// --- Teste de reversão com flag OFF ---
{
  const modOff = loadTsModule('lib/seo/photoToVideo1012.ts', {
    'lib/seo/photoToVideo1012.ts': read('lib/seo/photoToVideo1012.ts').replace(
      'export const PHOTO_TO_VIDEO_PAGE_LIVE = true',
      'export const PHOTO_TO_VIDEO_PAGE_LIVE = false',
    ),
  })
  assert.equal(modOff.PHOTO_TO_VIDEO_PAGE_LIVE, false)
  assert.equal(modOff.photoToVideoLlmsLine('https://www.usekineo.com'), '')
  console.log('PASS: flag OFF hides /llms.txt block cleanly')
}

// --- 8 Mutantes (todos devem falhar em verifyAll) ---
const MUTANTS = [
  {
    name: 'M1: flag OFF by default',
    overrides: {
      'lib/seo/photoToVideo1012.ts': read('lib/seo/photoToVideo1012.ts').replace(
        'export const PHOTO_TO_VIDEO_PAGE_LIVE = true',
        'export const PHOTO_TO_VIDEO_PAGE_LIVE = false',
      ),
    },
  },
  {
    name: 'M2: literal $9 price in page.tsx',
    overrides: {
      'app/ai-photo-to-video/page.tsx': read('app/ai-photo-to-video/page.tsx').replace(
        'Ready to animate your photo?',
        'Ready to animate your photo for $9?',
      ),
    },
  },
  {
    name: 'M3: positive "free" promise in PhotoToVideoHeroCta.tsx',
    overrides: {
      'app/ai-photo-to-video/PhotoToVideoHeroCta.tsx': read('app/ai-photo-to-video/PhotoToVideoHeroCta.tsx').replace(
        'Bring my photo to life →',
        'Bring my photo to life for free →',
      ),
    },
  },
  {
    name: 'M4: forbidden MiniMax H3 mention',
    overrides: {
      'lib/seo/photoToVideo1012.ts': read('lib/seo/photoToVideo1012.ts').replace(
        'Kling 2.5 Turbo Pro',
        'MiniMax H3 Turbo',
      ),
    },
  },
  {
    name: 'M5: altered first sentence',
    overrides: {
      'lib/seo/photoToVideo1012.ts': read('lib/seo/photoToVideo1012.ts').replace(
        EXPECTED_FIRST_SENTENCE,
        'Kineo is an AI video studio for creators.',
      ),
    },
  },
  {
    name: 'M6: signed-out user bypasses /signup?redirect=',
    overrides: {
      'lib/seo/photoToVideo1012.ts': read('lib/seo/photoToVideo1012.ts').replace(
        'return `/signup?redirect=${encodeURIComponent(dest)}`',
        'return dest',
      ),
    },
  },
  {
    name: 'M7: restore_old_photo removed from AnimateClient.tsx',
    overrides: {
      'app/(dashboard)/animate/AnimateClient.tsx': read('app/(dashboard)/animate/AnimateClient.tsx').replaceAll(
        'restore_old_photo',
        'removed_effect',
      ),
    },
  },
  {
    name: 'M8: broken preview video path not on disk',
    overrides: {
      'lib/clips/clipEffects.ts': read('lib/clips/clipEffects.ts').replace(
        '/previews/efeito-bring_to_life.mp4',
        '/previews/nao-existe-1012.mp4',
      ),
    },
  },
]

let killed = 0
for (const m of MUTANTS) {
  let failed = false
  try {
    verifyAll(m.overrides)
  } catch {
    failed = true
  }
  assert.ok(failed, `MUTANT SURVIVED: ${m.name}`)
  killed += 1
  console.log(`KILLED: ${m.name}`)
}

console.log(`ALL CHECKS PASSED (${killed}/${MUTANTS.length} mutants killed)`)
