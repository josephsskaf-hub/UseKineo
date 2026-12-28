import assert from 'node:assert/strict'
import React from 'react'
import { abrir } from './test-support/tela-viva-2312.mjs'

const old = 'A clock that runs backwards', next = 'A paper plane flying over a city'
const last = { idea: old, script: 'The clock ticks.', scenes: [], language: 'en' }
const ok = data => ({ ok: true, json: async () => data })
const aba = abrir({ comoNoNavegador: true, soQuandoMuda: true })
const Page = aba.m('app/(dashboard)/studio/previa/ScenePreviewClient').default
const field = p => p.id === 'previa-idea'
const buy = () => aba.achar(p => p['data-testid'] === 'scene-preview-to-film')
const run = () => aba.um((p, t) => t === 'button' && p.children === 'See free preview', 'prévia').props.onClick()
const open = () => aba.montar(React.createElement(Page, { initialIdea: '', from: '', ownerId: 'a' }))
let resolve
globalThis.fetch = () => new Promise(done => { resolve = done })
await open()
await aba.escrever(field, next, 'ideia')
resolve(ok({ left: 1, last }))
await aba.assentar()
assert.equal(aba.um(field).props.value, next)
assert.equal(buy().length, 0)
await aba.desmontar()

globalThis.fetch = async () => ok({ last, left: 1 })
await open()
assert.equal(buy().length, 1)
await aba.escrever(field, next, 'editar')
assert.equal(buy().length, 0)
assert.equal(aba.achar((_, t) => t === 'pre').length, 0)
globalThis.fetch = () => new Promise(done => { resolve = done })
const working = run()
await aba.assentar()
await aba.escrever(field, old, 'nova edição durante a espera')
resolve(ok({ ...last, script: 'The plane flies.', left: 0 }))
await working
await aba.assentar()
assert.equal(buy().length, 0)
await aba.desmontar()
globalThis.fetch = async () => ok({ left: 1 })
await open()
await aba.escrever(field, next, 'ideia a preservar')
globalThis.fetch = async () => { throw new Error('offline') }
await run()
await aba.assentar()
assert.equal(aba.texto(aba.um(p => p.role === 'alert')), 'That did not work. Please try again.')
assert.equal(aba.um(field).props.value, next)
assert.equal(aba.um((p, t) => t === 'button' && p.children === 'See free preview').props.disabled, false)
globalThis.fetch = async () => ok({ ...last, script: 'A paper plane rolls.', left: 0 })
await run()
await aba.assentar()
assert.equal(buy().length, 1)
assert.equal(aba.achar(p => p.role === 'alert').length, 0)
assert.equal(aba.texto(aba.um((_, t) => t === 'pre')), 'A paper plane rolls.')
console.log('ok: edição, resposta atrasada, queda de rede e nova tentativa')
