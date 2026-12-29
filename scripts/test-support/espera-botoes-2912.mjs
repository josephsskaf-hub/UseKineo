// A sala, o botão e o editor de destino são os reais. A sonda, o tempo e o navegador são locais.
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { createElement } from 'react'
import { criar, cenasNoMotor, GERACAO as A, GERACAO_B as B, foto } from '../test-filme-em-andamento-na-criacao-2812.mjs'
import { FILMES, le } from './pessoa-na-tela-2712.mjs'
import { abrir } from './tela-viva-2312.mjs'

const ideiaA = 'A snow fox finds three blue spoons in a basket.'
const ideiaB = 'A green bus floats over the train station.'
const roteiro = 'Fynn takes the spoons to the lake. One by one, they turn into blue fish and swim away.'
const recusa = { state: 'failed', generationId: A, qualityCheckFailed: true, reason: 'quality_check_failed', refunded: true, refundConfirmed: true, claimReleased: true }
const gravar = (t, onde, id, texto, conta = 'u1') => {
  const m = t.aba.m('lib/create/ideiaPorFilme2912')
  const salvo = onde === 'film'
    ? m.guardarIdeiaDoFilme(conta, id, { text: texto, duration: 35, engine: 'seedance', aspect: '16:9', language: 'en', verbatim: false, dialogue: null, camera: 'orbit', look: 'anime', hd1080: true })
    : m.guardarIdeiaDoDesenho(conta, id, { character: 'fynn', idea: texto, ideaId: null, language: 'en', duration: 35, captions: false, stage: 'review', script: roteiro, caption: 'Three spoons' })
  assert.equal(salvo, true, 'o pedido foi guardado no navegador')
}

async function editar(onde, troca) {
  const t = await criar(cenasNoMotor(), { onde, escreve: ideiaB, srv: { plano: true }, troca })
  gravar(t, onde, A, ideiaA)
  gravar(t, onde, B, ideiaB)
  gravar(t, onde, A, 'Different account', 'u2')
  await t.toca()
  t.srv.ativo = recusa
  await t.sonda()
  assert.equal(t.campo().props.value, ideiaB, 'a recusa não sobrescreve o que estava na caixa')
  assert.match(t.texto(t.sala()), new RegExp(A))
  await t.clica(t.botao(/^Edit my idea$/), 'editar a ideia recusada')
  assert.equal(t.idas.length, 1)
  const destino = new URL(t.idas[0], 'https://www.usekineo.com')
  assert.equal(destino.pathname, '/create/' + onde)
  assert.match(destino.search, onde === 'film' ? /^\?checkout_return=[a-f0-9-]{36}$/ : /^\?resume=1&draft=[a-f0-9-]{36}$/)
  assert.equal(t.perguntas(FILMES), 0)
  const sessao = new Map(t.aba.log.sessao), local = Object.fromEntries(t.aba.log.local)
  await t.aba.desmontar()
  await t.instante()
  const editor = await criar({ state: 'none' }, { onde, busca: destino.search, escreve: '', local, sessao, srv: { plano: true } })
  assert.equal(editor.campo().props.value, ideiaA, 'o campo editável recupera a ideia A')
  if (onde === 'cartoon') {
    assert.ok(editor.acha(p => p['data-cx-chip'] === 'personagem').some(n => editor.texto(n).includes('Fynn')))
    await editor.clica(editor.acha(p => p['data-testid'] === 'fluxo-ideia-segue')[0], 'continuar sem mudar a ideia')
    assert.equal(editor.campo().props.value, roteiro, 'a história já revisada fica inteira')
    assert.equal(editor.perguntas('/api/kids-cartoon/story'), 0)
  }
  assert.equal(editor.perguntas(FILMES), 0, 'editar não gera outro filme')
}

async function semRascunho() {
  const t = await criar(cenasNoMotor(), { escreve: ideiaB })
  gravar(t, 'film', A, ideiaA, 'u2')
  gravar(t, 'film', B, ideiaB)
  await t.toca()
  t.srv.ativo = recusa
  await t.sonda()
  const aviso = t.texto(t.sala())
  assert.match(aviso, /draft for this film is unavailable/)
  assert.match(aviso, /Contact support/)
  assert.match(aviso, /Open Library/)
  assert.equal(t.botao(/^Edit my idea$/), undefined)
  assert.equal(t.campo().props.value, ideiaB)
  assert.deepEqual(t.idas, [])
  await t.fecha()
}

async function volta(onde, troca) {
  const ativo = cenasNoMotor()
  const t = await criar(ativo, { onde, escreve: ideiaB, troca, srv: {
    fotosDe: { [A]: [{ cena: 1, url: foto('a') }], [B]: [{ cena: 1, url: foto('b') }] },
  } })
  await t.toca()
  await t.assenta()
  assert.deepEqual(t.quadros(), [foto('a')])
  // O primeiro retorno da sonda ainda tem o mesmo horário e etapa.
  // A lista já tem B, mas demora. Nenhuma foto de A pode esperar por ela.
  let soltar
  t.srv.espera = new Promise(ok => { soltar = ok })
  t.srv.lista = { films: [{ id: B, started_at: ativo.started_at, stage: 'scenes' }] }
  await t.voltaAAba()
  assert.deepEqual(t.quadros(), [], 'as fotos de A saem mesmo antes de B responder')
  soltar()
  await t.assenta(8)
  assert.deepEqual(t.quadros(), [foto('b')], 'voltou à aba e só aparecem as fotos de B')
  assert.equal(t.campo().props.value, ideiaB)
  assert.equal(t.perguntas(FILMES), 0)
  await t.fecha()
}

async function previa(troca) {
  const fontes = { 'lib/growth/openFilmCheckout2312.ts': 'export function openFilmCheckout(href: string) { window.location.assign(href) }' }
  if (troca) fontes[troca[1]] = le(troca[1], troca)
  const aba = abrir({ fontes, comoNoNavegador: true, soQuandoMuda: true })
  const origin = 'https://www.usekineo.com', href = s => new URL(s, origin)
  const idas = [], corpos = []
  Object.assign(window.location, { origin, assign: s => idas.push(href(s)), replace: s => idas.push(href(s)) })
  const salvo = { text: 'Un zorro ágil cruzó la colina. '.repeat(100) + 'FIN', duration: 60, engine: 'hollywood',
    aspect: '16:9', language: 'es', linguaEscolhida: true, verbatim: true, dialogue: null, camera: 'orbit', look: 'anime', hd1080: true }
  const local = aba.m('lib/create/pedidoNaAba2912')
  const recibo = aba.m('lib/create/libraryFilmDraft')
  const planos = aba.m('lib/create/editorAttemptClient')
  const { PREVIA_IDEA_MAX } = aba.m('lib/scenePreview')
  const consulta = new URLSearchParams({ prompt: salvo.text, duration: '60', engine: salvo.engine, language: salvo.language })
  const pedido = href(local.sendFilmRequest('u1', salvo, '/studio/create?' + consulta)).searchParams.get('pedido')
  assert.ok(pedido)
  assert.equal(local.readFilmRequest('u2', pedido), null)
  const projection = { ownerId: 'u1', previewId: A, script: roteiro, scenes: [], language: 'es', left: 0 }
  const go = '/api/scene-preview/pricing-strip?go=1&surface=pricing&preview=' + A
  const ok = data => ({ ok: true, json: async () => data })
  globalThis.fetch = async (url, opt = {}) => {
    if (url === '/api/scene-preview' && opt.method === 'POST') { corpos.push(JSON.parse(opt.body)); return ok(projection) }
    if (url === '/api/scene-preview') return ok({ left: 1, last: { ...projection, idea: ideiaB } })
    if (url === '/api/scene-preview/cta') return ok({})
    assert.match(url, /^\/api\/scene-preview\/pricing-strip\?surface=pricing/)
    return ok({ ...projection, show: true, qa: false, go, idea: 'Un zorro', price: 'test', films: 1 })
  }
  const conferir = destino => {
    assert.equal(destino.pathname, '/create/film')
    assert.match(destino.search, /^\?checkout_return=[a-f0-9-]{36}$/)
    const id = destino.searchParams.get('checkout_return')
    assert.equal(recibo.peekFilmDraft('u2', id), null)
    assert.deepEqual(recibo.peekFilmDraft('u1', id), salvo, 'o editor recebe todas as escolhas e o texto inteiro')
  }
  const Page = aba.m('app/(dashboard)/studio/previa/ScenePreviewClient').default
  await aba.montar(createElement(Page, { initialIdea: '', from: 'generate', ownerId: 'u1', requestId: pedido }))
  assert.equal(aba.um(p => p.id === 'previa-idea').props.value, salvo.text)
  await aba.clicar(p => p.children === 'See free preview', 'pedir prévia')
  assert.deepEqual(corpos, [{ idea: salvo.text.slice(0, PREVIA_IDEA_MAX), language: 'es' }], 'somente a prévia usa o resumo')
  assert.equal(aba.texto(aba.um((_, tag) => tag === 'pre')), salvo.text)
  await aba.clicar(p => p.children === 'Edit idea', 'editar original')
  conferir(idas.pop())
  await aba.clicar(p => p['data-testid'] === 'scene-preview-to-film', 'abrir planos')
  const destino = href(window.location.href)
  assert.equal(destino.pathname, '/pricing')
  assert.equal(destino.searchParams.get('preview'), A)
  assert.ok(destino.searchParams.has('editor_attempt'))
  assert.equal(destino.searchParams.has('prompt'), false)
  assert.equal(planos.purchasedEditorHref(destino.searchParams, 'u2'), null)
  conferir(href(planos.purchasedEditorHref(destino.searchParams, 'u1')))
  await aba.desmontar()
  window.location.search = destino.search
  await aba.montar(createElement(aba.m('components/PreviewPricingStrip').default))
  const botao = aba.um(p => p['data-testid'] === 'region-preview-pricing-cta', 'Starter da prévia').props
  botao.onClick({ preventDefault() {}, currentTarget: { getAttribute: () => botao.href } })
  const tentativa = idas.pop().searchParams
  assert.equal(tentativa.get('editor_attempt'), destino.searchParams.get('editor_attempt'))
  conferir(href(planos.purchasedEditorHref(tentativa, 'u1')))
  await aba.desmontar()
  await aba.montar(createElement(aba.m('components/ScenePreviewResumeBanner').default, { ownerId: 'u1' }))
  const banner = href(aba.um((_, tag) => tag === 'a', 'retomar no aviso').props.href)
  assert.notEqual(banner.searchParams.get('checkout_return'), A, 'retomar pelo aviso não consome o recibo')
  conferir(banner)
  await aba.desmontar()
  globalThis.fetch = async url => url === '/api/scene-preview' ? ok({ left: 0, last: projection }) : ok({})
  await aba.montar(createElement(Page, { initialIdea: '', from: 'generate', ownerId: 'u1', requestId: pedido }))
  await aba.clicar(p => p['data-testid'] === 'scene-preview-limit-plans', 'seguir sem a prévia antiga')
  const semPrevia = href(window.location.href).searchParams
  assert.equal(semPrevia.has('preview'), false)
  assert.notEqual(semPrevia.get('from'), 'scene_preview')
  conferir(href(planos.purchasedEditorHref(semPrevia, 'u1')))
  await aba.desmontar()
}

export async function testarEspera2912() {
  const anterior = { setInterval, clearInterval }, fala = [console.error, console.warn]
  try {
    await previa()
    await assert.rejects(previa([
      'trunca o roteiro no editor', 'app/(dashboard)/studio/previa/ScenePreviewClient.tsx',
      'return { ...order.draft, text, verbatim:', 'return { ...order.draft, text: text.slice(0, PREVIA_IDEA_MAX), verbatim:',
    ]), { code: 'ERR_ASSERTION', message: /o editor recebe todas as escolhas e o texto inteiro/ })
    console.log('Prévia · só o resumo tem limite. Editor, planos, Starter e aviso recuperam o roteiro completo da conta. Contraprova acusada.')
    for (const onde of ['film', 'cartoon']) {
      await editar(onde)
      await volta(onde)
    }
    await semRascunho()
    await assert.rejects(editar('film', [
      'edita a geração mais nova', 'components/fluxoA/FilmeEmAndamento.tsx',
      'const destino = editarIdeiaDoFilme(conta, recusada)', "const destino = editarIdeiaDoFilme(conta, '" + B + "')",
    ]), { code: 'ERR_ASSERTION', message: /o campo editável recupera a ideia A/ })
    await assert.rejects(volta('cartoon', [
      'não relê a geração ao voltar', 'lib/create/useFilmeEmAndamento2812.ts',
      "if (document.visibilityState !== 'hidden') setVolta(n => n + 1)", '',
    ]), { code: 'ERR_ASSERTION', message: /voltou à aba e só aparecem as fotos de B/ })
    console.log('Espera · Film e Cartoon recuperam A, troca de aba mostra B, outra conta não recebe o texto. Duas contraprovas detectadas.')
  } finally {
    Object.assign(globalThis, anterior)
    ;[console.error, console.warn] = fala
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  await testarEspera2912()
  process.exit(0)
}
