// Rascunho real da Library até a primeira caixa do editor. Respostas, relógio da aba e conta locais.
import assert from 'node:assert/strict'
import React from 'react'
import { tela } from './test-support/pessoa-na-tela-2712.mjs'
import { abrir } from './test-support/tela-viva-2312.mjs'

const texto = 'A yellow sail.  Two bells.\n\n'.repeat(100) + 'The last line.'
const filme = { id: 'azul', title: 'Sea', topic: texto, status: 'failed', created_at: '2026-12-25T10:00:00Z' }
const t = await tela({ perfil: { plan: 'basic' } }, 'components/library/LibraryCinema0912.tsx',
  { films: [filme], ownerId: 'u1', episode2: null }, '/library', () => null)
t.fala()
const salvar = t.sessao.setItem
t.sessao.setItem = () => {}
await t.clica(t.botao(/^Try again$/))
assert.equal(t.idas.length, 0)
assert.ok(t.acha(p => p.role === 'alert').some(no => t.texto(no).includes('draft')))
t.sessao.setItem = salvar
await t.clica(t.botao(/^Try again$/))
assert.deepEqual(t.idas, ['/create/film?intent_campaign=library_remake'])
await t.aba.desmontar()

const credito = { credits: 25, hasPaid: false, entitlementsResolved: true, filmsDelivered: 0,
  trial: { phase: 'active', creditsGranted: 25, creditsUsedForDisplay: 0, msLeft: 60000 } }
const a = abrir({ sessao: t.aba.log.sessao, credito, conta: () => 'u1', comoNoNavegador: true })
window.location.search = new URL(t.idas[0], 'https://example.test').search
a.m('@/lib/analytics').editorSignupAttribution = () => new URLSearchParams()
const entry = a.m('lib/create/publicEditor').filmEntry(Object.fromEntries(new URLSearchParams(window.location.search)), false, true)
await a.montar(React.createElement(a.m('components/create/StudioNaMoldura').default,
  { caixaNova: true, fluxoA: true, entry, motor: 'seedance', campanha: 'library_remake', ideiaInicial: entry.text }))
assert.equal(a.um(p => p.id === 'cx-ideia', 'ideia').props.value, texto)
const duracao = a.um(p => p['data-cx-chip'] === 'duracao' || p['data-cx-avancado'] !== undefined)
assert.match(a.texto(duracao), /15 s/, 'a duração não foi escolhida pela pessoa')
await a.desmontar()
console.log('OK · Try again mantém parágrafos e a última linha sem expor o texto no endereço')
