import assert from 'node:assert/strict'
import { offlineModules, source } from './gpt24h-offline-support.mjs'

const reviewFile = 'lib/growth/episodeReview1212.ts'
const returnFile = 'lib/create/editorCheckoutReturn1112.ts'
const studioFile = 'app/(dashboard)/studio/StudioClient.tsx'
const libraryFile = 'components/library/LibraryCinema0912.tsx'
const id = '00000000-0000-4000-8000-000000000021'
const otherId = '00000000-0000-4000-8000-000000000022'
const script = 'Mara returns to Mars.\nA light shines under the door.'
const initial = { owner: 'owner-a', parent: id, previousEngine: 'Gemini Omni Flash 1.2', previousSeconds: 15, script, choice: null }
const edited = { ...initial, script: script + '\nShe picks up the key.', choice: { engine: 'hollywood', seconds: 30, scriptMode: 'verbatim' } }

function browser(replacements = {}) {
  const data = new Map()
  const sessionStorage = {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: key => data.delete(key),
  }
  let now = 1000
  const Date = class extends globalThis.Date { static now() { return now } }
  const load = offlineModules({ replacements, globals: { Date, sessionStorage } })
  return { review: load(reviewFile), routing: load(returnFile), advance: ms => { now += ms }, data }
}

const off = browser()
assert.equal(off.review.EPISODE_REVIEW_1212, false, 'public release remains off')
assert.equal(off.review.saveEpisodeReview(initial), false)
off.routing.rememberEditorCheckout('episode', id)
assert.equal(off.routing.editorCheckoutHref(), null, 'off does not register the new return')
off.routing.rememberEditorCheckout('film', id)
assert.equal(off.routing.editorCheckoutHref(), '/create/film?checkout_return=' + id, 'existing return survives off')

const on = source(reviewFile).replace('EPISODE_REVIEW_1212 = false', 'EPISODE_REVIEW_1212 = true')

function exercise(candidate = on) {
  const { review, routing, advance, data } = browser({ [reviewFile]: candidate })
  assert(review.saveEpisodeReview(initial))
  assert(review.saveEpisodeReview(edited))
  assert(review.saveEpisodeReview({ ...initial, parent: otherId, script: 'A different film' }))
  assert.equal(review.readEpisodeReview('owner-b', id), null, 'other account cannot see saved text')
  assert.equal(review.readEpisodeReview('', id), null, 'visitor cannot see saved text')
  const draft = review.readEpisodeReview('owner-a', id)
  assert.equal(draft.script, edited.script, 'latest edit persists')
  assert.equal(draft.choice.engine, 'hollywood', 'selected engine persists')
  assert.equal(draft.choice.seconds, 30, 'selected duration persists')
  assert.equal(draft.choice.scriptMode, 'verbatim', 'script mode persists')
  assert.equal(review.readEpisodeReview('owner-a', otherId).script, 'A different film', 'films stay separate')
  assert.equal(review.saveEpisodeReview({ ...edited, choice: { ...edited.choice, seconds: 90 } }), false)
  routing.rememberEditorCheckout('episode', id)
  const route = new URL(routing.editorCheckoutHref(), 'https://fixture.invalid')
  assert.equal(route.pathname, '/studio')
  assert.equal(route.searchParams.get('episode_review'), id)
  assert.equal(route.searchParams.get('series_parent'), id)
  assert.equal(route.searchParams.get('continuation_source'), 'next_episode_button')
  assert(!route.searchParams.has('prompt'), 'private text stays out of the return URL')
  advance(45 * 60_000)
  assert.equal(routing.editorCheckoutHref(), null)
  advance(75 * 60_000)
  assert.equal(review.readEpisodeReview('owner-a', id), null, 'expired draft is unavailable')
  data.clear()
}

exercise()
for (const [before, after, reason] of [
  ['draft?.owner !== owner', 'false', /other account/],
  ['[15, 30, 35, 60]', '[15, 30, 35, 60, 90]', /true !== false/],
  ['age >= lifetime', 'false', /expired draft/],
]) {
  assert(on.includes(before))
  assert.throws(() => exercise(on.replace(before, after)), reason)
}

const studio = source(studioFile)
const library = source(libraryFile)
const open = library.slice(library.indexOf('function reviewSavedEpisode('), library.indexOf('window.location.assign(episodeReviewHref(parent))'))
assert.match(open, /readEpisodeReview\(actor, parent\)/)
assert.doesNotMatch(open, /abrirProximoEpisodio|fetch\(/, 'opening a saved script never starts the writer')
assert.match(studio, /if \(reviewParent && !reviewConfirmed\) return/)
assert.match(studio, /rememberEditorCheckout\('episode', review.parent\)/)
assert.match(source('app/checkout/success/page.tsx'), /if \(editorReturn\) destination = editorReturn/)
assert.match(source('app/checkout/cancelled/page.tsx'), /<EpisodeReviewReturn \/>/)

console.log('M1: release off, owner/film isolation, exact edit and choice, success/cancel return contract, no writer on open, 3 mutations')
