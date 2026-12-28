// Offline editor round trips. No payment, render, upload or external network.
import assert from 'node:assert/strict'
import { pessoa, tela } from './test-support/pessoa-na-tela-2712.mjs'

const account = pessoa(0)
const text = 'A sailboat on a lake'
const photo = 'https://assets.example.test/frame.jpg'
const path = 'images/u1/refs/11111111-2222-4333-8444-555555555555.jpg'
const engine = { key: 'one', label: 'First', text: true, photo: true, seconds: [5, 10], credits: { 5: 10, 10: 20 }, textAspects: ['9:16'], photoAspects: ['9:16'] }
const effect = { key: 'product_360', title: 'Spin', sub: 'Spin', engine: 'two', engine_label: 'Second', seconds: 5, credits: 10, person: false, preview: null }
const records = new Map()
const pairEffect = { ...effect, key: 'photo_pair', title: 'Pair', pair: true }
let quota = Infinity
const request = (result, done) => {
  const op = { result }
  queueMicrotask(() => { op.onsuccess?.(); done?.() })
  return op
}
globalThis.Image = class { naturalWidth = 500; naturalHeight = 500; async decode() {} }
globalThis.indexedDB = {
  open: () => request({ close() {}, transaction() {
    const tx = {}
    const finish = () => queueMicrotask(() => tx.oncomplete?.())
    tx.objectStore = () => ({
      openCursor: () => request(null),
      get: key => request(records.get(key), finish),
      delete: key => records.delete(key),
      put(value, key) {
        if (value.photos.some(file => file.size > quota)) {
          tx.error = new DOMException('Quota exceeded', 'QuotaExceededError')
          queueMicrotask(() => tx.onabort?.())
        } else { records.set(key, value); finish() }
      },
    })
    return tx
  } }),
}
const clipsMock = ['video mock', 'components/clips/VisibleClipVideo.tsx', "el.removeAttribute('src'); el.load();", '']
const area = t => t.acha((p, tag) => tag === 'textarea' && p.onChange)[0]
const checkbox = t => t.acha(p => p.type === 'checkbox')[0]
const hasPhoto = t => t.acha((p, tag) => tag === 'img' && (p.src === photo || p.src?.endsWith(path) || p.src?.startsWith('blob:'))).length > 0
const notice = t => t.acha(p => p.role === 'alert').some(n => t.texto(n).includes('Add your photo again'))
const close = async t => {
  t.fala()
  const data = [...t.aba.log.sessao]
  await t.aba.desmontar()
  return data
}
const open = (name, session = [], who = 'u1', pending = false, url = '/' + name.toLowerCase()) => {
  const api = route => {
    if (route === '/api/clips') return [{ clips: [], engines: [engine, { ...engine, key: 'two', label: 'Second' }], effects: [effect, pairEffect] }]
    if (route === '/api/avatar/upload' || route === '/api/images/reference') {
      if (pending) return new Promise(() => {})
      return [{ url: photo, path }]
    }
    return null
  }
  return tela(account, 'app/(dashboard)/' + name.toLowerCase() + '/' + name + 'Client.tsx',
    { isLoggedIn: true, userId: who, measurementActor: who }, url, api, name === 'Clips' ? clipsMock : undefined, session, { quem: who })
}

async function change(t, field, value) {
  assert.ok(field, 'field is visible')
  field.props.onChange({ target: { value, checked: value } })
  await t.assenta()
}

async function settings(t) {
  t.acha(p => p['data-kineo'] === 'clips-mais-opcoes')[0].props.onToggle({ currentTarget: { open: true } })
  await t.assenta()
}

async function compose(name, pending) {
  const t = await open(name, [], 'u1', pending)
  if (name === 'Images') {
    await change(t, t.acha(p => p.type === 'radio' && p.value === 'nanobanana')[0], 'nanobanana')
    await change(t, checkbox(t), true)
  } else if (name === 'Animate') {
    await t.clica(t.botao(/Restore old photo/))
    await t.clica(t.botao(/^10s$/))
  } else {
    await settings(t)
    await t.clica(t.botao(/Second/), 'second engine')
    await t.clica(t.botao(/^10 s$/), 'duration')
  }
  await change(t, area(t), text)
  if (name === 'Clips') await t.clica(t.acha(p => p['data-clip-action'] === 'select_effect' && p['data-clip-effect'] === effect.key)[0], 'effect')
  const file = new File([new Uint8Array(pending ? 6 * 1024 * 1024 : 100)], 'frame.jpg', { type: 'image/jpeg' })
  const input = t.acha(p => p.type === 'file')[0]
  assert.ok(input, 'file input')
  input.props.onChange({ target: { files: name === 'Images' ? [file, file, file] : [file], value: '' } })
  await t.assenta()
  if (!pending) assert.ok(hasPhoto(t), 'preview before leaving ' + name)
  return t
}

const slider = '[data-kineo="recarga-assinante-slider-cta"]'
const direct = '[data-kineo="recarga-assinante-cta"]'
const pricing = 'a[href^="/pricing"]'
async function leave(t, selector) {
  const plan = selector === pricing && window.location.pathname === '/clips'
  globalThis.Element ??= class {}
  let clicks = 0
  const target = Object.assign(new Element(), {
    href: window.location.origin + '/pricing', pathname: '/pricing', origin: window.location.origin,
    closest: rule => rule.includes(selector) || (plan && rule === 'a[href]') ? target : null, click() {
    const event = { type: 'click', target, button: 0, preventDefault() { this.defaultPrevented = true }, stopImmediatePropagation() {} }
    window.dispatchEvent(event)
    if (!event.defaultPrevented) clicks++
  } })
  target.click()
  await t.assenta()
  assert.equal(clicks + t.idas.length, 1, 'checkout continues exactly once')
  if (plan) {
    assert.equal(new URL(t.idas[0]).pathname, '/pricing')
    assert.ok(!t.idas[0].includes('frame.jpg') && !t.idas[0].includes('blob:'))
  }
  assert.ok(!window.location.href.includes('frame.jpg') && !window.location.href.includes(path))
  const session = await close(t)
  assert.ok(session.some(([k]) => k.startsWith('kineo:credit-return:')))
  assert.ok(JSON.stringify(session).length < 10000 && !JSON.stringify(session).includes('blob:'), 'no local bytes or transient URL in session')
  return { session, url: plan ? '/create/clip' + window.location.search : undefined }
}

async function verify(t, name, expected) {
  assert.equal(hasPhoto(t), expected, name + ' preview')
  if (name === 'Clips') {
    assert.ok(t.acha(p => p['data-clip-action'] === 'select_effect' && p['aria-pressed'] && p['data-clip-effect'] === effect.key).length, 'effect restored')
    await t.clica(t.botao(/^← /), 'leave effect')
    await settings(t)
    assert.equal(t.botao(/Second/).props['aria-pressed'], true)
    assert.match(t.botao(/^10 s$/).props.className, /\bon\b/)
  } else if (name === 'Images') {
    assert.equal(checkbox(t).props.checked, false, 'requires fresh consent')
    if (expected) {
      assert.equal(t.acha(p => p['aria-label'] === 'Remove photo').length, 3)
      assert.equal(t.acha(p => p['data-kineo'] === 'images-mais-opcoes')[0].props.open, true)
      assert.ok(t.botao(/Confirm permission/).props.disabled, 'blocked without consent')
    }
  } else assert.match(t.botao(/^10s$/).props.className, /\bon\b/)
  assert.equal(area(t).props.value, text, name + ' text')
  assert.equal(t.pedidos.some(([u, body]) => body || /upload|reference|generate/.test(u)), false)
  assert.deepEqual(t.idas, [])
  assert.equal((await close(t)).some(([k]) => k.startsWith('kineo:credit-return:')), false, 'consumed')
}

for (const name of process.argv[2] ? [process.argv[2]] : ['Animate', 'Images', 'Clips']) {
  for (const selector of [slider, name === 'Animate' ? '[data-credit-plans]' : pricing, direct]) {
    const pending = selector === direct
    if (process.argv[3] === 'local' ? !pending : process.argv[3] === 'bucket' && pending) continue
    const { session, url } = await leave(await compose(name, pending), selector)
    if (url) assert.match(url, /checkout_return=1/)
    assert.equal(records.size, pending ? 1 : 0, 'only pending local files use IndexedDB')
    if (selector === slider) {
      const other = await open(name, session, 'u2')
      assert.equal(hasPhoto(other), false)
      assert.notEqual(area(other)?.props.value, text)
      assert.equal(other.acha(p => p['data-clip-effect'] && p['aria-pressed']).length, 0)
      await close(other)
      const expired = session.map(([key, value]) => [key, key.startsWith('kineo:credit-return:') ? JSON.stringify({ ...JSON.parse(value), expires: Date.now() - 1 }) : value])
      const stale = await open(name, expired)
      assert.equal(hasPhoto(stale), false)
      assert.notEqual(area(stale)?.props.value, text)
      assert.ok(!(await close(stale)).some(([k]) => k.startsWith('kineo:credit-return:')))
    }
    let back = await open(name, session, 'u1', false, url)
    if (url) {
      assert.ok(hasPhoto(back), 'clip restored from its plan ticket')
      const next = await leave(back, slider)
      back = await open(name, next.session, 'u1', false, url)
    }
    if (name === 'Animate' && selector === slider) {
      const next = await leave(back, slider)
      const stored = next.session.find(([key]) => key.startsWith('kineo:credit-return:'))
      assert.equal(JSON.parse(stored[1]).draft.selectedEffect, 'restore_old_photo', 'the effect survives a custom prompt')
      back = await open(name, next.session)
    }
    assert.equal(notice(back), false)
    await verify(back, name, true)
    assert.equal(records.size, 0, 'photos deleted')
    console.log('OK', name, selector)
  }
  if (process.argv[3] === 'bucket') continue
  if (name === 'Clips') {
    const pair = await open(name)
    await pair.clica(pair.acha(p => p['data-clip-action'] === 'select_effect' && p['data-clip-effect'] === pairEffect.key)[0])
    const file = new File(['example'], 'pair.jpg', { type: 'image/jpeg' })
    pair.acha(p => p.type === 'file')[1].props.onChange({ target: { files: [file], value: '' } })
    await pair.assenta()
    const { session } = await leave(pair, slider)
    const back = await open(name, session)
    assert.equal(hasPhoto(back), true, 'unfinished pair')
    assert.match(back.texto(back.acha(p => p['data-clip-action'] === 'pair_photo_2')[0]), /Change/)
    await close(back)
    assert.equal(records.size, 0)
    console.log('OK', name, 'pair')
  }
  quota = 1024
  const { session: failed } = await leave(await compose(name, true), slider)
  quota = Infinity
  const retry = await open(name, failed)
  assert.ok(notice(retry), name + ' reports a missing photo')
  await verify(retry, name, false)
  console.log('OK', name, 'quota')
}
