// Prova offline da Obra 40. A chamada cruza o cliente de produção com fetch, relógio e elenco sintéticos.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
process.chdir(join(dirname(fileURLToPath(import.meta.url)), '..'))
const plain = (x) => JSON.parse(JSON.stringify(x))
const same = (x, y, msg) => assert.deepEqual(plain(x), plain(y), msg)
let expira = false, teto = null
const load = createOfflineLoader({ env: {}, globals: {
  AbortController, clearTimeout, setTimeout: (fn, ms) => { teto = ms; return setTimeout(fn, expira ? 1 : ms) },
} })
const { lerQuemAparece2812, modoQuemAparece2812, eventoQuemAparece2812 } = load('lib/cinematic/quemAparece2812.ts')
const { fichaSoOndeCita, vetoDaFicha2812, presencaSemUmRosto1012, foraDosCurtos2912, temGenteNaCamera2912 } = load('lib/cinematic/fichaSoOndeCita3011.ts')
const curto2912 = load('lib/cinematic/quemNoPlanoCurto2912.ts')
const { AI_TEXT_MODELS } = load('lib/aiModels.ts')
const { montarBlocosOmni0612, fotosDoBloco2812, vincularReferenciasNoPlano0612 } = load('lib/cinematic/omniMultiBloco0612.ts')
const { buildKling4ReferenciaUnicaInput } = load('lib/kling4Trial.ts')
const { montarEnsaioOmniMultiBloco0612 } = load('lib/cinematic/omniMultiBlocoRota0612.ts')
const { ensaioDasFotos2612 } = load('lib/cinematic/fotosQueCombinam2612.ts')

const pessoa = (nome, nucleo, tipo = 'humano', corpo = 'a woman wearing a violet jacket') =>
  ({ nome, nucleo, tipo, canonica: nome + ', ' + corpo, origem: 'autor' })
const lia = pessoa('Lia Mota', 'violinist'), ivo = pessoa('Ivo Reis', 'sailor', 'humano', 'a man wearing a navy cap')
const ficha = (p) => ' Identity: ' + p.canonica + '.'
const ref = (p) => ({ descricao: p.nome, tipo: p.tipo, url: 'https://example.invalid/' + p.nucleo + '.jpg' })
const cena = (acao, p) => acao + ficha(p) + ' Light: morning. Setting: old harbor. Mouth closed, no speaking.'
function historia(fala, acao, p = lia) {
  const textos = [{ fala }, { fala: p.nome + ' opened the doors of the oldest dance hall in the city for the very first time.' }]
  const planos = [cena(acao, p), cena(p.nome + ' opens the blue doors of a ballroom.', p)]
  return { planos, textos, elenco: [p], roteiro: textos.map((x) => x.fala).join(' '), umRosto: true }
}
const resposta = (nomes = [], segundo = [lia.nome]) => ({ cenas: [
  { cena: 1, camera: 'a lighthouse keeper', nomes }, { cena: 2, camera: 'the guest at the door', nomes: segundo },
] })
function modelo(bruto, chamada) {
  return async (_url, o) => {
    chamada.push(JSON.parse(o.body))
    if (bruto === 'erro') throw Error('texto privado')
    if (bruto === 'http') return { ok: false, status: 503 }
    if (bruto === 'prazo') return { ok: true, json: () => new Promise(() => {}) }
    return { ok: true, json: async () => ({ usage: { prompt_tokens: 100, completion_tokens: 50 },
      choices: [{ finish_reason: 'stop', message: { content: typeof bruto === 'string' ? bruto : JSON.stringify(bruto) } }] }) }
  }
}
async function filme(a, bruto = resposta(), modo = 'vale', antigo = true) {
  const chamadas = []
  expira = bruto === 'prazo'
  const l = await lerQuemAparece2812({ ...a, modo, falas: a.textos.map((x) => x.fala) }, { apiKey: 'offline', fetchImpl: modelo(bruto, chamadas) })
  expira = false
  const antes = antigo ? fichaSoOndeCita(a) : { planos: a.planos, relato: null }
  const bytes = JSON.stringify(antes)
  const resultado = l ? vetoDaFicha2812(l, antes.planos, a.textos, a.elenco, antes.relato) : { ...antes, vetos: [] }
  assert.equal(JSON.stringify(antes), bytes, 'não muta a entrada nem o relato anterior')
  assert.equal(chamadas.length, !l ? 0 : modo === 'vale' && ['erro', 'http', 'prazo', 'invalido'].includes(l.status) ? 2 : 1)
  if (l) assert.equal(l.tentativas, chamadas.length)
  return { ...resultado, antes, l, chamadas, evento: l && eventoQuemAparece2812(l, resultado.sem_ficha) }
}

const pares = [
  ['Sailors learned that Lia Mota had died during the night.', 'A lighthouse keeper winds a brass clock.'],
  ['At dawn the coroner confirmed Lia Mota was dead.', 'A reporter folds a damp newspaper.'],
  ['Lia Mota desapareceu no caminho de volta.', 'A cyclist searches the edge of a reservoir.'],
  ['Lia Mota vanished without leaving a forwarding address.', 'A mail carrier stares at a boarded doorway.'],
  ['An informant finally identified Lia Mota as the suspect.', 'An inspector pins a red string across a corkboard.'],
  ['Every witness picked Lia Mota as the likely thief.', 'A magistrate signs a warrant.'],
  ['The biologist said Lia Mota had predicted the outbreak.', 'A scientist lectures beside a glass tank.'],
  ['A geologist said Lia Mota once mapped this valley.', 'A researcher points at concentric rings in a stone.'],
  ['A letter from Lia Mota turned up in the attic.', 'An archivist unfolds a yellow page.'],
  ['La carta que escribió Lia Mota llegó en invierno.', 'A courier stamps an envelope at a snowy station.'],
  ['Grandfather remembered the summer Lia Mota first sang.', 'An elderly gardener rocks beside a stove.'],
  ['Each winter the baker recalled how Lia Mota danced.', 'A baker kneads dough near an oven.'],
  ['The crowd heard that Lia Mota would miss the concert.', 'The conductor lowers a baton in silence.'],
  ['O faroleiro contou que Lia Mota já tinha partido.', 'A diver glides through a field of kelp.'],
]
assert.equal(pares.length, 14)
for (const [fala, acao] of pares) {
  const a = historia(fala, acao), leitura = resposta()
  leitura.cenas[0].camera = acao
  const r = await filme(a, leitura)
  assert.equal(r.l.status, 'ok')
  assert.equal(r.antes.planos[0], a.planos[0], fala)
  assert.equal(r.planos[0], a.planos[0].replace(ficha(lia), ''), fala)
  assert.equal(r.planos[1], a.planos[1])
  same(r.relato.sem_ficha, [{ plano: 1, nomes: [lia.nome], motivo: 'leitor' }])
  same(r.evento.tiraria, [[1, 1]])
  same(r.evento.ja_tirava, [])
  const req = r.chamadas[0], dados = JSON.parse(req.messages[1].content)
  assert.equal(req.model, AI_TEXT_MODELS.utility)
  assert.equal(req.temperature, 0)
  assert.equal(req.response_format.json_schema.strict, true)
  same(dados.elenco, [{ nome: lia.nome, papel: lia.nucleo, aparencia: 'a woman wearing a violet jacket' }])
  same(dados.cenas[0], { cena: 1, FALA: fala, CENA: acao })
  assert.equal(dados.cenas.length, 2)
  assert.equal(r.evento.usd, 45 / 1e6)
  assert.doesNotMatch(JSON.stringify(r.evento), /Mota|Lia|keeper|violet|violinist|harbor/)
}

// Sem papel na história sobra o sobrenome, que não é papel; o nome que já é o papel ("the keeper") fica com ele.
for (const [p, papel] of [[pessoa('Rui Vidal', 'Vidal'), ''], [pessoa('the keeper', 'keeper'), 'keeper']]) {
  const r = await filme(historia('Someone saw ' + p.nome + ' at the pier.', 'A child flies a kite.', p), resposta([p.nome], [p.nome]))
  same(JSON.parse(r.chamadas[0].messages[1].content).elenco.map((x) => x.papel), [papel])
}

const piloto = () => historia('Lia Mota had been found dead near the coast after a long search by a team of local volunteers.', 'A lighthouse keeper winds a brass clock.')
const { travarEstiloDoElenco, garantirFichasNoPrompt } = load('lib/cinematic/elencoTrava.ts')
const estrada = 'A dirt bike rider races along a dry creek bed, leaving a trail of sand.'
const duna = historia('A rider made a grim discovery. Lia Mota had been found dead overnight.', estrada)
const [travada] = travarEstiloDoElenco([lia], { look: 'photoreal', lookPhrase: 'photorealistic live action' }, duna.roteiro).elenco
assert.match(travada.canonica, /;/)
const ordemDoProtagonista = 'The only person in this shot is the same main character (' + travada.canonica + '); any other person described below is replaced by this same character. '
for (const plano of [estrada + ficha(travada), garantirFichasNoPrompt(estrada, [travada]), ordemDoProtagonista + estrada]) {
  const r = await filme({ ...duna, elenco: [travada], planos: [plano, cena('Lia Mota opens a door.', travada)] })
  assert.equal(r.planos[0], estrada)
  assert.equal(JSON.parse(r.chamadas[0].messages[1].content).cenas[0].CENA, estrada)
}
const dois = piloto()
dois.elenco.push(ivo)
dois.planos[0] += ficha(ivo)
dois.textos[0].fala += ' Ivo Reis stood watch.'
const unica = piloto()
unica.planos.pop()
unica.textos.pop()
const bicho = pessoa('Rubi', 'dog', 'animal', 'a shaggy dog')
const menina = pessoa('Nina', 'child', 'humano', 'a nine-year-old girl with a blue ribbon')
const guardas = [
  ['resgate', historia('Lia Mota survived the wreck.', 'Two medics lift a survivor onto a stretcher.'), resposta([lia.nome])],
  ['passageira', historia('Lia Mota took the last bus.', 'A passenger in a red scarf waves.'), resposta([lia.nome])],
  ['fantasma', historia('Lia Mota died years ago.', 'A pale ghost rises through the floor.'), resposta([lia.nome])],
  ['pronome', historia('Lia Mota survived.', 'A diver pulls her into the boat.')],
  ['papel', historia('Lia Mota returned.', 'The violinist tunes a string.')],
  ['única cena', unica, resposta(), 'sem_chamada'],
  ['rede', piloto(), 'erro', 'erro'],
  ['prazo mesmo com corpo preso', piloto(), 'prazo', 'prazo'],
  ['JSON torto', piloto(), '{"cenas":', 'invalido'],
  ['nome fora do elenco', piloto(), resposta([], ['Lia Mota', 'Malva']), 'invalido'],
  ['bicho', historia('Rubi had vanished.', 'A keeper scans the field.', bicho), resposta([], []), 'sem_chamada'],
  ['criança', historia('Nina crossed the river.', 'A ferryman helps a small figure aboard.', menina), resposta([], ['Nina'])],
  ['dois personagens presentes', dois, resposta([lia.nome, ivo.nome])],
  ['sobrenome na ação', historia('Lia Mota returned.', 'Mota adjusts a mirror.')],
  ['lembrança visível', historia('The port still mourns Lia Mota.', 'In a flashback a musician smiles on stage.'), resposta([lia.nome])],
  ['ninguém no filme', piloto(), resposta([], [])],
]
assert.equal(guardas.length, 16)
for (const [rotulo, a, bruto, status = 'ok'] of guardas) {
  const r = await filme(a, bruto)
  assert.equal(r.l?.status ?? 'sem_chamada', status, rotulo)
  assert.equal(r.vetos.length, 0, rotulo)
  same(r.planos, r.antes.planos, rotulo)
  assert.ok(r.antes.planos[0].includes(a.elenco[0].canonica), rotulo + ' precisa ser uma contraprova real')
  if (bruto === 'prazo') assert.ok(teto > 2500 && teto <= 3000)
}

// A fala sozinha não permite derrubar o marcador, a posse, a pessoa que só tem uma ficha ou uma regra anterior.
const presente = resposta([lia.nome])
const marcada = piloto()
marcada.textos[0].marcador = 'Lia playing a tune by the fire'
const semFala = piloto()
semFala.textos[0].fala = 'She once played in the square.'
const semAncora = piloto()
semAncora.textos[1].fala = 'The townsfolk opened the doors.'
semAncora.planos[1] = cena('Two dancers open the doors.', lia)
const misturada = piloto()
misturada.elenco.push(ivo)
misturada.planos[0] = 'A keeper at work. Characters in this shot: ' + lia.canonica + '; ' + ivo.canonica + '.'
for (const a of [marcada, semFala, semAncora, misturada, historia('Lia was there.', 'Her reflection fills the frame.'),
  historia('Lia was there.', "She's skating across a frozen pond."), historia('Lia was there.', 'They cross the bridge.')]) {
  const r = await filme(a)
  assert.equal(r.vetos.length, 0, a.planos[0])
}
const ja = await filme(historia("The guards searched Lia Mota's truck.", 'Two guards collect evidence.'), presente)
assert.ok(!ja.planos[0].includes(lia.canonica), 'o leitor não devolve o que a regra antiga tirou')
same(ja.evento.ja_tirava, [[1, 1]])
same(ja.evento.tiraria, [])
for (const bruto of ['http', null, [], {}, { cenas: [resposta().cenas[0]] }, { cenas: [...resposta().cenas].reverse() },
  { cenas: [resposta().cenas[0], resposta().cenas[0]] }, resposta([lia.nome, lia.nome]), resposta('Lia'),
  { cenas: [resposta().cenas[0], { cena: 2, nomes: [lia.nome], camera: '  ' }] }, { ...resposta(), extras: 'x' }]) {
  const r = await filme(piloto(), bruto)
  assert.notEqual(r.l.status, 'ok')
  assert.equal(r.l.cenas, null)
  same(r.planos, r.antes.planos)
}
const elencoMisto = piloto()
elencoMisto.elenco.unshift(bicho)
const misto = await filme(elencoMisto)
same(misto.evento.tiraria, [[1, 2]], 'posição original, mesmo com bicho na frente')
assert.equal(JSON.parse(misto.chamadas[0].messages[1].content).elenco.length, 1)
const seletivo = await filme(dois, resposta([ivo.nome]))
assert.ok(!seletivo.planos[0].includes(lia.canonica) && seletivo.planos[0].includes(ivo.canonica))
same(seletivo.evento.tiraria, [[1, 1]])
assert.equal(modoQuemAparece2812(true, false), 'vale')
assert.equal(modoQuemAparece2812(true, true), 'observa')
assert.equal(modoQuemAparece2812(true, true, 'true'), 'observa')
assert.equal(modoQuemAparece2812(true, true, true), 'vale')
assert.equal(modoQuemAparece2812(false, false, true), 'observa')

// Os dois montadores reais. A leitura não aparece em nenhum texto que vai ao motor.
function entradas(a, r) {
  const fotos = (i) => r.vetos.filter((x) => x.plano === i + 1).flatMap((x) => x.nomes)
  const cenas = r.planos.map((prompt, i) => ({ prompt, voiceover: a.textos[i].fala, seconds: 15,
    ...(fotos(i).length ? { semFoto2812: fotos(i) } : {}) }))
  const pedido = { cenas, narracaoCompleta: cenas.map((c) => c.voiceover).join(' '), segundosAlvo: 30,
    aspecto: '9:16', referencias: a.elenco.map(ref), modo: 'public', casaExata: true }
  const sem_ficha = r.vetos.flatMap((x) => x.nomes.map((nome) => ({ plano: x.plano, nome })))
  const folha = { imageUrl: ref(lia).url, nomes: [lia.nome], frase: 'Match @Image1.', presenca: [true, true] }
  const referencia = presencaSemUmRosto1012(folha, { sem_ficha }, 2)
  const curto = buildKling4ReferenciaUnicaInput(cenas.map((c, i) => ({ prompt: c.prompt, duration: 7 + i })), referencia)
  const longo = montarBlocosOmni0612(pedido)
  assert.ok(curto?.input && longo?.blocos?.length >= 2)
  return { input: { curto: curto.input, longo: longo.blocos.map((b) => b.input) }, pedido }
}
const a = piloto()
for (const antigo of [true, false]) {
  const hoje = antigo ? fichaSoOndeCita(a).planos : a.planos
  const base = JSON.stringify(entradas(a, { planos: hoje, vetos: [] }).input)
  for (const [modo, bruto] of [['off', resposta()], ['observa', resposta()], ['vale', 'prazo'], ['vale', 'erro'], ['vale', '{}'], ['vale', presente]]) {
    const r = await filme(a, bruto, modo, antigo)
    assert.equal(JSON.stringify(entradas(a, r).input), base, modo + ' deve preservar cada byte')
    if (modo === 'observa') same(r.evento.tiraria, [[1, 1]])
    if (modo === 'off') assert.equal(r.l, null)
  }
  const vale = await filme(a, resposta(), 'vale', antigo)
  const { input, pedido } = entradas(a, vale)
  assert.doesNotMatch(input.curto.multi_prompt[0].prompt, /Lia|@Image1|violet/)
  assert.match(input.curto.multi_prompt[1].prompt, /@Image1/)
  assert.doesNotMatch(input.longo[0].prompt, /Lia|violet|IMAGE_REF|REFERENCES:|clearly visible/)
  assert.ok(!input.longo[0].image_urls?.includes(ref(lia).url))
  assert.ok(input.longo.at(-1).image_urls?.includes(ref(lia).url))
  const ensaio = montarEnsaioOmniMultiBloco0612(pedido)
  const eco = ensaioDasFotos2612({ blocos: ensaio.blocos.map((b) => ({ prompt: b.prompt_completo, planos: b.planos_curtos, indices: b.indices_folhas_2812 })),
    pessoas: [{ nome: lia.nome, url: ref(lia).url }], textos: vale.planos, comPessoa: new Set([1]), objeto: null, fotosDasCenas: false })
  same(eco.blocos[0].imagens, [])
  same(eco.blocos.at(-1).imagens, ['folha: ' + lia.nome])
}
const refL = ref(lia), refI = ref(ivo), s = { texto: 'Ivo Reis opens a window.', cena: 'A sailor.', semFoto2812: [lia.nome] }
same(fotosDoBloco2812([refL, refI], [s], false), [refI])
same(fotosDoBloco2812([refL], [s, { texto: 'Lia waits.', cena: a.planos[1] }], false), [refL])
same(fotosDoBloco2812([{ ...refL, identityOnly: true }], [s], false), [{ ...refL, identityOnly: true }])
const vinculo = vincularReferenciasNoPlano0612(s.texto, 'Lia Mota and Ivo Reis.', [refL, refI], false, s.semFoto2812)
assert.doesNotMatch(vinculo, /Lia|IMAGE_REF_0/)
assert.match(vinculo, /IMAGE_REF_1/)
const selecionado = entradas(dois, seletivo).input.longo[0]
same(selecionado.image_urls, [refI.url])
assert.doesNotMatch(selecionado.prompt, /Lia|violet|IMAGE_REF_1/)

// A rota dispara uma vez antes dos dois juízes e só aguarda depois. Os nomes da leitura ficam no ensaio.
const rota = readFileSync('app/api/generate-video-cinematic/route.ts', 'utf8')
const ordem = ['const lendo2812 =', 'let vFicha = await', 'const vBlocos2612 = await', 'const r3011 = fichaSoOndeCita({ planos: classicScenePrompts',
  'r = vetoDaFicha2812(', '(l2812 = await lendo2812)', 'const ensaioOmniMultiBloco0612 =', 'quem_aparece_2812: l2812']
let i = -1
for (const termo of ordem) { const k = rota.indexOf(termo); assert.ok(k > i, termo); i = k }
assert.equal(rota.match(/lerQuemAparece2812\(/g)?.length, 1)
assert.match(rota, /name: 'quem_aparece_2812'.*metadata: eventoQuemAparece2812\(/)
assert.match(rota, /const cenasTravaP = .*\.map\(semVetados2812\)/)
assert.match(rota, /const cenasP = .*\.map\(semVetados2812\)/)
assert.match(rota, /const cameraDaCena2612 = .*foto2812\(i\)/)
assert.equal(rota.match(/\? cameraDaCena2612\(i\)/g)?.length, 2)

// Roda a integração real entre o passe de sempre e as referências. A fala tenta recolocar os dois nomes.
const trecho = (de, ate) => {
  const inicio = rota.indexOf(de), fim = rota.indexOf(ate, inicio)
  assert.ok(inicio >= 0 && fim > inicio, de)
  return rota.slice(inicio, fim)
}
const avisos = []
const fatia = createOfflineLoader({ globals: { vetoDaFicha2812, eventoQuemAparece2812, presencaSemUmRosto1012, foraDosCurtos2912, temGenteNaCamera2912, ...curto2912, setTimeout, console: { warn: (...x) => avisos.push(x.join(' ')) } },
  source: () => `export async function aplicar(lendo2812, a, antes, q, modo2812 = 'vale', body = {}, dosPlanos = []) {
    ${trecho('let pessoas3012: Pessoa3012[] = []', 'const calcularPartes2412 =')}
    pessoas3012 = dosPlanos
    const curtos2912 = curtosDoFilme2912(antes.planos.map((plano, i) => ({ fala: a.textos[i].fala, plano })), () => null), noPlanoCurto2912 = new Map()
    const imagens2912 = new Map(), fichaCortada1311 = { trechos: [] }
    const classicScenePrompts = [...antes.planos], elencoDoAjuste = a.elenco, relato3011 = { cenas: antes.relato }
    const textosDoAutor3011 = () => a.textos, imagemDaCena2912 = () => null, fichasDaQualidade = () => a.elenco, user = {}, generationId = 'offline'
    let evento
    const writeServerEvent = async (e) => { evento = e.metadata }
    ${trecho('const vetos2812 = new Map<number, string[]>(), comGente2912', 'const papelVisual2411 =')}
    await new Promise((pronto) => setTimeout(pronto, 5)) // o evento de 'observa' sai sem ninguém esperar
    const nomes = elencoDoAjuste.map(p => p.nome), referenciaUnica = { nomes: [nomes[0]], segundo: { nomes: [nomes[1]] } }
    const r = { timing: { referenciaUnica }, prompts: q ? q.grupos.flat() : classicScenePrompts }
    ${trecho("if (typeof vetos2812 !== 'undefined'", 'const r2 = { ...r, prompts:')}
    return { evento, planos: classicScenePrompts, ref: r.timing.referenciaUnica, folha: semVetados2812({ indice: 0, nomes }),
      critico: fichasDaCena2812(0, '', '').map(f => f.nome), foto: foto2812(0) }
  }` })('app/api/generate-video-cinematic/route.ts')
const viva = await fatia.aplicar(Promise.resolve(seletivo.l), dois, seletivo.antes, { grupos: [[0, 1], [2]] })
same(viva.planos, seletivo.planos)
same(viva.critico, [ivo.nome])
same(viva.folha.nomes, [ivo.nome])
same(viva.foto.semFoto2812, [lia.nome])
same(viva.ref.presenca, [false, false, null])
assert.equal(viva.ref.segundo.presenca, undefined)
same(viva.evento.tiraria, [[1, 1]])
// Nem o elenco novo pode recolocar na folha quem o leitor vetou.
const comPlanos = await fatia.aplicar(Promise.resolve(seletivo.l), dois, seletivo.antes, null, 'vale', {}, [
  { ficha: lia, cenas: new Set([0]) }, { ficha: ivo, cenas: new Set([1]) },
])
same(comPlanos.folha.nomes, [])
same(comPlanos.foto.semFoto2812, [lia.nome, ivo.nome])
const observa = await fatia.aplicar(Promise.resolve({ ...seletivo.l, modo: 'observa' }), dois, seletivo.antes, null, 'observa')
same(observa.planos, seletivo.antes.planos)
same(observa.critico, [lia.nome, ivo.nome])
same(observa.foto, {})
same(observa.evento.tiraria, [[1, 1]])
// O cliente ('observa') não espera a leitura; só quem muda o filme espera. Leitura que quebra: o filme como estava, sem derrubar a rota.
{
  const nunca = new Promise(() => {}), parou = (p) => Promise.race([p.then(() => 'seguiu'), new Promise((r) => setTimeout(() => r('esperou'), 60))])
  assert.equal(await parou(fatia.aplicar(nunca, dois, seletivo.antes, null, 'observa')), 'seguiu')
  assert.equal(await parou(fatia.aplicar(nunca, dois, seletivo.antes, null, 'vale')), 'esperou')
  assert.equal(await parou(fatia.aplicar(nunca, dois, seletivo.antes, null, 'observa', { dry_run: true })), 'seguiu')
  const torta = await fatia.aplicar(Promise.resolve({ ...seletivo.l, elenco: null }), dois, seletivo.antes, null)
  same(torta.planos, seletivo.antes.planos)
  same(torta.foto, {})
  assert.ok(avisos.some((x) => /QUEM-APARECE-2812 falhou/.test(x)))
}
console.log('PASS · 14 pares com veto, 16 sem veto, contraprovas de formato, modos, evento, folhas, 15 s, blocos e ensaio')
