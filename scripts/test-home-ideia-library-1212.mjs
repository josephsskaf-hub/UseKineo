// Real Home form and Film editor, with the existing offline router, actor and storage.
import assert from 'node:assert/strict'
import { aba, React } from '../docs/studio-na-moldura-1011/runtime.cjs'

const origin = 'https://example.invalid'
const homeText = 'The ferry returns twice.\nKeep  both crossings.'
const oldText = 'The first crossing.'
const draft = text => ({
  text, engine: 'seedance', duration: 15, aspect: '9:16', language: 'auto', verbatim: false, dialogue: null,
})

function openFilm({ owner = 'a', previous = oldText, fromHome = true, checkout = false } = {}) {
  const tab = aba({ 'components/AccountActorContext.ts': 'export const useAccountActor = () => ' + JSON.stringify(owner) })
  window.sessionStorage = sessionStorage
  window.location = new URL('/create/film?intent_campaign=home_card', origin)
  const oldUrl = window.location.href
  window.history = { state: {}, replaceState(_state, _title, next) { window.location = new URL(next, origin) } }
  const { leaveFilmForLibrary, takeLibraryFilmDraft } = tab.m('lib/create/libraryFilmDraft')
  assert.ok(leaveFilmForLibrary('a', draft(previous)))
  const receipt = tab.m('lib/create/editorCheckoutReturn1112')
  const id = crypto.randomUUID()
  assert.ok(leaveFilmForLibrary('a', draft('Checkout draft'), id))
  receipt.rememberEditorCheckout('film', id)
  const returnUrl = '/create/film?checkout_return=' + id
  assert.equal(receipt.editorCheckoutHref(), returnUrl)

  if (fromHome) {
    let next
    window.location = { search: '?utm_source=chatgpt.com', assign(href) { next = href } }
    const Home = tab.m('components/home/HomeIdeaBox').default
    tab.mount(React.createElement(Home, { signedIn: true, openingOwner: owner }))
    tab.type(p => p.id === 'edition-idea', homeText, 'Home idea')
    tab.one((_, tag) => tag === 'form', 'Home form').props.onSubmit({ preventDefault() {} })
    assert.ok(next)
    window.location = new URL(next, origin)
    assert.match(window.location.hash, /^#home-film=/)
    assert.equal(window.location.href.split('#')[0], oldUrl, 'same campaign and page')
  } else if (checkout) {
    window.location = new URL(returnUrl, origin)
  }

  const entry = tab.m('lib/create/publicEditor').filmEntry(Object.fromEntries(window.location.searchParams), false, true)
  const Film = tab.m('components/create/StudioNaMoldura').default
  tab.mount(React.createElement(Film, { entry, motor: 'seedance', campanha: 'home_card', caixaNova: true, ideiaInicial: entry.text }))
  const value = tab.one(p => p.id === 'cx-ideia', 'first editable Film field').props.value
  assert.equal(window.location.hash, '')
  assert.equal(tab.log.fetches.some(([, method]) => method === 'POST'), false)
  assert.equal(receipt.editorCheckoutHref(), checkout ? null : returnUrl)
  if (!checkout) {
    assert.equal(takeLibraryFilmDraft('a'), null, 'a superseded draft cannot reappear on reload')
    assert.equal(takeLibraryFilmDraft('a', id)?.text, 'Checkout draft', 'separate checkout stays intact')
  }
  return value
}

assert.equal(openFilm(), homeText, 'new Home idea wins over the earlier Library receipt')
assert.equal(openFilm({ previous: '' }), homeText, 'an empty receipt must not clear a new idea')
assert.equal(openFilm({ owner: 'b' }), homeText, 'account switch')
assert.equal(openFilm({ fromHome: false }), oldText, 'ordinary return from Library')
assert.equal(openFilm({ fromHome: false, checkout: true }), 'Checkout draft', 'explicit checkout return')
console.log('Home → Film / Library: 5/5 including same URL, empty receipt, owner change, ordinary back and checkout')
