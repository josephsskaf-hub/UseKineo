// Run offline with node scripts/test-film-reference-1212.mjs.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const { loader, read } = createRequire(import.meta.url)('../docs/recreate-0911/test-recreate.cjs')
const file = 'lib/create/filmReference.ts'
const src = read(file)
const load = loader()
const { SHOWCASE_FILMS, SHOWCASE_FEATURED, showcaseEditorHref } = load('lib/home/twoDoorsShowcase')
const { filmReferenceFor: find } = load(file)
const text = 'Aboard an empty ship, the radio whispers your name. You answer. Every chair at the candlelit dinner table turns toward you at once.'
const radio = find({ text }, 'radio_1212')
assert.equal(radio.id, 'radio')
for (const path of [radio.src, radio.poster]) assert.ok(read('lib/home/stageFilms.ts').includes(path))

for (const item of [...SHOWCASE_FILMS, SHOWCASE_FEATURED[0], ...load('lib/home/stageFilms').featuredFilms]) {
  const href = new URL(showcaseEditorHref('film', false, item), 'https://kineo.invalid')
  const campaign = href.searchParams.get('intent_campaign')
  const entry = { text: href.searchParams.get('ideia') }
  assert.equal(href.pathname, '/create/film')
  assert.equal(find(entry, campaign)?.src, item.src)
  assert.equal(find({ text: '' }, campaign, item.idea)?.poster, item.poster)
  assert.equal(find(entry, campaign, 'Another idea'), undefined)
  assert.equal(find(entry, 'other'), undefined)
}
assert.equal(find(undefined, 'home_card'), undefined)
assert.equal(find({ text: '' }, 'home_card'), undefined)
assert.equal(find({ text }, 'home_card'), undefined)
assert.equal(find({ text }, 'radio_1212_extra'), undefined)
assert.equal(find({ text }, 'radio_1212', 'A restored draft'), undefined)
assert.equal(find({ text: '' }, 'radio_1212', text), undefined)
assert.equal(find({ text: text + '?' }, 'radio_1212'), undefined)
assert.equal(find({ text, verbatim: true }, 'radio_1212'), undefined)
assert.equal(find({ text, draftId: 'saved' }, 'radio_1212'), undefined)
for (const [anchor, change, sample] of [
  ["campaign === 'radio_1212'", "campaign.startsWith('radio_1212')", [{ text }, 'radio_1212_extra']],
  ['entry.draftId || ', '', [{ text, draftId: 'saved' }, 'radio_1212']],
  ['item.idea === text', 'true', [{ text: 'A private idea' }, 'home_card']],
]) {
  const mutated = loader({}, { [file]: src.replace(anchor, change) })(file)
  assert.equal(find(...sample), undefined)
  assert.ok(mutated.filmReferenceFor(...sample), 'Mutant survived ' + anchor)
}
console.log('Home + classic approved references, unrelated inputs excluded, 3/3 mutants detected.')
