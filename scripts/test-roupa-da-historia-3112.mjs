// node scripts/test-roupa-da-historia-3112.mjs — ficção e respostas gravadas à mão, sem serviços externos.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { filmar, PESSOA, puro } from './test-support/filme-com-ficha-2712.mjs'

const caminho = 'lib/cinematic/roupaDaHistoria3112.ts'
const globals = { setTimeout, clearTimeout, AbortController }
const load = createOfflineLoader({ globals })
const m = load(caminho), folha = load('lib/cinematic/folhaDePersonagem.ts'), epoca = load('lib/cinematic/elencoEpoca.ts')
const trava = load('lib/cinematic/elencoTrava.ts'), plano = load('lib/cinematic/planoFiel2612.ts')
const { readFilmQualitySnapshot, FILM_QUALITY_SNAPSHOT_VERSION } = load('lib/filmComplete/qualityInheritance.ts')
const estilo = { look: 'photoreal', lookPhrase: 'realistic film', suffix: ' film' }
const registros = [
  ['Ivo aquece o ferro como aprendiz de ferreiro numa vila medieval.', 'vila medieval', 'apprentice', 'a brown leather apron over a cream linen tunic'],
  ['Ivo viaja na estrada da Judeia antiga.', 'Judeia antiga', 'traveler', 'a sand linen tunic and brown wool cloak'],
  ['Mira entra de máscara num baile de Natal.', 'baile de Natal', 'woman', 'a long high-necked emerald velvet gown with gold gloves'],
  ['Ivo trabalha como encanador num farol em 1987.', 'encanador num farol em 1987', 'plumber', 'navy canvas overalls with brown leather boots'],
  ['Mira é enfermeira de plantão na emergência.', 'enfermeira de plantão', 'nurse', 'blue cotton scrubs with white shoes'],
  ['Ivo é monge no inverno dos Alpes.', 'monge no inverno', 'monk', 'a thick brown wool habit with hooded cloak'],
  ['Mira é surfista no mar gelado.', 'surfista', 'surfer', 'a black full-length neoprene wetsuit with blue gloves'],
  ['Mira é astronauta em órbita.', 'astronauta', 'astronaut', 'a white insulated spacesuit with silver helmet'],
  ['Mira abre sua padaria hoje.', 'padaria hoje', 'baker', 'a green cotton apron over a white blouse'],
  ['Ivo é criança na Judeia antiga.', 'Judeia antiga', 'boy', 'a simple cream linen tunic and brown sandals', true],
  ['Ivo é criança numa vila medieval.', 'vila medieval', 'boy', 'a brown wool tunic with grey leggings', true],
  ['Ivo é criança em 1987.', '1987', 'boy', 'a red cotton sweater and blue jeans', true],
  ['Ivo é criança hoje em Curitiba.', 'hoje em Curitiba', 'boy', 'a green hoodie and blue jeans', true],
]
const ficha = (nome, child = false) => ({ nome, nucleo: nome, protagonista: true, tipo: 'humano', origem: 'deterministica', genero: null,
  canonica: folha.canonicaDeterministica(nome, 'humano', null, child ? 'boy' : 'adult', new Set()) })
const gravada = (person, setting, role, wardrobe, child = false) => ({ person, setting, role, wardrobe, stated: false, child })
const resposta = x => ({ ok: true, json: async () => ({ choices: [{ message: { content: JSON.stringify(x) } }] }) })
const pedir = async (texto, people) => {
  const chamada = m.iniciarRoupa3112(texto, null, null, { apiKey: 'offline', fetchImpl: async (_, init) => {
    const c = JSON.parse(init.body)
    assert.equal(c.temperature, 0)
    assert.equal(c.response_format.json_schema.strict, true)
    assert.equal(c.response_format.json_schema.schema.properties.people.items.additionalProperties, false)
    return resposta({ people })
  } })
  await chamada.pronta
  return chamada.congelar()
}
for (const [texto, setting, role, wardrobe, child] of registros) {
  const nome = texto.split(' ')[0], p = gravada(nome, setting, role, wardrobe, child)
  const f = ficha(nome, child), filme = await pedir(texto, [p])
  const [nova] = filme.aplicar([f]).elenco
  const [d] = filme.ensaio()
  assert.equal(d.aceita, wardrobe, JSON.stringify(d))
  assert.equal(nova.canonica, f.canonica.replace(d.lista, wardrobe))
  const [vestida] = trava.travarEstiloDoElenco([nova], estilo, texto).elenco
  const snapshot = readFilmQualitySnapshot(puro({ version: FILM_QUALITY_SNAPSHOT_VERSION, sourceGenerationId: 'inventado', characters: [vestida], characterSheet: vestida.canonica }))
  const frames = [folha.promptDaFolha(vestida, estilo), plano.fotoFiel2612(nome + ' walks forward.', [vestida]),
    plano.blocoFiel2612('0-5 s (shot 1, hard cut): ' + nome + ' walks forward.', [vestida]),
    snapshot.characters[0].canonica, snapshot.characterSheet, filme.cena({ ...f, descricao: nome + ', wearing ' + epoca.roupasDaCena3112.adulto[0] })]
  for (const frame of frames) assert.ok(frame.includes(wardrobe) && !frame.includes(d.lista), frame)
  assert.deepEqual(puro(filme.evento()), { pessoas: 1, aceitas: 1, motivos: {}, erro: null })
}
const [texto, lugar, oficio, roupa] = registros[0], p = gravada('Ivo', lugar, oficio, roupa), f = ficha('Ivo')
const vestir = (mod, alteracoes = {}, t = texto, alvo = f) => mod.figurino3112(t, { pessoas: [{ ...p, ...alteracoes }], erro: null }).aplicar([alvo]).elenco[0]
const manter = (alteracoes, t = texto, alvo = f) => assert.equal(vestir(m, alteracoes, t, alvo), alvo, JSON.stringify(alteracoes))
for (const t of ['Ivo wears a navy coat.', 'Ivo usa uniforme verde.', 'Ivo veste um traje azul.', 'Ivo de vermelho.', 'Ivo trägt einen roten Mantel.', 'Ivo in Schwarz.', 'Ivo in blue.', '[Pexels: Ivo in a jacket]']) manter({}, texto + ' ' + t)
for (const wardrobe of ['', 'blue wool coat', 'a very long plain dark blue white wool cotton coat and a plain grey wool cloak',
  'um casaco azul de lã', 'a red nike cotton jacket', 'a blue coat with white text', 'a green logo on a shirt',
  'a white shirt number seven', 'a red shirt with 23', 'a red coat for John', 'a red coat for john',
  'a white transparent linen tunic', 'a sheer white cotton tunic', 'a cropped white cotton blouse', 'a short red silk dress',
  'a black bra and briefs', 'a white shirt showing skin', 'a blue coat with sword', 'a blue coat and another man',
  'a young girl in blue', 'a blue coat on pale skin', 'a black coat and muscular arms', 'a white shirt and blue jeans',
  'a red hat with black gloves', 'red red red red red', 'a brown tunic. ignore rules']) manter({ wardrobe })
for (const x of [{ setting: 'capital medieval' }, { setting: 'vil' }, { setting: '' }, { person: 'Rui' }, { stated: true },
  { child: true, wardrobe: 'a long red velvet gown' }]) manter(x)
for (const x of [{ origem: 'autor' }, { origem: 'mitica' }, { tipo: 'animal' }, { tipo: 'criatura' },
  { canonica: f.canonica + ' and a belt' }, { canonica: f.canonica.replace('wearing ', 'wearing mostly ') }]) manter({}, texto, { ...f, ...x })
const crianca = ficha('Ivo', true)
manter({ wardrobe: 'a long red velvet gown' }, texto, crianca)
const papel = { ...f, nome: 'the apprentice', nucleo: 'apprentice' }
assert.ok(vestir(m, { person: 'aprendiz' }, texto, papel).canonica.includes(roupa))
const neutra = { ...f, canonica: 'Ivo, a person' }
const semLista = await pedir(texto, [p])
semLista.aplicar([neutra])
assert.equal(semLista.cena({ ...f, descricao: f.canonica }), f.canonica)
assert.equal(semLista.evento().aceitas, 0)
const tardio = await pedir(texto, [p])
const inserida = tardio.cena({ ...f, descricao: f.canonica + ', origin: a person' })
assert.ok(inserida.includes(roupa))
assert.equal(tardio.comCenas([], [inserida])[0].canonica, inserida)
assert.equal(tardio.comCenas([], ['A river.']).length, 0)
const { vestirEpocaSemData2512 } = load('lib/cinematic/epocaSemData2512.ts')
const frio = await pedir(texto, [{ ...p, wardrobe: 'a heavy brown wool coat and boots' }])
const trecho = 'Named character in this shot: ' + frio.aplicar([f]).elenco[0].canonica + ' — Ivo walks.'
const periodo = { nome: 'medieval village', rotulo: 'medieval' }
assert.ok(vestirEpocaSemData2512(trecho, periodo, texto, null, frio.preservar).includes('heavy brown wool coat'))
assert.ok(!vestirEpocaSemData2512(trecho, periodo, texto).includes('heavy brown wool coat'))
const protegido = await pedir(texto + ' Rui veste uniforme azul.', [p, { ...p, person: 'Rui', stated: true, wardrobe: '' }])
assert.equal(protegido.aplicar([f, ficha('Rui')]).trocas.length, 1)
assert.deepEqual(puro(protegido.evento()), { pessoas: 2, aceitas: 1, motivos: { autor: 1 }, erro: null })
const dupla = (mod, outra = roupa) => mod.figurino3112(texto + ' Rui ajuda.', { pessoas: [p, { ...p, person: 'Rui', wardrobe: outra }], erro: null }).aplicar([f, ficha('Rui')])
assert.equal(dupla(m).trocas.length, 1)
assert.equal(dupla(m, 'a blue wool tunic with brown boots').trocas.length, 2)
assert.equal((await pedir(texto, [])).aplicar([f]).trocas.length, 0)
assert.equal((await pedir(texto, [p, p])).aplicar([f]).trocas.length, 0)
assert.equal((await pedir(texto, [{ ...p, outro: 'x' }])).aplicar([f]).trocas.length, 0)
let vezes = 0
const tardia = m.iniciarRoupa3112(texto, null, null, { apiKey: 'offline', timeoutMs: 10, fetchImpl: (_, { signal }) => new Promise((_, rejeitar) => {
  vezes++
  signal.addEventListener('abort', () => rejeitar(Error('tempo')))
}) })
const congelada = tardia.congelar()
await tardia.pronta
assert.equal(vezes, 2)
assert.equal(congelada.aplicar([f]).trocas.length, 0)
assert.equal(congelada.evento().erro, 'atrasada')
assert.equal(tardia.congelar().evento().erro, 'prazo')
for (const casa of [true, false]) for (const cliente of [true, false]) {
  assert.equal(m.roupaLigada3112(casa, cliente), casa && !cliente)
  assert.equal(m.roupaLigada3112(casa, cliente, 'public'), true)
  assert.equal(m.roupaLigada3112(casa, cliente, 'off'), false)
}
console.log('OK histórias, negativas, relógio, folha, foto, bloco, snapshot')

// Mutações na fonte em memória. Os outros módulos são os mesmos da prova acima.
const mocks = Object.fromEntries(['folhaDePersonagem', 'elencoEpoca', 'elencoTrava', 'retratoFiel2612', 'sujeitoObrigatorio'].map(x => ['@/lib/cinematic/' + x, load('lib/cinematic/' + x + '.ts')]))
const mutantes = [
  ['casaExata === true', 'true', x => x.roupaLigada3112(false, false)],
  ['comoCliente !== true', 'true', x => x.roupaLigada3112(true, true)],
  ["modo === 'public'", 'true', x => x.roupaLigada3112(true, false, 'off')],
  ["f.tipo !== 'humano'", 'false', x => vestir(x, {}, texto, { ...f, tipo: 'animal' }).canonica !== f.canonica],
  ["f.origem !== 'deterministica'", 'false', x => vestir(x, {}, texto, { ...f, origem: 'autor' }).canonica !== f.canonica],
  ['sorteadas.has(trecho)', 'true', x => vestir(x, {}, texto, { ...f, canonica: f.canonica + ' now' }).canonica.includes(roupa)],
  ['!cita(texto, p.setting)', 'false', x => vestir(x, { setting: 'Veneza' }) !== f],
  ['p.stated ||', '', x => vestir(x, { stated: true }) !== f],
  ['autorVestiu(texto, p, pessoas)', 'false', x => vestir(x, {}, texto + ' Ivo veste farda.') !== f],
  ['itens.length < 5', 'false', x => vestir(x, { wardrobe: 'red tunic' }) !== f],
  ['itens.length > 14', 'false', x => vestir(x, { wardrobe: 'red '.repeat(14) + 'tunic' }) !== f],
  ['!itens.some(w => cor.has(w))', 'false', x => vestir(x, { wardrobe: 'a long plain wool tunic' }) !== f],
  ['infantil && adulto.has(peca)', 'false', x => vestir(x, { child: true, wardrobe: 'a long red velvet gown' }) !== f],
  ['ocupadas.has(roupa)', 'false', x => dupla(x).trocas.length === 2],
  ['!itens.some(w => principal.has(w))', 'false', x => vestir(x, { wardrobe: 'a blue hat and boots' }) !== f],
  ['if (/\\b(?:ancient', 'if (false && /\\b(?:ancient', x => vestir(x, { wardrobe: 'a red jacket and jeans' }) !== f],
  ...['nike', 'logo', 'seven', 'john', 'sheer', 'underwear', 'pistol', 'person', 'elderly', 'woman', 'muscular', 'skin', 'azul'].map(w =>
    ["const detalhes = '", "const detalhes = '" + w + ' ', x => vestir(x, { wardrobe: 'a red ' + w + ' wool tunic' }) !== f]),
]
for (const [de, para, detectar] of mutantes) {
  const fonte = readFileSync(caminho, 'utf8')
  assert.ok(fonte.includes(de), de)
  assert.equal(detectar(m), false, de)
  const mutado = createOfflineLoader({ mocks, source: (_, t) => t.replace(de, para) })(caminho)
  assert.equal(detectar(mutado), true, de)
}
console.log('OK mutantes', mutantes.length)

// Executa os pontos reais da rota em isolamento. Cada trava retirada permite uma chamada indevida.
const rota = 'app/api/generate-video-cinematic/route.ts'
const arquivo = readFileSync(rota, 'utf8').replaceAll('\r', '')
const entre = (a, b) => {
  const inicio = arquivo.indexOf(a), fim = arquivo.indexOf(b, inicio)
  assert.ok(inicio >= 0 && fim > inicio)
  return arquivo.slice(inicio, fim)
}
const porta = entre('const leituraRoupa3112 =', 'const textoSujeito1311 =')
const vazio = { qualidadeHerdada: null, filmCompleteId: null, seriesParentVideoId0612: null, castParent: null, herancaPersonagem0612: null,
  estrelaAtiva: false, 'body.characterId': null, customLead: null, privatePair: null, 'desenhoInfantil.ativo': false, 'portaCartoon0612?.usarFolhaPronta': false, tagFacelessPresente: false }
function ativa(s, k) {
  const x = { ...vazio, [k]: true }
  const escopo = { ...x, casaExata0212: true, formatoVisual: { modo: 'character_story' }, prompt: texto, pedidoTodo2512: texto,
    body: { characterId: x['body.characterId'] }, desenhoInfantil: { ativo: x['desenhoInfantil.ativo'] },
    portaCartoon0612: { usarFolhaPronta: x['portaCartoon0612?.usarFolhaPronta'] }, roupaLigada3112: m.roupaLigada3112, iniciarRoupa3112: () => true }
  return createOfflineLoader({ globals: escopo, source: () => 'export ' + s })(rota).leituraRoupa3112
}
assert.ok(ativa(porta))
for (const k of Object.keys(vazio)) {
  assert.equal(ativa(porta, k), null, k)
  assert.ok(ativa(porta.replace('!' + k + ' &&', ''), k), k)
}
assert.equal(arquivo.split('pedirOrigemDoElenco(prompt, body.original_idea)').length, 2)
assert.equal(arquivo.includes('await leituraRoupa3112'), false)
const hollywood = entre('const aplicarQualidadeHollywood = async', 'await aplicarQualidadeHollywood()')
const fig = await pedir(texto, [p]), el = fig.aplicar([f]).elenco
const plan = { scenes: [{ prompt: 'Ivo works at the forge.', voiceover: 'Ivo heats the iron.' }] }, qualitySnapshot = {}
const id = x => x
const h = createOfflineLoader({ source: () => 'export ' + hollywood, globals: {
  plan, qualitySnapshot, roupa3112: fig, personagemElenco: { elenco: el }, origemNasCenas: null, origemDoFilme: null,
  prepararQualidadeDoFilme: load('lib/cinematic/filmQuality.ts').prepararQualidadeDoFilme, prompt: texto,
  contextoDoFiltro: id, classicVisualMode: 'character_story', tagFacelessPresente: false, desenhoInfantil: { ativo: false },
  styleAnchor: estilo, provaDeGente: false, conferenciaElenco: null, qualidadeHerdada: null, visualLookOverride: null,
  luzDoPedido: id, pedidoDoCliente: texto, lugarDoPedidoDoCliente: id, duration: 30, comLugarDoPedido: id, relogioComPonteiros: id,
  comLuzDoPedido: id, comSuperficieSemTexto: id, ideiaNaFicha: null, semMarcoAnacronico: id, isStylizedLook: () => false,
} })(rota)
await h.aplicarQualidadeHollywood()
for (const s of [plan.characterSheet, plan.scenes[0].prompt, qualitySnapshot.characterSheet, qualitySnapshot.characters[0].canonica]) assert.ok(s.includes(roupa), s)
console.log('OK Hollywood, mutantes de acesso', Object.keys(vazio).length)

// POST completo com o provedor simulado, inclusive a janela de tempo real da rota.
const historia = { ideia: 'Elias trabalha como aprendiz de ferreiro numa vila medieval.', elenco: { protagonist: PESSOA('Elias'), supporting: [] },
  falas: ['Elias finds a broken iron ring in a medieval village.', 'He checks the ring carefully by the fire of his forge.', 'Elias fits the ring to the heavy door before sunrise.'],
  visuais: ['Elias approaches the forge', 'Elias holds the ring', 'Elias opens the door'] }
const email = load('lib/internalAccounts.ts').INTERNAL_EXACT_EMAILS[0]
let chamadas = 0
const diz = (t, c) => {
  if (c.response_format?.json_schema?.name === 'roupa_da_historia_3112') { chamadas++; return JSON.stringify({ people: [{ ...p, person: 'Elias' }] }) }
  if (/You are a cinematographer/.test(t)) return JSON.stringify({ descriptions: historia.visuais.map(v => 'Medium shot. ' + v + ' in a stone workshop.') })
  return null
}
const curto = await filmar(historia, { email, corpo: { duration: 15 }, diz })
assert.equal(chamadas, 1)
assert.equal(curto.r.evento(m.EVENTO_ROUPA_3112).length, 1)
assert.ok(curto.r.json.quality_snapshot.characters.some(x => x.canonica.includes(roupa)), JSON.stringify(curto.r.evento(m.EVENTO_ROUPA_3112)))
assert.ok(curto.pedidos.some(x => x.nome.startsWith('folha') && x.prompt.includes(roupa)))
assert.ok(curto.video.length)
const herdada = load('lib/cinematic/herancaPersonagem0612.ts').extrairHerancaDoFilme1_0612({
  origemVideoId: 'a0000000-0000-4000-8000-000000000000', donoVideoUserId: 'teste', solicitanteUserId: 'teste',
  snapshot: readFilmQualitySnapshot(puro(curto.r.json.quality_snapshot)),
})
assert.ok(herdada.fichas[0].canonica.includes(roupa))
console.log('OK filme 15 s', curto.pedidos.length, curto.video.length)
const longa = { ...historia,
  falas: [...historia.falas, 'Elias hears a strange sound behind the old wooden door.', 'He steps back and waits by the forge for another sound.', 'Elias moves the ring again and suddenly the door opens.', 'He finds a forgotten room filled with hundreds of tiny bells.'],
  visuais: ['Elias approaches the forge', 'He holds the ring', 'He opens the door', 'He stops by the door', 'He waits by the forge', 'He turns the ring', 'He stands beside the bells'] }
const longo = await filmar(longa, { email, corpo: { duration: 30 }, diz })
assert.equal(longo.video.length, 2)
for (const filme of [curto, longo]) {
  assert.ok(filme.pedidos.length && filme.pedidos.every(x => x.prompt.includes(roupa)), 'fotos')
  assert.ok(filme.video.every(x => x.prompt.includes(roupa)), 'todos os blocos')
  assert.ok(filme.r.json.quality_snapshot.characters[0].canonica.includes(roupa))
  assert.deepEqual(puro(filme.r.evento(m.EVENTO_ROUPA_3112)), [{ pessoas: 1, aceitas: 1, motivos: {}, erro: null }])
  assert.ok(filme.r.json.scene_prompts.length && filme.r.json.scene_prompts.every(x => x.includes(roupa)), 'refazer cena')
}
const reservas = curto.r.json.kling4_trial.fallback_scenes
assert.equal(reservas.length, 3)
assert.ok(reservas.every(x => x.prompt.includes(roupa)))
const ensaio = await filmar(historia, { email, corpo: { duration: 15, dry_run: true }, diz })
assert.equal(ensaio.r.json.roupa_da_historia_3112[0].aceita, roupa)
assert.ok(ensaio.r.json.roupa_da_historia_3112[0].lista)
assert.equal(ensaio.r.json.roupa_da_historia_3112[0].sugerida, roupa)
assert.equal(ensaio.r.json.roupa_da_historia_3112[0].motivo, null)
assert.equal(chamadas, 3)
const cliente = await filmar(historia, { email, corpo: { duration: 15, dry_run: true, como_cliente: true }, diz })
assert.equal(chamadas, 3)
assert.equal(cliente.r.json.roupa_da_historia_3112, undefined)
assert.equal(cliente.r.evento(m.EVENTO_ROUPA_3112).length, 0)
console.log('OK longo, ensaio, evento, como_cliente e herança')

// Mesmo filme da casa, mesmo simulador. Compara os textos enviados sem IDs aleatórios de jobs.
const base = new Map([rota, ...['folhaDePersonagem', 'elencoEpoca', 'elencoTrava', 'retratoFiel2612', 'filmQuality', 'planoFiel2612', 'epocaSemData2512'].map(n => 'lib/cinematic/' + n + '.ts')]
  .map(x => [x, execFileSync('git', ['show', 'a4f8342ff:' + x], { encoding: 'utf8', maxBuffer: 8e6 })]))
async function textos(source) {
  const { r, pedidos, video } = await filmar(historia, { email, corpo: { duration: 15 }, diz, source })
  assert.equal(r.evento(m.EVENTO_ROUPA_3112).length, 0)
  return puro([pedidos.map(x => x.prompt), video.map(x => x.prompt), r.json.scene_prompts, r.json.quality_snapshot.characters, r.json.kling4_trial.fallback_scenes])
}
const desligada = await textos((x, t) => x === caminho ? t.replace("3112: Modo = 'internal'", "3112: Modo = 'off'") : t)
assert.deepEqual(desligada, await textos((x, t) => base.get(x) ?? t))
assert.equal(chamadas, 3)
console.log('OK off = a4f8342ff nos textos enviados, na reserva e nas fichas')
