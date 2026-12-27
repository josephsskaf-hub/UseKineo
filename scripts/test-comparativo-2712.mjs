// Compare what customers can order with archive-only timing rows.
import assert from 'node:assert/strict'
import { offlineModules, source } from './gpt24h-offline-support.mjs'

const file = 'lib/seo/geoRodada3Answers.ts'
function check(text) {
  const load = offlineModules({ replacements: { [file]: text } })
  const api = load(file)
  const model = load('lib/seo/citacoesRotina1711.ts').STANDARD_FILM_NAME
  const price = load('lib/credits/vitrine2701.ts').creditCostForDuration
  const paid = load('lib/kling4PaidPricing.ts').KLING4_PAID_CREDITS
  const a = api.modelsAnswer()
  assert.ok(a, 'the comparison must render')
  assert.deepEqual([...a.columns].slice(1).sort(), [model, 'Kling 4.0'].sort())
  const offers = JSON.stringify([a.heading, a.lead, a.intro, a.columns, a.rows, a.links, a.faq[0]])
  assert.doesNotMatch(offers, /minimax|\bh3\b|seedance 1\.5|kling 3|price of the three/i)
  assert.ok(a.links.some(l => l.href === '/ai-video-generator/seedance' && l.label.includes(model)))
  assert.ok(a.links.some(l => l.href === '/ai-video-generator/kling-4' && l.label.includes('Kling 4.0')))
  for (const s of [30, 60]) {
    const row = a.rows.find(r => r.label.includes(s+'-second film'))
    assert.ok(row)
    assert.ok(row.cells[a.columns.indexOf(model)-1].startsWith(price('cinematic_ai', true, s)+' credits ('))
    assert.ok(row.cells[a.columns.indexOf('Kling 4.0')-1].startsWith(paid[s]+' credits ('))
  }
  const measurements = JSON.stringify(a.priceTable)
  assert.match(measurements, /historical measurements/i)
  assert.doesNotMatch(measurements, /credits|\/ai-video-generator\//)
  const line = api.round3LlmsSection('https://www.usekineo.com').split('\n').find(s => s.includes('/seedance-vs-veo-vs-kling'))
  assert.ok(line && line.includes(a.lead))
  for(const b of [api.capcutAnswer(), api.invideoAnswer()]) {
    assert.ok(b)
    const priceRow = b.rows.find(r=>r.label.includes('Price of a finished'))
    assert.match(priceRow.cells[0], /credits on Standard /)
    assert.ok(b.faq.some(f=>f.a.includes('60-second Standard Short costs')))
  }
  const historical = api.bestGeneratorAnswer().rows.filter(r => /minimax|\bh3\b/i.test(r.label))
  for (const r of historical) assert.equal(r.cells.at(-1), 'Historical data only')
}
const original = source(file)
check(original)
for (const [before,after] of [
  ['${title} for Shorts.', 'MiniMax H3 for Shorts.'],
  ['KLING4_PAID_CREDITS[seconds]', 'KLING4_PAID_CREDITS[60]'],
  ['credits on ${STANDARD_PLAN_LABEL}', 'credits on Seedance 1.5'],
  ['href: m.path', "href: '/ai-video-generator/minimax-h3'"],
  ["'Historical data only'","'100 credits'"],
]) {
  assert.ok(original.includes(before), before)
  assert.throws(() => check(original.replace(before,after)), { name: 'AssertionError' },before)
}
console.log('Comparison, archive, prices, FAQ, llms and five adverse cases passed')
