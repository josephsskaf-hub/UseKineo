#!/usr/bin/env node
import React from 'react'
import { abrir } from './test-support/tela-viva-2312.mjs'
import { importsPricingExtra, dynamicSources } from './test-support/dynamic-offline.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import ts from 'typescript'

const root = process.cwd()
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8')
let checks = 0
const check = (value, label) => { assert.ok(value, label); checks += 1 }
// Values executed inside vm live in another JavaScript realm. Compare their
// serialized data shape so a correct plain object does not fail only because
// its prototype belongs to that realm.
const equal = (actual, expected, label) => {
  assert.equal(JSON.stringify(actual), JSON.stringify(expected), label)
  checks += 1
}

function executeTs(file, mocks) {
  const output = ts.transpileModule(read(file), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText
  const box = { exports: {} }
  vm.runInNewContext(output, {
    module: box,
    exports: box.exports,
    require: (id) => {
      if (Object.hasOwn(mocks, id)) return mocks[id]
      throw new Error(`unmocked import: ${id}`)
    },
    Number,
  }, { filename: file })
  return box.exports
}

const policy = executeTs('lib/growth/pricingJourneyProof.ts', {
  '@/lib/freeTierOffer': { TRIAL_FREE_FILM_SECONDS: 15 },
  '@/lib/engineLabel': {
    engineLabelFor: (value) => ({ cinematic_ai: 'Seedance 1.5', fast: 'Kineo 1' })[value] ?? null,
  },
})

equal(policy.PRICING_JOURNEY_PROOF_VERSION, 'pricing_journey_proof_v1', 'version is stable')
equal(policy.PRICING_JOURNEY_EMAIL_FILM_VERSION, 'pricing_journey_email_film_v1', 'email film version is stable')
equal(policy.pricingJourneyEmailFilmCampaign('trial_offer_d5'), 'trial_offer_d5', 'D5 return is eligible for personal film')
equal(policy.pricingJourneyEmailFilmCampaign('trial_offer_d10'), 'trial_offer_d10', 'D10 return is eligible for personal film')
equal(policy.pricingJourneyEmailFilmCampaign('trial_offer_d5_library'), null, 'library navigation does not impersonate checkout email')
equal(policy.pricingJourneyEmailFilmCampaign('TRIAL_OFFER_D5'), null, 'campaign matching fails closed')
equal(policy.pricingJourneyEmailFilmCampaign(null), null, 'missing campaign stays generic')

const base = {
  completedCount: 0,
  hasActivePlan: false,
  historyReliable: true,
  recentVideos: [],
  reverseTrial: true,
  savedCheckoutAvailable: false,
  signedIn: true,
}

equal(policy.decidePricingJourneyProof({ ...base, signedIn: false }), { state: 'hidden', reason: 'anonymous' }, 'anonymous stays unchanged')
equal(policy.decidePricingJourneyProof({ ...base, hasActivePlan: true }), { state: 'hidden', reason: 'subscriber' }, 'subscriber is never sold a duplicate plan')
equal(policy.decidePricingJourneyProof({ ...base, savedCheckoutAvailable: true }), { state: 'hidden', reason: 'saved_checkout' }, 'saved checkout keeps priority')
equal(policy.decidePricingJourneyProof({ ...base, historyReliable: false }), { state: 'hidden', reason: 'history_unavailable' }, 'unreliable history fails closed')
equal(policy.decidePricingJourneyProof({ ...base, completedCount: null }), { state: 'hidden', reason: 'history_unavailable' }, 'missing count fails closed')
equal(policy.decidePricingJourneyProof({ ...base, completedCount: -1 }), { state: 'hidden', reason: 'history_unavailable' }, 'negative count fails closed')

const trialBefore = policy.decidePricingJourneyProof(base)
equal(trialBefore.state, 'before_first_delivery', 'zero-delivery reverse trial gets proof-first state')
equal(trialBefore.engineLabel, null, 'before creation no production engine is known')
equal(trialBefore.duration, 15, 'proof duration matches the current entry point')
equal(trialBefore.creationHref, '/create/film?duration=15&intent_campaign=pricing_journey_proof_v1', 'open Film without forcing a provider')
const legacyBefore = policy.decidePricingJourneyProof({ ...base, reverseTrial: false })
equal(legacyBefore.creationHref,trialBefore.creationHref,'legacy billing cannot force a different editor')
equal(policy.decidePricingJourneyProof({ ...base, recentVideos: [{ status:'completed' }] }).state,'hidden','inconsistent zero count does not show first-film sample')

equal(
  policy.decidePricingJourneyProof({ ...base, completedCount: 1, recentVideos: [] }),
  { state: 'hidden', reason: 'history_inconsistent' },
  'count/list mismatch cannot manufacture proof',
)

const afterOne = policy.decidePricingJourneyProof({
  ...base,
  completedCount: 1,
  recentVideos: [{ id: 'private-id', status: 'completed', duration: 35, quality_mode: 'cinematic_ai' }],
})
equal(afterOne.state, 'after_delivery', 'one delivered video gets owned-proof state')
equal(afterOne.completedCountBucket, '1', 'one video uses one bucket')
equal(afterOne.engineLabel, 'Seedance 1.5', 'owned proof uses canonical engine label')
equal(afterOne.duration, 35, 'owned proof uses delivered duration')
check(!JSON.stringify(afterOne).includes('private-id'), 'decision never returns the private video id')

const afterFour = policy.decidePricingJourneyProof({
  ...base,
  completedCount: 4,
  recentVideos: [{ id: 'x', status: 'completed', duration: 60, quality_mode: 'fast' }],
})
equal(afterFour.completedCountBucket, '2_4', 'middle bucket is bounded')
const afterMany = policy.decidePricingJourneyProof({
  ...base,
  completedCount: 10,
  recentVideos: [{ id: 'x', status: 'completed', duration: null, quality_mode: 'unknown' }],
})
equal(afterMany.completedCountBucket, '5_plus', 'large libraries use a coarse bucket')
equal(afterMany.engineLabel, null, 'unknown engine is not invented')

const component = read('components/growth/PricingJourneyProof.tsx')
for (const endpoint of ['/api/videos', '/api/me/plan', '/api/stripe/checkout/resume?surface=pricing']) {
  check(component.includes(endpoint), `component reads ${endpoint}`)
}
for (const event of [
  'pricing_journey_proof_viewed',
  'pricing_journey_proof_creation_clicked',
  'pricing_journey_proof_subscribe_now_clicked',
  'pricing_journey_proof_plans_clicked',
  'pricing_journey_proof_review_clicked',
  'pricing_journey_email_film_loaded',
]) {
  check(component.includes(event), `component measures ${event}`)
}
check(!component.includes('video_id:'), 'telemetry contains no video id')
check(!component.includes('title:'), 'telemetry contains no customer title')
const sample = read('components/growth/FirstFilmSample.tsx')
check(component.includes('<FirstFilmSample') && component.includes('resume.available !== false') && component.includes('!resumeResponse.ok'), 'only verified non-resume accounts see samples')
check(!sample.includes('fetch(') && !sample.includes('/api/') && sample.includes('No credits used'), 'catalog only, no generation')
check(sample.includes('href="#plans"') && sample.includes('onClick={onPlans}'), 'high-intent buyer remains unblocked')
check(sample.includes('onPlaying=') && sample.includes('onEnded=') && sample.includes('onError='), 'playback results measured separately')
check(component.includes('selectCheckoutResumeFilm(recentVideos)'), 'email proof reuses the hardened owner-film selector')
check(component.includes('data-pricing-email-film-proof={PRICING_JOURNEY_EMAIL_FILM_VERSION}'), 'email return renders a versioned playable film')
check(component.includes('controls'), 'personal film playback stays under the owner control')
check(!component.includes('film_title:'), 'email proof telemetry never emits customer title')
check(!component.includes('film_url:'), 'email proof telemetry never emits customer URL')

const pricing = read('app/pricing/PricingClient.tsx')
check(importsPricingExtra(pricing, 'PricingJourneyProof', '@/components/growth/PricingJourneyProof'), 'live pricing imports the bridge')
// Compare the rendered order instead of matching a literal LF. On Windows the
// checkout may contain CRLF; line-ending style is not a product invariant.
check(
  pricing.includes('<PricingSavedCheckout film={deliveredFilm} />') &&
  pricing.indexOf('<PricingSavedCheckout film={deliveredFilm} />') < pricing.indexOf('<PricingJourneyProof signedIn={signedIn} intentCampaign={pricingIntentCampaign} preserveDraft={hasEditorDraft} />'),
  'saved checkout remains before the new bridge',
)
check(pricing.includes('setPricingIntentCampaign(intentCampaign)'), 'live pricing passes only its sanitized intent campaign')
check(pricing.includes("setHasEditorDraft(params.has('draft') || params.get('from') === 'cartoon')") && component.includes('preserveDraft ? null : decision.creationHref'), 'avoid a competing Film link during a Cartoon return')
check(sample.includes("trackClosedEvent('pricing_catalog_sample', { version, stage }, '/pricing')"), 'sample telemetry omits query strings and visitor content')

// A ordem das declarações não garante a ordem da página. Confira também as
// duas montagens e o que a ponte realmente oferece após as leituras.
const order = text => text.match(/\{(?:compraGuardada|provaDaJornada)\}/g)
const expectedOrder = ['{compraGuardada}', '{provaDaJornada}', '{compraGuardada}', '{provaDaJornada}']
equal(order(pricing), expectedOrder, 'saved checkout precedes proof on both layouts')
assert.notDeepEqual(order(pricing.replace('{provaDaJornada}', '')), expectedOrder)

async function proof({ signedIn = true, subscribed = false, saved = false, delivered = false, preserveDraft = false } = {}) {
  const fontes = dynamicSources({}, ['components/growth/PricingJourneyProof.tsx'])
  const tab = abrir({ caminho: '/pricing', fontes })
  const responses = {
    '/api/videos': { completedCount: Number(delivered), historyReliable: true, videos: delivered ? [{ status: 'completed', duration: 35, quality_mode: 'cinematic_ai' }] : [] },
    '/api/me/plan': { plan: subscribed ? 'basic' : 'free' },
    '/api/stripe/checkout/resume?surface=pricing': { available: saved },
  }
  globalThis.fetch = async input => {
    const url = String(input)
    return Object.hasOwn(responses, url) ? Response.json(responses[url]) : new Response(null, { status: 404 })
  }
  const { PricingJourneyProof } = tab.m('components/pricing/ExtrasDosPlanos')
  await tab.montar(React.createElement(PricingJourneyProof, { signedIn, preserveDraft, intentCampaign: null }))
  const links = tab.achar((p, tag) => tag === 'a').map(a => a.props.href)
  const views = tab.log.events.filter(event => event[0] === 'pricing_journey_proof_viewed')
  assert.equal(views.length, links.length ? 1 : 0)
  await tab.desmontar()
  return links
}
equal(await proof(), ['#plans', trialBefore.creationHref], 'free account gets a sample and editor')
equal(await proof({ preserveDraft: true }), ['#plans'], 'cartoon handoff keeps its draft')
equal(await proof({ delivered: true }), ['#plans', '/library'], 'finished film links back to Library')
for (const state of [{ signedIn: false }, { subscribed: true }, { saved: true }]) equal(await proof(state), [], 'no competing CTA')

const previewPath = 'docs/previews/PRICING-JOURNEY-PROOF-2026-08-30.html'
check(fs.existsSync(path.join(root, previewPath)), 'visual comparison exists')
const preview = read(previewPath)
for (const marker of ['BEFORE · DESKTOP', 'AFTER · DESKTOP', 'BEFORE · MOBILE', 'AFTER · MOBILE']) {
  check(preview.includes(marker), `preview contains ${marker}`)
}
check(!/https?:\/\//i.test(preview), 'preview has no external dependency')

const emailPreviewPath = 'docs/previews/PRICING-EMAIL-FILM-PROOF-2026-09-04.html'
check(fs.existsSync(path.join(root, emailPreviewPath)), 'email film visual comparison exists')
const emailPreview = read(emailPreviewPath)
for (const marker of ['BEFORE · DESKTOP', 'AFTER · DESKTOP', 'BEFORE · MOBILE', 'AFTER · MOBILE']) {
  check(emailPreview.includes(marker), `email film preview contains ${marker}`)
}
check(emailPreview.includes('THE FILM FROM YOUR EMAIL'), 'preview shows the scoped email-return state')
check(!/https?:\/\//i.test(emailPreview), 'email film preview has no external dependency')

console.log(`PASS — ${checks}/${checks} pricing journey-proof checks`)
