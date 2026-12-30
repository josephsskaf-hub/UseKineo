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
  // React may already have restored the original DOM value before mount.
  const formBeforeReact = { earlyIdea: { text: actor ? 'Typed before React' : '' } }
  const expectedEarly = formBeforeReact.earlyIdea.text
  const tab = abrir({ sessao, fontes, conta: () => actor, caminho: '/youtube-shorts-rpm-by-niche',
    elemento: type => type === 'div' ? { querySelector: () => ({ form: formBeforeReact, value: 'Original DOM value' }) } : null,
  })
  prepare(tab)
  const { nicheIdeas } = tab.m('lib/seo/shortsNiches')
  const { AberturaComSerie } = tab.m('components/seo/AberturasDeBusca')
  await tab.montar(React.createElement(AberturaComSerie, {
    titulo: 'YouTube Shorts RPM by Niche (2026)', resposta: 'Estimates', serie: 'nichos',
    campanha: campaign, ancora: 'rpm-start-a-short', starter: { niches: nicheIdeas, label: 'Choose your niche', submit: 'Start my Short' },
  }))
  assert.equal(tab.um(field,'idea').props.value, expectedEarly, 'early deletion or typing')
  if (actor) await tab.escrever(field, '', 'clear before trying the examples')
  for (const { idea } of nicheIdeas) {
    await tab.escrever(p => p.id === 'rpm-start-a-short-input-niche', idea, 'niche')
    assert.equal(tab.um(field, 'idea').props.value, idea, 'selected niche')
  }
  assert.equal(tab.um(p => p['data-undo'] === '', 'undo').props.hidden, true, 'no undo for sample')
  await tab.clicar(p => p['data-episode'] === 2, 'another example')
  assert.equal(tab.um(field, 'idea').props.value, tab.m('lib/seo/serieDaAbertura').SERIES_DA_ABERTURA.nichos[1].frase, 'selected example')
  const text = 'A green compass points to the last lighthouse in town.'
  await tab.escrever(field, text, 'custom idea')
  const undo = p => p['data-undo'] === ''
  await tab.escrever(p => p.id === 'rpm-start-a-short-input-niche', nicheIdeas[2].idea, 'switch niche')
  assert.equal(tab.um(undo,'undo').props.hidden, false, 'offer undo')
  await tab.clicar(undo,'undo')
  assert.equal(tab.um(field,'idea').props.value, text, 'restore own words')
  assert.equal(tab.um(undo,'undo').props.hidden, true)
  await tab.escrever(field, 'A'.repeat(2001), 'long text')
  let focus
  document.getElementById = id => ({focus(){focus=id}})
  tab.um((p,type) => type === 'form','form').props.onSubmit({ preventDefault() {} })
  assert.equal(focus,'rpm-start-a-short-input','over limit focus')
  await tab.escrever(field, text, 'edit again')
  const fields = tab.achar((p, type) => type === 'input' && p.name).map(n => [n.props.name, n.props.value])
  const form = tab.um((p, type) => type === 'form', 'form')
  const original = globalThis.FormData
  try {
    globalThis.FormData = class extends URLSearchParams { constructor() { super([...fields, ['prompt', text]]) } }
    form.props.onSubmit({ preventDefault() {}, nativeEvent: { submitter: { hasAttribute: name => name === 'data-film-end' } }, currentTarget: { querySelector: () => null } })
  } finally { globalThis.FormData = original }
  assert.equal(tab.log.events.find(([n]) => n === 'organic_topic_submitted')?.[1].placement,'article_end_3012','end placement')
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
  ['components/seo/AberturaDaPagina.tsx', 'muda.current(early.text)', 'muda.current(early.text || minha.texto)', /early deletion or typing/],
  ['components/seo/AberturaDaPagina.tsx', '&& !sample', '&& true', /no undo for sample/],
  ['components/seo/AberturaDaPagina.tsx', 'if (mine) minha.muda(mine)', "if (mine) minha.muda('wrong')", /restore own words/],
  ['app/youtube-shorts-from-topic/TopicGeneratorForm.tsx', "'article_end_3012'", 'placement', /end placement/],
  ['app/youtube-shorts-from-topic/TopicGeneratorForm.tsx', 'document.getElementById(inputId)?.focus()', 'void 0', /over limit focus/],
  ['components/seo/AberturaDaPagina.tsx', 'minha.muda(event.target.value)', "minha.muda('wrong')", /selected niche/],
  ['components/homeZero/Palco.tsx', 'changeIdea(e.frase)', 'changeIdea(idea)', /selected example/],
  ['app/youtube-shorts-from-topic/TopicGeneratorForm.tsx', 'enviarTexto(event, owner, text)', "enviarTexto(event, owner, 'another idea')", /idea in Film/],
]) {
  const src = readFileSync(file, 'utf8')
  assert.equal(src.split(from).length, 2)
  await assert.rejects(verify({ [file]: src.replace(from, to) }), reason)
}
console.log('PASS 27 niches, edits, guest and signed in, first editable Film field, 8 rejected source mutants')


// Exercise form ownership, external submitters, and the native POST independently.
async function handoff(fontes = {}) {
  const tab = abrir({ fontes, conta: () => null })
  prepare(tab)
  const aba = tab.m('lib/create/ideiaDaAba2512')
  for (const name of ['rpm', 'payout', 'reels', 'roundup', 'engines', 'unrelated']) {
    const id = name + '-start-a-short'
    window.location.pathname = '/article'
    aba.guardarCampoDaAba(null, id, 'Example', 'Example')
    window.location.pathname = '/create/film'
    aba.guardarIdeiaDaAba(null, { tela: 'film', texto: 'Cats on Mars' })
    window.location.pathname = '/article'
    aba.reativarCampoDaAba(null, id, aba.campoDaAba(null, id, ''))
    assert.equal(aba.ideiaDaAba(null)?.texto, name === 'unrelated' ? 'Example' : 'Cats on Mars', 'back ownership')
    aba.guardarCampoDaAba(null, id, 'Edited again', 'Edited again')
    assert.equal(aba.ideiaDaAba(null)?.texto, 'Edited again')
  }
  const button = end => {
    const attrs = new Map(end ? [['data-film-end', '']] : [])
    return { style: {}, setAttribute: (k,v) => attrs.set(k,v), hasAttribute: k => attrs.has(k), removeAttribute: k => attrs.delete(k), attrs }
  }
  const buttons = [button(false),button(true)]
  const wait = {}
  tab.m('lib/create/useTextoPublico').comContaDoTexto({ elements: buttons, querySelector: () => buttons[0] }, wait, 'Test idea', new URLSearchParams(), () => {})
  try {
    for (const b of buttons) {
      assert.equal(b.attrs.get('aria-busy'), 'true', 'busy submitters')
      assert.ok(b.hasAttribute('disabled'), 'disabled submitters')
    }
  } finally { wait.cancel() }
  assert.ok(buttons.every(b => !b.hasAttribute('disabled') && !b.hasAttribute('aria-busy')))
  const {acceptFilmPost, postedFilm} = tab.m('lib/create/filmForm')
  for (const text of ['a','ab','  a ','The last lighthouse.\nA blue door.']) {
    const data = new FormData()
    data.set('prompt', text)
    data.set('intent_campaign', campaign)
    data.set('script_mode', 'ai')
    const req = new Request('https://example.test/create/film', {method:'POST', body:data, headers:{host:'example.test',origin:'https://example.test'}})
    const response = await acceptFilmPost(req)
    if (text.trim().length < 3) assert.equal(response?.status, 400, 'reject short post')
    else {
      assert.equal(response,null)
      const posted = postedFilm(req.headers)
      assert.deepEqual([posted.prompt,posted.intent_campaign,posted.script_mode],[text,campaign,'ai'])
    }
  }
}
await handoff()
for (const [file, from, to, reason] of [
  ['lib/create/ideiaDaAba2512.ts', 'rpm|payout', 'payout', /back ownership/],
  ['lib/create/ideiaDaAba2512.ts', 'rpm|payout', 'unrelated|rpm|payout', /back ownership/],
  ['lib/create/useTextoPublico.ts', '[control, end]', '[control]', /busy submitters/],
  ['lib/create/useTextoPublico.ts', "setAttribute('disabled', '')", "setAttribute('enabled', '')", /disabled submitters/],
  ['lib/create/filmForm.ts', 'prompt.trim().length < 3', 'prompt.trim().length < 1', /reject short post/],
]) {
  const src = readFileSync(file, 'utf8')
  assert.equal(src.split(from).length, 2)
  await assert.rejects(handoff({ [file]: src.replace(from, to) }), reason)
}
console.log('PASS Back, unrelated form, new edit, busy / release, multipart body and 5 rejected source mutants')
