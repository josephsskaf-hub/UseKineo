// Um problema na consulta nunca manda gerar o clipe de novo.
import assert from 'node:assert/strict'
import React from 'react'
import { abrir } from './test-support/tela-viva-2312.mjs'

for (const status of [401, 404, 503, 'offline']) {
  const a = abrir({ comoNoNavegador: true })
  document.documentElement = { dataset: {} }
  const clip = { id: 'teste-azul', status: 'pending', aspect: '9:16', seconds: 5 }
  const timers = new Map(), pedidos = []
  let volta = false
  window.setTimeout = (fn, ms) => { timers.set(fn, ms); return fn }
  window.clearTimeout = fn => timers.delete(fn)
  globalThis.fetch = async (url, op) => {
    pedidos.push([op?.method ?? 'GET', url])
    if (url === '/api/clips') return { ok: true, json: async () => ({ clips: [clip] }) }
    if (volta) return { ok: true, json: async () => ({ clip: { ...clip, status: 'failed' } }) }
    if (status === 'offline') throw new Error('offline')
    return { ok: false, status }
  }
  await a.montar(React.createElement(a.m('app/(dashboard)/clips/ClipsClient').default, { publicEditorGuest: true }))
  await a.assentar()
  const max = status === 401 || status === 404 ? 1 : 3
  for (let i = 1; i < max; i++) {
    const [tick] = timers.keys()
    timers.delete(tick)
    tick()
    await a.assentar()
  }
  assert.equal(timers.size, 0)
  const retry = p => p.children === 'Try again'
  assert.equal(pedidos.length, max + 1)
  volta = true
  await a.clicar(retry, 'Try again')
  await a.assentar() // a nova consulta só começa ao redesenhar depois do clique
  assert.deepEqual(pedidos.slice(1), Array(max + 1).fill(['GET', '/api/clips/status?id=teste-azul']))
  assert.equal(a.achar(retry).length, 0)
  assert.equal(timers.size, 0)
  await a.desmontar()
}
console.log('OK · pausa, retoma o mesmo clipe e não repete a criação')
