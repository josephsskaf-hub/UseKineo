// Real home, cartoon editor and film receipt in one offline tab. --base runs all regressions against HEAD.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import React from 'react'
import { abrir } from './test-support/tela-viva-2312.mjs'

const HOME = 'components/home/HomeIdeaBox.tsx', STAGE = 'components/homeZero/Palco.tsx'
const EDITOR = 'components/kidsCartoon/KidsCartoonTemplate.tsx', FLOW = 'components/fluxoA/CartoonNoFluxo.tsx'
const text = 'A teal umbrella draws a new moon over Kyoto.'
const origin = 'https://test.invalid'
const field = (p, tag) => tag === 'textarea'
const chip = id => p => p['data-cx-chip'] === id
const next = p => p['data-testid'] === 'fluxo-ideia-segue'
const cartoonTab = (p, tag) => tag === 'button' && p['data-kind'] === 'cartoon'
const ottoScene = (p, tag) => tag === 'button' && p['data-id'] === 'robo'
const voiceTTL = "'cartoon-voice', false, undefined, 24 * 3600_000"

function tab(sources, owner = null, free = true) {
  const t = abrir({ conta: () => owner, comoNoNavegador: true, caminho: '/create/cartoon', fontes: {
    'components/kidsCartoon/CartoonPlanDialog.tsx': 'export default function Dialog() {return <div data-plans="1" />}',
    ...sources,
  } })
  history.replaceState = state => { history.state = state }
  globalThis.location = window.location
  window.requestIdleCallback = f => { f(); return 1 }
  window.cancelIdleCallback = () => {}
  Object.assign(document, { body: { style: {}, dataset: {} }, documentElement: { dataset: {}, style: { setProperty() {}, removeProperty() {} },
    classList: { add() {}, remove() {}, contains: () => false } }, visibilityState: 'visible' })
  globalThis.fetch = async () => ({ ok: true, status: 200, json: async () => ({ credits: 0, cartoon_plan: false, free_film: free }) })
  async function visit(href, reload = false) {
    await t.desmontar()
    if (!reload) history.state = null
    const url = new URL(href, origin)
    Object.assign(location, { origin, pathname: url.pathname, search: url.search, href: url.href, assign: u => t.log.pushes.push(u) })
    const home = url.pathname === '/'
    const module = home ? 'components/homeZero/Abertura' : 'components/create/KidsCartoonNaCaixa'
    const props = home ? { signedIn: !!owner, openingOwner: owner, play() {} } : {
      fluxoA: true, falaNoDesenho: true, accountId: owner, visitante: !owner, gratisNoPais: !owner && free,
      personagemInicial: url.searchParams.get('character') ?? undefined,
    }
    await t.montar(React.createElement(t.m(module).default, props))
    await t.assentar()
  }
  async function fromHome() {
    await visit('/')
    await t.clicar(cartoonTab, 'Cartoon')
    await t.clicar(ottoScene, 'Otto')
    await t.escrever(field, text, 'home')
    t.um((p, tag) => tag === 'form' && p.onSubmit, 'home form').props.onSubmit({ preventDefault() {} })
    const href = t.log.pushes.pop()
    assert.match(href, /^\/create\/cartoon\?/)
    assert.ok(!decodeURIComponent(href).includes('umbrella'))
    await visit(href)
    assert.equal(t.um(field, 'editor').props.value, text)
    assert.equal(t.texto(t.um(chip('personagem'), 'cast')), 'Otto')
    return href
  }
  return Object.assign(t, { visit, fromHome, value: () => t.um(field, 'idea').props.value, label: id => t.texto(t.um(chip(id), id)) })
}

async function freeHome(sources) {
  for (const owner of ['alice', null]) {
    const t = tab(sources, owner)
    const href = await t.fromHome()
    assert.equal(t.label('duracao'), '15 s', 'home default must yield to free duration')
    assert.equal(t.texto(t.um(next, 'generate')), 'First film free')
    await t.clicar(next, 'generate')
    assert.equal(t.log.pushes.length, 1)
    const dest = new URL(t.log.pushes[0], origin)
    assert.equal(dest.pathname, owner ? '/create/film' : '/signup')
    assert.ok(!decodeURIComponent(dest.href).includes('umbrella'))
    const back = owner ? dest : new URL(dest.searchParams.get('redirect'), origin)
    const draft = t.m('lib/create/publicEditor').restoreFilm(back.searchParams.get('draft'), true)
    assert.deepEqual([draft?.text, draft?.duration, draft?.look], [text, 15, 'animated3d'])
    await t.clicar(chip('duracao'), 'duration')
    await t.clicar(p => p['data-kids-duration'] === '35', '35 s')
    await t.visit(href, true)
    assert.equal(t.label('duracao'), '35 s', 'explicit duration survives reload')
    await t.desmontar()
    const denied = tab(sources, owner, false)
    await denied.fromHome()
    assert.equal(denied.label('duracao'), '35 s', 'ineligible keeps 35 s')
    assert.equal(denied.texto(denied.um(next, 'generate')), 'Generate video')
    if (owner) {
      await denied.clicar(next, 'generate')
      assert.equal(denied.achar(p => p['data-plans']).length, 1)
    }
    await denied.desmontar()
  }
}
const cast = id => '/create/cartoon?utm_source=home_card&character=' + id
async function editedCast(sources) {
  for (const owner of [null, 'alice']) {
    const t = tab(sources, owner)
    await t.visit(cast('miso'))
    await t.escrever(field, text, 'edit')
    await t.visit(cast('miso'), true)
    assert.equal(t.value(), text, 'same arrival keeps the edit')
    assert.equal(t.label('personagem'), 'Miso')
    await t.visit(cast('miso'))
    assert.notEqual(t.value(), text, 'new arrival gets a fresh story')
    await t.desmontar()
  }
}
async function voice(sources) {
  const t = tab(sources)
  await t.visit('/create/cartoon')
  await t.clicar(chip('voz'), 'voice')
  await t.clicar(p => p['data-voz'] === 'characters', 'characters')
  await t.visit('/create/cartoon', true)
  assert.equal(t.label('voz'), 'The character talks')
  await t.visit(cast('miso'))
  assert.equal(t.label('voz'), 'Narrator', 'a new cast must drop old speech')
  assert.equal(t.label('personagem'), 'Miso')
  await t.desmontar()
}
async function scene(sources) {
  const t = tab(sources)
  await t.fromHome()
  await t.escrever(field, text + ' Again.', 'edit')
  await t.visit('/')
  assert.equal(t.value(), text + ' Again.')
  assert.equal(t.um(cartoonTab, 'tab').props['aria-pressed'], true, 'home restores scene after editor')
  assert.equal(t.um(ottoScene, 'scene').props['aria-pressed'], true)
  await t.desmontar()
}

const base = process.argv.includes('--base')
const sources = base ? Object.fromEntries([HOME, STAGE, EDITOR, FLOW, 'lib/create/ideiaDaAba2512.ts', 'lib/kidsCartoon/cartoonReturnDraft.ts']
  .map(file => [file, execFileSync('git', ['show', 'HEAD:' + file], { encoding: 'utf8' })])) : {}
for (const test of [freeHome, editedCast, voice, scene]) {
  try { await test(sources); console.log('PASS', test.name) }
  catch (error) { process.exitCode = 1; console.error('FAIL', test.name, error) }
}
if (!base && !process.exitCode) {
  for (const [test, file, before, after, failure] of [
    [freeHome, HOME, 'homeDefaultDuration: true', 'homeDefaultDuration: false', /home default must yield/],
    [freeHome, EDITOR, 'latest.homeDefaultDuration !== true', 'true', /home default must yield/],
    [freeHome, EDITOR, 'back.homeDefaultDuration && !duracaoRestaurada', 'back.homeDefaultDuration', /explicit duration survives/],
    [freeHome, FLOW, 'k.visitante ? k.gratisNoPais :', 'k.visitante ? true :', /ineligible keeps/],
    [editedCast, EDITOR, 'if (personagemInicial) {', 'if (personagemInicial) { return;', /same arrival keeps/],
    [voice, FLOW, voiceTTL, "'cartoon-voice', false", /a new cast must drop/],
    [scene, STAGE, "campoDaAba(donoDaHome, 'home-scene', '')", "''", /home restores scene/],
  ]) {
    const original = readFileSync(file, 'utf8')
    assert.ok(original.includes(before), before)
    await assert.rejects(test({ [file]: original.replace(before, after) }), failure)
    console.log('MUTANT KILLED', test.name, before)
  }
}
