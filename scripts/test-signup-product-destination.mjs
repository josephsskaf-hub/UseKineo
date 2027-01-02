#!/usr/bin/env node
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const requireFromRepo = createRequire(join(root, 'package.json'))
const ts = requireFromRepo('typescript')

function source(rel) {
  return readFileSync(join(root, rel), 'utf8')
}

function executeTs(rel, dependencies = {}) {
  const output = ts.transpileModule(source(rel), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    fileName: join(root, rel),
  }).outputText
  const module = { exports: {} }
  new Function('require', 'module', 'exports', output)(
    (id) => {
      if (Object.hasOwn(dependencies, id)) return dependencies[id]
      throw new Error(`${rel} imported unexpected module: ${id}`)
    },
    module,
    module.exports,
  )
  return module.exports
}

let checks = 0
const equal = (actual, expected, message) => { assert.deepEqual(actual, expected, message); checks++ }
const ok = (value, message) => { assert.ok(value, message); checks++ }

const authRedirect = executeTs('lib/authRedirect.ts')
const productIntent = executeTs('lib/growth/productSurfaceIntent.ts')
const engineIntent = executeTs('lib/growth/engineLandingIntent.ts')
const standard = executeTs('lib/seo/citacoesRotina1711.ts', {
  '../cinematic/nomeMotor0201': executeTs('lib/cinematic/nomeMotor0201.ts'),
  '../cinematic/geminiNaEsteiraChave2511': executeTs('lib/cinematic/geminiNaEsteiraChave2511.ts'),
})
const preview = executeTs('lib/growth/signupProductDestinationPreview.ts', {
  '@/lib/seo/citacoesRotina1711': standard,
  '@/lib/authRedirect': authRedirect,
  '@/lib/growth/productSurfaceIntent': productIntent,
  '@/lib/growth/engineLandingIntent': engineIntent,
})

const cases = [
  {
    surface: 'images',
    redirect: '/images?intent_campaign=seo_image_studio',
    heading: 'Your AI Image Studio is next',
    label: 'AI Image Studio',
    phrase: 'choose a model and submit',
  },
  {
    surface: 'audio',
    redirect: '/audio?intent_campaign=seo_voice_studio',
    heading: 'Your AI Voice Studio is next',
    label: 'AI Voice Studio',
    phrase: 'choose a voice and submit',
  },
  {
    surface: 'fast',
    redirect: '/studio?engine=fast&intent_campaign=seo_engine_hub',
    heading: 'Kineo 1 is retired',
    label: 'Studio · Kineo 1 (retired)',
    phrase: 'no longer selectable for new films',
  },
  {
    surface: 'seedance',
    redirect: '/studio?engine=seedance&intent_campaign=seo_video_upscaler',
    heading: 'Gemini Omni Flash 1.2 is selected',
    label: 'Studio · Gemini Omni Flash 1.2',
    phrase: 'Gemini Omni Flash 1.2 selected',
  },
  {
    surface: 'kling',
    redirect: '/studio?engine=kling&intent_campaign=seo_engine_kling_2_5',
    heading: 'Kling 2.5 is retired',
    label: 'Studio · Kling 2.5 (retired)',
    phrase: 'no longer selectable for new films',
  },
  {
    surface: 'veo',
    redirect: '/studio?engine=veo&intent_campaign=seo_engine_veo_3_1',
    heading: 'Veo 3.1 is retired',
    label: 'Studio · Veo 3.1 (retired)',
    phrase: 'no longer selectable for new films',
  },
  {
    surface: 'hollywood',
    redirect: '/studio?engine=hollywood&intent_campaign=seo_engine_kling_3',
    heading: 'Kling 4.0 is selected',
    label: 'Studio · Kling 4.0',
    phrase: 'Kling 4.0 selected',
  },
  {
    surface: 'h3',
    redirect: '/studio?engine=h3&intent_campaign=seo_talking_characters',
    heading: 'MiniMax H3 is retired',
    label: 'Studio · MiniMax H3 (retired)',
    phrase: 'credit cost before you submit',
  },
  {
    surface: 'omni',
    redirect: '/studio?engine=omni&intent_campaign=seo_engine_omni_flash',
    heading: 'Omni Flash is retired',
    label: 'Studio · Omni Flash (retired)',
    phrase: 'no longer selectable for new films',
  },
]

for (const item of cases) {
  const result = preview.buildSignupProductDestinationPreview(item.redirect)
  ok(result, `${item.surface}: recognized`)
  equal(result.surface, item.surface, `${item.surface}: surface preserved`)
  equal(result.heading, item.heading, `${item.surface}: auth heading is specific`)
  equal(result.destinationLabel, item.label, `${item.surface}: destination label is specific`)
  ok(result.description.includes(item.phrase), `${item.surface}: continuation contract is specific`)
  ok(/Nothing|nothing/.test(result.description), `${item.surface}: no automatic generation promise`)
}

const rejected = [
  null,
  '',
  '/pricing',
  '/affiliate',
  '/api/stripe/checkout/resume?plan=starter',
  '/studio',
  '/studio?engine=unknown',
  '/studio?engine=h3&coupon=free',
  '/studio?engine=veo&engine=fast',
  '/images?engine=fast',
  '/audio?next=https://evil.example',
  '//evil.example/images',
  '/\\evil.example/images',
  'https://evil.example/images',
  'javascript:alert(1)',
]

for (const raw of rejected) {
  equal(preview.buildSignupProductDestinationPreview(raw), null, `fail closed: ${String(raw)}`)
}

const signup = source('app/(auth)/signup/page.tsx')
ok(signup.includes("import { buildSignupProductDestinationPreview } from '@/lib/growth/signupProductDestinationPreview'"), 'real signup imports destination proof')
// KINEO-SPACES-VISITANTE-2026-10-08 — reancorado com motivo: a chamada ganhou o 2º argumento { portuguese } (texto do
// destino Spaces em português); o campo validado continua sendo o redirect, e o 2º argumento é só esse, fechado.
ok(/buildSignupProductDestinationPreview\(params\.get\('redirect'\)(?:, \{ portuguese \})?\)/.test(signup), 'real signup derives proof from the validated redirect field')
ok(signup.includes('if (isCheckoutResume) return null'), 'checkout resume suppresses product proof')
ok(signup.indexOf("? 'Create your account to continue'") < signup.indexOf(': savedProductDestination'), 'checkout heading keeps first priority')
const destinationHeading = [...signup.matchAll(/<h1[\s\S]*?<\/h1>/g)].map(match => match[0]).find(heading => heading.includes('savedProductDestination.heading'))
ok(Boolean(destinationHeading) && destinationHeading.indexOf('savedProductDestination') < destinationHeading.indexOf('savedCreation'), 'actual product destination heading has priority over generic creation copy')
ok(signup.includes('aria-labelledby="saved-product-destination-heading"'), 'destination proof has an accessible heading')
ok(signup.includes('{savedProductDestination.destinationLabel}'), 'fixed destination label is rendered')
ok(signup.includes('{savedProductDestination.description}'), 'fixed continuation contract is rendered')
ok(signup.includes('The confirmation link opens {savedProductDestination.destinationLabel}.'), 'email confirmation keeps the destination promise')
ok(signup.indexOf('{savedProductDestination && (') < signup.indexOf('<GoogleSignInButton'), 'proof appears before auth methods')
equal((signup.match(/dangerouslySetInnerHTML/g) ?? []).length, 0, 'signup proof never renders raw HTML')

const helper = source('lib/growth/signupProductDestinationPreview.ts')
ok(!helper.toLowerCase().includes('supabase'), 'preview helper has no Supabase dependency')
ok(!helper.includes('fetch('), 'preview helper has no network call')
ok(!helper.includes('/api/'), 'preview helper has no API call')
ok(helper.includes('normalizeInternalRedirect(raw)'), 'preview reuses the canonical internal redirect validator')
ok(helper.includes('PRODUCT_SURFACE_DESTINATIONS'), 'preview matches the same destination source used by public CTAs')
ok(helper.includes('ENGINE_LANDING_PARAMS'), 'preview recognizes the same engine enum used by engine landing pages')
ok(helper.includes('ENGINE_LANDING_LABELS'), 'preview names engines from the engine landing source')

equal(engineIntent.ENGINE_LANDING_PARAMS, ['fast', 'seedance', 'kling', 'veo', 'hollywood', 'h3', 'h3max', 'omni', 's25'], 'all nine approved engine landing params execute')
const enginePage = source('lib/growth/enginePageCatalog.ts')
for (const engine of engineIntent.ENGINE_LANDING_PARAMS) {
  const campaign = `test_${engine}`
  const signupHref = engineIntent.buildEngineLandingSignupHref({ engine, campaign })
  const signupUrl = new URL(signupHref, 'https://www.usekineo.com')
  const result = preview.buildSignupProductDestinationPreview(signupUrl.searchParams.get('redirect'))
  equal(result?.surface, engine, `${engine}: real engine landing href is recognized at signup`)
  const retired = ['fast', 'kling', 'veo', 'h3', 'h3max', 'omni'].includes(engine)
  const name = engine === 'seedance' ? standard.STANDARD_FILM_NAME : engineIntent.ENGINE_LANDING_LABELS[engine]
  equal(result?.destinationLabel, `Studio · ${name}${retired ? ' (retired)' : ''}`, `${engine}: label survives the full handoff`)
  if (retired) {
    equal(result.heading, `${name} is retired`, `${engine}: no retired engine selected`)
    ok(result.description.includes('no longer selectable for new films') && !result.description.includes('selected'), `${engine}: truthful handoff`)
  }
  if (engine === 'seedance') {
    equal(name, 'Gemini Omni Flash 1.2', 'legacy route resolves to the public Standard engine')
    ok(enginePage.includes("import { STANDARD_FILM_NAME, STANDARD_FILM_ROUTE } from '@/lib/seo/citacoesRotina1711'") &&
      /param: 'seedance'[\s\S]{0,180}name: STANDARD_FILM_NAME,/.test(enginePage), 'seedance: public page and signup use the same canonical name')
    continue
  }
  const pair = new RegExp(`param: '${engine}'[\\s\\S]{0,180}name: '${(engine === 'hollywood' ? 'Kling 3' /* KINEO-MOTORES-SAEM-0511: a página kling-3 descreve o Kling 3; a tela diz o motor do filme */ : engineIntent.ENGINE_LANDING_LABELS[engine]).replace('.', '\\.')}'`)
  ok(pair.test(enginePage), `${engine}: public page name matches the signup proof`)
}

console.log(`signup product destination: ${checks}/${checks} checks passed`)
