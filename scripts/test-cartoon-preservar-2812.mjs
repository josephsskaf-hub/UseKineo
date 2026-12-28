// Visitante guarda para o cadastro e quem entrou guarda nesta aba. Nenhum dos dois sai sem a ideia.
import assert from 'node:assert/strict'
import React from 'react'
import { abrir } from './test-support/tela-viva-2312.mjs'

for (const visitante of [false, true]) {
  const conta = visitante ? null : 'dono'
  const t = abrir({ conta: () => conta, comoNoNavegador: true })
  const ideia = 'A small turtle draws a doorway in the sand.'
  let editor
  document.documentElement = { dataset: {} }
  window.location.assign = u => t.log.pushes.push(u)
  window.location.pathname = '/create/cartoon'
  await t.montar(React.createElement(t.m('components/kidsCartoon/KidsCartoonTemplate').default, {
    visitante, accountId: conta, ideiaInicial: ideia, moldura: k => { editor = k; return null },
  }))
  const seguir = async () => { editor.openFreeFilm({ button: 0, preventDefault() {} }); await t.assentar() }
  const caixa = visitante ? localStorage : sessionStorage
  const guardar = caixa.setItem
  caixa.setItem = () => { throw new Error('QuotaExceededError') }
  await seguir()
  assert.equal(t.log.pushes.length, 0)
  assert.match(editor.error, /storage/i)
  assert.equal(editor.idea, ideia)
  caixa.setItem = guardar
  await seguir()
  const [destino] = t.log.pushes
  assert.ok(destino.startsWith(visitante ? '/signup?' : '/create/film?'))
  const query = href => new URLSearchParams(href.split('?')[1])
  const volta = visitante ? query(destino).get('redirect') : destino
  const draft = t.m('lib/create/publicEditor').restoreFilm(query(volta).get('draft'), true)
  assert.equal(draft.text, ideia)
  assert.equal(draft.look, 'animated3d')
  await t.desmontar()
}
console.log('OK · a ideia do Cartoon espera o armazenamento e chega ao Film')
