// Só dados sintéticos. As telas usam o armazenamento da aba em memória e o escritor recebe JSON fixo.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import React from 'react'
import ts from 'typescript'
import { abrir } from './test-support/tela-viva-2312.mjs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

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
  ideia: tilo, segundos: 15, dupla: true, umPersonagem: true, regua: 'cliente', agora: () => 0, chamar: async () => JSON.stringify(json),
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
      executar(fn + "\nswitchToNarrator(reason, 'mensagem')", { voiceMode, reason, moldura: true, trackClosedEvent: (...a) => eventos.push(a),
        setVoiceMode() {}, setBeforeDialogue() {}, setVoiceNotice() {} })
    }
    assert.deepEqual(eventos.splice(0), [['film_voice_switched', { from: 'characters', to: 'narrator', reason, surface: 'studio_simple' }]])
  }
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
const mutantes = [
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
  [s, "from: 'characters', to: 'narrator', reason: code", "from: 'characters', to: 'narrator', reason", trocas],
  [api, "body.voice_mode === 'characters' ? null : lerNarracao2812", 'false ? null : lerNarracao2812', rota],
]
for (const [path, alvo, troca, conferir] of mutantes) {
  const original = ler(path)
  assert.ok(original.includes(alvo), alvo)
  await assert.rejects(async () => conferir(original.replace(alvo, troca)), { name: 'AssertionError' }, alvo)
}
console.log('Conversa preservada, ' + mutantes.length + ' mutantes detectados.')
