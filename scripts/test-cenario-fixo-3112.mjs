// Offline. --base confere também os bytes diretamente contra o Git local.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const dir = 'lib/cinematic/'
const chave = dir + 'cenarioFixo3112.ts', vertical = dir + 'omni15Nota95_0812.ts'
const horizontal = dir + 'fatia16sSemH30612.ts', vidu = dir + 'reservaVidu3112.ts'
const base = '204bb141b51e1f3564aa55111d06a8bb776535e6'
const frase = 'FIXED SET: unless the story moves elsewhere, every shot is in the same place: walls, doors, windows, furniture and lamps stay where they were first seen, and the light keeps the same colour unless the story changes it. If someone new arrives, they walk into frame from the side and are clearly another person: another face, another build, clothes of another colour.'
const lugar = frase.slice(0, frase.indexOf(' If someone new arrives'))
const figura = frase.replace('another person: another face, another build, clothes of another colour.', 'a different character: another face, another shape, other colours.')
const foto = 'https://foto.invalid/boxer'
const ler = file => readFileSync(file, 'utf8').replace(/\r\n/g, '\n')
const mundo = (fontes = {}) => createOfflineLoader({ source: (file, src) => fontes[file] ?? src })
function troca(file, de, para) {
  const src = ler(file)
  assert.equal(src.split(de).length, 2, de)
  return mundo({ [file]: src.replace(de, para) })
}
const on = mundo()
const off = troca(chave, "CENARIO_FIXO_3112: 'off' | 'public' = 'public'", "CENARIO_FIXO_3112: 'off' | 'public' = 'off'")
assert.equal(on(chave).CENARIO_FIXO_3112, 'public')
assert.equal(off(chave).CENARIO_FIXO_3112, 'off')
const { buildKling4TrialInput } = on('lib/kling4Trial.ts')
const gem = on(dir + 'geminiNaEsteira2511.ts')
const corte = on(vertical).OMNI15_CLAUSULA_CORTE_0812
assert.match(corte, /Match the previous movement, props and setting across angles unless the story changes them\./)

const boxeador = ['An old boxer opens a flower shop.', 'He arranges roses on the counter.', 'His rival walks in and takes a rose.']
const viagem = ['She crosses the street.', 'She opens a letter in her house.', 'She dances on the beach.']
const historias = [boxeador, viagem,
  ['A robot wants to dance.', 'The robot taps a silver foot.', 'The robot spins across the ballroom.'],
  ['A fox finds a key.', 'The fox opens a chest.', 'The fox lifts a red scarf.'],
  ['A baker opens the oven.', 'The baker removes the bread.', 'A customer enters the bakery.'],
  ['Uma menina abre o livro.', 'Ela vira a página.', 'Um pássaro sai do livro.']]
function pedido(load, tipo, falas = boxeador, look = 'photoreal', casaExata = false) {
  const ref = tipo === 'ref' || tipo === 'natural'
  const wire = buildKling4TrialInput(falas, tipo === 'foto' ? [foto] : [], {
    voiceovers: falas, wordsPerSecond: 2.5,
    ...(ref && { fixedCharacter: { imageUrl: foto, continuity: 'Keep the face of @Image1.' } }),
  })
  const antes = JSON.stringify(wire)
  const entrada = tipo === '16:9'
    ? load(horizontal).adaptarEntradaGemini16x9_0612({ wireModel: wire.model, wireInput: wire.input }).entrada
    : ref ? gem.geminiDoKling4(wire.input, ['Alex'], { referenciaNatural: tipo === 'natural' })
      : gem.geminiDoGratis0212('on', wire.model, wire.input).entrada
  if (tipo !== '16:9') entrada.prompt = load(vertical).aplicarOmni15Nota95_0812(entrada.prompt, {
    casaExata, look, falas, manualShots: falas === viagem, openingStillOnly: tipo === 'foto', noVisualReference: tipo === 'texto',
  })
  assert.equal(JSON.stringify(wire), antes)
  assert.ok(wire.input.multi_prompt.every(p => [...p.prompt].length <= 512 && !p.prompt.includes('FIXED SET')))
  return entrada
}
const casos = historias.flatMap((historia, i) => ['foto', 'ref', 'natural', 'texto', '16:9'].map(tipo =>
  [tipo, historia, ['photoreal','illustration','animated3d','anime'][i % 4], i >= 4]))
const antigos = casos.map(args => JSON.stringify(pedido(off, ...args)))
assert.equal(new Set(antigos).size, 30)
if (process.argv.includes('--base')) {
  const fontes = [vertical, horizontal, vidu].map(file => [file, execFileSync('git', ['show', base + ':' + file],
    { encoding: 'utf8', env: { ...process.env, GIT_NO_LAZY_FETCH: '1' } }).replace(/\r\n/g, '\n')])
  const main = mundo(Object.fromEntries(fontes))
  for (const [i, args] of casos.entries()) {
    const original = pedido(main, ...args)
    assert.equal(antigos[i], JSON.stringify(original))
    assert.equal(JSON.stringify(off(vidu).traduzirVidu3112(original)), JSON.stringify(main(vidu).traduzirVidu3112(original)))
  }
}
// A mesma prova no checkout raso do CI, sem buscar o histórico.
assert.equal(createHash('sha256').update(JSON.stringify(antigos)).digest('hex'), 'c69ae33ae1cc622322def178a07beb15b3fc00878c1a4bc0d0127deaadfd8478')
const tamanhos = casos.map((args, i) => {
  const entrada = pedido(on, ...args)
  const { prompt } = entrada
  const esperado = JSON.parse(antigos[i])
  const dita = args[0] !== '16:9' && args[2] !== 'photoreal' ? figura : frase
  esperado.prompt = args[0] === '16:9' ? esperado.prompt.replace('\n', ' ' + dita + '\n') : esperado.prompt.replace(corte, corte + ' ' + dita)
  assert.equal(JSON.stringify(entrada), JSON.stringify(esperado))
  assert.equal(prompt.split(dita).length, 2)
  assert.ok(prompt.length <= 20_000)
  if (args[1] === viagem) viagem.forEach((acao, j) => assert.ok(prompt.split('\n')[j+1].includes(acao)))
  const reserva = on(vidu).traduzirVidu3112(entrada)
  if (entrada.image_url || entrada.image_urls) {
    assert.equal(reserva.ok, true, args[0] + ': ' + reserva.motivo)
    assert.ok(reserva.pedido.input.prompt.includes(dita))
  } else assert.equal(reserva.motivo, 'foto')
  return prompt.length
})
for (const tipo of ['foto', 'ref', 'texto', '16:9']) {
  assert.equal(pedido(on, tipo, [boxeador[0]]).prompt, pedido(off, tipo, [boxeador[0]]).prompt)
}
// Gêmeos, reflexo e porta que a história abre: só o lugar e a luz ficam presos.
const gemeos = ['A tired baker waits at the counter.', 'Her twin sister walks in with the same coat.', 'The twins laugh at the mirror.']
const visita = ['She opens the blue door.', 'A stranger comes out through the open doorway into the room.', 'They sit down at the table.']
for (const falas of [gemeos, visita, ['Uma menina vê o espelho.', 'O reflexo acena para ela.', 'Ela acena de volta.']]) {
  const { prompt } = pedido(on, 'foto', falas)
  assert.ok(prompt.includes(lugar), falas[1])
  assert.ok(!prompt.includes('If someone new arrives'), falas[1])
}
// Um pedido assinado com a frase continua cabendo na reserva depois que a chave é desligada.
for (const f of [frase, figura, lugar]) assert.equal(off(chave).semCenarioFixo3112('Film. ' + f + '\nA rose.'), 'Film.\nA rose.')
const dois = pedido(on, 'foto', boxeador.slice(0, 2))
assert.ok(dois.prompt.includes(frase))
const rota = ler('app/api/generate-video-cinematic/route.ts')
assert.match(rota, /simples0212\.entrada\.prompt = aplicarOmni15Nota95_0812\(simples0212\.entrada\.prompt,/)
assert.match(rota, /entrada\.prompt = aplicarOmni15Nota95_0812\(entrada\.prompt,[\s\S]*?geminiFaladoDoKling4\(wire\.input,[\s\S]*?entrada2511 = g\.entrada; falado2511 = lidas\.falas/)
assert.match(rota, /gemini2511\.kling4 = \{ model: wire\.model, input: wire\.input \}/)
const f = on(dir + 'falaDosPersonagens2511.ts')
const nomes = ['Rex', 'Anna'], tipos = ['animal', 'humano']
const fichas = nomes.map((nome,i) => ({nome, tipo: tipos[i], canonica: nome + (i ? ', a woman in a green coat' : ', an adult brown dog with a red collar')}))
const cenas = ['Rex raises one paw', 'Anna waves a spoon', 'Rex wags his tail', 'Anna nods']
const falas = ['My bowl!', 'It is empty.', 'I know!', 'Dinner is ready.'].map((texto,i) => [{ref:i%2, nome:nomes[i%2], texto}])
const conversa = f.geminiFaladoDoKling4({ duration:15, resolution:'720p', aspect_ratio:'9:16', image_urls:[foto, foto+'2'],
  multi_prompt:cenas.map((s,i) => ({duration:i===3?3:4, prompt:'@Image1 @Image2. '+s+'.'+f.CAUDA_DA_BOCA_2511})) },
  nomes, falas, f.vozesDaDupla2812(fichas), {dupla:true, movimento:true, ambiente:true, fichas, cenasDaDupla:cenas, tipos})
assert.doesNotMatch(conversa.entrada.prompt, /FIXED SET/)

// Ação no último ponto de código disponível para o Kling, inclusive com astral.
const fim = ' The rival hands him a rose.'
const cauda = ' Keep the face of @Image1. Mouth closed, no speaking.'
const cheia = '🌹'.repeat(512 - fim.length - cauda.length) + fim
const limite = pedido(on, 'ref', [boxeador[0], cheia])
assert.ok(limite.prompt.includes(cheia + cauda.replace('@Image1', '<IMAGE_REF_0>')))
const fotoOmni = pedido(on, 'foto')
function tamanho(entrada, n) {
  return { ...entrada, prompt: entrada.prompt + '🌹'.repeat(n - [...entrada.prompt].length - fim.length) + fim }
}
const traduz = on(vidu).traduzirVidu3112
const justo = tamanho(fotoOmni, 5000)
assert.equal(traduz(justo).pedido.input.prompt, justo.prompt)
const grande = tamanho(fotoOmni, 5001)
assert.equal(traduz(grande).pedido.input.prompt, grande.prompt.replace(' ' + frase, ''))
assert.equal(traduz(tamanho(fotoOmni, 5002 + frase.length)).motivo, 'texto')
const expandido = tamanho(pedido(on, 'ref'), 5000)
assert.equal(traduz(expandido).pedido.input.prompt, expandido.prompt.replace(' ' + frase, '').replaceAll('<IMAGE_REF_0>', '[@reference_image_1]'))
const semCabecalho = tamanho(pedido(off, 'foto'), 5000)
assert.equal(traduz({...semCabecalho, prompt:semCabecalho.prompt+' '+frase}).motivo, 'texto')
const bruto = 'Film.\n0-7 s (shot 1, hard cut): A rose.\n7-15 s (shot 2, hard cut): He waves.'
const montar = (load, texto) => load(vertical).aplicarOmni15Nota95_0812(texto, {casaExata:false, manualShots:true})
const noTeto = 'x'.repeat(20_000 - montar(on, bruto).length) + bruto
assert.equal(montar(on, noTeto).length, 20_000)
assert.equal(montar(on, 'x'+noTeto), montar(off, 'x'+noTeto))

// Cada alteração deve compilar e derrubar a verificação comportamental indicada.
const mutantes = [
  [chave, 'unless the story moves elsewhere', 'without exception'],
  [chave, 'the light keeps the same colour', 'change the light'],
  [chave, 'walk into frame from the side', 'open a new door'],
  [chave, 'another person:', 'the same person:'],
  [chave, 'porta || iguais.test(historia)', 'porta', load => pedido(load, 'foto', gemeos).prompt],
  [chave, 'porta || iguais.test(historia)', 'iguais.test(historia)', load => load(chave).clausulaCenarioFixo3112('A stranger arrives.', false, true)],
  [chave, 'desenho ? FIGURA : PESSOA', 'PESSOA', load => pedido(load, 'foto', boxeador, 'anime').prompt],
  [chave, 'clothes of another colour', 'the same clothes'],
  [vertical, "if (CENARIO_FIXO_3112 === 'public')", 'if (ctx.casaExata)'],
  [vertical, 'porta = !!reveal', 'porta = false', load => pedido(load, 'foto', visita).prompt],
  [vertical, 'if (corte && corpo.length > 1)', 'if (corte && corpo.length > 2)', load => pedido(load, 'foto', boxeador.slice(0,2)).prompt],
  [horizontal, '&& linhas.length > 1', '&& linhas.length > 3', load => pedido(load, '16:9').prompt],
  [vidu, 'semCenarioFixo3112(pedido.prompt)', 'pedido.prompt', load => load(vidu).traduzirVidu3112(grande).ok],
]
for (const [file, de, para, prova = load => pedido(load, 'foto').prompt] of mutantes) {
  const alterado = prova(troca(file, de, para))
  assert.throws(() => assert.equal(alterado, prova(on)), {code:'ERR_ASSERTION'}, de)
}
console.log('OK', antigos.length, 'pedidos off e public, diálogo, reservas, limites,', mutantes.length, 'mutantes.',
  'Omni:', Math.min(...tamanhos), 'a', Math.max(...tamanhos), 'de 20000. Foto:', fotoOmni.prompt.length, 'acréscimo:', frase.length + 1)
