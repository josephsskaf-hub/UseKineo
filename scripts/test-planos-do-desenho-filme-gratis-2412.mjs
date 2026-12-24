// The Cartoon plans panel offers the free film only to accounts that still have it, and the idea travels to Film.
import assert from 'node:assert/strict'
import { offlineModules, source } from './gpt24h-offline-support.mjs'

let passed = 0
const check = (name, run) => { run(); passed++; console.log('ok   ' + name) }
const load = offlineModules()
const { cartoonFreeFilmHref } = load('lib/kidsCartoon/cartoonFreeFilm.ts')
const { cartoonPlanCopy } = load('lib/kidsCartoon/cartoonPlanCopy.ts')
const { filmParamsSupported } = load('lib/create/entry.ts')
const { filmEntry } = load('lib/create/publicEditor.ts')
const dialog = source('components/kidsCartoon/CartoonPlanDialog.tsx').replace(/\r\n/g, '\n')
const template = source('components/kidsCartoon/KidsCartoonTemplate.tsx').replace(/\r\n/g, '\n')
const read = href => new URL(href, 'https://example.test')

const ideas = ['A shy turtle opens a stand & meets 100% of the forest?', 'Uma raposa #1 + o balão = amigos', 'שועל קטן', 'x'.repeat(300)]
check('the whole idea arrives, with every sign it had', () => {
  for (const idea of ideas) {
    const url = read(cartoonFreeFilmHref('  ' + idea + '\n'))
    assert.equal(url.pathname, '/create/film')
    const query = Object.fromEntries(url.searchParams)
    assert.ok(filmParamsSupported(query, { arrival: true }), 'Film would bounce this link to the old Studio')
    const entry = filmEntry(query, false, true)
    assert.equal(entry.text, idea)
    assert.equal(entry.look, 'animated3d')
  }
})
check('no fixed length: Film itself picks the free length after the server proves the free film', () => {
  const entry = filmEntry(Object.fromEntries(read(cartoonFreeFilmHref('Fox')).searchParams), false, true)
  assert.equal(entry.duration, undefined)
  assert.equal(entry.resumed, false)
})
check('an empty idea opens Film without an empty prompt', () => {
  assert.equal(cartoonFreeFilmHref('   '), '/create/film?look=animated3d')
})
check('the panel shows it only when the server confirmed the free film', () => {
  assert.ok(template.includes('freeFilm={filmeGratis ? { href: freeFilmHref, withIdea: !!freeFilmIdea } : null}'))
  assert.ok(dialog.includes('{freeFilm && ('))
})
check('plans stay first: the pay button comes before the free film, and only paying calls checkout', () => {
  const pay = dialog.indexOf('data-cartoon-checkout={tier'), free = dialog.indexOf('data-cartoon-free-film')
  assert.ok(pay > 0 && free > pay)
  assert.equal(dialog.split('checkout.launch(').length, 2)
  const link = dialog.slice(dialog.indexOf('<Link href={freeFilm.href}'), dialog.indexOf('</Link>'))
  assert.ok(!/pay\(|launch|prepare\(/.test(link))
  assert.ok(link.includes("trackEvent('kids_cartoon_free_film_clicked', { surface: 'plans', duration, with_idea: freeFilm.withIdea, ...offerSignals() })"), 'the event says whether there was an idea, never the idea')
})
check('the free film line outside the panel carries the idea too', () => {
  for (const file of ['components/fluxoA/CartoonNoFluxo.tsx', 'components/create/CaixaNovaDoCartoon.tsx', 'components/kidsCartoon/KidsCartoonTemplate.tsx']) {
    const line = source(file).split('\n').find(row => row.includes("kids_cartoon_free_film_clicked"))
    assert.ok(/href=\{(k\.)?freeFilmHref\}/.test(line) && !line.includes('"/studio"'), file)
  }
})
check('a reviewed cartoon script, with its character name, never travels', () => {
  const line = template.split('\n').find(row => row.includes('const freeFilmIdea ='))
  assert.ok(line.includes('idea.trim()') && !line.includes('script'))
})
check('every panel language has both labels', () => {
  const english = cartoonPlanCopy('en')
  for (const lang of ['es', 'de', 'fr', 'it', 'ru', 'he', 'nl', 'pl', 'pt']) for (const key of ['freeWithIdea', 'freeFilm']) {
    assert.ok(cartoonPlanCopy(lang)[key]); assert.notEqual(cartoonPlanCopy(lang)[key], english[key])
  }
})
check('counter-proof: the old link loses the idea', () => {
  assert.equal(filmEntry(Object.fromEntries(read('/studio').searchParams), false, true).text, '')
})
console.log(passed + ' passed')
