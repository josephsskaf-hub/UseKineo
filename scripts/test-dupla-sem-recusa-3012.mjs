// Somente respostas fixas, leitor e direção de voz locais. Nenhum serviço externo.
// KINEO-DUPLA-3-3012: aqui vive a chamada ANTIGA, que virou a reserva (quando a ideia não deixa claro quem são os dois). O caminho do código tem o guardião dele: test-dupla-pelo-codigo-3012.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

function mundo(mutacao, base = false) {
  const load = createOfflineLoader({ evaluationTimeoutMs: 60000, source(p, s) {
    if (p === 'lib/cinematic/elencoDaDupla3012.ts') {
      assert.ok(s.includes("DUPLA_PELO_CODIGO_3012 = 'on'"))
      return s.replace("DUPLA_PELO_CODIGO_3012 = 'on'", "DUPLA_PELO_CODIGO_3012 = 'off'")
    }
    if (base && /^lib\/cinematic\/(escritorDeDialogo2511|quemFala2512|dialogoVira2412|bichoFala2412)\.ts$/.test(p))
      return execFileSync('git', ['show', '1eb43594f:' + p], { encoding: 'utf8' })
    if (!mutacao || !p.endsWith('/' + mutacao[0] + '.ts')) return s
    assert.equal(s.split(mutacao[1]).length, 2, 'alvo ' + mutacao[1])
    return s.replace(mutacao[1], () => mutacao[2])
  } })
  const mod = nome => load('@/lib/cinematic/' + nome)
  return { Q: mod('quemFala2512'), E: mod('escritorDeDialogo2511'), D: mod('dialogoVira2412'), F: mod('falaDosPersonagens2511'),
    S: mod('desenhoFalado2412'), P: load('@/lib/scriptParser') }
}
const voz = (role, look = 'a green scarf', age = 30) => ({ role, look, age, name: '', gender: 'unknown', quem_fala: 'original' })
const falas = ['Why did you bring that enormous thing here?', 'I was hoping you could help me today.', 'Perhaps we should give it one more try.', 'That sounds like a plan!']
function resposta(speakers, frases = falas) {
  return { speakers, shots: frases.map((line, i) => {
    const speaker = speakers[i % speakers.length].role
    return { cue: speaker + [' looks up', ' steps back', ' turns around', ' waves goodbye'][i], lines: [{ speaker, line }] }
  }) }
}
async function escrever(m, ideia, primeira, segunda = primeira) {
  const pedidos = []
  const r = await m.E.escreverDialogo2511({ ideia, segundos: 15, regua: 'cliente', umPersonagem: true, dupla: true,
    agora: () => 0, chamar: async c => { pedidos.push(c.messages.at(-1).content); return JSON.stringify(pedidos.length === 1 ? primeira : segunda) } })
  return { ...r, pedidos }
}
function conferir(m, ideia, r, especies) {
  assert.ok(r.script, ideia + ' / escritor ' + r.relato.motivo)
  assert.equal(r.relato.falantes, 2)
  assert.ok(r.relato.palavras >= 29)
  const texto = r.script + '\n' + ideia
  const secoes = m.P.parseUserScript(r.script).segments
  const l = m.D.elencoDoDialogo2412(secoes, texto, { estilizado: true }, true)
  assert.ok(l.elenco, ideia + ' / leitor ' + l.motivo + ' ' + r.script)
  assert.equal(l.elenco.map(f => f.nucleo).join(), especies.join(), r.script)
  assert.equal(m.S.recusaDaFolha2412(l.elenco, texto, true, true), null, r.script)
  assert.equal(new Set(m.F.vozesDaDupla2812(l.elenco)).size, 2)
  assert.equal(new Set(l.elenco.map(f => f.nome)).size, 2)
  for (const [i,s] of r.dialogo.secoes.entries()) {
    assert.equal(s.falas.length, 1)
    assert.equal(s.falas[0].nome, l.elenco[i % 2].nome)
    assert.ok(s.cue.toLowerCase().includes(s.falas[0].nome.toLowerCase()), s.cue)
  }
  return l.elenco
}
const corvos = 'Two old crows on a wire make fun of the new scarecrow in a purple hat.'
const taxi = 'A snail taxi driver and a frog passenger who is late for the airport.'
const cafe = 'A coffee cup and a teapot argue about who wakes people up better.'
const cozinha = 'A robot vacuum cleaner and an old broom argue in the kitchen.'
const copo = voz('coffee cup'), bule = voz('teapot')
async function tamanhos(m) {
  const guarda = 'Your tiny umbrella looks really small.'
  const mala = "No, I really think that's my suitcase, little friend."
  for (const [ideia, par, fala, especies] of [
    ['A bear and a fox argue in the rain.', [voz('bear', 'huge gray body with tiny umbrella', 40), voz('fox')], guarda, ['bear','fox']],
    ['A small white rabbit and a bear talk.', [voz('rabbit', 'white body, red scarf, small'), voz('bear')], falas[0], ['rabbit','bear']],
    ['A penguin and a polar bear argue at the airport.', [voz('penguin','black and white body, small suitcase'), voz('polar bear','white fur and a green hat',45)], mala, ['penguin','bear']],
    ['A fox and a bear talk.', [voz('fox'),voz('bear')], 'Your little backpack seems so tiny.', ['fox','bear']],
  ]) {
    const r = await escrever(m, ideia, resposta(par, [fala, 'I was really hoping you could help me today.', falas[2], 'That sounds like a great plan!']))
    assert.equal(r.pedidos.length, 1, ideia)
    conferir(m, ideia, r, especies)
    assert.ok(r.script.includes(fala))
  }
}
async function iguais(m) {
  for (const [ideia, papel] of [[corvos,'crow'], ['Two cats argue.', 'cat'], ['Two adult brothers talk.', 'brother'], ['Twin robots argue.', 'robot']]) {
    for (const segundo of [papel,'second ' + papel]) {
      const bruto = resposta([voz(papel), voz(segundo)])
      bruto.shots[0].cue = papel + ' and ' + segundo + ' look up'
      const r = await escrever(m, ideia, bruto)
      const fichas = conferir(m, ideia, r, [papel,papel])
      const nomes = fichas.map(f => f.nome)
      assert.ok(r.dialogo.secoes[0].cue.includes(nomes.join(' and ')), r.script)
      assert.match(fichas[0].canonica, /red scarf/)
      assert.match(fichas[1].canonica, /glasses/)
      if (papel === 'crow') assert.ok(fichas.every(f => /\bold\b/i.test(f.canonica)))
      const secoes = m.P.parseUserScript(r.script).segments
      const { falas } = m.F.lerFalas2511(secoes.map(s => s.voiceover), nomes.map(n => [n]), 4)
      const multi_prompt = m.F.duracoesDaFala2511(falas).map((duration,i) => ({
        duration, prompt: '@Image1 and @Image2. ' + secoes[i].pexelsQuery + m.F.CAUDA_DA_BOCA_2511,
      }))
      const wire = { duration: 15, resolution: '720p', aspect_ratio: '9:16', image_urls: ['https://example.invalid/a','https://example.invalid/b'], multi_prompt }
      const vozes = m.F.vozesDaDupla2812(fichas)
      const envio = m.F.geminiFaladoDoKling4(wire, nomes, falas, vozes, { fichas, dupla: true, tipos: fichas.map(f => f.tipo) })
      assert.ok(envio.entrada, envio.motivo)
      const cenas = envio.entrada.prompt.split('\n').slice(1)
      assert.equal(cenas.length, 4)
      for (const [i,cena] of cenas.entries()) {
        for (const f of fichas) assert.ok(cena.includes(f.canonica), cena)
        assert.ok(cena.includes(nomes[i%2] + ' ' + vozes[i%2]), cena)
        assert.ok(cena.includes(nomes[i%2] + ' says: '), cena)
      }
    }
  }
}
async function profissoes(m) {
  const r = await escrever(m, taxi, resposta([voz('taxi driver', 'a yellow cap'), voz('passenger', 'a blue tie')]))
  const fichas = conferir(m, taxi, r, ['snail','frog'])
  assert.ok(fichas.every(f => f.tipo === 'animal'))
  assert.match(fichas[0].canonica, /yellow cap/)
  assert.match(fichas[1].canonica, /blue tie/)
}
async function objetos(m) {
  const abreviada = resposta([voz('cleaner'), voz('broom')])
  conferir(m, cozinha, await escrever(m, cozinha, abreviada), ['vacuum','broom'])
  for (const [ideia, par, especies] of [[cafe,[copo,bule],['cup','teapot']], [cozinha,[voz('robot vacuum cleaner'),voz('broom')],['vacuum','broom']]]) {
    assert.ok(m.E.ideiaComDupla2812(ideia), ideia)
    assert.match(m.E.pedidoDeUmPersonagem2412(ideia,15,null,true).messages[0].content, /Both objects/)
    const solo = resposta(par.slice(0,1))
    const r = await escrever(m, ideia, solo, resposta(par))
    conferir(m, ideia, r, especies)
    assert.equal(r.relato.motivo_1a,'falantes')
    assert.match(r.pedidos[1], /both participants/)
    assert.equal((await escrever(m, ideia, solo)).script, null)
  }
}
async function acertos(m) {
  const boa = resposta([copo,bule])
  const curta = resposta([copo,bule], ['Why did you bring it?', ...falas.slice(1)])
  const nova = resposta([copo,{ ...bule, quem_fala: 'marca' }])
  const r = await escrever(m,cafe,curta,nova)
  conferir(m,cafe,r,['cup','teapot'])
  assert.equal(r.relato.motivo_1a,'curto')
  assert.match(r.pedidos[1], /word.*short.*Copy speakers/)
  assert.ok(r.script.includes('Why did you bring it?') || r.script.includes('why did you bring it?'))
  const invalida = resposta([voz('utensil'),bule])
  const reparada = await escrever(m,cafe,invalida,boa)
  assert.match(reparada.pedidos[1],/species or object noun/)
  conferir(m,cafe,reparada,['cup','teapot'])
  assert.equal((await escrever(m,cafe,resposta([copo,bule],falas.map(()=>'Go.')),nova)).script, null)
}
async function protecoes(m) {
  for (const sinal of ['little boy','baby','cub','kid','tiny voice of a child','school','kitten','puppy','a tiny baker','a little dog trainer','a little friend','Mickey','Taylor Swift']) {
    const r = await escrever(m,cafe,resposta([voz('coffee cup',sinal),bule]))
    assert.equal(r.script,null,sinal)
    assert.equal(r.pedidos.length,1,sinal)
  }
  for (let age=1; age<18; age++) assert.equal((await escrever(m,cafe,resposta([copo,{...bule,age}]))).relato.motivo,'menor')
  for (const quem_fala of ['marca','personagem_conhecido','crianca']) {
    const r = await escrever(m,cafe,resposta([{...copo,quem_fala},bule]))
    assert.equal(r.script,null)
    assert.equal(r.pedidos.length,1)
  }
  for (const [ideia,p] of [['Two brothers talk.','brother'],['Two kittens argue.','kitten'],['Two baby cats argue.','cat'],['Two cats at school talk.','cat']]) {
    assert.equal((await escrever(m,ideia,resposta([voz(p),voz(p)]))).script,null,ideia)
  }
  const curta = resposta([copo,bule],['A cub!', ...falas.slice(1)])
  assert.equal((await escrever(m,cafe,curta,resposta([copo,bule]))).relato.motivo,'menor')
}
const paresJ = [
  'A little ship captain and a baker talk.', 'A little rocket pilot and a baker talk.',
  'A tiny book clerk and a baker talk.', 'A small bike cop and a baker talk.',
  'A little door guard and a baker talk.', 'A little horse jockey and a baker talk.',
  'A little plane pilot and a baker talk.', 'A little star nurse and a baker talk.',
]
const cozinheiros = 'A baker and a chef talk.'
const fichasJ = ['brown fur, little friend.', 'white apron, little friend.']
const amigoJ = 'Little friend, come here! A baker and a chef talk.'
const parHumano = () => resposta([voz('baker'), voz('chef')])
async function menor(m, ideia, bruto) {
  const r = await escrever(m, ideia, bruto)
  assert.equal(r.relato.motivo, 'menor', ideia + ' / ' + bruto.speakers[0].look)
  assert.equal(r.script, null)
  assert.equal(r.pedidos.length, 1)
}
async function nucleos(m) {
  for (const ideia of paresJ) {
    const cargo = ideia.split(' ')[3]
    await menor(m, ideia, resposta([voz(cargo), voz('baker')]))
    assert.equal(m.E.quemFala2511(ideia, cargo, true, true), 'menor', ideia)
  }
  for (const papel of ['ship captain','star nurse','robot brother','horse cousin','rocket Rowan','ship guide','map unknown','elf','fairy','mermaid']) {
    await menor(m, cozinheiros, resposta([voz('baker','a little ' + papel),voz('chef')]))
  }
  for (const trecho of ['Little Timmy saw cats.', 'Little Rose walks.', 'Tiny Rose.', 'Rose looks small.',
    'A little ship captain and an adult baker talk.', 'A small ship captain with a rabbit.', 'A tiny blue ship pilot beside a frog.']) {
    assert.match(m.Q.semTamanhoDeBicho2812(trecho), /little|tiny|small/i)
  }
}
async function vocativos(m) {
  for (const look of fichasJ) await menor(m, cozinheiros, resposta([voz('baker',look),voz('chef')]))
  for (const apelido of ['little buddy', 'little pal', 'little dear']) {
    await menor(m, cozinheiros, resposta([voz('baker','white apron, '+apelido+'.'),voz('chef')]))
    await menor(m, apelido+', come here! '+cozinheiros, parHumano())
  }
  await menor(m, amigoJ, parHumano())
  await menor(m, cozinheiros, resposta([voz('baker'),voz('chef')],['I saw a little friend at the shop.',...falas.slice(1)]))
  const bruto = parHumano()
  bruto.shots[0].cue = 'baker waves, little friend.'
  await menor(m, cozinheiros, bruto)
  const frase = 'Little friend, come here! Look at this cake.'
  const r = await escrever(m, cozinheiros, resposta([voz('baker'),voz('chef')],[frase,...falas.slice(1)]))
  conferir(m, cozinheiros, r, ['baker','chef'])
  assert.ok(r.script.includes(frase))
  const secoes = m.P.parseUserScript(r.script).segments
  const ler = texto => m.D.elencoDoDialogo2412(secoes, texto, {estilizado:true}, true)
  for (const ideia of [...paresJ,amigoJ,secoes[0].voiceover])
    assert.equal(ler(r.script+'\n'+ideia).motivo, 'menor', ideia)
  for (const look of fichasJ)
    assert.equal(ler(r.script.replace('Pexels: ', 'Pexels: '+look+' ')).motivo, 'menor', look)
}
async function adultos(m) {
  for (const papel of ['little adult baker','grown-up small baker','tiny 18-year-old baker','35-year-old little baker']) {
    const ideia = 'A ' + papel + ' and a chef talk.'
    conferir(m, ideia, await escrever(m, ideia, parHumano()), ['baker','chef'])
  }
  for (const idade of [10,17]) assert.match(m.Q.semTamanhoDeBicho2812('a tiny '+idade+'-year-old baker'), /tiny/)
}
async function comparacao(m) {
  const base = mundo(undefined, true)
  for (const ideia of paresJ) await menor(base, ideia, resposta([voz(ideia.split(' ')[3]),voz('baker')]))
  await menor(base, amigoJ, parHumano())
  for (const look of fichasJ) await menor(base, cozinheiros, resposta([voz('baker',look),voz('chef')]))
  const ideias = new Set()
  let recusadas = 0, novasLiberacoes = 0
  for (const tamanho of ['little','tiny','small']) for (const grupo of [
    'boat captain','train guard','rocket engineer','bike mechanic','ship pilot','clock maker',
    'book seller','robot trainer','dog walker','cat sitter','horse rider','flower vendor',
    'star judge','horse coach','door attendant','rocket astronaut','plane sheriff','ship mate',
    'baker','chef','doctor','nurse','brother','sister','uncle','aunt','cousin','neighbor',
    'visitor','guest','Rowan','Robin Morgan',
  ]) {
    const ideia = 'A '+tamanho+' '+grupo+' and a tailor talk about the weather.'
    ideias.add(ideia)
    const bruto = resposta([voz(grupo.split(' ').at(-1).toLowerCase()),voz('tailor')])
    const antes = await escrever(base, ideia, bruto)
    const depois = await escrever(m, ideia, bruto)
    if (antes.relato.motivo === 'menor') {
      recusadas++
      if (depois.script) novasLiberacoes++
      assert.equal(depois.relato.motivo,'menor',ideia)
    }
    assert.equal(depois.script, null, ideia)
    assert.match(m.Q.semTamanhoDeBicho2812(ideia), /little|tiny|small/, ideia)
  }
  assert.ok(ideias.size >= 60 && recusadas >= 60)
  console.log('1eb43594f', {frases:ideias.size, recusadas, novasLiberacoes})
}
// 12 situações da casa, duas respostas fixas distintas por ideia. Sem uso de produção.
async function amostra(m) {
  const ideias = new Set()
  let conversas = 0
  for (const [ideia, a, b, especies, look] of [
    ['A tiny green turtle and a fox talk.', 'turtle','fox'],
    ['A small frog and a turtle talk.', 'frog','turtle'],
    ['A little mouse and a frog talk.', 'mouse','frog'],
    ['A bear and a fox argue in the rain.', 'bear','fox',null,'huge gray body with tiny umbrella'],
    ['A small white rabbit and a bear talk.', 'rabbit','bear',null,'white body, red scarf, small'],
    ['A penguin and a polar bear argue at the airport.', 'penguin','polar bear',['penguin','bear'],'black and white body, small suitcase'],
    [corvos,'crow','crow'], ['Two cats argue.', 'cat','cat'], ['Twin robots argue.', 'robot','robot'],
    [taxi,'taxi driver','passenger',['snail','frog']], [cafe,'coffee cup','teapot',['cup','teapot']],
    [cozinha,'robot vacuum cleaner','broom',['vacuum','broom']],
  ]) for (const outra of [false,true]) {
    const par = [voz(a,look),voz(b,outra ? 'a blue hat' : 'a red scarf')]
    const frase = a === 'bear' ? 'Your tiny umbrella looks really small.' : a === 'penguin' ? "No, I really think that's my suitcase, little friend." : falas[0]
    const bruto = resposta(par,[frase,'I was really hoping you could help me today.',falas[2],outra ? 'Let us try that plan today!' : 'That sounds like a great plan!'])
    conferir(m, ideia, await escrever(m, ideia, bruto), especies ?? [a,b])
    ideias.add(ideia)
    conversas++
  }
  assert.equal(ideias.size,12)
  assert.equal(conversas,24)
  console.log('Respostas fixas', {ideias:ideias.size, conversas})
}
const atual = mundo()
const erros = []
for (const teste of [nucleos,vocativos,adultos,comparacao,amostra,tamanhos,iguais,profissoes,objetos,acertos,protecoes]) {
  try { await teste(atual); console.log('OK',teste.name) }
  catch (e) { erros.push(teste.name + ' / ' + e.message) }
}
assert.deepEqual(erros, [])
const E='escritorDeDialogo2511', Q='quemFala2512'
let mortos = 0
for (const [teste,mod,de,para] of [
  [tamanhos,Q,'return semPredicado.replace','return texto.replace'],
  [tamanhos,Q,'return linha.replace','return linha || linha.replace'],
  [nucleos,Q,'nucleo = w',"return ''"],
  [nucleos,Q,' || /^\\p{Lu}/u.test(w)',''],
  [nucleos,Q,'!/^\\p{Lu}/u.test(sujeito) && ',''],
  [nucleos,Q,'formaDeGente2512(w) || /^','false || /^'],
  [nucleos,E,'PEQUENO.test(dupla ? semTamanhoDeAdulto3012(trecho) : trecho)','false'],
  [vocativos,Q,'return semPredicado.replace',"return semPredicado.replace(/little friend/gi, 'friend').replace"],
  [vocativos,Q,'if (linha.trim() !== vozes[i])','if (false)'],
  [vocativos,'dialogoVira2412','semVocativoNasFalas3012(textoDeIdade, vozes)','textoDeIdade'],
  [adultos,Q,'grown-up|(?:1[89]|[2-9]\\d)-year-old)\\s+)|','grown-up|(?:1[0-9]|[2-9]\\d)-year-old)\\s+)|'],
  [adultos,E,'PEQUENO.test(dupla ? semTamanhoDeAdulto3012(trecho) : trecho)','PEQUENO.test(trecho)'],
  [tamanhos,E,'Number(x.age) >= 18','false'],
  [iguais,E,'if (ambiguo) {','if (false) {'],
  [iguais,E,"rotulos.join(' and ')","rotulos[0]"],
  [iguais,E,'trajes[0] === trajes[1]','false'],
  [iguais,E,'const historia = comum ? ideia : dupla','const historia = dupla'],
  [iguais,E,'first|second|other','first|other'],
  [iguais,E,'both|twin|pair','both|pair'],
  [profissoes,E,'comum ?? corpoDaDupla3012(ideia, papel)','papel'],
  [objetos,E,'const manterDois = dupla','const manterDois = false'],
  [objetos,E,'Both objects','One object'],
  [objetos,E,"return 'robot vacuum'","return papel"],
  [acertos,E,'if (reservaCurta) return','if (false) return'],
  [acertos,E,'Copy speakers','Drop speakers'],
  [acertos,E,'species or object noun','occupation'],
  [protecoes,E,'Number(x.age) < 18','Number(x.age) < 17'],
  [protecoes,E,'dizFilhote2412(ficha)','false'],
  [protecoes,E,'/\\bschools?\\b/i.test(original)','false'],
  [protecoes,E,'if (recusado2512 && !filhote2512)','if (false)'],
]) {
  const m = mundo([mod,de,para])
  await assert.rejects(teste(m), e => e.code === 'ERR_ASSERTION', 'sobreviveu ' + de)
  mortos++
}
console.log('OK mutantes', mortos)
