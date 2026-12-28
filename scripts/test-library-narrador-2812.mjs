// Com a aba cheia nenhuma escolha some. Liberado o espaço, o mesmo clique leva o rascunho certo.
import assert from 'node:assert/strict'
import React from 'react'
import { abrir } from './test-support/tela-viva-2312.mjs'

for (const narrador of [true, false]) {
  const a = abrir()
  const filme = { id: 'cena-azul', ideia: 'A blue kite crosses the moon.', modo: 'ai' }
  const idas = []
  globalThis.fetch = async () => ({ ok: true, json: async () => ({ films: [filme] }) })
  window.location.assign = url => idas.push(url)
  await a.montar(React.createElement(a.m('components/library/FilmeSemFala').default, { owner: 'dono', sinal: 0 }))
  const botao = p => p.className === (narrador ? 'la-claro' : 'la-vidro')
  const { semFalaEscolhidos } = a.m('lib/library/filmeSemFala2412')
  const salvar = sessionStorage.setItem
  sessionStorage.setItem = () => { throw new Error('QuotaExceededError') }
  await a.clicar(botao)
  assert.deepEqual(idas, [])
  assert.deepEqual(semFalaEscolhidos(), [])
  assert.match(a.texto(a.um(p => p.role === 'alert')), /storage/i)
  sessionStorage.setItem = salvar
  await a.clicar(botao)
  assert.deepEqual(semFalaEscolhidos(), [filme.id])
  assert.deepEqual(idas, ['/create/film'])
  const r = a.m('lib/create/libraryFilmDraft').takeLibraryFilmDraft('dono')
  assert.equal(r.text, filme.ideia)
  assert.equal(r.dialogue === null, narrador)
  await a.desmontar()
}
console.log('OK · narrar e editar quando o armazenamento volta')
