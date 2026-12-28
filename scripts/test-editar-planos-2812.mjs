import assert from 'node:assert/strict'
import React from 'react'
import { abrir } from './test-support/tela-viva-2312.mjs'

for (const fromFilm of [false, true]) {
  const aba = abrir({ conta: () => 'a' })
  const text = 'A blue bird builds a nest inside a clock.'
  const draft = { text, duration: 15, language: 'en', aspect: '9:16', engine: 'seedance', verbatim: false, dialogue: null }
  if (fromFilm) assert.equal(aba.m('lib/create/saidaDaParede2712').pedidoParou('a', text, draft, 0), '/create/film')
  sessionStorage.setItem('kineo_studio_draft_v1', JSON.stringify({ ownerId: 'a', prompt: text, duration: 15, at: Date.now() }))
  window.history = { length: 3, back: () => assert.fail('voltou ao cancelamento') }
  window.location.search = '?from=next_film&intent_campaign=second_film_2512&billing=annual'
  await aba.montar(React.createElement(aba.m('components/pricing/ProximoFilmeNosPlanos').default, { aoLer() {} }))
  const edit = aba.um((p, type) => type === 'a' && p.children === 'Edit', 'editar').props
  edit.onClick?.({ preventDefault() { assert.fail('bloqueou o link') } })
  assert.equal(edit.href, fromFilm ? '/create/film' : '/studio/create?resume=card_entry')
  window.location.search = ''
  if (fromFilm) assert.deepEqual(aba.m('lib/create/libraryFilmDraft').takeLibraryFilmDraft('a'), draft)
}
console.log('ok: editar abre o rascunho direto, mesmo depois do cancelamento')
