// A página direta e a caixa que volta do cadastro. Só o armazenamento e as respostas são simulados.
import assert from 'node:assert/strict'
import React from 'react'
import { createRequire } from 'node:module'
import { abrir } from './test-support/tela-viva-2312.mjs'
const { loader } = createRequire(import.meta.url)('../docs/recreate-0911/test-recreate.cjs')
const pagina = loader({
  '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: null } }) } }) },
  './ClipsClient': () => null,
})('app/(dashboard)/clips/page').default
const visita = await pagina({})
const ideia = 'A silver compass spins over the sea.'
let rascunho, destino
async function tela(props) {
  const a = abrir({ comoNoNavegador: true, conta: () => props.measurementActor })
  document.documentElement = { dataset: {} }
  const motor = { key: 'teste', label: 'Test', seconds: [5, 10], text: true, photo: true, textAspects: ['9:16', '16:9'], credits: { 5: 1, 10: 2 } }
  globalThis.fetch = async (u, op) => {
    assert.ok(!op?.method || op.method === 'GET', 'nenhuma criação')
    return { ok: true, json: async () => ({ clips: [], engines: [motor] }) }
  }
  Object.assign(window.location, { search: destino ? '?volta=1&draft=abc' : '', assign: u => { destino = u } })
  Object.assign(a.m('lib/create/visitorMediaDraft'), {
    saveMediaDraft: async (surface, fields, photos) => { rascunho = { surface, fields, photos }; return '/signup' },
    readMediaDraft: async () => rascunho,
  })
  await a.montar(React.createElement(a.m('app/(dashboard)/clips/ClipsClient').default, props))
  return a
}
const a = await tela(visita.props)
const campo = (_, tag) => tag === 'textarea'
const opcao = texto => (p, tag) => tag === 'button' && a.texto({ props: p }).includes(texto)
await a.escrever(campo, ideia)
await a.clicar(opcao('10 s'))
await a.clicar(opcao('16:9'))
await a.clicar(p => p['data-clip-action'] === 'generate')
assert.equal(destino, '/signup')
assert.equal(rascunho.surface, 'clip')
await a.desmontar()
const b = await tela({ publicEditorGuest: false, measurementActor: 'dono' })
assert.equal(b.um(campo).props.value, ideia)
for (const escolha of ['10 s', '16:9']) assert.match(b.um(opcao(escolha)).props.className, /\bon\b/)
await b.desmontar()
console.log('OK · ideia, duração e formato pela rota /clips')
