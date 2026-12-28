// Late balance changes stay visible without a new purchase or generation.
import assert from 'node:assert/strict'
import React from 'react'
import { abrir } from './test-support/tela-viva-2312.mjs'
import { pessoa, tela } from './test-support/pessoa-na-tela-2712.mjs'

const tab = abrir({ comoNoNavegador: true })
const scope = {}, menu = tab.m('components/AccountMenuScope')
menu.useAccountCreditsScope = () => scope
let updated, credits = 5, reads = 0
globalThis.fetch = async url => {
  assert.equal(url, '/api/credits')
  reads++
  return Response.json({ credits })
}
tab.m('@/lib/supabase/client').createClient = () => ({
  auth: { getUser: async () => ({ data: { user: { id: 'test' } } }) },
  channel: () => ({ on: (_kind, _filter, callback) => { updated = callback; return { subscribe() {} } } }),
  removeChannel() {},
})
const openMenu = async () => (await (await menu.readAccountMenuCredits(scope)).json()).credits
await tab.montar(React.createElement(tab.m('components/NavCreditsBadge').default, { labelOnly: true }))
assert.equal(await openMenu(), 5)
assert.equal(reads, 1)
credits = 8
updated({ new: { video_credits: credits } })
await tab.assentar()
assert.equal(await openMenu(), 8)
updated({ new: { video_credits: credits } })
assert.equal(await openMenu(), 8)
assert.equal(reads, 2, 'unchanged profile does not trigger reads')
await tab.desmontar()
console.log('OK menu')

const t = await tela(pessoa(0), 'app/recreate/RecreateClient.tsx', { currentFlow: true, signedIn: true, accountKey: 'u1', initialId: 'passarela' }, '/recreate',
  path => path === '/api/recreate' ? [{ catalog: [] }] : path === '/api/recreate/social' ? [{ items: [] }] : null)
const before = t.de('/api/recreate').length
window.dispatchEvent(new Event('creditsChanged'))
await t.assenta()
assert.equal(t.de('/api/recreate').length, before + 1)
assert.ok(t.de('/api/recreate').every(body => !body))
t.fala()
await t.aba.desmontar()
console.log('OK Recreate')
