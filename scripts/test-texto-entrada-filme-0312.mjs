import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const { aba, React } = createRequire(import.meta.url)('../docs/studio-na-moldura-1011/runtime.cjs')
for (const [country, duration, visitor, free] of [
  ['BR', 15, true, true], ['US', 15, true, true], ['IN', 15, true, false],
  [null, 15, true, false], ['BR', 60, true, false], ['BR', 15, false, false],
]) {
  const t = aba({})
  const confirmed = Boolean(t.m('lib/freeFilmPolicy').paisDaListaConfirmado(country))
  const entry = t.m('lib/create/publicEditor').filmEntry({duration:String(duration)}, visitor, confirmed)
  t.mount(React.createElement(t.m('components/create/StudioNaMoldura').default, {
    showRecreate:true, motor:'seedance', campanha:'fixture', caixaNova:true, entry,
  }))
  const html = t.html()
  assert.equal(html.includes('No payment needed for your first 15-second film'), free, country + '/' + duration + '/' + visitor)
  assert.equal(html.includes('No charge until you press Generate'), !free)
  assert.ok(html.includes('Private by default') && html.includes('Credits back if a render fails'))
}
console.log('Garantia da caixa real: Brasil e EUA, país fora da lista, país desconhecido, duração paga e conta sem benefício confirmado.')
