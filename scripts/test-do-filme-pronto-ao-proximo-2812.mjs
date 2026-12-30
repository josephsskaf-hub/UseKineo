// A tela usa respostas locais. Nenhum pedido sai do simulador.
import assert from 'node:assert/strict'
import { gerador, pessoa, tela, GERADOR, ESCRITOR, ANALISE, FILMES } from './test-support/pessoa-na-tela-2712.mjs'

const id = '11111111-2222-4333-8444-555555555555'
const roteiro = 'The keeper follows the sound and discovers a second lighthouse under the sea.'
const ponto = "  if (entryView !== 'render') {"
// Só antecipamos a entrega. Os botões, o player e os links são os da tela real.
async function pronto(mais = '', estado = 'pronto') {
  const troca = ['entrega', GERADOR, ponto, `
    window.entregar = () => {
      setPhase('done')
      setPublicVideoId('${id}')
      setFinalVideoUrl('/teste.mp4')
      setAnalysis({ title: 'The keeper' })
      setNextEpisode({ title: 'Under the sea', script: '${roteiro}', parentId: '${id}' })
    }
    ${ponto}`]
  const p = await tela(pessoa(150), GERADOR, { initialUserId: 'u1', initialViralPrompt: 'The keeper', initialChipSeed: .5, fluxoA: true, seedance15: true, filmLook: 'anime' },
    '/studio/create?engine=seedance&duration=60&aspect=16:9&language=pt' + mais, c => {
      if (c === '/api/compose/active') return [{ state: 'none' }]
      if (c !== '/api/season') return null
      if (estado === 'escrevendo') return new Promise(() => {})
      return [{ season: estado === 'falha' ? null : { fromVideoId: id, language: 'en', episodes: [2,3,4].map(n => ({
        n, title: n === 3 ? 'UNDER THE SEA!' : 'Chapter ' + n, seed: 'A new voyage at sea ' + n,
      })) } }]
    }, troca)
  globalThis.requestAnimationFrame = window.requestAnimationFrame
  const react = p.aba.m('react'), original = react.useRef
  const video = { controls: false, loop: true, muted: true, currentTime: 7, readyState: 1,
    focus() {}, async play() { this.played = true } }
  react.useRef = v => {
    const r = original(v)
    if (r.current?.tipo === 'div') r.current.querySelector = s => s === 'video' ? video : null
    return r
  }
  react.useImperativeHandle = (ref, f) => { if (ref) ref.current = f() }
  const aviso = p.aba.m('components/video/FilmReadyNotice1112')
  const reveal = aviso.useFilmReadyReveal
  aviso.useFilmReadyReveal = props => ({ ...reveal(props), visible: true })
  window.entregar()
  await p.assenta()
  p.fala()
  return { p, video }
}

async function recusa(casa) {
  const tela = await gerador(pessoa(150), { casa })
  await tela.ate(() => tela.botao(/create my/i), 'revisão')
  await tela.clica(tela.botao(/create my/i))
  await tela.ate(() => tela.de(FILMES).length, 'pedido simulado')
  tela.fala()
  return tela
}

function lerVolta(a) {
  const destino = new URL(a.idas.at(-1), 'https://example.test')
  assert.equal(destino.pathname, '/create/film')
  assert.equal(destino.searchParams.has('prompt'), false)
  window.location.search = destino.search
  return a.aba.m('lib/create/libraryFilmDraft').takeLibraryFilmDraft('u1', destino.searchParams.get('checkout_return'))
}

async function avisos() {
  let erro = 401
  const t = await gerador(pessoa(150), { casa: c => c === '/api/credits' && erro ? [{}, erro] : null })
  for (const proximo of [500, 0]) {
    const aviso = t.acha(p => p['data-testid'] === 'autoanalyze-credits-hold')[0]
    assert.ok(aviso, 'aviso de saldo visível após HTTP ' + erro)
    assert.match(t.texto(aviso), /couldn't check your credits/)
    assert.equal(t.classe('ff-cortina'), aviso); assert.equal(t.acha(p=>p.className==='ff-giro').length, 0)
    assert.deepEqual([t.de(ESCRITOR), t.de(ANALISE), t.de(FILMES)], [[], [], []])
    erro = proximo
    await t.clica(t.botao(/^Try again$/))
  }
  assert.equal(t.de(ESCRITOR).length, 1)
  assert.equal(t.de(FILMES).length, 0)
  t.fala()
  console.log('20 OK')
  await t.aba.desmontar()

  let consulta
  const saldo = await recusa(c => c === FILMES ? [{ reason: 'credits_held_by_render', needed: 10, balance: 2, error: 'Still held' }, 402] : c === '/api/credits' ? consulta : null)
  for (consulta of [[{}, 500], [{}], [{ credits: 2 }], [{ credits: 10 }]]) {
    const timeout = AbortSignal.timeout
    if (consulta[0].credits === 10) AbortSignal.timeout = undefined
    try { await saldo.clica(saldo.botao(/^Check again$/)) } finally { AbortSignal.timeout = timeout }
    const falhou = consulta[0].credits === undefined
    assert.equal(saldo.acha(a => a.role === 'alert').some(n => /Balance unavailable/.test(saldo.texto(n))), falhou)
    assert.equal(!!saldo.botao(/^Generate now$/), consulta[0].credits === 10)
    assert.equal(saldo.de(FILMES).length, 1)
  }
  await saldo.aba.desmontar()
  console.log('24 OK')
  const original = 'Captain Rosa hears a bell from the abandoned lighthouse. The harbor is silent. She turns toward the sound, and a tiny boat emerges from the fog.'
  const pessoaReal = await recusa(c => c === ESCRITOR ? [{ script: original, language: 'en' }]
    : c === FILMES ? [{ reason: 'real_person_blocked', error: "Hollywood Mode can't depict real people. Describe a fictional person instead." }, 400] : null)
  const antes = pessoaReal.de(FILMES)[0].prompt
  assert.match(antes, /Captain Rosa/)
  await pessoaReal.clica(pessoaReal.botao(/Fix it for me/))
  await pessoaReal.ate(() => pessoaReal.de(FILMES).length === 2, 'reenvio após correção')
  assert.equal(pessoaReal.de(FILMES)[1].prompt, antes.replace('Captain Rosa', 'a fictional period-accurate figure'))
  await pessoaReal.clica(pessoaReal.botao(/Edit my text/))
  assert.ok(lerVolta(pessoaReal).text)
  await pessoaReal.aba.desmontar()
  console.log('25 OK')
}

async function episodios() {
  const { p, video } = await pronto()
  await p.clica(p.classe('film-ready-watch'), 'Watch')
  assert.ok(p.classe('kc-close'))
  assert.deepEqual([video.played, video.controls, video.loop, video.muted, video.currentTime], [true, true, false, false, 0])
  console.log('26 OK')
  const escolhas = p.acha(a => a['data-episodio-pronto'] || a.className === 'kc-custom')
  assert.equal(escolhas.length, 8, 'três episódios e a história própria, na página e no aviso')
  function conferir(href) {
    const q = new URL(href, 'https://example.test').searchParams
    assert.equal(q.get('series_parent'), id)
    assert.equal(q.get('continuation_source'), 'next_episode_button')
    const entrada = p.aba.m('lib/create/publicEditor').filmEntry(Object.fromEntries(q), false, false)
    assert.deepEqual([entrada.aspect, entrada.look], ['16:9', 'anime'])
    return entrada
  }
  for (const a of escolhas.filter(a => a.type === 'a')) conferir(a.props.href)
  assert.equal(escolhas.filter(a => a.type === 'button').length, 2)
  assert.equal(p.classe('episode-story'), undefined)
  assert.equal(p.de('/api/season').length, 1)
  for (const i of [0,4]) {
    assert.match(p.texto(escolhas[i]), /Under the sea/)
    assert.match(p.texto(escolhas[i+1]), /Chapter 2/)
    assert.match(p.texto(escolhas[i+2]), /Chapter 4/)
  }
  console.log('16 OK')
  const conferirRascunho = async (t, botao) => {
    await t.clica(botao)
    const link = new URL(t.aba.log.pushes.at(-1), 'https://example.test')
    assert.equal(link.pathname, '/create/film')
    assert.equal(link.searchParams.has('prompt'), false)
    const draft = t.aba.m('lib/create/libraryFilmDraft').takeLibraryFilmDraft('u1', link.searchParams.get('checkout_return'))
    assert.deepEqual([draft.text,draft.verbatim,draft.origem.episodioDe,draft.aspect,draft.look], [roteiro,true,id,'16:9','anime'])
    assert.equal(t.de('/api/next-episode/studio').length, 0)
  }
  const gravar = window.sessionStorage.setItem
  window.sessionStorage.setItem = () => { throw Error('sem espaço') }
  await p.clica(escolhas[0])
  assert.deepEqual(p.aba.log.pushes, [])
  window.sessionStorage.setItem = gravar
  await conferirRascunho(p, p.botao(/Under the sea.*Try again/))
  console.log('18 OK')
  await p.aba.desmontar()
  for (const estado of ['escrevendo','falha']) {
    const { p: t } = await pronto('', estado)
    assert.equal(t.acha(a => a['data-episodio-pronto']).length, 0)
    assert.equal(t.acha(a => a.className === 'kd-writing').length, estado === 'escrevendo' ? 6 : 0)
    assert.match(t.texto(t.classe('episode-story')), new RegExp(roteiro))
    if (estado === 'falha') await conferirRascunho(t, t.botao(/Edit this continuation/))
    await t.aba.desmontar()
  }
  const { p: mais } = await pronto()
  await mais.clica(mais.botao(/Build the next episode/))
  const [link] = mais.aba.log.pushes
  const entrada = conferir(link)
  assert.match(entrada.text, /The keeper/)
  assert.deepEqual([entrada.duration, entrada.language], [60, 'pt'])
  assert.equal(new URL(link, 'https://example.test').searchParams.get('engine'), 'seedance')
  assert.equal(mais.de(FILMES).length, 0)
  console.log('17 OK')
  await mais.aba.desmontar()
}

async function caixa() {
  const longo = 'The lighthouse shines. '.repeat(190) + 'The last boat comes home.'
  const origem = { series: '1', continuation_source: 'next_episode_button', series_parent: id }
  const digitado = longo + '\n\n[camera: slow cinematic dolly-in toward the subject]'
  const mudar = await gerador(pessoa(150), { texto: digitado, mais: { aspect: '16:9', ...origem } })
  const salvo = { text: longo, camera: 'dolly', duration: 60, aspect: '16:9', language: 'en', verbatim: false, engine: 'seedance', dialogue: null }
  mudar.aba.m('lib/create/saidaDaParede2712').guardarPedidoDaCaixa('u1', digitado, salvo)
  await mudar.clica(mudar.botao(/Change my idea/))
  const ideia = lerVolta(mudar)
  assert.deepEqual([ideia.text, ideia.camera, ideia.aspect, ideia.origem.episodioDe], [longo, 'dolly', '16:9', id])
  mudar.fala()
  await mudar.aba.desmontar()
  const { p: rever } = await pronto('&studio=1&script_mode=verbatim&' + new URLSearchParams(origem))
  rever.acha(a => a['aria-label'] === 'Your idea or script for the next version')[0].props.onChange({ target: { value: longo } })
  await rever.assenta()
  // Texto idêntico num pedido anterior não troca os ajustes da revisão.
  rever.aba.m('lib/create/saidaDaParede2712').guardarPedidoDaCaixa('u1', longo, { ...salvo, aspect: '9:16' })
  await rever.clica(rever.botao(/Review this new version/))
  const recibos = [...rever.aba.log.sessao]
  const d = lerVolta(rever)
  assert.deepEqual([d.text, d.verbatim, d.language, d.duration, d.engine, d.look, d.aspect, d.origem.episodioDe],
    [longo, true, 'pt', 60, 'seedance', 'anime', '16:9', id])
  const semAba = rever.aba.m('lib/create/fluxoDoFilme').rotaDeMudarIdeia(new URLSearchParams(origem), longo)
  assert.equal(new URL(semAba, 'https://example.test').searchParams.get('prompt'), null)
  const url = rever.idas.at(-1)
  await rever.aba.desmontar()
  const entry = rever.aba.m('lib/create/publicEditor').filmEntry(Object.fromEntries(new URL(url, 'https://example.test').searchParams), false, false)
  const caixa = await tela(pessoa(150), 'components/create/StudioNaMoldura.tsx', {
    entry, caixaNova: true, fluxoA: true, showFilmStyle: true, motor: 'seedance', campanha: 'create_film', ideiaInicial: '',
  }, url, () => null, null, recibos)
  assert.equal(caixa.acha(a => a.id === 'cx-ideia')[0].props.value, longo)
  assert.equal(caixa.de(FILMES).length, 0)
  caixa.fala()
  console.log('14 OK')
}

const grupos = { avisos, episodios, caixa }
const grupo = process.argv[2]
if (grupo) {
  assert.ok(Object.hasOwn(grupos, grupo), 'use avisos, episodios ou caixa')
  await grupos[grupo]()
} else {
  for (const executar of Object.values(grupos)) await executar()
}
process.exit(0)
