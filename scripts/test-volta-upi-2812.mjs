// Cancelou o UPI. A volta só oferece o mesmo caminho, sem sondar outra sessão.
import assert from 'node:assert/strict'
import React from 'react'
import { abrir } from './test-support/tela-viva-2312.mjs'

const aba = abrir()
let query
aba.m('next/navigation').useSearchParams = () => query
const Page = aba.m('app/checkout/cancelled/page').default
const requests = []
globalThis.fetch = async url => { requests.push(url); return { ok: false } }
for (const [choice, target] of [
  ['tier=basic&currency=usd', 'tier=basic'], ['tier=starter&currency=inr', 'price=india&tier=starter'],
  ['tier=pro&currency=inr&promo=other', 'price=india&tier=pro'], ['tier=other&currency=usd', null],
  ['pack=starter&currency=usd', null], ['tier=basic&currency=other', null],
]) {
  query = new URLSearchParams('rail=dodo&billing=monthly&' + choice)
  await aba.montar(React.createElement(Page))
  const links = aba.achar((_, type) => type === 'a').map(a => a.props.href)
  assert.deepEqual(links, [...(target ? ['/api/dodo/checkout?' + target] : []), '/pricing?billing=monthly#plans'])
  assert.equal(aba.achar((_, type) => type === 'button').length, 0)
}
assert.deepEqual(requests, [])
console.log('ok: volta do UPI em dólar e rupia')
