// Film · StudioSimples, FilmeNoFluxo e fluxoA/Palco reais, sem navegador, rede ou banco.
import assert from 'node:assert/strict'
import React from 'react'
import { abrir } from './test-support/tela-viva-2312.mjs'

let falhas = 0
async function caso(item, verificar) {
  try { await verificar() }
  catch (erro) { falhas++; console.error('Falha no item ' + item, erro) }
}

const caixa = p => p.id === 'cx-ideia', chip = id => p => p['data-cx-chip'] === id
const texto = 'A paper boat floats into an upside-down city.'
const valor = t => t.um(caixa, 'ideia').props.value
async function film(sessao, { conta = 'a', local, q = {}, credito, proximo, oferta, lendo } = {}) {
  const t = abrir({ sessao, local, credito, conta: () => conta, soQuandoMuda: true, comoNoNavegador: true })
  t.m('next/link').default = props => React.createElement('a', props)
  t.m('@/lib/analytics').editorSignupAttribution = () => new URLSearchParams()
  window.location.origin = 'https://x.test'
  window.location.search = '?' + new URLSearchParams(q)
  window.location.href = window.location.origin + '/create/film' + window.location.search
  window.history.replaceState = (_, __, next) => {
    const url = new URL(next, window.location.href)
    window.location.href = url.href
    window.location.search = url.search
  }
  globalThis.Element = class { closest() { return this } }
  document.addEventListener = (tipo, fn, captura) => {
    if (tipo === 'click' && captura === true) t.sair = pathname => fn({ button: 0, preventDefault() {},
      target: Object.assign(new Element(), { pathname, origin: window.location.origin, href: window.location.origin + pathname }) })
  }
  window.location.assign = u => t.log.pushes.push(u)
  const responder = globalThis.fetch
  if (lendo) globalThis.fetch = url => url === '/api/credits' ? new Promise(() => {}) : responder(url)
  if (oferta) {
    const modulo = t.m('components/billing/BuyCreditsEntry'), Botao = modulo.default
    modulo.default = props => { if (props.surface === 'create_film_top') t.compra = props; return React.createElement(Botao, props) }
    globalThis.fetch = async url => String(url).includes('recarga-assinante')
      ? { ok: true, json: async () => ({ show: true, go: '/exemplo', qa: false }) } : responder(url)
  }
  if (proximo) globalThis.fetch = async url => url === '/api/create/next-episode'
    ? { ok: true, json: async () => ({ dono: conta, proximo }) } : responder(url)
  const entry = t.m('lib/create/publicEditor').filmEntry(q, conta === null, true)
  await t.montar(React.createElement(t.m('components/create/StudioNaMoldura').default,
    { showFilmStyle: true, proximoNaCaixa: Boolean(proximo), caixaNova: true, fluxoA: true, entry, motor: 'seedance', campanha: 'create_film', ideiaInicial: entry.text }))
  return t
}

await caso(6, async () => {
  const sessao = new Map(), local = new Map(), t = await film(sessao, { conta: null, local })
  const login = p => p['data-fa-login'] != null
  assert.equal(t.um(login, 'Log in').props.href, '/login?redirect=/create/film')
  await t.escrever(caixa, texto)
  const link = t.um(login).props
  if (link.onClick) await t.clicar(login, 'Log in')
  const url = new URL(t.log.pushes[0] ?? link.href, 'https://x.test'), destino = url.searchParams.get('redirect')
  assert.equal(url.pathname, '/login')
  assert.match(destino, /^\/create\/film\?draft=[a-f0-9-]{36}&resume=1$/)
  const q = Object.fromEntries(new URL(destino, url).searchParams)
  t.m('lib/create/publicEditor').bindHomeFilmPasswordLogin(destino, 'a')
  assert.equal(valor(await film(sessao, { local, q })), texto)
  assert.equal(valor(await film(sessao, { local, q, conta: 'b' })), '')
  const semDisco = await film(new Map(), { conta: null })
  await semDisco.escrever(caixa, texto)
  localStorage.setItem = () => { throw Error('storage blocked') }
  await semDisco.clicar(login)
  assert.equal(semDisco.log.pushes.length, 0)
  assert.equal(valor(semDisco), texto)
  assert.match(semDisco.texto(semDisco.um(p => p.role === 'alert')), /storage/)
  await semDisco.escrever(caixa, texto.repeat(500))
  await semDisco.clicar(login)
  assert.match(semDisco.texto(semDisco.um(p => p.role === 'alert')), /Shorten/)
  assert.equal(valor(semDisco), texto.repeat(500))
  // O segundo toque não prende: o link comum segue para o login, com o texto ainda na caixa.
  let preso = false
  semDisco.um(login).props.onClick({ preventDefault() { preso = true } })
  assert.equal(preso, false, 'o Log in ficou preso depois do aviso')
  await semDisco.escrever(caixa, texto)
  semDisco.um(login).props.onClick({ preventDefault() { preso = true } })
  assert.equal(preso, true, 'texto novo tenta guardar outra vez')
  console.log('6 · Log in, dono do rascunho, falha de armazenamento e limite')
})

await caso(7, async () => {
  const sessao = new Map(), local = new Map()
  const t = await film(sessao, { conta: null, local })
  const salvar = text => Object.fromEntries(t.m('lib/create/publicEditor').saveGuestFilmDraft({
    text, duration: 35, engine: 'seedance', language: 'en', aspect: '9:16', verbatim: false, dialogue: null,
  }, localStorage))
  const q = salvar(texto), outra = salvar('Another story')
  const voltou = await film(sessao, { local, q })
  assert.equal(valor(voltou), texto)
  const editado = texto + ' Then it begins to snow.'
  await voltou.escrever(caixa, editado)
  await voltou.clicar(p => p['data-sv-tipo'] === 'animated3d')
  assert.equal(valor(await film(sessao, { local, q })), editado)
  assert.equal(valor(await film(sessao, { local, q, conta: 'b' })), '')
  assert.equal(valor(await film(sessao)), editado)
  const releu = await film(sessao, { local, q })
  assert.equal(valor(releu), editado)
  assert.equal(releu.um(p => p['data-sv-tipo'] === 'animated3d').props['aria-pressed'], true)
  await releu.escrever(caixa, '')
  assert.equal(valor(await film(sessao, { local, q })), '')
  assert.equal(valor(await film(sessao, { local, q: outra })), 'Another story')
  console.log('7 · edição, estilo, proprietário, exclusão e outra volta')
})

await caso(8, async () => {
  const sessao = new Map(), t = await film(sessao)
  const mais = p => p.className === 'fa-mais-ideias'
  const escolher = async marca => { t.achar(p => p[marca] != null)[0].props.onClick(); await t.assentar() }
  await t.escrever(caixa, texto)
  await t.clicar(mais)
  for (const marca of ['data-cx-ideia', 'data-cx-exemplo']) {
    await escolher(marca)
    assert.equal(valor(t), texto)
    assert.match(t.texto(t.achar(p => p[marca] != null)[0]), /Replace your text\?/)
  }
  t.um(p => p.className === 'fa-ideias').props.onClose()
  await t.assentar()
  assert.equal(valor(t), texto)
  const r = await film(sessao)
  assert.equal(valor(r), texto)
  await r.clicar(mais)
  const ideia = r.achar(p => p['data-cx-ideia'] != null)[0], id = ideia.props['data-cx-ideia']
  for (let n = 0; n < 2; n++) await r.clicar(p => p['data-cx-ideia'] === id)
  assert.equal(valor(r), r.texto(ideia))
  assert.equal(valor(await film(sessao)), valor(r))
  console.log('8 · pedir confirmação, trocar de carta, voltar e aceitar')
})

await caso(9, async () => {
  const hd = { credits: 200, plan: 'pro', hasPaid: true, hd1080: true }
  const sessao = new Map(), t = await film(sessao, { credito: hd })
  const qualidade = chip('qualidade')
  await t.escrever(caixa, texto)
  await t.clicar(qualidade)
  await t.clicar(p => p['data-studio-hd'] === '1080')
  assert.equal(t.m('lib/create/ideiaDaAba2512').ideiaDaAba('a')?.ajustes?.hd1080, true)
  for (const pathname of ['/library', '/pricing']) {
    t.sair(pathname)
    const volta = t.m('lib/create/editorCheckoutReturn1112').editorCheckoutHref()
    const id = new URL(window.location.href).searchParams.get('checkout_return')
    assert.match(id, /^[a-f0-9-]{36}$/)
    assert.ok(!window.location.search.includes('prompt='))
    if (pathname === '/pricing') assert.equal(new URL(volta, window.location.origin).searchParams.get('checkout_return'), id)
    assert.equal(t.m('lib/create/libraryFilmDraft').peekFilmDraft('outra', id), null)
    assert.equal(t.m('lib/create/libraryFilmDraft').takeLibraryFilmDraft('a', id)?.hd1080, true, pathname)
  }
  const lendo = await film(sessao, { lendo: true })
  lendo.sair('/library')
  assert.equal(lendo.m('lib/create/libraryFilmDraft').takeLibraryFilmDraft('a', new URL(window.location.href).searchParams.get('checkout_return'))?.hd1080, true)
  for (let i = 0; i < 2; i++) {
    const r = await film(sessao, { credito: hd })
    assert.equal(r.texto(r.um(qualidade)), '1080p picture')
  }
  const r = await film(sessao, { credito: hd })
  await r.clicar(qualidade)
  await r.clicar(p => p['data-studio-engine'] === 'seedance')
  const normal = await film(sessao, { credito: hd })
  assert.doesNotMatch(normal.texto(normal.um(qualidade)), /1080/)
  console.log('9 · só mudar HD, Library, planos, duas recargas e volta ao padrão')
})

await caso(15, async () => {
  const sessao = new Map()
  const episodio = numero => ({ numero, serie: 'Paper city', texto, ajustes: { seconds: 15, look: 'photoreal' },
    filme: { id: 'film-' + numero, titulo: 'The boat', video: '/example.mp4', poster: null } })
  const credito = { credits: 200, plan: 'pro', hasPaid: true, hd1080: true }
  const tamanho = t => t.texto(t.um(chip('duracao')))
  for (const numero of [2, 3]) {
    const proximo = episodio(numero), t = await film(sessao, { proximo, credito })
    assert.match(tamanho(t), /^15 s/)
    assert.equal(valor(t), texto)
    await t.clicar(chip('duracao'))
    await t.clicar(p => p.onClick && t.texto({ props: p }).startsWith('45 s'))
    await t.clicar(p => p['data-sv-tipo'] === 'animated3d')
    assert.doesNotMatch(t.texto(t.um(chip('qualidade'))), /1080/)
    await t.clicar(chip('qualidade'))
    await t.clicar(p => p['data-studio-hd'] === '1080')
    assert.equal(sessao.has('kineo:ideia-da-aba'), false)
    const r = await film(sessao, { proximo, credito })
    assert.match(tamanho(r), /^45 s/)
    assert.equal(r.texto(r.um(chip('qualidade'))), '1080p picture')
    assert.equal(r.um(p => p['data-sv-tipo'] === 'animated3d').props['aria-pressed'], true)
    assert.match(r.texto(r.um(p => p['data-proximo'] != null)), new RegExp('Episode ' + numero))
    assert.equal(valor(r), texto)
  }
  console.log('15 · ajustes separados para os episódios 2 e 3 com a sugestão intacta')
})

await caso(1, async () => {
  const sessao = new Map(), t = await film(sessao, { oferta: true })
  const longo = texto.padEnd(1201, 'x')
  await t.escrever(caixa, longo.slice(0, 1200))
  assert.equal(t.compra.idea, longo.slice(0, 1200))
  await t.escrever(caixa, longo)
  assert.match(t.texto(t.um(p => p['data-kineo'] === 'buy-credits-entry')), /Buy credits$/)
  assert.equal(t.compra.idea, null, 'nenhum fragmento do roteiro longo na volta da compra')
  assert.equal(valor(await film(sessao)), longo)
  console.log('1 · limite do topo, roteiro integral na aba e nenhum clique de compra')
})

await caso(2, async () => {
  for (const show of [false, true, 'erro']) {
    const t = abrir()
    let concluir
    globalThis.fetch = () => new Promise(resolve => { concluir = () => resolve({ ok: show !== 'erro', json: async () => ({ show, go: '/exemplo', qa: false }) }) })
    const contaPaga = t.m('lib/create/filmNaMoldura').contaPagaDoSaldo({ hasPaid: true })
    const botoes = () => t.achar(p => p.href === '/pricing' || p['data-kineo'] === 'buy-credits-entry').map(t.texto)
    await t.montar(React.createElement(t.m('components/fluxoA/PedidoParado').default, { c: { contaPaga, texto }, parado: { faltam: 1 } }))
    assert.deepEqual(botoes(), [])
    concluir()
    await t.assentar()
    assert.deepEqual(botoes(), [show === true ? 'Buy credits' : 'View plans'])
  }
  console.log('2 · PedidoParado e BuyCreditsEntry, resposta negativa, elegível e indisponível')
})

await caso(21, async () => {
  const t = await film(new Map()), responder = globalThis.fetch
  let vezes = 0
  globalThis.fetch = async url => {
    if (url !== '/api/me/credits') return responder(url)
    vezes++
    if (vezes === 1) throw Error('offline')
    if (vezes === 2) return { ok: false, status: 503 }
    return { ok: true, json: async () => ({ plan: 'pro', credits: 200 }) }
  }
  const qualidade = chip('qualidade'), repetir = p => p.children === 'Retry'
  await t.clicar(qualidade)
  assert.equal(vezes, 1)
  await t.clicar(repetir)
  assert.equal(vezes, 2)
  assert.equal(t.achar(repetir).length, 1)
  await t.clicar(qualidade)
  await t.clicar(qualidade)
  assert.equal(vezes, 3)
  assert.equal(t.achar(repetir).length, 0)
  assert.ok(t.achar(p => p['data-studio-engine'] && p['data-studio-engine'] !== 'seedance').length)
  await t.clicar(qualidade)
  await t.clicar(qualidade)
  assert.equal(vezes, 3)
  console.log('21 · falha de rede, Retry, erro HTTP, reabertura e leitura já concluída')
})

if (falhas) process.exitCode = 1
