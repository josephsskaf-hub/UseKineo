// Só dados sintéticos. As telas usam o armazenamento da aba em memória e o escritor recebe JSON fixo.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import React from 'react'
import ts from 'typescript'
import { abrir } from './test-support/tela-viva-2312.mjs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { noFormatoPedido } from './test-support/dupla-formato-3012.mjs'

const g = 'app/(dashboard)/generate/GenerateClient.tsx', s = 'components/studio/StudioSimples.tsx'
const d = 'lib/cinematic/duplaDesenho2812.ts', api = 'app/api/generate-script/route.ts'
const ler = path => readFileSync(path, 'utf8').replace(/\r\n/g, '\n')
const load = createOfflineLoader()
const frances = 'Une tortue verte et un petit oiseau jaune font la course dans la forêt. La tortue gagne la course.'
const ingles = 'A turtle and a bird race to the pond and the bird stops to brag.'
const tilo = 'Tilo, a slow green turtle with a blue cap, and Zip, a tiny yellow bird, race to the pond. Zip stops to brag, and Tilo rolls past him down the hill.'
const cues = ['Zip flutters ahead confidently', 'Tilo starts rolling down the hill', 'Zip pauses, looking surprised', 'Tilo rolls past Zip, smiling']
const linhas = ['I can reach the pond before you!', 'I will take the steep hill instead.', 'Wait, where did you learn that trick?', 'The hill did all the work for me!']
const falantes = [{ name: 'Tilo', role: 'turtle', look: 'a blue cap' }, { name: 'Zip', role: 'bird', look: 'yellow feathers' }]
const json = { speakers: falantes.map(p => ({ ...p, age: 42, gender: 'man', quem_fala: 'original' })),
  shots: cues.map((cue, i) => ({ cue, lines: [{ speaker: i % 2 ? 'Tilo' : 'Zip', line: linhas[i] }], words: linhas[i].split(' ').length })) }
const resultado = await load('lib/cinematic/escritorDeDialogo2511').escreverDialogo2511({
  ideia: tilo, segundos: 15, dupla: true, umPersonagem: true, regua: 'cliente', agora: () => 0, chamar: async corpo => JSON.stringify(noFormatoPedido(corpo, json)),
})
assert.ok(resultado.script, JSON.stringify(resultado.relato))
assert.match(resultado.script, /rolls past Zip, smiling/)

function cenas(fonte) {
  const m = createOfflineLoader({ source: (f, t) => f === d ? fonte : t })(d)
  const dirigir = (texto, nomes, marcas) => m.direcaoDaDupla2812(texto, nomes.map(rotulo => ({ rotulo, aposto: '' })),
    marcas.map((cue, i) => ({ cue, falas: [{ nome: nomes[i % 2] }] })))
  const nomes = ['Tilo', 'Zip']
  const curta = 'Tilo drops a key. Zip runs away.'
  for (const gesto of ['smiling', 'nodding', 'looking thoughtful', 'waving']) {
    const fortes = dirigir(curta, nomes, ['Tilo rolls past Zip, ' + gesto, ...cues.slice(1)])
    assert.match(fortes[0], /rolls past Zip/, 'ação com gesto')
    const poses = dirigir(curta, nomes, ['Tilo ' + gesto, 'Zip smiles', 'Tilo nods', 'Zip ' + gesto])
    assert.ok(poses, 'pose sem substituto')
    assert.match(poses[0], /drops a key/, 'trocar só a pose')
    assert.ok(poses[3].includes(gesto))
  }
  const otto = 'Otto finds it with his nose'
  const encontrar = anterior => dirigir(anterior + '. ' + otto + '.', ['Bramble', 'Otto'], ['Bramble smiles', 'Otto nods'])[1]
  assert.match(encontrar('Bramble hides the pie under a hat'), /Otto finds the pie with his nose/, 'objeto único')
  const parcial = dirigir('Bramble hides a pie. ' + otto + '.', ['Bramble', 'Otto'], ['Bramble smiles', 'Otto waits', 'Bramble hides a pie', otto])
  assert.match(parcial[3], /Otto finds the pie with his nose/)
  assert.match(encontrar('Bramble bakes a cherry pie'), /finds the cherry pie/)
  for (const x of ['Bramble hides a pie and a key', 'Bramble hides a pie or a cake', 'Bramble runs away', 'Bramble hides the pies', 'Bramble hides a key. Bramble smiles']) {
    assert.ok(encontrar(x).includes(otto), 'na dúvida manter it')
  }
}

const funcoes = (texto, nomes) => nomes.map(nome => {
  const inicio = texto.indexOf('  function ' + nome + '(')
  assert.ok(inicio >= 0, nome)
  return texto.slice(inicio, texto.indexOf('\n  }', inicio) + 4)
}).join('\n')
function executar(codigo, vars) {
  const js = ts.transpile(codigo, { target: ts.ScriptTarget.ES2022 })
  return Function(...Object.keys(vars), js)(...Object.values(vars))
}
function gerador(fonte) {
  const fun = funcoes(fonte, ['voiceAvailableForFilm', 'voiceForFilm', 'writerVoiceFields', 'pararDialogoIncompativel', 'resumedStyle'])
  const inicio = fonte.indexOf('    const duracaoPedida: Duration')
  const porta = fonte.slice(inicio, fonte.indexOf('    // KINEO-P0A', inicio))
  assert.ok(inicio > fonte.indexOf('async function handleAnalyze(') && inicio < fonte.indexOf("fetchResilienteSemDinheiro('/api/generate-script'", fonte.indexOf('async function handleAnalyze(')))
  assert.match(fonte, /if \(pararDialogoIncompativel\(structuredScriptRef\.current \?\? prompt, duration, scriptMode\)\) return/)
  assert.match(fonte, /if \(pararDialogoIncompativel\(ideia, alvo.targetSeconds/)
  const testar = (texto, extras, esperado) => {
    const chamadas = []
    const vars = { ...load('lib/cinematic/filmVoice2511'), ...load('lib/cinematic/characterVoiceAvailable'), ...load('lib/textLanguage'), ...load('lib/cinematic/roteiroFalado2511'), ...load('lib/scriptParser'),
      voiceMode: 'characters', language: 'en', filmLook: undefined, kidsCartoonId: null, cartoonTalk: true,
      duration: 15, mode: 'cinematic_ai', aiEngine: 'seedance', aspectRequested: '9:16', prompt: texto, scriptMode: 'ai',
      overridePrompt: undefined, ideiaDoRoteiroRef: {}, structuredScriptRef: {}, restoredPreview: { prompt: '' }, opts: undefined,
      avisarSemDialogo: (...a) => chamadas.push(a), publicLookEntry: true, ...extras }
    const corpo = executar(fun + '\n' + porta + '\nreturn writerVoiceFields(duration, prompt)', vars)
    if (esperado) {
      assert.deepEqual(chamadas, [[esperado, 'script', texto, vars.duration, vars.scriptMode]], esperado)
      assert.equal(corpo, undefined)
    } else {
      assert.equal(chamadas.length, 0)
      assert.equal(corpo.voice_mode, vars.voiceMode, 'voz do pedido')
      assert.equal(!!corpo.dialogue_or_ask, vars.voiceMode === 'characters', 'perguntar antes de narrar')
    }
  }
  testar(frances, { filmLook: 'animated3d' }, 'language')
  testar(ingles, { language: 'fr' }, 'language')
  testar('A film noir about a detective in the city.', {}, 'style')
  testar(ingles, { scriptMode: 'verbatim' }, 'lines')
  testar(ingles, { duration: 35 }, 'duration')
  testar(ingles, { aspectRequested: '16:9' }, 'aspect')
  testar(ingles, { aiEngine: 'hollywood' }, 'motor')
  testar(ingles, { cartoonTalk: false, filmLook: 'animated3d' }, 'account')
  testar(frances, { voiceMode: 'narrator', duration: 60 })
  testar(tilo, { filmLook: 'animated3d' })
  const edicao = funcoes(fonte, ['mudarIdeiaDoDialogo', 'voltarParaEditar', 'rascunhoDaqui', 'pedidoParaEditar'])
  const salvo = { text: frances, engine: 'seedance', language: 'en', duration: 15, aspect: '9:16', look: 'animated3d', camera: 'static', dialogue: null, verbatim: false }
  const esperado = { ...salvo, dialogue: { engine: 'seedance', duration: 15, language: 'en', aspect: '9:16', look: 'animated3d' } }
  let volta
  const vars = { phase: 'idle', semDialogo: { texto: frances, segundos: 15, modo: 'ai' }, narrarDepois2412: {}, setSemDialogo() {}, setCaixaDoRoteiro() {},
    searchParams: new URLSearchParams('studio=1'), initialUserId: 'teste', rascunhoDoPedido: () => salvo, editorForDraft: (_, draft) => { volta = draft },
    chegadaNaTelaNova: () => ({}), hd1080NoFilme: () => false, duration: 15, voiceMode: 'characters', scriptMode: 'ai' }
  const plano = executar(edicao + '\nmudarIdeiaDoDialogo(); return pedidoParaEditar(semDialogo.texto)', vars)
  assert.deepEqual(volta, esperado, 'editar aviso')
  assert.deepEqual(plano, esperado, 'editar roteiro')
  assert.equal(executar(edicao + '\nreturn pedidoParaEditar(semDialogo.texto)', { ...vars, voiceMode: 'narrator', rascunhoDoPedido: () => esperado }).dialogue, null)
  return volta
}

async function caixa(fonte, volta, paga = true) {
  const sessao = new Map()
  const t = abrir({ sessao, fontes: { [s]: fonte }, credito: { credits: 100, balance: 100, plan: paga ? 'pro' : 'free', hasPaid: paga, has_paid: paga, cartoonTalk: true } })
  const ator = 'conta-de-teste'
  const editor = t.m('lib/create/publicEditor')
  const duracao = paga ? 15 : 35
  const url = t.m('lib/create/libraryFilmDraft').editorForDraft(ator, { ...volta, duration: duracao })
  assert.ok(url && !url.includes('tortue'))
  window.location.search = new URL(url, 'https://example.invalid').search
  const entry = { ...editor.filmEntry({}, false, false), cartoonTalk: true }
  let c
  await t.montar(React.createElement(t.m(s).default, { entry, filmes: [], motor: 'seedance', campanha: 'studio_simple',
    showFilmStyle: true, moldura: p => { c = p; return p.filmVoicePicker } }))
  const voz = () => c.filmVoicePicker.props
  assert.equal(voz().value, 'characters', 'voz na volta')
  assert.equal(c.texto, frances)
  assert.equal(c.duracao, duracao)
  assert.equal(c.signupFilmDraft().draft.look, 'animated3d')
  await c.gerar()
  await t.assentar()
  const pedido = new URL(t.log.pushes[0], 'https://example.invalid').searchParams.get('pedido')
  const salvo = t.m('lib/create/pedidoNaAba2912').readFilmRequest(ator, pedido)
  assert.equal(salvo.query.get('voice_mode'), 'characters')
  assert.ok(salvo.query.get('prompt').startsWith(frances + '\n\n[camera:'))
  assert.equal(salvo.draft.text, frances)
  assert.equal(salvo.draft.camera, 'static')
  assert.ok(salvo.draft.dialogue)
  // O cadastro carrega o mesmo rascunho mesmo quando a voz veio de um link, sem Undo.
  const local = new Map(), visita = abrir({ local, fontes: { [s]: fonte }, conta: () => null })
  const e = visita.m('lib/create/publicEditor').filmEntry({ duration: '15', look: 'animated3d', language: 'en' }, true, true)
  await visita.montar(React.createElement(visita.m(s).default, { entry: { ...e, cartoonTalk: true }, motor: 'seedance', filmes: [], campanha: 'studio_simple',
    initialVoiceMode: 'characters', ideiaInicial: ingles, showFilmStyle: true, initialFilmLook: e.look, moldura: p => { c = p; return p.filmVoicePicker } }))
  await c.gerar()
  const id = new URLSearchParams(new URL(visita.log.pushes[0], 'https://example.invalid').searchParams.get('redirect').split('?')[1]).get('draft')
  assert.ok(id)
  const retorno = abrir({ local, fontes: { [s]: fonte } })
  await retorno.montar(React.createElement(retorno.m(s).default, { entry: { ...editor.filmEntry({ volta: '1', draft: id }, false, true), cartoonTalk: true },
    motor: 'seedance', filmes: [], campanha: 'studio_simple', showFilmStyle: true, moldura: p => { c = p; return p.filmVoicePicker } }))
  assert.equal(voz().value, 'characters', 'cadastro')
  assert.equal(c.texto, ingles)
  assert.equal(c.signupFilmDraft().draft.look, 'animated3d')
}

function trocas(fonte) {
  const fn = funcoes(fonte, ['switchToNarrator'])
  const eventos = []
  for (const reason of ['duration', 'language', 'aspect', 'engine', 'style']) {
    assert.ok(fonte.includes("switchToNarrator('" + reason + "'"))
    for (const voiceMode of ['characters', 'narrator']) {
      const voiceTap = { current: voiceMode }
      executar(fn + "\nswitchToNarrator(reason, 'mensagem')", { voiceMode, voiceTap, reason, moldura: true, trackClosedEvent: (...a) => eventos.push(a),
        setVoiceMode() {}, setBeforeDialogue() {}, setVoiceNotice() {} })
      assert.equal(voiceTap.current, 'narrator')
    }
    assert.deepEqual(eventos.splice(0), [['film_voice_switched', { from: 'characters', to: 'narrator', reason, surface: 'studio_simple' }]])
  }
  const voiceTap = { current: 'characters' }
  executar(funcoes(fonte, ['undoDialogue']) + '\nundoDialogue()', {
    voiceTap, beforeDialogue: { voice: 'narrator' }, voiceMode: 'characters', trackClosedEvent() {},
    setDuracao() {}, setLingua() {}, setFormato() {}, setEscolhido() {}, setStyleChoice() {},
    setVoiceMode() {}, setBeforeDialogue() {}, setVoiceNotice() {},
  })
  assert.equal(voiceTap.current, 'narrator')
  assert.doesNotMatch(funcoes(fonte, ['selectVoice']), /film_voice_switched/)
}
function rota(fonte) {
  const p = fonte.match(/const pronta2812 = (.*)/)[1]
  for (const voice_mode of ['characters', 'narrator']) {
    const pronta = executar('return ' + p, { body: { dialogue_or_ask: true, voice_mode }, topic: ingles, user: {}, lerNarracao2812: () => 'narração' })
    assert.equal(pronta, voice_mode === 'characters' ? null : 'narração')
  }
  assert.match(fonte, /else if \(body\.dialogue_or_ask === true && lerVoiceMode\(body.voice_mode\) === 'characters'\) \{/)
}
const loginPath = 'app/(dashboard)/studio/create/LoginComPedido.tsx'
async function login(fonte) {
  const t = abrir({ fontes: { [loginPath]: fonte }, conta: () => null })
  let destino
  window.location.replace = url => { destino = new URL(url, 'https://example.invalid') }
  const query = new URLSearchParams({ engine: 'seedance', look: 'animated3d', look_source: 'create_film', duration: '35', language: 'fr', voice_mode: 'characters', prompt: frances })
  await t.montar(React.createElement(t.m(loginPath).default, { path: '/login', query: query.toString() }))
  assert.ok(destino && !destino.href.includes('tortue'))
  const id = new URL(destino.searchParams.get('redirect'), destino).searchParams.get('draft')
  const volta = t.m('lib/create/publicEditor').restoreFilm(id, true, 'conta-de-teste')
  assert.ok(volta?.dialogue)
  assert.equal(volta.text, frances)
  assert.equal(volta.language, 'fr')
  assert.equal(volta.duration, 35)
  assert.equal(volta.look, 'animated3d')
}
const entrega = 'lib/library/episodeLookServer.ts'
function heranca(fonte) {
  const m = createOfflineLoader({ mocks: { '@supabase/supabase-js': {}, '@/lib/cinematic/claim': {}, '@/lib/filmComplete/qualityInheritance': { readFilmQualitySnapshot: () => null } },
    source: (f, t) => f === entrega ? fonte : t })
  const { settingsFromDelivery } = m(entrega)
  const { FALA_DOS_PERSONAGENS_2511_VERSAO: versao } = m('lib/cinematic/falaDosPersonagens2511')
  const trial = { motor_do_clipe: 'gemini_omni_flash', fala_2511: { versao, modo: 'falado', falas: [[1]] } }
  const prova = { status: 'settled', quality: 'cinematic_ai', generationId: 'filme', response: { duration: 15, language: 'en', kling4_trial: trial },
    falModels: ['google/gemini-omni-flash/v1.2/reference-to-video'] }
  const ajustes = settingsFromDelivery(prova)
  assert.equal(ajustes.voiceMode, 'characters')
  assert.equal(m('lib/growth/episodeGuide').episodeSetup(ajustes)?.voiceMode, 'characters')
  assert.equal(settingsFromDelivery({ ...prova, status: 'pending' }), undefined)
  assert.equal(settingsFromDelivery({ ...prova, falModels: [] }).voiceMode, undefined)
  assert.equal(settingsFromDelivery({ ...prova, response: { ...prova.response, kling4_trial: { ...trial, gemini_queda: true } } }).voiceMode, undefined)
}
function episodio(fonte) {
  const link = createOfflineLoader({ source: (f,t) => f === 'lib/proximoEpisodioLink.ts' ? fonte : t })('lib/proximoEpisodioLink').linkDoProximoEpisodio
  for (const voiceMode of ['characters', undefined]) {
    const href = link({ voiceMode, parentVideoId: '11111111-1111-4111-8111-111111111111', prompt: ingles, duration: 15, look: 'animated3d' })
    const q = new URL(href, 'https://example.invalid').searchParams
    assert.equal(q.get('voice_mode'), voiceMode ?? null)
    assert.equal(q.get('look'), 'animated3d')
  }
}
function evento(fonte) {
  const bloco = fonte.slice(fonte.indexOf("    if (name === 'film_voice_switched')"), fonte.indexOf("    if (name === 'piece_load_failed')"))
  const campos = { from: 'characters', to: 'narrator', surface: 'studio_simple', reason: 'engine' }
  const gravado = reason => executar(bloco + '\nreturn body', { body: { path: '/create/film?texto=teste', metadata: { ...campos, reason, texto: ingles } },
    name: 'film_voice_switched', NextResponse: { json: x => x } })
  assert.deepEqual(gravado('engine'), { metadata: campos, path: '/create/film' })
  assert.equal(gravado(ingles).stored, false)
}
for (const [lingua, frases] of Object.entries(JSON.parse(ler('lib/ui/roteiroLongoCopy.json')))) {
  const usadas = JSON.parse(ler('lib/ui/criacao/' + lingua + '.json')).roteiro
  for (const chave of ['falaDuracao', 'falaFormato', 'falaMotor', 'falaConta']) {
    assert.ok(frases[chave] && usadas[chave] === frases[chave], lingua + ' ' + chave)
  }
}
heranca(ler(entrega))
await login(ler(loginPath))
episodio(ler('lib/proximoEpisodioLink.ts'))
evento(ler('app/api/events/route.ts'))
const volta = gerador(ler(g))
cenas(ler(d))
trocas(ler(s))
rota(ler(api))
await caixa(ler(s), volta, false)
await caixa(ler(s), volta, true)
const instrucoes = 'lib/growth/episodeInstructions.ts', escritor = 'lib/cinematic/escritorDeDialogo2511.ts'
const proxima = 'lib/proximoEpisodioStudio.ts', avancado = 'app/(dashboard)/studio/StudioClient.tsx'
const seletor = 'components/studio/FilmVoicePicker.tsx', pedidoLocal = 'app/(dashboard)/studio/create/PedidoLocal.tsx'
const pagina = 'app/(dashboard)/studio/create/page.tsx', aba = 'lib/create/pedidoNaAba2912.ts'
async function historia(path, fonte) {
  const L = createOfflineLoader({ source: (f, t) => f === path ? fonte : t })
  const { episodeStory } = L(instrucoes)
  const { ideiaDoProximoEpisodio } = L(proxima)
  const { escreverDialogo2511 } = L(escritor)
  const { directedIdea, filmDirections } = L('lib/growth/filmDirections')
  const { ideiaDeReserva } = L('lib/proximoEpisodioLink')
  const pedido = 'A baker and a driver find a map in a drawer.'
  const narracao = 'Baker: It looks like we are on the right road.\nDriver: We should stop here.'
  const montar = (titulo, fala = narracao) => ideiaDoProximoEpisodio({ titulo, pedido, narracao: fala, ficha: null }).ideia
  const ideia = montar('The map')
  const { idea } = filmDirections('The map')[0]
  assert.doesNotMatch(ideia, /what episode 1 already said/)
  assert.equal(episodeStory(ideia.replace('the previous episode', 'episode 1')), episodeStory(ideia))
  const texto = episodeStory(directedIdea(ideia, idea, narracao))
  assert.ok(texto.includes(pedido) && texto.includes('We should stop here.'))
  assert.doesNotMatch(texto, /Stay on the same subject|Preserve the existing cast|Episode 2 of my series/)
  assert.equal(episodeStory(ideiaDeReserva('A child finds the map')), 'A child finds the map')
  const recusa = async (ideia, chama) => (await escreverDialogo2511({
    ideia, segundos: 15, regua: 'cliente', agora: () => 0,
    chamar: async () => { chama(); return '{"speakers":[],"shots":[]}' },
  })).relato.motivo
  let chamadas = 0
  assert.equal(await recusa(ideia, () => chamadas++), 'formato')
  assert.equal(chamadas, 1)
  const antigo = ideia.replace('the previous episode', 'episode 1')
  assert.equal(await recusa(antigo, () => chamadas++), 'formato')
  assert.equal(chamadas, 2)
  for (const trecho of ['A child finds a map', 'A 12-year-old finds a map', 'do not repeat what episode 1 already said.']) {
    for (const original of [montar(trecho), montar('The map', narracao + '\nBaker: ' + trecho), ideia + '\n' + trecho]) {
      assert.ok(episodeStory(original).includes(trecho.replace(/\.$/, '')), original)
      assert.equal(await recusa(original, () => assert.fail('menor chegou ao escritor')), 'menor')
    }
  }
}
function revisao(fonte) {
  const codigo = fonte.slice(fonte.indexOf('  const reviewDialogue ='), fonte.indexOf('  const creditsMissing =', fonte.indexOf('  const reviewDialogue =')))
  for (const voiceMode of ['characters', 'narrator']) {
    const r = executar(codigo + '\nreturn [reviewOptions,reviewSpeech]', {
      review: {}, voiceMode, scriptMode: 'ai', engine: 'seedance', isPublicFilmEngine: () => true,
      episodeDurations: () => [15, 35, 60], seedance15Ok: true, publicFilmDurations: a => a,
      prompt: ingles, parseUserScript: narration => ({ narration }), ENGINE_QUALITY: {}, speechSecondsOfScript: () => ({ seconds: 55 }),
    })
    assert.deepEqual(r, voiceMode === 'characters' ? [[15], 15] : [[15, 35, 60], 55])
  }
}
async function legenda(fonte) {
  const t = abrir({ fontes: { [seletor]: fonte } })
  await t.montar(React.createElement(t.m(seletor).default, { value: 'characters', available: false }))
  const hint = t.achar((_, tipo) => tipo === 'p').map(t.texto).join(' ')
  assert.match(hint, /choose Narrator.*15-second/)
  assert.doesNotMatch(hint, /Other films use narration/)
}
function restauracao(fonte) {
  const bloco = fonte.slice(fonte.indexOf('    if (saved.dialogue &&'), fonte.indexOf('  }, [entry?.draftId, actor]'))
  for (const dialogue of [null, { duration: 15, engine: 'seedance' }]) {
    let voz = dialogue ? 'narrator' : 'characters'
    executar(bloco, { saved: { dialogue }, filmVoiceEnabled: () => true, showFilmStyle: false, MAX_NEW_FILM_SECONDS: 60,
      allowedEngine: v => v, setVoiceNotice() {}, setBeforeDialogue() {}, setVoiceMode: v => { voz = v } })
    assert.equal(voz, dialogue ? 'characters' : 'narrator')
  }
  const ajustes = executar('return ' + fonte.match(/const ajustes = (\{ \.\.\.proximo\.ajustes.*)/)[1],
    { proximo: { ajustes: { voiceMode: 'characters' } }, voiceMode: 'narrator', duracao: 35, selectedLook: null, initialVoiceMode: undefined })
  assert.equal(ajustes.voiceMode, 'narrator')
  assert.match(fonte, /voiceMode: anterior\.ajustes\.voiceMode \?\? p\.ajustes\.voiceMode/)
  assert.match(fonte, /sugestao, deOutraConta, voiceMode, duracao/)
  let voz = 'characters'
  executar(funcoes(fonte, ['ajustarAoFilme']) + '\najustarAoFilme({ajustes})', {
    ajustes: { voiceMode: 'narrator' }, touched: { current: false }, motorDoLink: 'seedance', filmVoiceEnabled: () => true,
    setVoiceMode: v => { voz = v }, setEscolhido() {}, showFilmStyle: false,
  })
  assert.equal(voz, 'narrator')
  executar(funcoes(fonte, ['voltarAjustes']) + '\nvoltarAjustes()', { antesDoProximo: { current: {} }, touched: { current: false },
    voiceMode: 'characters', setSugestao() {}, setOrigem() {}, setDuracao: () => assert.fail('a nova ideia perdeu a conversa') })
}
function escolhaNoAviso(fonte) {
  const t = abrir({ fontes: { [aba]: fonte } })
  const { sendFilmRequest, readFilmRequest, rememberNarrator } = t.m(aba)
  const id = new URL(sendFilmRequest('teste', volta, '/studio/create?voice_mode=characters&prompt=Map'), 'https://example.invalid').searchParams.get('pedido')
  rememberNarrator('outra', id)
  assert.equal(readFilmRequest('teste', id).query.get('voice_mode'), 'characters')
  rememberNarrator('teste', id)
  // Recibo legado: a escolha ficou só na marca, antes da sincronização da consulta e da revisão.
  const k = 'kineo:film-request:' + id
  const stored = JSON.parse(sessionStorage.getItem(k))
  assert.equal(stored.narratorChosen, true)
  sessionStorage.setItem(k, JSON.stringify({ ...stored, query: 'voice_mode=characters&prompt=Map' }))
  const r = readFilmRequest('teste', id)
  assert.equal(r.query.get('voice_mode'), 'narrator')
  assert.equal(r.draft.dialogue, null)
}
function pagamento(fonte) {
  const inicio = fonte.indexOf('    const base = { engine: d.engine ?? anterior')
  const codigo = fonte.slice(inicio, fonte.indexOf('    const modo = d.script_mode', inicio))
  const { validEditorFilmDraft } = load('lib/create/validEditorFilmDraft')
  const base = executar(codigo + '\nreturn base', { d: { engine: 'hollywood', duration: 45 }, dialogo: true, anterior: null, validEditorFilmDraft })
  assert.ok(validEditorFilmDraft({ ...base, text: ingles, verbatim: false, dialogue: base }))
  assert.equal(base.duration, 15)
}
const { decidirDescidaFilmeGratis } = load('lib/growth/descidaFilmeGratis')
const custoSeedance = s => s === 15 ? 10 : 21
function gratuito(fonte) {
  const trecho = fonte.slice(fonte.indexOf('    setAutoanalyzeSaldo(null) // KINEO-STUDIO-FANTASMA-1510'), fonte.indexOf('      // PAREDE-2212 — antes de abrir os planos'))
  const acoes = []
  executar(trecho + '\n}', {
    setAutoanalyzeSaldo() {}, credits: 10, outOfCredits: () => true, mode: 'cinematic_ai', freeFilmDownshiftRef: {},
    searchParams: null, decidirDescidaFilmeGratis, aiEngine: 'seedance', duration: 35, contaPagaNaTela: () => false,
    hasPaid: false, isStarter: false, isCreator: false, isStudio: false, planTier: 'free', activationAccountStatus: 'free',
    trialActive: true, SEEDANCE_SHORT_SECONDS: 15, seedance15Ok: true, custoSeedance, trackEvent() {},
    DESCIDA_FILME_GRATIS_EVENT: '', DESCIDA_FILME_GRATIS_VERSION: '', setFreeFilmFrom() {}, setAutoWaitTick() {},
    setDuration: s => acoes.push(s), voiceMode: 'characters', sp: ingles, scriptMode: 'ai',
    pararDialogoIncompativel: () => acoes.push('aviso'), consumirAutoanalyze() {}, key: '',
  })
  assert.deepEqual(acoes, [15])
  // O pedido de 35 s desceu. Se a língua impedir o diálogo, o clique também usa os 15 s.
  const inicio = fonte.indexOf('  function seguirComNarrador()')
  const clique = fonte.slice(inicio, fonte.indexOf('  function mudarIdeiaDoDialogo()', inicio))
  let aviso, voz = 'characters', escrito
  executar(funcoes(fonte, ['pararDialogoIncompativel']) + "\npararDialogoIncompativel(texto, segundos, 'ai')", {
    voiceMode: voz, texto: frances, segundos: acoes[0], language: 'en', ideiaDoRoteiroRef: {}, ...load('lib/textLanguage'),
    avisarSemDialogo: (razao, etapa, texto, segundos, modo) => { aviso = { razao, etapa, texto, segundos, modo } },
  })
  assert.equal(aviso.razao, 'language')
  const estado = { revisaoDoDialogo: { current: { roteiro: frances } }, semDialogo: aviso, narrarDepois2412: {}, localRequest: 'local', initialUserId: 'teste',
    urlParams: new URLSearchParams('pedido=local'), rememberNarrator() {}, setSemDialogo() {}, setVoiceMode: v => { voz = v } }
  executar(funcoes(fonte, ['seguirComNarrador']) + '\nseguirComNarrador()', estado)
  assert.equal(voz, 'narrator')
  assert.equal(estado.revisaoDoDialogo.current, null)
  executar(clique, { ...estado, voiceMode: voz, useEffect: f => f(), window: {},
    handleAnalyze: (texto, opts) => { escrito = [texto, opts.targetSeconds] } })
  assert.deepEqual(escrito, [frances, 15])
}
function servidor(fonte) {
  const codigo = fonte.slice(fonte.indexOf('      const descida = '), fonte.indexOf('      if (descida?.descer)'))
  for (const paga of [false, true]) {
    const ajuste = executar(codigo + '\nreturn descida', {
      initialVoiceMode: 'characters', porta: 'pedido', origemDoEpisodioNaPagina: () => false,
      searchParams: { engine: 'seedance' }, firstParam: (q, k) => q[k], id: 'local', decidirDescidaFilmeGratis,
      descidaDuracao: 35, descidaPerfil: { video_credits: 10, has_paid: paga }, descidaPlano: paga ? 'basic' : 'free',
      isTrialActive: () => true, SEEDANCE_SHORT_SECONDS: 15, seedance15sVisible: () => true, user: {}, regra: {},
      creditCostForDuration: (_, __, s) => custoSeedance(s),
    })
    assert.equal(ajuste?.para, paga ? null : 15)
  }
}
function local(fonte) {
  const bloco = fonte.slice(fonte.indexOf('      const q = saved?.query'), fonte.indexOf('      if (saved) guardarPedidoDaCaixa('))
  const query = new URLSearchParams('duration=35&voice_mode=characters')
  executar(bloco, { saved: { query, draft: volta }, resume: undefined, reducedFrom: '35', SEEDANCE_SHORT_SECONDS: 15, DESCIDA_FILME_GRATIS_PARAM: 'from' })
  assert.equal(query.get('duration'), '15')
  assert.equal(query.get('voice_mode'), 'characters')
}
function vozDoLink(fonte) {
  const expressao = fonte.match(/const \[voiceMode, setVoiceMode\] = useState<FilmVoiceMode>\((.+)\)/)[1]
  for (const initialVoiceMode of ['characters', 'narrator', undefined, 'invalid']) {
    const voz = executar('return ' + expressao, { initialVoiceMode, filmVoiceMode: load('lib/cinematic/filmVoice2511').filmVoiceMode })
    assert.equal(voz, initialVoiceMode === 'characters' ? 'characters' : 'narrator')
  }
}
vozDoLink(ler(g))
const linkGratis = fonte => assert.match(fonte, /if \(ajuste\.descer\) setDuracao\(15\)/)
await historia(instrucoes, ler(instrucoes))
revisao(ler(avancado))
await legenda(ler(seletor))
restauracao(ler(s))
escolhaNoAviso(ler(aba))
pagamento(ler(g))
gratuito(ler(g))
local(ler(pedidoLocal))
servidor(ler(pagina))
linkGratis(ler(s))
const mutantes = [
  [g, 'scriptModeOverride: p.modo, targetSeconds: p.segundos', 'scriptModeOverride: p.modo, targetSeconds: 35', gratuito],
  [g, 'filmVoiceMode(initialVoiceMode)', 'initialVoiceMode', vozDoLink],
  [escritor, 'const textoDaHistoria = episodeStory(args.ideia)', 'const textoDaHistoria = args.ideia', f => historia(escritor, f)],
  [instrucoes, 'what the previous episode already said', 'what episode 1 already said', f => historia(instrucoes, f.replaceAll('what the previous episode already said', 'what episode 1 already said'))],
  [instrucoes, "return lines.join('\\n')", 'return idea', f => historia(instrucoes, f)],
  [proxima, 'if (original && original !== assunto)', 'if (false)', f => historia(proxima, f)],
  [escritor, "? 'formato' : 'nao_humano'", "? 'nao_humano' : 'nao_humano'", f => historia(escritor, f)],
  [avancado, '!reviewDialogue || seconds === 15', 'true', revisao],
  [avancado, 'reviewDialogue ? (prompt.trim() ? 15 : 0)', 'false ? 15', revisao],
  [seletor, "value === 'characters' && !available", 'false', legenda],
  [s, "setVoiceMode('narrator')\n      setBeforeDialogue(null)\n    }\n    setVoiceNotice('')", "setVoiceNotice('')\n    }\n    setVoiceNotice('')", restauracao],
  [s, '...proximo.ajustes, voiceMode, seconds', '...proximo.ajustes, seconds', restauracao],
  [s, 'anterior.ajustes.voiceMode ?? p.ajustes.voiceMode', 'p.ajustes.voiceMode', restauracao],
  [s, 'setVoiceMode(a.voiceMode)', "setVoiceMode('characters')", restauracao],
  [s, "antes && !touched.current && voiceMode !== 'characters'", 'antes && !touched.current', restauracao],
  [aba, 'stored.narratorChosen === true && !resume', 'false', escolhaNoAviso],
  [g, 'dialogo && !validEditorFilmDraft({ ...base', 'false && !validEditorFilmDraft({ ...base', pagamento],
  [g, 'if (descida?.descer && descida.para !== null)', "if (voiceMode !== 'characters' && descida?.descer && descida.para !== null)", gratuito],
  [pagina, 'const descida = porta', "const descida = initialVoiceMode !== 'characters' && porta", servidor],
  [pedidoLocal, 'if (reducedFrom &&', "if (q.get('voice_mode') !== 'characters' && reducedFrom &&", local],
  [s, 'if (ajuste.descer) setDuracao(15)', 'if (false) setDuracao(15)', linkGratis],
  [entrega, 'montagemFalada2511(trial, claim.falModels?.[0])', 'true', heranca],
  [loginPath, 'if (!entry.duration) draft.duration = 15', 'draft.duration = 15', login],
  ['lib/proximoEpisodioLink.ts', "if (p.voiceMode === 'characters')", 'if (false)', episodio],
  ['app/api/events/route.ts', 'body.metadata = { from, to, reason, surface }', '', evento],
  [g, "literal && !falas ? 'lines'", "false ? 'lines'", gerador],
  [g, "aspectRequested !== '9:16' ? 'aspect'", "false ? 'aspect'", gerador],
  [g, "aiEngine !== 'seedance' ? 'motor'", "false ? 'motor'", gerador],
  [g, 'return voiceMode\n', "return 'narrator'\n", gerador],
  [g, "resolveNarrationLanguage('en', ideia).language !== 'en'", 'false', gerador],
  [g, "!voiceAvailableForFilm(segundos, texto) ? 'style'", "false ? 'style'", gerador],
  [g, "!cartoonTalk && drawnFilm2412(ideia, filmLook)", 'false', gerador],
  [g, "segundos !== 15 ? 'duration'", "false ? 'duration'", gerador],
  [g, 'if (pararDialogoIncompativel(overridePrompt', 'if (false && pararDialogoIncompativel(overridePrompt', gerador],
  [g, 'editorForDraft(initialUserId, rascunhoDaqui(', 'editorForDraft(initialUserId, rascunhoDoPedido(initialUserId, texto) ?? rascunhoDaqui(', gerador],
  [g, "...rascunhoDaqui(texto, duration, scriptMode === 'verbatim', voiceMode === 'characters'),", "...rascunhoDaqui(texto, duration, false, false),", gerador],
  [d, 'gesto.test(plano.cue.trim())', '/smiling$/.test(plano.cue)', cenas],
  [d, '|| plano.cue', '|| (fraca ? undefined : plano.cue)', cenas],
  [d, "=> objetoAnterior(s, frases[i - 1] ?? '', sujeitos)", '=> s', cenas],
  [s, 'const effectiveVoice = voiceMode', "const effectiveVoice = voiceAvailable ? voiceMode : 'narrator'", f => caixa(f, volta, false)],
  [s, 'if (!beforeDialogue) return { engine: motor', 'if (!beforeDialogue) return null; if (!beforeDialogue) return { engine: motor', f => caixa(f, volta)],
  [s, "voiceTap.current = 'narrator'", "", trocas],
  [s, 'voiceTap.current = beforeDialogue.voice', '', trocas],
  [s, "from: 'characters', to: 'narrator', reason: code", "from: 'characters', to: 'narrator', reason", trocas],
  [api, "body.voice_mode === 'characters' ? null : lerNarracao2812", 'false ? null : lerNarracao2812', rota],
]
for (const [path, alvo, troca, conferir] of mutantes) {
  const original = ler(path)
  assert.ok(original.includes(alvo), alvo)
  await assert.rejects(async () => conferir(original.replace(alvo, troca)), { name: 'AssertionError' }, alvo)
}
console.log('Conversa preservada, ' + mutantes.length + ' mutantes detectados.')
