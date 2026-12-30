// PAPEL-DE-NOME-2812 — o escritor do filme falado e quem tem nome e título. Respostas inventadas, sem modelo e sem rede. A ideia de dois bichos falando continua barrada no elenco.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import React from 'react'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { abrir } from './test-support/tela-viva-2312.mjs'
const load = createOfflineLoader({ evaluationTimeoutMs: 55000 }), E = load('@/lib/cinematic/escritorDeDialogo2511'), V = load('@/lib/cinematic/dialogoVira2412')
const P = load('@/lib/scriptParser'), filtro = load('@/lib/contentPolicy/sexualContent').decideSexualContentRefusal
const falas = ['Can you see the path across the river?', 'The bridge is gone but look at those stones.', 'We can walk across if we go slowly.', 'We made it just in time.']
const voz = (role, name, quem_fala = 'original') => ({ role, name, quem_fala, age: 41, gender: 'unknown', look: 'a green scarf and boots' })
const resposta = (elenco, curta) => JSON.stringify({ speakers: elenco, shots: falas.map((fala, i) => {
  const { name, role } = elenco[i % elenco.length], speaker = name || role, line = curta ? 'Come here.' : fala
  return { cue: speaker + ' by the river', lines: [{ speaker, line }], words: line.split(' ').length }
}) })
const lila = voz('rabbit', 'Lila'), orim = voz('owl', 'Orim'), lina = voz('baker', 'Lina'), saul = voz('pilot', 'Saul')
const casos = [
  ['3D cartoon. A rabbit named Lila talks to Professor Owl at the river.', [lila], 'Lila', { role: 'Lila' }],
  ['3D cartoon. An owl named Professor Orim points to the stones.', [orim], 'Orim', { role: 'Professor Orim' }],
  ['3D cartoon. A fox named Rulo finds a path.', [voz('fox', 'Rulo')], 'Rulo', { role: 'Rulo' }],
  ['3D cartoon. A dragon named Vero guards the bridge.', [voz('dragon', 'Vero')], 'Vero', { role: 'Vero' }],
  ['3D cartoon. A griffin named Nilo tests the path.', [voz('griffin', 'Nilo')], 'Nilo', { role: 'Nilo' }],
  ['3D cartoon. A unicorn called Mira spots a lost raft.', [voz('unicorn', 'Mira')], 'Mira', { role: 'Mira' }],
  ['3D cartoon. A bear called Dumo inspects the stones.', [voz('bear', 'Dumo')], 'Dumo', { role: 'Dumo' }],
  ['3D cartoon. An otter named Lady Yara maps the river.', [voz('otter', 'Yara')], 'Yara', { name: 'Lady Yara' }],
  ['A baker named Lina and a pilot named Saul talk by the river.', [lina, saul], 'Baker/Pilot', { role: 'Lina' }],
  ['A doctor named Bina and a chef named Max cross a bridge.', [voz('doctor', 'Bina'), voz('chef', 'Max')], 'Doctor/Chef', { role: 'Bina' }],
  ['A farmer named Iris and a nurse named Joel find a trail.', [voz('farmer', 'Iris'), voz('nurse', 'Joel')], 'Farmer/Nurse', { role: 'Iris' }],
  ['A sailor named Rian and a driver named Uma discuss the flood.', [voz('sailor', 'Rian'), voz('driver', 'Uma')], 'Sailor/Driver', { role: 'Rian' }],
  ['3D cartoon. A child named Ina is at the river.', [voz('child', 'Ina', 'crianca')], 'menor'],
  ['3D cartoon. A baker named Lina is only sixteen today.', [lina], 'menor'],
  ['3D cartoon. An elf named Tivo aged 12 describes the bridge.', [voz('elf', 'Tivo')], 'menor'],
  ['Elon Musk and a baker debate the map.', [lina], 'figura'],
  ['3D cartoon. An owl named Kiro is a real historical person.', [voz('owl', 'Kiro', 'personagem_conhecido')], 'figura'],
  ['A nude adult baker stands on the bridge.', [lina], 'sexual_content_refused'],
  ['An adult pilot requests a scene with nudity.', [saul], 'sexual_content_refused'],
  ['3D cartoon. A rabbit named Lila has a short message.', [lila], 'curto'],
  ['Una lechuza llamada Alba habla con los viajeros.', [voz('owl', 'Alba')], 'lingua'],
  ['O coelho quer atravessar um rio à noite.', [lila], 'lingua'],
  ['3D cartoon. A rabbit named Lila and an owl named Professor Orim exchange directions.', [lila, orim], 'muitos'],
  ['3D cartoon. Lila and Professor Owl discuss the path.\nKeep the last line intact.', [voz('Professor Owl', 'Owl')], 'papel_de_nome'],
]
assert.equal(casos.length, 24)
const REGRA_DO_PAPEL = /common noun, in small letters in the idea.*\(never a name, a title or a category/, SEM_TITULO = /given name alone in "name", "speaker" and "cue": one word with no title before it/
const PERGUNTA = load('@/lib/cinematic/quemFala2512').PERGUNTA_QUEM_FALA_2512
const pedidos = []
const razao = load('@/lib/create/dialogoIndisponivel').razaoDaTela2412
const { drawnFilm2412 } = load('@/lib/cinematic/characterVoiceAvailable')
for (const [ideia, elenco, esperado, errado] of casos) {
  const barrado = filtro(ideia), umPersonagem = drawnFilm2412(ideia)
  if (barrado.refuse) { assert.equal(barrado.reason, esperado); console.log(ideia, barrado.reason); continue }
  const erros = elenco.map((s, i) => i ? s : { ...s, ...errado })
  const chamadas = [], r = await E.escreverDialogo2511({ ideia, segundos: 15, regua: 'cliente', umPersonagem, agora: () => 0, chamar: async ({ messages }) => {
    chamadas.push(messages)
    return resposta(errado && chamadas.length === 1 ? erros : elenco, esperado === 'curto')
  } })
  const resultado = r.relato.motivo ?? r.dialogo.falantes.join('/')
  console.log(ideia.replaceAll('\n', ' '), resultado, r.relato.motivo_1a, chamadas.length)
  assert.equal(resultado, esperado, ideia)
  if (esperado === 'papel_de_nome') {
    assert.deepEqual([r.relato.motivo_1a, chamadas.length, razao(resultado)], ['papel_de_nome', 2, 'crowd'])
    assert.deepEqual(Object.keys(E.recusadosParaACasa2511(null, r.recusados)), [])
  }
  if (errado) {
    assert.deepEqual([r.relato.motivo_1a, chamadas.length], [errado.name ? 'nome' : umPersonagem ? 'papel_de_nome' : 'papel', 2])
    const f = V.elencoDoDialogo2412(P.parseUserScript(r.script).segments, r.script + '\n' + ideia, umPersonagem ? { estilizado: true } : null)
    assert.equal(f.elenco?.map(x => x.nome).join('/'), esperado, ideia + ' ' + f.motivo)
    pedidos.push([...chamadas, r.relato.motivo_1a])
  } else assert.equal(r.script, null)
}
assert.equal(pedidos.length, 12)
for (const [primeiro, segundo, motivo] of pedidos) {
  assert.equal(segundo[1].content, primeiro[1].content)
  if (motivo === 'papel_de_nome') assert.match(segundo.at(-1).content, /keep the character.*only if.*brand/i)
  if (motivo === 'papel') assert.match(segundo.at(-1).content, /same speakers/i)
  if (motivo !== 'nome') assert.match(segundo.at(-1).content, REGRA_DO_PAPEL)
  if (motivo !== 'papel') assert.match(segundo.at(-1).content, SEM_TITULO)
  assert.doesNotMatch(primeiro[0].content, /small letters|given name alone/) // o primeiro pedido é o que já estava no ar: mexer nele fazia, às vezes, o bicho falar no lugar da criança
  assert.ok(primeiro[0].content.includes(PERGUNTA), 'a pergunta de personagem conhecido, marca e criança segue inteira')
}
// dois personagens respondendo: a correção manda deixar um só e repete a regra inteira, porque é a última chance
{ const pedidos = [], ideia = '3D cartoon. A rabbit named Lila and an owl named Professor Orim exchange directions.'
  const r = await E.escreverDialogo2511({ ideia, segundos: 15, regua: 'cliente', umPersonagem: true, agora: () => 0, chamar: async ({ messages }) => { pedidos.push(messages); return resposta(pedidos.length === 1 ? [lila, orim] : [lila]) } })
  assert.deepEqual([r.relato.motivo_1a, r.relato.ok, pedidos.length, r.dialogo.falantes.join()], ['muitos', true, 2, 'Lila'])
  assert.match(pedidos[1].at(-1).content, /keep the one the idea is about and give every line to it/); assert.match(pedidos[1].at(-1).content, REGRA_DO_PAPEL); assert.match(pedidos[1].at(-1).content, SEM_TITULO)
}
// o filme de 30 s fica fora: nenhuma frase nova no pedido nem na correção dele
{ const P30 = E.PLANO_DE_30S_2412, longos = [E.pedidoDeUmPersonagem2412('x', 30, P30).messages[0].content, E.pedidoDoDialogoDoCliente2511('x', 30, P30).messages[0].content, ...['muitos', 'papel', 'papel_de_nome', 'nome'].map((m) => E.pedidoDeAcerto2511('{}', m, 'Owl', P30.limites, P30))]
  for (const texto of longos) assert.doesNotMatch(texto, /small letters|given name alone/) }

// a tela: "Try someone you made up" era dito a quem inventou os dois personagens. Os dois motivos mostram a mesma frase, nas nove línguas do menu; os outros seguem com a deles
{ const copia = JSON.parse(readFileSync('lib/ui/roteiroLongoCopy.json', 'utf8')), linguas = load('@/lib/ui/interfaceLanguage').menuLanguages().map((o) => o.code)
  const frase = async (motivo) => { const t = abrir({}); await t.montar(React.createElement(t.m('components/create/DialogoNaoDeu').default, { razao: razao(motivo), etapa: 'script', aoNarrar() {}, aoEditar() {} })); return t.texto(t.um((p) => p.id === 'dnd-motivo', 'o motivo')) }
  for (const m of ['papel_de_nome', 'muitos']) { const f = await frase(m); assert.equal(f, copia.en.falaMuitos, m); assert.match(f, /^Up to two characters can talk in a film\. .* choose who talks, or use a narrator\.$/); assert.doesNotMatch(f, /made up|famous/) }
  for (const [m, trecho] of [['figura', 'made up'], ['conhecida', 'made up'], ['pessoa_unica', 'made up'], ['nome_de_gente', 'made up'], ['menor', 'must be an adult'], ['lingua', 'only in English'], ['sem_adulto', 'a baker']]) assert.ok((await frase(m)).includes(trecho), m)
  assert.deepEqual([...linguas].sort(), Object.keys(copia).sort()); assert.equal(new Set(linguas.map((l) => copia[l].falaMuitos)).size, linguas.length, 'traduzida em todas') }
console.log('ok papel de nome: pedidos, proteções e tela')
