// Obra 26. Os editores e a janela são reais. Todas as respostas ficam nesta aba simulada.
import assert from 'node:assert/strict'
import { pessoa, tela } from './test-support/pessoa-na-tela-2712.mjs'

globalThis.requestAnimationFrame = f => (f(), 1)
globalThis.cancelAnimationFrame = () => {}
const offer = { show: true, qa: false, go: '/api/billing/recarga-assinante?go=1' }
const engine = { key: 'kling', label: 'Video', text: true, photo: false, seconds: [5], credits: { 5: 10 }, textAspects: ['9:16'], photoAspects: [] }
const button = (t, name) => t.acha(p => p['data-kineo'] === name)[0]
const text = 'A red boat in the fog.'
async function open(product, eligible, refusal = { code: 'credits', error: 'Not enough credits.' }, status = 402) {
  const name = product[0].toUpperCase() + product.slice(1)
  const api = (path, body) => {
    if (path === '/api/billing/recarga-assinante') return [eligible ? offer : { show: false }]
    if (path === '/api/clips' && !body) return [{ clips: [], engines: [engine] }]
    if (body && path.startsWith('/api/' + product)) return [refusal, status]
    return null
  }
  const t = await tela(pessoa(0), `app/(dashboard)/${product}/${name}Client.tsx`, { isLoggedIn: true, userId: 'u1' }, '/' + product, api, product === 'clips' ? ['video mock', 'components/clips/VisibleClipVideo.tsx', "el.removeAttribute('src'); el.load();", ''] : undefined)
  if (product !== 'animate') {
    const field = t.acha((p, tag) => tag === 'textarea')[0]
    field.props.onChange({ target: { value: text } })
    await t.assenta()
    await t.clica(t.botao(/Generate|Create clip/i), product)
  }
  t.fala()
  return t
}
for (const product of ['audio', 'images', 'animate', 'clips']) {
  for (const eligible of [true, false]) {
    const t = await open(product, eligible)
    if (eligible) {
      await t.clica(t.botao(/^Buy credits$/), product + ' offers Buy credits')
      assert.ok(button(t, 'recarga-assinante-slider-cta'), product + ' opens subscriber window')
    } else {
      assert.equal(t.botao(/^Buy credits$/), undefined)
      if (product === 'clips') assert.ok(t.acha(p => p.href === '/pricing').length)
      else if (product === 'animate') assert.ok(t.botao(/See plans/))
      else {
        await t.clica(t.botao(/Add credits/))
        assert.ok(t.acha(p => p['data-out-of-credits'] === product).length)
      }
    }
    const before = t.de('/api/credits').length
    t.m.perfil.video_credits = 90
    window.dispatchEvent(new Event('creditsChanged'))
    await t.assenta()
    assert.equal(t.de('/api/credits').length, before + 1, product + ' refreshes once')
    if (product === 'animate') assert.equal(t.acha(p => p['data-animate-paywall'] !== undefined).length, 0)
    assert.deepEqual(t.idas, [])
    await t.aba.desmontar()
  }
  console.log('OK', product)
}

for (const product of ['audio', 'images']) {
  for (const [status, error] of [[401, 'Sessão expirada.'], [503, 'The service could not tell if you are signed in.']]) {
    const t = await open(product, false, { error }, status)
    assert.equal(t.acha(p => p.href === '/login?redirect=/' + product).length, status === 401 ? 1 : 0, product + ' uses HTTP status for sign-in')
    assert.equal(t.botao(/Buy credits|Add credits/), undefined)
    await t.aba.desmontar()
  }
  console.log('OK', product, '401')
}
