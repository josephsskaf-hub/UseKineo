// The Cartoon plans panel offers the free film only to accounts that still have it. The idea reaches Film through
// this tab's draft: never through the address.
import assert from 'node:assert/strict'
import { webcrypto } from 'node:crypto'
import { offlineModules, source } from './gpt24h-offline-support.mjs'

let passed = 0
const check = (name, run) => { run(); passed++; console.log('ok   ' + name) }
class Memory { // Object.keys() lists the entries, like a real Storage.
  constructor() { for (const name of ['getItem', 'setItem', 'removeItem']) Object.defineProperty(this, name, { value: Memory[name].bind(this) }) }
  static getItem(key) { return Object.hasOwn(this, key) ? this[key] : null }
  static setItem(key, value) { this[key] = String(value) }
  static removeItem(key) { delete this[key] }
}
const tab = new Memory(), browser = new Memory()
const load = offlineModules({ globals: { crypto: webcrypto, sessionStorage: tab, localStorage: browser } })
const { CARTOON_FREE_FILM_HREF, cartoonFreeFilmDraftHref } = load('lib/kidsCartoon/cartoonFreeFilm.ts')
const { cartoonPlanCopy } = load('lib/kidsCartoon/cartoonPlanCopy.ts')
const { filmParamsSupported } = load('lib/create/entry.ts')
const { filmEntry, restoreFilm } = load('lib/create/publicEditor.ts')
const unix = path => source(path).replace(/\r\n/g, '\n')
const dialog = unix('components/kidsCartoon/CartoonPlanDialog.tsx'), template = unix('components/kidsCartoon/KidsCartoonTemplate.tsx')
const queryOf = href => { const url = new URL(href, 'https://example.test'); assert.equal(url.pathname, '/create/film'); return Object.fromEntries(url.searchParams) }

const ideas = ['A shy turtle opens a stand & meets 100% of the forest?', 'Uma raposa #1 + o balão = amigos', 'שועל קטן', 'x'.repeat(300)]
check('the whole idea arrives in Film, drawn, at the free length', () => {
  for (const idea of ideas) {
    const entry = filmEntry(queryOf(cartoonFreeFilmDraftHref('  ' + idea + '\n', () => tab)), false, true)
    const film = restoreFilm(entry.draftId, true, 'owner')
    assert.equal(film.text, idea)
    assert.deepEqual([film.look, film.duration, film.engine, film.verbatim, film.language], ['animated3d', load('lib/freeTierOffer.ts').TRIAL_FREE_FILM_SECONDS, 'seedance', false, 'auto'])
    assert.equal(restoreFilm(entry.draftId, true, 'owner').text, idea, 'refreshing Film keeps the idea')
  }
})
check('the address has only an opaque id', () => {
  for (const idea of ideas) {
    const query = queryOf(cartoonFreeFilmDraftHref(idea, () => tab))
    assert.deepEqual(Object.keys(query).sort(), ['draft', 'resume'])
    assert.match(query.draft, /^[\da-f-]{36}$/)
  }
})
check('the draft stays in this tab', () => {
  assert.equal(Object.keys(browser).length, 0)
  assert.ok(Object.keys(tab).length >= ideas.length)
})
check('no idea, or blocked storage: Film still opens, with the drawn look', () => {
  const blocked = [() => { throw new Error('SecurityError') }, () => ({ setItem() { throw new Error('QuotaExceededError') }, getItem: () => null, removeItem() {} })]
  for (const href of [cartoonFreeFilmDraftHref('   ', () => tab), ...blocked.map(storage => cartoonFreeFilmDraftHref('Fox', storage))]) assert.equal(href, CARTOON_FREE_FILM_HREF)
  const query = queryOf(CARTOON_FREE_FILM_HREF)
  assert.ok(filmParamsSupported(query, { arrival: true }))
  assert.equal(filmEntry(query, false, true).look, 'animated3d')
})
check('only for an account without a plan, signed in, with the free film confirmed by the server', () => {
  assert.ok(template.includes('const planDialog = actor && planOwner === actor && semPlano && !visitante ? ('))
  assert.ok(template.includes('freeFilm={filmeGratis ? { withIdea: !!freeFilmIdea, open: openFreeFilm } : null}'))
  assert.ok(dialog.includes('{freeFilm && ('))
})
check('plans stay first, and the free film never touches checkout', () => {
  const pay = dialog.indexOf('data-cartoon-checkout={tier'), free = dialog.indexOf('data-cartoon-free-film')
  assert.ok(pay > 0 && free > pay)
  assert.equal(dialog.split('checkout.launch(').length, 2)
  const link = dialog.slice(dialog.indexOf('<a href={CARTOON_FREE_FILM_HREF}'), free + 600).split('</a>')[0]
  assert.ok(!/pay\(|launch|prepare\(/.test(link))
  assert.ok(link.includes("trackEvent('kids_cartoon_free_film_clicked', { surface: 'plans', duration, with_idea: freeFilm.withIdea, ...offerSignals() })"), 'the event says whether there was an idea, never the idea')
})
check('leaving for the free film drops the pending checkout return', () => {
  const body = template.slice(template.indexOf('  function openFreeFilm('), template.indexOf('  const planDialog ='))
  assert.ok(body.indexOf('dismissPlans()') > 0 && body.indexOf('dismissPlans()') < body.indexOf('window.location.assign('))
  assert.ok(body.includes('window.sessionStorage') && !body.includes('localStorage'))
})
check('the link outside the panel does the same', () => {
  for (const file of ['components/fluxoA/CartoonNoFluxo.tsx', 'components/create/CaixaNovaDoCartoon.tsx', 'components/kidsCartoon/KidsCartoonTemplate.tsx']) {
    const line = source(file).split('\n').find(row => row.includes('kids_cartoon_free_film_clicked') && row.includes('href='))
    assert.ok(line.includes('href={CARTOON_FREE_FILM_HREF}') && /openFreeFilm\(event\)/.test(line) && !line.includes('"/studio"'), file)
  }
})
check('a reviewed cartoon script, with its character name, never travels', () => {
  const line = template.split('\n').find(row => row.includes('const freeFilmIdea ='))
  assert.ok(line.includes('idea.trim()') && !line.includes('script'))
})
check('every panel language has both labels, with no length or character promised', () => {
  const english = cartoonPlanCopy('en')
  for (const lang of ['en', 'es', 'de', 'fr', 'it', 'ru', 'he', 'nl', 'pl', 'pt']) for (const key of ['freeWithIdea', 'freeFilm']) {
    const label = cartoonPlanCopy(lang)[key]
    assert.ok(label && !/\d/.test(label), lang)
    if (lang !== 'en') assert.notEqual(label, english[key])
  }
})
check('counter-proof: the old link brought neither idea nor look', () => {
  const entry = filmEntry(Object.fromEntries(new URL('/studio', 'https://example.test').searchParams), false, true)
  assert.deepEqual([entry.text, entry.look, entry.draftId], ['', undefined, undefined])
})
console.log(passed + ' passed')
