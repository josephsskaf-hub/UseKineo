#!/usr/bin/env node
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (file) => readFileSync(join(root, file), 'utf8').replace(/\r\n/g, '\n')
const requireFromRepo = createRequire(join(root, 'package.json'))
const ts = requireFromRepo('typescript')
let checks = 0
const ok = (value, label) => { assert.ok(value, label); checks += 1 }
const equal = (actual, expected, label) => { assert.equal(actual, expected, label); checks += 1 }

const source = read('lib/growth/trialDowngradeFirstValue.ts')
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText
const moduleBox = { exports: {} }
new Function('module', 'exports', compiled)(moduleBox, moduleBox.exports)
const policy = moduleBox.exports

equal(policy.TRIAL_DOWNGRADE_FIRST_VALUE_VERSION, 'trial_downgrade_first_value_v1', 'version is closed')
const href = new URL(policy.TRIAL_DOWNGRADE_FIRST_VALUE_HREF, 'https://www.usekineo.com')
equal(href.pathname, '/studio/create', 'primary action reaches the existing creation route')
equal(href.searchParams.get('engine'), 'fast', 'activation uses the existing Fast path')
equal(href.searchParams.get('intent_campaign'), policy.TRIAL_DOWNGRADE_FIRST_VALUE_VERSION, 'destination is attributed')
ok(!href.searchParams.has('prompt'), 'navigation never transports user content')
ok(!href.searchParams.has('autostart'), 'navigation never starts a render')

equal(policy.resolveTrialDowngradeJourney({ historyReliable: true, completedCount: 0 }), 'first_value', 'exact zero reverses the primary action')
equal(policy.resolveTrialDowngradeJourney({ historyReliable: true, completedCount: 1 }), 'delivered', 'one completed film preserves paid-first')
equal(policy.resolveTrialDowngradeJourney({ historyReliable: true, completedCount: 99 }), 'delivered', 'many completed films preserve paid-first')
for (const input of [null, undefined, {}, { historyReliable: false, completedCount: 0 }, { historyReliable: true, completedCount: null }, { historyReliable: true, completedCount: -1 }, { historyReliable: true, completedCount: 0.5 }]) {
  equal(policy.resolveTrialDowngradeJourney(input), 'unknown', 'degraded or malformed history fails to the existing paid-first path')
}

const metadata = policy.trialDowngradeFirstValueClickMetadata()
equal(metadata.journey_state, 'first_value', 'click identifies the pre-value journey')
equal(metadata.primary_action, 'make_first_film', 'click identifies the action')
equal(metadata.destination, 'studio_create', 'click identifies the finite destination')
equal(metadata.engine, 'fast', 'click identifies the finite engine')
for (const forbidden of ['email', 'url', 'prompt', 'script', 'topic', 'user_id', 'session_id', 'price', 'amount', 'credits']) {
  ok(!(forbidden in metadata), `closed click metadata excludes ${forbidden}`)
}

const component = read('components/TrialDowngradeModal.tsx')
ok(component.includes("fetch('/api/videos?view=trial-ready-view'"), 'real modal reads owner-scoped completed history and ready receipt')
ok(component.includes('resolveTrialDowngradeJourney(history)'), 'real caller applies the fail-safe policy')
ok(component.indexOf("fetch('/api/credits'") < component.indexOf("fetch('/api/videos?view=trial-ready-view'"), 'server eligibility is proven before the history request')
ok(component.includes("const needsFirstValue = journeyState === 'first_value'"), 'render branch is explicit')
ok(component.includes('onClick={needsFirstValue ? goToFirstFilm : confirmPrimaryPlan}') &&
  /const confirmPrimaryPlan = \(\) => planStep\.open\(primaryCtaTier,[\s\S]*?downgradePlanStepPrice\(primaryCtaTier, currency, region\), goToCreator\)/.test(component),
  'primary button follows the exact journey state and still sends the purchase through goToCreator')
ok(component.includes('trialDowngradeFirstValueClickMetadata()'), 'first-film click uses closed metadata')
ok(component.indexOf('window.location.assign(TRIAL_DOWNGRADE_FIRST_VALUE_HREF)') > 0 && component.indexOf("trackClosedEvent(\n      'trial_downgrade_first_film_clicked'") < component.indexOf('window.location.assign(TRIAL_DOWNGRADE_FIRST_VALUE_HREF)'), 'click is persisted before navigation')
// Revisão da E2b (29/09): com a entrada nova (SEEDANCE_15S_PUBLIC) o trial VENCIDO não tem filme a receber (a rota do
// cinematic recusa trial_ended; o Kineo 1 some para conta nova) — o "Make your first film" levava a uma recusa. A
// política é executada e o modal é amarrado a ela; o texto do caminho de plano para 0 filmes não diz "You made real films".
equal(policy.trialDowngradeOffersFirstFilm(false), true, 'sem a entrada nova, o primeiro filme continua oferecido (Kineo 1 pela cota)')
equal(policy.trialDowngradeOffersFirstFilm(true), false, 'com a entrada nova, o trial vencido NÃO recebe botão de filme que não sai')
ok(!('TRIAL_DOWNGRADE_FIRST_VALUE_SHORT_HREF' in policy) && !source.includes('engine=seedance&duration=15'), 'nenhum destino Seedance 15 s para trial vencido (a rota recusaria)')
ok(component.includes("const needsFirstValue = journeyState === 'first_value' && trialDowngradeOffersFirstFilm(SEEDANCE_15S_PUBLIC)"), 'o modal só oferece o filme quando a política deixa')
ok(component.includes("const semFilmeSemOferta = journeyState === 'first_value' && !needsFirstValue") && component.includes(') : semFilmeSemOferta ? (') && component.includes('Your first film<br />is one plan away.'), 'conta sem filme e sem oferta: texto honesto, não "You made real films"')
{
  // Mutante em memória: política que sempre oferece → a asserção da entrada nova ficaria VERMELHA.
  const mut = source.replace('return entrada15 !== true', 'return true')
  const box = { exports: {} }
  new Function('module', 'exports', ts.transpileModule(mut, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText)(box, box.exports)
  ok(mut !== source && box.exports.trialDowngradeOffersFirstFilm(true) === true, 'mutante (sempre oferece) é pego: a asserção da entrada nova ficaria vermelha')
}
// REANCORADO em 27/09 (sprint16h V3): o nome do plano vem de TRIAL_CTA_PRIMARY_TIER.
ok(component.includes('`Choose ${primaryName} now`'), 'payment remains available before delivery')
ok(component.includes('Compare all plans →'), 'plan comparison remains available')
ok(component.includes('Keep creating on the free plan'), 'existing free choice remains available')
ok(!component.includes('first film free'), 'new branch does not promise unused quota')

const firstValueIndex = component.lastIndexOf('Make your first film →')
const creatorIndex = component.lastIndexOf('`Choose ${primaryName} now`')
const compareIndex = component.lastIndexOf('Compare all plans →')
equal(firstValueIndex > 0 && firstValueIndex < creatorIndex, true, 'first value precedes payment only in its branch')
equal(creatorIndex < compareIndex, true, 'direct payment still precedes plan comparison')

const preview = read('docs/previews/TRIAL-DOWNGRADE-FIRST-VALUE-V1-2026-09-04.html')
for (const label of ['BEFORE · DESKTOP', 'AFTER · DESKTOP', 'BEFORE · MOBILE', 'AFTER · MOBILE']) {
  ok(preview.includes(label), `visual comparison includes ${label}`)
}
ok(preview.includes('21 external people'), 'preview states the dated person-level baseline')
ok(preview.includes('4 opened checkout; 0 paid'), 'preview states the observed outcome without inventing causality')

console.log(`PASS — ${checks}/${checks} trial downgrade first-value checks`)
