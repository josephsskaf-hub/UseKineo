import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { setImmediate } from 'node:timers/promises'

const require = createRequire(import.meta.url)
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const { loader, read } = require('../docs/recreate-0911/test-recreate.cjs')

const offer = 'components/seo/FirstFilmIdea1012.tsx'
const analytics = '@/lib/analytics'
const actor = '@/components/AccountActorContext'
const tracking = 'utm_source=chatgpt.com&utm_id=sample&utm_source_platform=search'
const storage = () => {
  const records = new Map()
  return { getItem: key => records.get(key) ?? null, setItem: (key, value) => records.set(key, value), removeItem: key => records.delete(key) }
}
async function check(overrides = {}) {
  for (const [allowed, owner, reel, cartoon] of [[true,null,false,true],[true,null,true,false],[false,null,false,false],[null,null,false,false],[true,'signed',false,false]]) {
    const props = { campaign: 'test', example: 'A lighthouse burns bright.', reel, cartoon }
    const response = allowed === null ? null : { first_film_country_eligible: allowed }
    let next
    const states = []
    const actions = []
    const events = []
    const account = owner
    globalThis.sessionStorage = storage()
    globalThis.localStorage = storage()

    globalThis.window = { addEventListener() {}, removeEventListener() {}, location: { assign: href => actions.push(new URL(href, 'https://example.invalid')) } }
    globalThis.fetch = async (path, options) => {
      assert.equal(path, '/api/geo')
      assert.equal(options.cache, 'no-store')
      return { ok: response !== null, json: async () => response }
    }
    let didMount = false
    const effects = []
    const load = loader({
      react: { ...React,
        useContext: context => context._currentValue,
        useRef: init => states[next++] ??= { current: init },
        useState: init => {
          const index = next++
          if (!Object.hasOwn(states, index)) states[index] = init
          return [states[index], value => { states[index] = value }]
        },
        useEffect: effect => { if (!didMount) effects.push(effect) },
      },
      [analytics]: { editorSignupAttribution: () => new URLSearchParams(tracking), trackEvent: (...args) => events.push(args) },
      [actor]: { useAccountActor: () => account },
    }, overrides)
    const draw = () => {
      next = 0
      return load(offer).default(props)
    }
    assert.doesNotMatch(renderToStaticMarkup(draw()), /First film free|Reel free|watermarked film| s · | credits · /, 'country gate')
    didMount = true
    effects.forEach(effect => effect())
    await setImmediate()
    const html = renderToStaticMarkup(draw())
    assert.equal(html.includes(reel ? 'Make your first Reel free' : 'First film free'), !!allowed && !owner, 'country gate')
    if (!reel) {
      const benefit = !!allowed && !owner
      for (const detail of ['watermarked film', ' s · ', ' credits · ', load('lib/freeFilmEngine.ts').FREE_FILM_ENGINE_NAME]) {
        assert.equal(html.includes(detail), benefit, 'trial details')
      }
    }
    assert.equal((html.match(/<button/g) || []).length, cartoon ? 2 : 1)
    assert.equal(html.includes('>Use my script<'), cartoon)
    assert.equal((html.match(/<button type="submit"/g) || []).length, reel ? 0 : 1)
    const edit = 'Uma luz à meia-noite & a raposa.'
    if (!reel) {
      const input = draw().props.children[0].props.children[1]
      assert.equal(input.props.value, props.example)
      input.props.onChange({ currentTarget: { value: edit } })
    }
    if (reel) draw().props.children[0].props.onClick()
    else draw().props.onSubmit({ preventDefault() {} })
    assert.equal(actions.length, 1)
    const [url] = actions
    assert.equal(url.pathname, '/create/film', 'destination')
    for (const [key,value] of new URLSearchParams(tracking)) assert.equal(url.searchParams.get(key),value,'origin')
    assert.equal(url.searchParams.get('intent_campaign'), props.campaign)
    const editor = load('lib/create/publicEditor.ts')
    const entry = editor.filmEntry(Object.fromEntries(url.searchParams), !owner, !!allowed)
    const draft = editor.restoreFilm(entry.draftId, !!owner, owner)
    if (owner) assert.equal(editor.restoreFilm(entry.draftId, true, "other"), null)
    assert.equal(draft.text, reel ? props.example : edit, 'editable idea')
    assert.equal(draft.look, cartoon ? 'animated3d' : undefined, 'style')
    assert.equal(draft.duration, load('lib/freeTierOffer.ts').TRIAL_FREE_FILM_SECONDS)
    // The landing form only needs this tab. Blocking persistent storage must
    // not blank a script after navigation, including for signed-in visitors.
    const persistent = globalThis.localStorage
    try {
      globalThis.localStorage = {getItem(){throw new Error('storage blocked')}}
      assert.equal(editor.restoreFilm(entry.draftId,!!owner,owner)?.text,draft.text)
    } finally { globalThis.localStorage = persistent }
    assert.equal(events.length, 1)
    assert.ok(!JSON.stringify(events).includes(edit) && !decodeURIComponent(url.href).includes(edit))
  }
}
await check()
for (const [from,to,why] of [
  ['actor === null && eligible','actor === null || eligible',/country gate/],
  ["'Check your plan and available credits in Film.'", "FREE_FILM_ENGINE_NAME", /trial details/],
  ['editorSignupAttribution()','new URLSearchParams()',/origin/],
  ['text: idea','text: example',/editable idea/],
  ["look: 'animated3d'", "look: 'anime'",/style/],
  ["'/create/film?'", "'/create/ads?'",/destination/],
]) {
  const before = read(offer)
  assert.ok(before.includes(from))
  await assert.rejects(check({ [offer]: before.replace(from, to) }), why)
}
console.log('PASS country, visitor, account, Reel, editable idea, editor, origin, 6 mutants')
