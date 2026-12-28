// Failed reads, ambiguous debits and provider errors never sell credits.
import assert from 'node:assert/strict'
import { pessoa, tela, DESENHO } from './test-support/pessoa-na-tela-2712.mjs'

const retry = 'That did not work. Please try again.'
const offer = { show: true, qa: false, go: '/api/billing/recarga-assinante?go=1' }
const entry = t => t.acha(p => p['data-kineo'] === 'buy-credits-entry').length
async function close(t) { t.fala(); await t.aba.desmontar() }
for (const name of ['Audio', 'Images', 'Clips']) {
  const product = name.toLowerCase()
  const api = (path, body) => {
    if (path === '/api/billing/recarga-assinante') return [offer]
    if (path === '/api/clips' && !body) return [{ clips: [], engines: [{ key: 'kling', label: 'Video', text: true, photo: false, seconds: [5], credits: { 5: 10 }, textAspects: ['9:16'], photoAspects: [] }] }]
    if (!body || !path.startsWith('/api/' + product)) return null
    if (name === 'Clips') return [{ error: 'Not enough credits.', code: 'debit_failed' }, 402]
    return [{ error: 'Your credits were refunded.', code: 'provider_failed' }, 502]
  }
  const mock = ['video mock', 'components/clips/VisibleClipVideo.tsx', "el.removeAttribute('src'); el.load();", '']
  const t = await tela(pessoa(40), `app/(dashboard)/${product}/${name}Client.tsx`, {}, '/' + product, api, name === 'Clips' ? mock : undefined)
  let events = 0
  window.addEventListener('creditsChanged', () => events++)
  t.acha((p, tag) => tag === 'textarea')[0].props.onChange({ target: { value: 'A blue kite.' } })
  await t.assenta()
  await t.clica(t.botao(/Generate|Create clip/i))
  assert.equal(events, 1, name + ' updates the badge')
  assert.equal(entry(t), 0)
  assert.equal(t.de('/api/billing/recarga-assinante').length, 0)
  assert.equal(t.botao(/Add credits|See plans/), undefined)
  assert.ok(t.acha(p => p.role === 'alert').map(t.texto).some(v => v.includes(name === 'Clips' ? retry : 'refunded')), name)
  await close(t)
  console.log('OK', product)
}
for (const name of ['Animate', 'Cartoon']) {
  let failed = true
  const api = path => path === '/api/credits' && failed ? [{ credits: 0, readFailed: true }, 503] : null
  const t = await tela(pessoa(50), name === 'Animate' ? 'app/(dashboard)/animate/AnimateClient.tsx' : DESENHO,
    { accountId: 'u1', fluxoA: true, isLoggedIn: true, userId: 'u1' }, name === 'Animate' ? '/animate' : '/create/cartoon', api)
  assert.equal(entry(t), 0)
  assert.equal(t.aviso(), 0)
  failed = false
  await t.clica(t.botao(/That did not work/), name + ' retry')
  assert.equal(t.botao(/That did not work/), undefined)
  await close(t)
  console.log('OK', name)
}
for (const oneTimeMember of [false, true]) {
  const t = await tela(pessoa(0), 'app/(dashboard)/ads/v2/AdsV2Escolha.tsx', { ownerKey: 'test', balance: 0, lang: 'en', oneTimeMember }, '/create/ads',
    path => path === '/api/billing/recarga-assinante' ? [offer] : null)
  assert.equal(entry(t), oneTimeMember ? 0 : 1)
  await close(t)
}
console.log('OK ads')
