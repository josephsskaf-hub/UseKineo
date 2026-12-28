// Só a aba é reconstruída. Nenhuma compra, geração ou acesso de rede.
import assert from 'node:assert/strict'
import { pessoa, tela, DESENHO } from './test-support/pessoa-na-tela-2712.mjs'

const sample = 'A rainbow over a quiet lake.'
const capture = () => window.dispatchEvent({ type: 'click', target: { closest: selector => selector.includes('[data-kineo="recarga-assinante-slider-cta"]') } })
const edited = 'The little cloud sailed over the lake. A tiny rainbow followed it home.'
const api = path => {
  if (path === '/api/kids-venda/status') return [{ cartoon_plan: true, free_film: false }]
  if (path === '/api/kids-cartoon/story') return [{ script: 'A cloud smiled and went home.', caption: 'Rain' }]
  if (path === '/api/clips') return [{ clips: [], engines: [{ key: 'kling', label: 'Video', text: true, photo: false, seconds: [5], credits: { 5: 10 }, textAspects: ['9:16'], photoAspects: [] }] }]
  return null
}
const mocks = ['video mock', 'components/clips/VisibleClipVideo.tsx', "el.removeAttribute('src'); el.load();", '']
const textareas = t => t.acha((p, type) => type === 'textarea' && p.onChange)
async function close(t) {
  const data = [...t.aba.log.sessao]
  t.fala()
  await t.aba.desmontar()
  return data
}
for (const name of ['Audio', 'Images', 'Clips', 'Animate', 'Ads', 'Cartoon']) {
  const product = name.toLowerCase()
  const file = name === 'Cartoon' ? DESENHO : name === 'Ads' ? 'app/(dashboard)/ads/v2/AdsV2Escolha.tsx' : `app/(dashboard)/${product}/${name}Client.tsx`
  const path = (name === 'Cartoon' || name === 'Ads' ? '/create/' : '/') + product
  const props = { accountId: 'u1', fluxoA: true, isLoggedIn: true, userId: 'u1', ownerKey: 'u1', lang: 'en', balance: 0 }
  const open = (session, who = 'u1') => tela(pessoa(0), file, props, path, api, name === 'Clips' ? mocks : undefined, session, { quem: who })
  const t = await open([])
  const field = () => name === 'Cartoon' ? t.acha(p => p.id === 'cx-ideia')[0] : textareas(t)[0]
  assert.ok(field(), name)
  field().props.onChange({ target: { value: sample } })
  await t.assenta()
  if (name === 'Cartoon') {
    await t.clica(t.acha(p => p['data-testid'] === 'fluxo-ideia-segue')[0])
    await t.ate(() => t.acha(p => p['data-testid'] === 'cartoon-caixa-generate').length, 'review')
    field().props.onChange({ target: { value: edited } })
    await t.assenta()
  }
  capture()
  const data = await close(t)
  if (name === 'Audio') {
    const other = await open(data, 'other')
    assert.equal(textareas(other)[0].props.value, '')
    await close(other)
  }
  const back = await open(data)
  assert.ok(textareas(back).some(el => el.props.value === (name === 'Cartoon' ? edited : sample)), name + ' restores the text')
  assert.equal(back.pedidos.filter(([url, body]) => body && /generate|story|render/.test(url)).length, 0)
  assert.deepEqual(back.idas, [])
  await close(back)
  console.log('OK', product)
}
