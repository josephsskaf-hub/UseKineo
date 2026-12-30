// Synthetic guest in one tab. Use the public form and the first editable Film field.
import assert from 'node:assert/strict'
import React from 'react'
import { readFileSync } from 'node:fs'
import { abrir } from './test-support/tela-viva-2312.mjs'

const campaign = 'conv3012_youtube-shorts-rpm-by-niche'
const field = p => p.id === 'rpm-start-a-short-input'
const prepare = tab => {
  window.requestIdleCallback = f => { f(); return 1 }
  window.cancelIdleCallback = () => {}
  window.location.assign = url => tab.log.pushes.push(url)
  Object.assign(document, {
    getElementById: () => null, body: { style: {}, dataset: {} },
    documentElement: { dataset: {}, style: { setProperty() {}, removeProperty() {} }, classList: { add() {}, remove() {}, contains: () => false } },
    visibilityState: 'visible', hidden: false,
  })
}

async function verify(fontes = {}, actor = null) {
  const sessao = new Map()
  const tab = abrir({ sessao, fontes, conta: () => actor, caminho: '/youtube-shorts-rpm-by-niche' })
  prepare(tab)
  const { nicheIdeas } = tab.m('lib/seo/shortsNiches')
  const { AberturaComSerie } = tab.m('components/seo/AberturasDeBusca')
  await tab.montar(React.createElement(AberturaComSerie, {
    titulo: 'YouTube Shorts RPM by Niche (2026)', resposta: 'Estimates', serie: 'nichos',
    campanha: campaign, ancora: 'rpm-start-a-short', starter: { niches: nicheIdeas, label: 'Choose your niche', submit: 'Start my Short' },
  }))
  for (const { idea } of nicheIdeas) {
    await tab.escrever(p => p.id === 'rpm-start-a-short-input-niche', idea, 'niche')
    assert.equal(tab.um(field, 'idea').props.value, idea, 'selected niche')
  }
  await tab.clicar(p => p['data-episode'] === 2, 'another example')
  assert.equal(tab.um(field, 'idea').props.value, tab.m('lib/seo/serieDaAbertura').SERIES_DA_ABERTURA.nichos[1].frase, 'selected example')
  const text = 'A green compass points to the last lighthouse in town.'
  await tab.escrever(field, text, 'custom idea')
  const fields = tab.achar((p, type) => type === 'input' && p.name).map(n => [n.props.name, n.props.value])
  const form = tab.um((p, type) => type === 'form', 'form')
  const original = globalThis.FormData
  try {
    globalThis.FormData = class extends URLSearchParams { constructor() { super([...fields, ['prompt', text]]) } }
    form.props.onSubmit({ preventDefault() {}, currentTarget: { querySelector: () => null } })
  } finally { globalThis.FormData = original }
  const url = new URL(tab.log.pushes.at(-1), 'https://example.test')
  assert.equal(url.pathname, '/create/film')
  assert.equal(url.searchParams.get('intent_campaign'), campaign, 'campaign')
  assert.equal(url.searchParams.has('prompt'), false)
  assert.ok(!JSON.stringify(tab.log.events).includes(text))
  await tab.desmontar()
  const editor = abrir({ sessao, conta: () => actor })
  prepare(editor)
  const entry = editor.m('lib/create/publicEditor').filmEntry(Object.fromEntries(url.searchParams), actor === null, true)
  await editor.montar(React.createElement(editor.m('components/create/StudioNaMoldura').default, {
    showFilmStyle: true, caixaNova: true, fluxoA: true, entry, motor: 'seedance', campanha: campaign, ideiaInicial: entry.text,
  }))
  assert.equal(editor.um(p => p.id === 'cx-ideia', 'Film').props.value, text, 'idea in Film')
  await editor.desmontar()
}

await verify()
await verify({}, 'synthetic-account')
for (const [file, from, to, reason] of [
  ['components/seo/AberturaDaPagina.tsx', 'minha.muda(event.target.value)', "minha.muda('wrong')", /selected niche/],
  ['components/homeZero/Palco.tsx', 'changeIdea(e.frase)', 'changeIdea(idea)', /selected example/],
  ['app/youtube-shorts-from-topic/TopicGeneratorForm.tsx', 'enviarTexto(event, owner, text)', "enviarTexto(event, owner, 'another idea')", /idea in Film/],
]) {
  const src = readFileSync(file, 'utf8')
  assert.equal(src.split(from).length, 2)
  await assert.rejects(verify({ [file]: src.replace(from, to) }), reason)
}
console.log('PASS 27 niches, edits, guest and signed in, first editable Film field, 3 rejected source mutants')

