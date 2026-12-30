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
async function film(sessao, q = {}, { fontes = {}, conta = () => null, proximo } = {}) {
  const t = abrir({ sessao, local: new Map(), conta, fontes, soQuandoMuda: true, comoNoNavegador: true })
  t.m('next/link').default = props => React.createElement('a', props)
  t.m('@/lib/analytics').editorSignupAttribution = () => new URLSearchParams()
  window.location.origin = 'https://x.test'
  window.location.search = '?' + new URLSearchParams(q)
  window.location.href = window.location.origin + '/create/film' + window.location.search
  window.history.replaceState = (_, __, next) => {
    if (!next) return
    const url = new URL(next, window.location.href)
    Object.assign(window.location, { href: url.href, search: url.search })
  }
  window.location.assign = () => {}
  if (proximo) {
    const anterior = globalThis.fetch
    globalThis.fetch = async url => url === '/api/create/next-episode'
      ? { ok: true, json: async () => ({ dono: conta(), proximo }) } : anterior(url)
  }
  globalThis.Element = class { closest() { return this } }
  const clicks = new Set()
  document.addEventListener = (nome, f) => { if (nome === 'click') clicks.add(f) }
  document.removeEventListener = (nome, f) => { if (nome === 'click') clicks.delete(f) }
  t.sair = pathname => {
    const target = Object.assign(new Element(), { pathname, origin: window.location.origin, href: window.location.origin + pathname })
    for (const f of clicks) f({ target, button: 0, preventDefault() {} })
    return Object.fromEntries(new URLSearchParams(window.location.search))
  }
  const { filmEntry } = t.m('lib/create/publicEditor'), { voiceModeFields } = t.m('lib/cinematic/filmVoice2511')
  const entry = filmEntry(q, conta() === null, true)
  const tela = () => React.createElement(t.m('components/create/StudioNaMoldura').default, { showFilmStyle: true, caixaNova: true, fluxoA: true, proximoNaCaixa: !!proximo, entry,
    motor: 'seedance', campanha: 'create_film', ideiaInicial: entry.text, initialVoiceMode: voiceModeFields(q.voice_mode).voice_mode })
  await t.montar(tela())
  t.redesenhar = () => t.montar(tela())
  t.voz = () => (/Characters talk/.test(t.texto(t.um(chip, 'voz'))) ? 'characters' : 'narrator')
  t.ideia = () => t.um(caixa, 'ideia').props.value
  t.escolher = async nome => {
    if (!t.achar(opcao(nome)).length) await t.clicar(chip, 'voz')
    await t.clicar(opcao(nome), nome)
  }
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
const pedido = 'lib/create/pedidoNaAba2912.ts'
const editor = 'lib/create/libraryFilmDraft'
const dono = 'conta-de-teste', conta = () => dono
const opcoes = { engine: 'seedance', duration: 15, aspect: '9:16', language: 'en', look: 'photoreal' }
const rascunho = voz => ({ ...opcoes, text: historia, verbatim: false, dialogue: voz === 'characters' ? opcoes : null })
const pares = [['characters','Narrator','narrator'], ['narrator','Characters talk','characters']]
const conferir = (t, voz, texto = historia) => assert.deepEqual([t.voz(), t.ideia()], [voz, texto])

async function planos(fontes = {}) {
  for (const [antes, toque, depois] of pares) {
    const extra = { fontes, conta }, { sessao, t } = await guardado(toque, { voice_mode: antes }, extra)
    const q = t.sair('/pricing')
    assert.ok(q.checkout_return)
    const volta = await film(sessao, q, extra)
    conferir(volta, depois)
    assert.equal(volta.m(editor).peekFilmDraft(dono, q.checkout_return), null)
    const reload = await film(sessao, q, extra)
    conferir(reload, depois)
    conferir(await film(sessao, q, extra), depois)
    conferir(await film(new Map(), q, extra), antes, '')
    conferir(await film(new Map(sessao), q, { fontes, conta: () => 'outra' }), antes, '')
    conferir(await film(new Map(sessao), { ...q, checkout_return: crypto.randomUUID() }, extra), antes, '')
  }
}
async function voltar(fontes = {}) {
  for (const [antes, toque, depois] of pares) {
    const { sessao, t } = await guardado(toque, { voice_mode: antes }, { fontes, conta })
    const historico = t.sair('/library')
    assert.ok(historico.checkout_return)
    const tela = await film(sessao,historico,{ fontes, conta })
    conferir(tela,depois)
    await tela.escolher(antes === 'characters' ? 'Characters talk' : 'Narrator')
    conferir(await film(sessao,historico,{ fontes, conta }),antes)
  }
}
async function pagamento(fontes = {}) {
  const sessao = new Map(), t = abrir({ sessao, fontes }), id = crypto.randomUUID()
  const q = { checkout_return:id, voice_mode:'narrator' }
  assert.ok(t.m(editor).leaveFilmForLibrary(dono, { ...rascunho('characters'), retomadaPaga:true }, id))
  // Se a cópia na aba não couber, o recibo de retorno deve sobreviver.
  const gravar = sessao.set.bind(sessao)
  sessao.set = (k,v) => { if (k === 'kineo:ideia-da-aba') throw Error('quota'); return gravar(k,v) }
  const inicial = await film(sessao,q,{conta,fontes})
  conferir(inicial,'characters')
  assert.ok(inicial.m(editor).peekFilmDraft(dono,id))
  sessao.set = gravar
  conferir(await film(sessao,q,{conta,fontes}),'characters')
  conferir(await film(sessao,q,{conta,fontes}),'characters')
}
async function login(fontes = {}) {
  for (const [antes, toque, depois] of pares) {
    const sessao = new Map(), t = abrir({ sessao, fontes })
    const q = Object.fromEntries(t.m('lib/create/publicEditor').saveGuestFilmDraft(rascunho(antes),sessionStorage))
    let quem
    const extra = { fontes, conta: () => quem }
    const caixa = await film(sessao,q,extra)
    await caixa.escolher(toque)
    quem = dono
    await caixa.redesenhar()
    conferir(caixa,depois)
    conferir(await film(sessao,q,extra),depois)
  }
}
async function toqueNosPlanos(fontes = {}) {
  for (const [antes, toque, depois] of pares) {
    const sessao = new Map(), t = abrir({ sessao, fontes }), checkout_return = crypto.randomUUID()
    assert.ok(t.m(editor).leaveFilmForLibrary(dono,rascunho(antes),checkout_return))
    let quem
    const q = { checkout_return, voice_mode: antes }, extra = { fontes, conta: () => quem }
    const caixa = await film(sessao,q,extra)
    await caixa.escolher(toque)
    quem = dono
    await caixa.redesenhar()
    conferir(caixa,depois)
    conferir(await film(sessao,q,extra),depois)
  }
}
async function recusa(fontes = {}) {
  const sessao = new Map(), t = abrir({ sessao, fontes }), texto = 'A'.repeat(5999)+'Z'
  const q = { voice_mode:'characters' }
  const r = { ...rascunho('narrator'), text:texto, verbatim:true }
  assert.ok(t.m('lib/create/paradaNoEditor2812').guardarParada({ dono, aviso:'Edit', motivo:'analyze_prompt_too_long',
    idioma:'en', assinante:true, rascunho:r }, '/create/film?voice_mode=characters'))
  conferir(await film(sessao,q,{conta,fontes}),'narrator',texto)
  conferir(await film(sessao,q,{conta,fontes}),'narrator',texto)
}
async function episodio(fontes = {}) {
  const id = crypto.randomUUID(), sessao = new Map()
  const proximo = { filme:{id,titulo:'The lemon',video:'/film.mp4'}, serie:'The lemon', numero:2, texto:historia,
    ajustes:{voiceMode:'characters',engine:'seedance',seconds:15,language:'en',aspect:'9:16',look:'photoreal'} }
  const extra = { fontes, conta, proximo }
  const nova = new Map(), q = { voice_mode:'narrator' }
  const peloLink = await film(nova,q,extra)
  conferir(peloLink,'narrator')
  await peloLink.escolher('Characters talk')
  conferir(await film(nova,q,extra),'characters')
  const t = await film(sessao,{},extra)
  conferir(t,'characters')
  await t.escolher('Narrator')
  const volta = await film(sessao,{},extra)
  conferir(volta,'narrator')
  await volta.clicar(p=>p['data-testid']==='studio-simple-generate','Generate')
  assert.equal(volta.m('lib/create/proximoNaCaixa2612').proximoDaAba(dono).proximo.ajustes.voiceMode,'narrator')
}
async function links(fontes = {}) {
  for (const [antes, toque, depois] of pares) {
    const q = { prompt:historia, voice_mode:antes }, sessao = new Map(), extra = { conta, fontes }
    const t = await film(sessao,q,extra)
    conferir(t,antes)
    await t.escolher(toque)
    conferir(await film(sessao,q,extra),depois)
    conferir(await film(new Map(),q,extra),antes)
  }
}
const revisao = { ...opcoes, kind:'review', voice:'characters', idea:historia, script:'We can share the lemon.',
  scriptMode:'ai', edits:null, open:null, origin:null, translation:null, source:null }
async function voltarDaRevisao(fontes = {}) {
  const q = { voice_mode:'characters' }, extra = { fontes, conta }
  for (const editou of [false,true]) {
    const { sessao, t } = await guardado('Characters talk',q,extra)
    const api = t.m(pedido)
    await t.clicar(p=>p['data-testid']==='studio-simple-generate','Generate')
    const k = [...sessao.keys()].find(k=>k.startsWith('kineo:film-request:'))
    assert.ok(k)
    const {id} = JSON.parse(sessao.get(k))
    api.saveFilmReturn(dono,id,revisao)
    if (editou) {
      const outraEdicao = await film(sessao,q,extra)
      await outraEdicao.escolher('Narrator')
      await outraEdicao.escolher('Characters talk')
    }
    api.rememberNarrator(dono,id)
    conferir(await film(sessao,q,extra),editou ? 'characters' : 'narrator')
  }
}
async function revisar(fontes = {}) {
  const sessao = new Map()
  const t = abrir({ sessao, fontes:{ ...fontes, 'app/(dashboard)/generate/GenerateClient.tsx':
    "import React from 'react'; export default function GenerateClient(p){return React.createElement('output',{'data-request':p})}" } })
  const api = t.m(pedido)
  const url = api.sendFilmRequest(dono,rascunho('characters'),'/studio/create?prompt=Map&voice_mode=characters&duration=15&engine=seedance')
  const id = new URL(url,'https://x.test').searchParams.get('pedido')
  window.location.search = url.split('?')[1]
  const k = 'kineo:film-request:' + id, ler = () => JSON.parse(sessao.get(k))
  api.saveFilmReturn(dono,id,revisao)
  const antigo = ler()
  api.rememberNarrator('outra',id)
  assert.deepEqual(ler(),antigo)
  api.rememberNarrator(dono,id)
  assert.equal(ler().at,antigo.at)
  assert.equal(ler().resume.voice,'narrator')
  assert.equal(new URLSearchParams(ler().query).get('voice_mode'),'narrator')
  assert.equal(t.m(editor).peekFilmDraft(dono,id).dialogue,null)
  api.saveFilmReturn(dono,id,{...revisao,open:1})
  assert.equal(ler().resume.voice,'narrator','late review write')
  assert.equal(ler().resume.open,1)
  // Mesmo um registro anterior ao reparo não pode reativar uma revisão falada.
  sessao.set(k,JSON.stringify({...antigo,narratorChosen:true}))
  const salvo = api.readFilmRequest(dono,id)
  assert.deepEqual([salvo.query.get('voice_mode'),salvo.draft.dialogue,salvo.resume.voice],['narrator',null,'narrator'])
  await t.montar(React.createElement(t.m('app/(dashboard)/studio/create/PedidoLocal').default,{ id, initialUserId:dono, initialVoiceMode:'characters' }))
  const props = t.um(p=>p['data-request'],'pedido restaurado').props['data-request']
  assert.deepEqual([props.initialVoiceMode,new URLSearchParams(props.localRequest).get('voice_mode'),props.filmReturn.script],['narrator','narrator',revisao.script])
  t.m(editor).forgetCheckoutDraft(dono,id)
  api.saveFilmReturn(dono,id,revisao)
  assert.equal(ler().resume.voice,'narrator','expired checkout cannot undo explicit choice')
  const novo = crypto.randomUUID()
  window.location.search = '?pedido='+novo
  api.saveFilmReturn(dono,novo,revisao)
  assert.ok(t.m(editor).peekFilmDraft(dono,novo).dialogue,'review after expiry')
  assert.equal(api.readFilmRequest(dono,novo).query.get('voice_mode'),'characters')
}
for (const teste of [planos,voltar,pagamento,login,toqueNosPlanos,recusa,episodio,links,revisar,voltarDaRevisao]) {
  await teste()
  console.log('PASS',teste.name)
}
const defeitos = [
  [TELA,'const local = !(entry.naCriacao','const local = !checkoutId && !(entry.naCriacao',planos],
  [TELA,'const checkoutId = restoredCheckout','const checkoutId = undefined',voltar],
  [TELA,'checkoutId && (local?.ajustes','false && (local?.ajustes',planos],
  [TELA,'if (copia?.checkoutId === checkoutId','if (true || copia?.checkoutId === checkoutId',pagamento],
  [TELA,"if (voiceTap.current === 'characters') return",'',login],
  [TELA,"if (voiceTap.current === 'narrator') return",'',toqueNosPlanos],
  [TELA,"ajustarAoFilme(vozDoLink ?","ajustarAoFilme(false ?",episodio],
  [TELA,"(!mesmo || anterior.ajustes.vozDoLink !== initialVoiceMode)","true",episodio],
  [TELA,"validEditorFilmDraft({ ...anteriorDaAba, text: '' })",'validEditorFilmDraft(anteriorDaAba)',recusa],
  [TELA,'guardarProximoDaAba(actor, { ...proximo, ajustes: { ...proximo.ajustes, voiceMode,','guardarProximoDaAba(actor, { ...proximo, ajustes: { ...proximo.ajustes,',episodio],
  [pedido,"{ ...request.resume, voice: 'narrator' }",'request.resume',revisar],
  [pedido,"stored.narratorChosen === true ? { ...resume","false ? { ...resume",revisar],
  [pedido,'saved.narratorChosen === true ?','false ?',revisar],
  [pedido,'updateCheckoutVoice(owner, id, null)','',revisar],
  [pedido,'narradorNaAba(owner, id)','',voltarDaRevisao],
  ['lib/create/ideiaDaAba2512.ts','v.pedido !== pedido ||','',voltarDaRevisao],
  [pedido,'if (saved?.narratorChosen === true) resume =','if (false) resume =',revisar],
  [pedido,'dialogue: dialogueForReview(resume)','dialogue: null',revisar],
]
for (const [path,de,para,teste] of defeitos) {
  const original = fs.readFileSync(path,'utf8').replace(/\r\n/g,'\n')
  assert.equal(original.split(de).length,2,de)
  await assert.rejects(teste({[path]:original.replace(de,()=>para)}),assert.AssertionError,de)
  pegos++
}
console.log('PASS',pegos,'defeitos detectados')
