// The last explicit voice choice wins on /create/film: a tap, or the voice in a new link, beats an older draft of the same tab.
// Real StudioNaMoldura, StudioSimples and FilmeNoFluxo. No browser, network or database.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import React from 'react'
import { abrir } from './test-support/tela-viva-2312.mjs'

const TELA = 'components/studio/StudioSimples.tsx'
const caixa = p => p.id === 'cx-ideia', chip = p => p['data-cx-chip'] === 'voz'
const opcao = nome => p => p['aria-pressed'] !== undefined && typeof p.onClick === 'function' && [p.children].flat(9).includes(nome)
const historia = 'Two chefs argue about the last lemon.'
async function film(sessao, q = {}, { fontes = {}, conta = () => null } = {}) {
  const t = abrir({ sessao, local: new Map(), conta, fontes, soQuandoMuda: true, comoNoNavegador: true })
  t.m('next/link').default = props => React.createElement('a', props)
  t.m('@/lib/analytics').editorSignupAttribution = () => new URLSearchParams()
  window.location.origin = 'https://x.test'
  window.location.search = '?' + new URLSearchParams(q)
  window.location.href = window.location.origin + '/create/film' + window.location.search
  window.history.replaceState = () => {}
  globalThis.Element = class { closest() { return this } }
  document.addEventListener = () => {}
  const { filmEntry } = t.m('lib/create/publicEditor'), { voiceModeFields } = t.m('lib/cinematic/filmVoice2511')
  const entry = filmEntry(q, conta() === null, true)
  const tela = () => React.createElement(t.m('components/create/StudioNaMoldura').default, { showFilmStyle: true, caixaNova: true, fluxoA: true, entry,
    motor: 'seedance', campanha: 'create_film', ideiaInicial: entry.text, initialVoiceMode: voiceModeFields(q.voice_mode).voice_mode })
  await t.montar(tela())
  t.redesenhar = () => t.montar(tela())
  t.voz = () => (/Characters talk/.test(t.texto(t.um(chip, 'voz'))) ? 'characters' : 'narrator')
  t.ideia = () => t.um(caixa, 'ideia').props.value
  t.escolher = async nome => { await t.clicar(chip, 'voz'); await t.clicar(opcao(nome), nome) }
  return t
}
const guardado = async (nome, q = {}, extra) => { // um rascunho da aba com a história e a voz escolhida
  const sessao = new Map(), t = await film(sessao, q, extra)
  await t.escrever(caixa, historia)
  if (nome) await t.escolher(nome)
  return { sessao, t }
}
async function prova(fontes = {}) {
  const f = { fontes }
  { const { sessao, t } = await guardado('Characters talk', {}, f)
    assert.equal(t.voz(), 'characters', 'tap')
    const volta = await film(sessao, {}, f)
    assert.deepEqual([volta.voz(), volta.ideia()], ['characters', historia], 'same tab, no voice in the link: the draft comes back whole')
    const link = await film(sessao, { voice_mode: 'narrator' }, f)
    assert.deepEqual([link.voz(), link.ideia()], ['narrator', historia], 'a new link asking for the narrator') }
  { const { sessao } = await guardado('', {}, f)
    const link = await film(sessao, { voice_mode: 'characters' }, f)
    assert.deepEqual([link.voz(), link.ideia()], ['characters', historia], 'a new link asking for characters') }
  { const { sessao, t } = await guardado('Narrator', { voice_mode: 'characters' }, f)
    assert.equal(t.voz(), 'narrator')
    const recarga = await film(sessao, { voice_mode: 'characters' }, f)
    assert.deepEqual([recarga.voz(), recarga.ideia()], ['narrator', historia], 'reload of the same link keeps the later tap') }
  { let quem = 'a'
    const conta = () => quem, { sessao } = await guardado('Characters talk', {}, { fontes, conta })
    quem = undefined
    const t = await film(sessao, {}, { fontes, conta }) // a conta ainda não foi reconhecida
    await t.escolher('Narrator')
    quem = 'a'
    await t.redesenhar()
    assert.deepEqual([t.voz(), t.ideia()], ['narrator', historia], 'a tap made before the account is known') }
}
await prova()
const fonte = fs.readFileSync(new URL('../' + TELA, import.meta.url), 'utf8').replace(/\r\n/g, '\n')
const muda = (de, para) => { assert.equal(fonte.split(de).length, 2, 'planted defect has one target: ' + de); return { [TELA]: fonte.replace(de, () => para) } }
let pegos = 0
for (const [de, para] of [
  ['    voiceTap.current = next\n', ''],
  ["comAjustes?.vozDoLink !== initialVoiceMode ? initialVoiceMode : null", 'false ? initialVoiceMode : null'],
  ["comAjustes?.vozDoLink !== initialVoiceMode ? initialVoiceMode : null", 'true ? initialVoiceMode : null'],
  ["...(initialVoiceMode ? { vozDoLink: initialVoiceMode } : {})", ''],
  ["Boolean(comAjustes.dialogue) !== (vozNova === 'characters')", 'false'],
]) { await assert.rejects(prova(muda(de, para)), assert.AssertionError, de); pegos++ }
console.log(`PASS last explicit voice choice wins; ${pegos}/5 planted defects caught`)
