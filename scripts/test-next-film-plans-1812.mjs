import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const { aba, React, read } = createRequire(import.meta.url)('../docs/studio-na-moldura-1011/runtime.cjs')
const route = 'components/premiere/FilmDeliveryPlanOffer'
const sample = 'push63_niche_cartoon'
const generator = read('app/(dashboard)/generate/GenerateClient.tsx')
assert.match(generator, /showNextFilmBenefit = postVideoOfferDecision\.chatgptContext \|\| intentCampaign === 'push63_niche_cartoon'/)
assert.match(generator, /readyPlansBelowPlayer && <FilmDeliveryPlanOffer[^>]*campaign=\{intentCampaign\}[^>]*compact/)
assert.match(generator, /shortPlansBelowPlayer && <ShortPlanLink[^>]*campaign=\{intentCampaign\}/)
assert.match(generator, /readyPlansBelowPlayer \|\| shortPlansBelowPlayer\) && \([\s\S]*?showNextFilmBenefit[\s\S]*?<NextFilmBenefit/)
for (const short of [false, true]) {
  for (const campaign of [sample, 'trial.v2_test-14', '', null, '../other', 'x&draft=y', 'a'.repeat(101)]) {
    const f = aba()
    const view = f.m(route)
    const active = campaign === sample || campaign === 'trial.v2_test-14'
    const target = active ? '/pricing?from=post_film&intent_campaign=' + campaign + '#plans'
      : short ? '/pricing?from=post_film#plans' : '/pricing?intent_campaign=film_delivery_next_2511#plans'
    const isPlan = p => p.href === target
    f.mount(React.createElement(short ? view.ShortPlanLink : view.default, {
      compact: true, currency: null, region: 'standard', language: 'de', campaign, canContinue: true,
    }))
    assert.match(f.html(), /Tarife ansehen/)
    f.one(isPlan, 'one link with the approved pricing destination')
    assert.equal(f.log.fetches.length, 0)
    assert.equal(f.log.events.length, 0, 'mount alone is not a view')
    f.click(isPlan, 'displayed plans')
    assert.deepEqual(f.log.events, [['film_delivery_next_offer_clicked', {
      version: short ? 'post_film' : 'film_delivery_next_2511', target: 'pricing', surface: 'film_ready',
    }]])
    assert.equal(f.log.fetches.length, 0)
  }
}
for (const [language, label] of Object.entries({ en: 'next film', es: 'próxima película', de: 'nächster Film', fr: 'prochain film', it: 'prossimo film', pt: 'próximo filme' })) {
  const f = aba()
  const { NextFilmBenefit } = f.m(route)
  f.mount(React.createElement(NextFilmBenefit, { language, canContinue: true }))
  assert.ok(f.html().includes(label))
}
console.log('PASS next film · both routes, 14 campaign cases, 6 languages, no requests')
