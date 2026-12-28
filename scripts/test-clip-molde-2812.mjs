// O rascunho de uma ideia chega no mesmo endereço usado por quem escolheu um molde.
import assert from 'node:assert/strict'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createRequire } from 'node:module'
const { loader } = createRequire(import.meta.url)('../docs/recreate-0911/test-recreate.cjs')
const m = loader({ 'next/navigation': { useRouter: () => ({}), useSearchParams: () => new URLSearchParams() } })
const Recreate = m('app/recreate/RecreateClient').default
const formato = m('lib/recreate/catalogoServidor').formatosParaOCliente(null)[0]
assert.ok(formato)
for (const [initialId, draftRef, bloqueado] of [[undefined, 'ideia', false], [formato.id, 'molde', true], [formato.id, undefined, false]]) {
  let ocupado
  renderToStaticMarkup(React.createElement(Recreate, {
    currentFlow: true, formatos: [formato], initialId, draftRef,
    moldura: rc => { ocupado = rc.ocupado; return null },
  }))
  assert.equal(ocupado, bloqueado, 'Templates e From an idea só esperam por um molde com rascunho')
}
console.log('OK · rascunho de ideia não bloqueia os seletores')
