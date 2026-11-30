import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { renderPage } from './preview-ux-complete.mjs'

const require = createRequire(import.meta.url)
const { aba, React } = require('../docs/studio-na-moldura-1011/runtime.cjs')
const base = '465c7521a65428aeaa21386e09239173dfac2d30'
const ref = 'https://chatgpt.com/'
const idea = 'Às 7h, uma raposa abriu  duas lanternas.\nO mapa dizia: volte amanhã.'
const field = p => p.id === 'cx-ideia'
const generate = p => p['data-testid'] === 'studio-simple-generate'
const shelf = new Map()
let actor
global.localStorage = {
  getItem: key => shelf.get(key) ?? null,
  setItem: (key, value) => shelf.set(key, value),
  removeItem: key => shelf.delete(key),
}
const overrideActor = { 'components/AccountActorContext.ts': 'export const useAccountActor = () => globalThis.fixtureActor()' }
global.fixtureActor = () => actor

function config(url, visitor, country, saved = [], before = false, callbackOwner) {
  actor = visitor ? null : 'account-a'
  const overrides = { ...overrideActor }
  if (before) {
    const file = 'components/studio/StudioSimples.tsx'
    overrides[file] = execFileSync('git', ['show', base + ':' + file], { encoding: 'utf8' })
  }
  const tab = aba(overrides)
  const loc = new URL(url, 'https://local.invalid')
  global.window.location = loc
  global.window.history = { state: {}, replaceState(_state, _title, next) { global.window.location = new URL(next, loc) } }
  for (const item of saved) tab.log.storage.set(...item)
  tab.m('@/lib/analytics').publicEditorSignup = tab.m('lib/analytics').publicEditorSignup
  const entry = tab.m('lib/create/publicEditor').filmEntry(Object.fromEntries(loc.searchParams), visitor, country)
  if (callbackOwner !== undefined) entry.homeDraftCallbackOwner = callbackOwner
  const component = tab.m('components/create/StudioNaMoldura').default
  return { tab, mount() { tab.mount(React.createElement(component, { entry, motor: 'seedance', campanha: 'nav_door', caixaNova: true, ideiaInicial: entry.text })); return tab.one(field, 'first editable field').props.value } }
}

function navigate(href, text, options = {}) {
  actor = options.actor === undefined ? null : options.actor
  const tab = aba(overrideActor)
  document.referrer = ref
  document.querySelector = selector => {
    assert.equal(selector, '[data-acquisition-source="chatgpt"] textarea#home-short-topic')
    return { value: text }
  }
  let next
  window.location = { assign(value) { next = value } }
  const Link = tab.m('components/HomeFilmLink').default
  tab.mount(React.createElement(Link, { href, enableHandoff: !options.disabled }, 'Film'))
  let prevented = false
  tab.one((_, tag) => tag === 'a', 'home nav').props.onClick({
    button: 0, ...options.event, preventDefault() { prevented = true },
  })
  assert.equal(prevented, Boolean(next))
  assert.equal(tab.log.events.length, 0)
  return { next: next ?? href, saved: [...tab.log.storage] }
}

const baseline = config('/create/film?utm_source=nav-mobile', true, true, [], true)
assert.equal(baseline.mount(), '', 'before: visiting Film left the home text behind')
if (process.env.KINEO_HOME_FILM_ARTIFACT) writeFileSync(process.env.KINEO_HOME_FILM_ARTIFACT + '/antes.html', baseline.tab.html())

const home = renderPage('app/KineoLanding.tsx', false, { pathname: '/' }, { initialUser: null, initialAcquisitionSource: 'chatgpt' })
const nav = home.match(/<nav aria-label="Main">[\s\S]*?<\/nav>/)?.[0] ?? ''
const links = [...nav.matchAll(/<a\b[^>]*\bhref="(\/create\/film\?[^\"]+)"[^>]*>/g)].map(([,href]) => href.replaceAll('&amp;', '&'))
assert.equal(links.length, 4, 'two menu and two Get started links render')
for (const href of links) {
  const journey = navigate(href, idea)
  assert.match(journey.next, /#home-film=[\w-]{36}$/)
  const loc = new URL(journey.next, 'https://local.invalid')
  assert.equal(loc.pathname + loc.search, href)
  assert.ok(!decodeURIComponent(journey.next).includes(idea))
  for (const country of [true,false]) {
    const page = config(journey.next, true, country, journey.saved)
    assert.equal(page.mount(), idea)
    assert.equal(page.tab.html().includes('First film free'), country)
    assert.equal(window.location.hash, '')
    assert.equal(page.tab.log.fetches.filter(([, method]) => method === 'POST').length, 0)
    const reload = config(journey.next, true, country, [...page.tab.log.storage])
    assert.equal(reload.mount(), '', 'reload, back or repeated URL cannot replay a consumed handoff')
  }
}
const journey = navigate('/create/film?intent_campaign=nav_door', idea)
const visitor = config(journey.next, true, true, journey.saved)
assert.equal(visitor.mount(), idea)
if (process.env.KINEO_HOME_FILM_ARTIFACT) writeFileSync(process.env.KINEO_HOME_FILM_ARTIFACT + '/depois.html', visitor.tab.html())
visitor.tab.click(generate, 'Continue to signup')
const signup = new URL(visitor.tab.log.pushes.at(-1), 'https://local.invalid')
assert.equal(signup.pathname, '/signup')
assert.equal(signup.searchParams.get('intent_campaign'), 'nav_door')
const accountUrl = signup.searchParams.get('redirect')
assert.ok(!decodeURIComponent(accountUrl).includes(idea))
assert.match(accountUrl, /draft=[\w-]{36}&volta=1/)
const reader = visitor.tab.m('lib/create/publicEditor')
const { homeFilmDraftFromPath } = visitor.tab.m('lib/create/homeFilmSignupReceipt')
const draftId = homeFilmDraftFromPath(accountUrl)
const key = 'kineo:guest-film:' + draftId
const pending = shelf.get(key)
assert.ok(pending, 'registration transfer is shared with a new tab in the same browser')
assert.equal(homeFilmDraftFromPath('/create/cartoon?draft=' + draftId + '&volta=1'), undefined)
assert.equal(homeFilmDraftFromPath('/create/film?volta=1'), undefined)
assert.equal(config(accountUrl, true, true).mount(), '')
assert.equal(config(accountUrl, false, true).mount(), '', 'an unrelated signed session cannot claim an unbound URL')
assert.equal(shelf.get(key),pending)
reader.bindHomeFilmEmailSignup(accountUrl, 'account-a')
const bound = shelf.get(key)
assert.ok(bound && bound !== pending)
const impersonated = config(accountUrl, false, true, [], false, 'account-b')
actor = 'account-b'
assert.equal(impersonated.mount(), '', 'email signup owner takes priority over a different callback owner')
assert.equal(shelf.get(key), bound)
assert.equal(config('/create/film?volta=1', false, true).mount(), '', 'a URL without UUID does not open a draft')
const sameTab = config(accountUrl, false, true, [...visitor.tab.log.storage])
assert.equal(sameTab.mount(), idea)
for (const [label, record, callback] of [['email in fresh tab',bound,undefined],['OAuth in fresh tab',pending,'account-a']]) {
  shelf.set(key, record)
  const newTab = config(accountUrl, false, true, [], false, callback)
  assert.equal(newTab.mount(), idea, label)
  assert.equal(shelf.has(key),false, 'cross-tab copy is consumed')
  const again = config(accountUrl, false, true, [], false, callback)
  assert.equal(again.mount(), '', 'the consumed draft cannot be opened from another fresh tab')
  assert.equal(config(accountUrl, false, true, [...newTab.tab.log.storage]).mount(), idea, 'owner can reload in the tab that claimed')
  const other = config(accountUrl, false, true, [...newTab.tab.log.storage])
  actor = 'account-b'
  assert.equal(other.mount(), '')
}
shelf.set(key,bound)
const suppliedExample = config(accountUrl+'&ideia=Sample%20outline', false, true)
assert.equal(suppliedExample.mount(), 'Sample outline')
assert.equal(shelf.get(key),bound, 'the sample does not consume a private draft')
shelf.delete(key)
assert.equal(config(journey.next, false, true, journey.saved).mount(), '')
const explicit = config(journey.next.replace('?intent_campaign=nav_door', '?ideia=Sample%20outline&duration=35'), true, true, journey.saved)
assert.equal(explicit.mount(), 'Sample outline')
for (const [href, text, options] of [
  ['/create/film', '   ', {}],
  ['/create/film', idea, { actor: 'signed-in' }],
  ['/create/film', idea, { disabled: true }],
  ['/create/film', idea, { event: { ctrlKey: true } }],
  ['/create/film?ideia=Sample', idea, {}],
  ['/create/cartoon', idea, {}],
]) assert.deepEqual(navigate(href, text, options), { next: href, saved: [] })
const recovery = config(journey.next, true, true, journey.saved)
assert.equal(recovery.mount(), idea)
recovery.tab.type(field, '', 'clear')
assert.equal(recovery.tab.one(field, 'cleared').props.value, '')
console.log('PASS: before empty; four home clicks, exact text, free/regional behavior, explicit example, clear/back, signup return and owner separation.')

