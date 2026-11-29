import assert from 'node:assert/strict'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { aba, React } = require('../docs/studio-na-moldura-1011/runtime.cjs')
const load = aba().m
const { LOTE1_NICHES } = load('lib/seo/paginasLote1')
const { buildPromptedSignupHref } = load('lib/growth/publicCreationIntent')
const { paisDaListaConfirmado } = load('lib/freeFilmPolicy')
const { suggestedFilmLook } = load('lib/cinematic/filmLook2511')
const { cartoon, ocean } = LOTE1_NICHES
const campaign = 'push63_niche_cartoon'
const origin = 'https://example.invalid'

function freeCta(idea) {
  const href = buildPromptedSignupHref({ prompt: idea, campaign, creationIntent: 'trial_best' })
  return new URL(load('components/OrganicCtaLink').default({ href, source: campaign, placement: 'hero' }).props.href, origin)
}

async function filmBox(url, country) {
  const tab = aba()
  const { filmEntry } = tab.m('lib/create/publicEditor')
  const entry = filmEntry(Object.fromEntries(url.searchParams), true, paisDaListaConfirmado(country) !== null)
  const Studio = tab.m('components/create/StudioNaMoldura').default
  tab.mount(React.createElement(Studio, {
    caixaNova: true, showFilmStyle: true, entry, motor: 'seedance', campanha: campaign, ideiaInicial: entry.text,
  }))
  await tab.settle()
  return tab
}

function activeStyle(tab, label) {
  return tab.one(p => p.children === label && typeof p['aria-pressed'] === 'boolean', label).props['aria-pressed']
}

const hero = freeCta(cartoon.ideas[0])
assert.equal(hero.pathname, '/create/film')
assert.equal(hero.searchParams.get('ideia'), cartoon.ideas[0])
assert.equal(hero.searchParams.get('intent_campaign'), campaign)
assert.equal(hero.searchParams.has('create_intent'), false)
const eligible = await filmBox(hero, 'BR')
assert.equal(activeStyle(eligible, 'Cartoon'), true)
assert.match(eligible.html(), /First film free/)
assert.deepEqual(eligible.log.pushes, [])
const ineligible = await filmBox(hero, 'IN')
assert.equal(activeStyle(ineligible, 'Cartoon'), true)
assert.doesNotMatch(ineligible.html(), /First film free/)

const raw = 'Hélène & Rui\nShe paints under the moon.  '
const manual = new URL('/create/film?' + new URLSearchParams({ prompt: raw, intent_campaign: campaign }), origin)
const typed = await filmBox(manual, 'BR')
assert.equal(typed.one(p => p.id === 'cx-ideia', 'ideia literal').props.value, raw)
assert.equal(activeStyle(typed, 'Realistic'), true)
assert.equal(suggestedFilmLook(ocean.ideas[0]), 'photoreal')
assert.equal(suggestedFilmLook('A tiny dinosaur hears music and cannot stop dancing, even at bedtime'), 'photoreal')

for (const idea of cartoon.ideas) {
  assert.equal(suggestedFilmLook(idea), 'animated3d', idea)
  assert.equal(freeCta(idea).searchParams.get('ideia'), idea)
}
console.log('Cartoon: CTA líder e cinco sugestões, estilo da caixa, país elegível e não elegível, texto literal e exemplos não animados.')
