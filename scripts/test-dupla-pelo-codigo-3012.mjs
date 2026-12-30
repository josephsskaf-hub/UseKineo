// KINEO-DUPLA-3-3012 — na conversa de dois do desenho, o código escolhe quem fala e o modelo só escreve as falas. Nada sai do computador: sem rede, sem banco, sem motor.
//   1. quem fala: as 12 ideias da medida, 60 novas e três lotes escritos por quem não viu o código (com gente, com três, com um só);   2. a ideia boa vira roteiro, e o roteiro passa pelas
//   funções da ROTA DO FILME;   3. as 40 que têm de continuar recusadas e centenas de risco, iguais à base;   4. as 14 respostas de verdade de 30/12;   5. o modelo maldoso, um defeito por vez e em sorteio, no
//   relógio de 12 s;   6. gente, um personagem só e 30 s: iguais à base, byte a byte;   7. a chamada antiga como reserva;   8. a rota do escritor e a do filme, inteiras;   9. defeitos plantados.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { noFormatoPedido, pedeAsFalas } from './test-support/dupla-formato-3012.mjs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { mundoDaRota, pedirFilme } from './test-support/rota-do-filme-2412.mjs'

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
const ONDE = { L: 'lib/cinematic/elencoDaDupla3012.ts', F: 'lib/cinematic/falasDaDupla3012.ts', E: 'lib/cinematic/escritorDeDialogo2511.ts' }
// A BASE é o escritor de antes desta obra: o do commit anterior ao que criou o leitor (acha sozinho, também depois de um rebase). Quando outra obra mudar o escritor de propósito, a base passa a ser o
// de hoje com a chave em 'off', e este teste não fica vermelho por mudança dos outros. BASE_3012=<sha> força a primeira.
const criou = git('log', '--no-renames', '--diff-filter=A', '--format=%H', '--', ONDE.L).trim().split('\n').pop(), BASE = process.env.BASE_3012 || (criou ? criou + '^' : 'HEAD')
const intacto = Boolean(process.env.BASE_3012) || !criou || !git('diff', '--no-renames', '--name-only', criou, '--', ...Object.values(ONDE)).trim()
let escritorDeAntes = null
const fonteDaBase = (p, s) => (p !== ONDE.E ? s : (escritorDeAntes ??= git('show', BASE + ':' + p)))
const desligar = (p, s) => (p === ONDE.L ? s.replace("DUPLA_PELO_CODIGO_3012 = 'on'", "DUPLA_PELO_CODIGO_3012 = 'off'") : s)
function mundo(source = null) {
  const load = createOfflineLoader({ evaluationTimeoutMs: 60000, source }), m = (n) => load('@/lib/cinematic/' + n)
  return { L: source === fonteDaBase ? null : m('elencoDaDupla3012'), F: source === fonteDaBase ? null : m('falasDaDupla3012'), E: m('escritorDeDialogo2511'), B: m('bichoFala2412'), D: m('dialogoVira2412'), S: m('desenhoFalado2412'), V: m('falaDosPersonagens2511'),
    P: load('@/lib/scriptParser'), pessoas: load('@/lib/hollywood/realPeople'), casa: load('@/lib/internalAccounts').INTERNAL_EXACT_EMAILS[0] }
}
const ler = (f) => JSON.parse(readFileSync('scripts/test-support/' + f, 'utf8'))
const dados = ler('dupla-ideias-3012.json'), reais = ler('dupla-respostas-reais-3012.json')
const igual = (a, b, msg) => assert.equal(JSON.stringify(a), JSON.stringify(b), msg)

// ── o modelo de mentira ──
const TEXTOS = ['We really need to talk about this before lunch today.', 'I told you already, this was never my idea at all.', 'Then why is your name written on the box over there?', 'Fine, you got me again.']
const ACOES = ['points at the table', 'shakes its head', 'steps closer to the box', 'looks away with a grin']
const boa = (muda = {}) => ({ A: { quem_fala: 'original' }, B: { quem_fala: 'original' }, ...Object.fromEntries(TEXTOS.map((text, i) => ['shot' + (i + 1), { who: i % 2 ? 'B' : 'A', action: ACOES[i], text, ...(muda['shot' + (i + 1)] ?? {}) }])), ...Object.fromEntries(Object.entries(muda).filter(([k]) => !/^shot[1-4]$/.test(k))) })
const antiga = (papeis, nomes = ['', '']) => ({ speakers: papeis.map((role, i) => ({ role, name: nomes[i], quem_fala: 'original', age: 40, gender: 'unknown', look: i ? 'a blue hat' : 'a red scarf' })), shots: TEXTOS.map((line, i) => ({ cue: `${nomes[i % 2] || papeis[i % 2]} ${ACOES[i]}`, words: line.split(' ').length, lines: [{ speaker: nomes[i % 2] || papeis[i % 2], line }] })) })
/** Escreve com respostas em fila (a última se repete) e um relógio de mentira: cada resposta pode ser um texto, um objeto, `null`, uma exceção ou { demora, resposta }. */
async function escrever(m, ideia, fila, { prazoMs, dupla = true, umPersonagem = true, segundos = 15, regua = 'cliente', plano = null } = {}) {
  let relogio = 0
  const pedidos = [], prazos = []
  const r = await m.E.escreverDialogo2511({ ideia, segundos, regua, umPersonagem, ...(dupla ? { dupla } : {}), ...(plano ? { plano } : {}), ...(prazoMs === undefined ? {} : { prazoMs }), agora: () => relogio,
    chamar: async (corpo, prazo) => {
      pedidos.push(JSON.parse(JSON.stringify(corpo))); prazos.push(prazo)
      let x = fila[Math.min(pedidos.length, fila.length) - 1]
      if (typeof x === 'function') x = x(corpo, prazo)
      if (x && typeof x === 'object' && 'demora' in x) { relogio += Math.min(x.demora, prazo); if (x.demora > prazo) throw new Error('timeout'); x = x.resposta } else relogio += 1300
      if (x instanceof Error) throw x
      return x === null || typeof x === 'string' ? x : JSON.stringify(x)
    } })
  return { ...r, pedidos, prazos, relogio }
}
const recado = (r, i = 1) => r.pedidos[i].messages.at(-1).content

// ── o roteiro pronto, pelas funções da rota do filme ──
function conferirRoteiro(m, ideia, r, [a, b]) {
  assert.ok(r.script, `${ideia} → ${r.relato.motivo} ${JSON.stringify(r.relato.motivos)}`)
  igual([r.relato.cast, r.relato.falantes, r.relato.falas], ['code', 2, 4], ideia)
  assert.ok(r.relato.palavras >= 29 && r.relato.palavras <= 45 && r.relato.tentativas <= 4, JSON.stringify(r.relato))
  const secoes = m.P.parseUserScript(r.script).segments, texto = r.script + '\n' + ideia, lido = m.D.elencoDoDialogo2412(secoes, texto, { estilizado: true }, true)
  assert.ok(lido.elenco, `${ideia} / rota do filme: ${lido.motivo}\n${r.script}`)
  const especies = [a, b].map(([, w]) => m.B.naoHumano2412(w.replace(/men$/, 'man')).palavra), nomes = lido.elenco.map((f) => f.nome)
  igual(lido.elenco.map((f) => f.nucleo).sort(), [...especies].sort(), ideia)
  for (const [nome] of [a, b]) if (nome) assert.ok(nomes.some((n) => n.toLowerCase() === nome.toLowerCase()), `${nome} / ${nomes}`)
  assert.equal(new Set(nomes).size, 2)
  assert.equal(m.S.recusaDaFolha2412(lido.elenco, texto, true, true), null, 'a folha dos dois')
  assert.equal(secoes.length, 4)
  for (const [i, s] of r.dialogo.secoes.entries()) {
    assert.equal(s.falas.length, 1); assert.ok(nomes.includes(s.falas[0].nome)); assert.ok(s.cue.toLowerCase().includes(s.falas[0].nome.toLowerCase()), s.cue)
    assert.ok(s.falas[0].fala.split(/\s+/).length <= 11 && /[.!?…]['’]?$/.test(s.falas[0].fala), s.falas[0].fala)
    assert.doesNotMatch(s.falas[0].fala, /[:()[\]{}*"“”<>]/); assert.doesNotMatch(s.cue + ' ' + secoes[i].pexelsQuery, /(?<![\p{L}])B(?![\p{L}])|undefined|null/u)
  }
  const { falas } = m.V.lerFalas2511(secoes.map((s) => s.voiceover), nomes.map((n) => [n]), 4), vozes = m.V.vozesDaDupla2812(lido.elenco)
  assert.equal(new Set(vozes).size, 2, 'duas vozes')
  const ensaio = m.V.ensaioDaFala2611({ pedida: true, ligada: true, ingles: true, gemini: true, estilizado: true, bicho: true, dupla: secoes.map((s) => s.pexelsQuery), mencionaPessoaReal: m.pessoas.mentionsRealPerson, descritos: nomes, elenco: lido.elenco, falasDosPlanos: secoes.map((s) => s.voiceover) })
  igual([ensaio.veredito, ensaio.planos?.length], ['PASS', 4], `${ideia} ${ensaio.motivo}`)
  for (const [i, p] of ensaio.planos.entries()) assert.ok(p.includes(` says: ${falas[i][0].texto}`), p) // nome famoso ("Luna") vai ao motor como "the animal in the second reference image"
  return lido.elenco
}

// ── 1. quem fala ──
const lido = (r) => (r && r !== 'muitos' ? [[r.a.nome, r.a.especie], [r.b.nome, r.b.especie]] : r)
function quemFala(m) {
  const errosEm = (lista) => lista.filter(([ideia, a, b]) => JSON.stringify(lido(m.L.doisDaIdeia3012(ideia))) !== JSON.stringify([a, b])).map(([i]) => i)
  igual(errosEm(dados.das12.map((x, i) => [reais.ideias[i], ...x])), [], 'as 12 da medida')
  igual(errosEm(dados.novas), [], 'as 60 novas')
  for (const [ideia] of dados.novas) assert.ok(m.E.ideiaComDupla2812(ideia), 'a porta reconhece: ' + ideia)
  const conta = []
  for (const lote of dados.cegas) {
    const n = { certas: 0, erradas: [], caladas: 0, fora: 0 }
    for (const [ideia, a, b] of lote.pares) {
      const palavra = (w) => m.B.naoHumano2412(w)?.palavra ?? (/men$/.test(w) ? 'snowman' : null), quer = [[a[0], palavra(a[1])], [b[0], palavra(b[1])]], r = lido(m.L.doisDaIdeia3012(ideia))
      if (JSON.stringify(r)?.toLowerCase() === JSON.stringify(quer).toLowerCase()) n.certas++
      else if (r === null || r === 'muitos') { if (palavra(a[1]) && palavra(b[1])) n.caladas++; else n.fora++ }
      else if (!(/vacuum cleaner|loaf of bread/.test(ideia))) n.erradas.push(ideia) // "a vacuum cleaner" e "a loaf of bread": quem escreveu o lote chamou de cleaner e de bread
    }
    igual(n.erradas, [], 'nenhum par errado')
    conta.push(n)
    // gente nunca é escolhida pelo código (o mago é criatura no vocabulário da casa), três nunca viram dois, e quem fala sozinho continua sozinho
    igual(lote.gente.filter((i) => m.L.doisDaIdeia3012(i) && !/wizard/.test(i)), [], 'gente')
    igual(lote.varios.filter((i) => m.L.doisDaIdeia3012(i) && m.L.doisDaIdeia3012(i) !== 'muitos'), [], 'três ou mais')
    igual(lote.sozinhos.filter((i) => m.L.doisDaIdeia3012(i) && !/talks softly to the carrot/.test(i)), [], 'um só')
  }
  assert.ok(conta[0].certas >= 73 && conta[1].certas >= 88 && conta[2].certas >= 54, JSON.stringify(conta))
  // o que o leitor não pode confundir
  for (const i of ['A dog trainer and a cat argue about treats.', 'A ship captain and a parrot share a cabin.', 'A robot engineer and a robot argue about a plan.', 'Mouse the hacker and a cat argue about cheese.', 'Fox, a retired detective, and Wolf, a nervous lawyer, argue.', 'Duck, a plumber, and a goose argue.', 'A cat and his human argue about dinner.', 'Olive and Pip argue about the garden.', 'Rose and Lily argue about the garden.',
    'A fish tank and a cat argue.', 'A frog scientist explains her work to a crab.', 'A pizza chef and an oven argue.', 'A bus driver and a bus argue.', 'A rabbit with a hat and a scarf tells a story.', 'A robot with two metal arms fixes a broken clock.', 'A fox reads a book by the river and the lake.', 'A cat talks to the camera about a dog.', 'A rabbit named Lila wears a hat and a scarf near the river.', 'A man and his dog talk.', 'Two bakers speak.', 'A woman robot and a toaster argue about the news.', 'A dog and a cat argue about dinner, and a parrot tells them to be quiet.', 'The kettle the mug whistle and the spoon laughs at them.', 'While a parrot tells jokes, a cat and a dog argue about dinner.'])
    assert.equal(m.L.doisDaIdeia3012(i), null, i)
  for (const i of ['A rabbit, an owl and a fox talk.', 'A dog, a cat and a mouse argue.', 'Two cats and a dog argue.']) assert.equal(m.L.doisDaIdeia3012(i), 'muitos', i)
  // "cubes" não é filhote de urso, "hates" não é chapéu, "stares" não é estrela
  igual(lido(m.L.doisDaIdeia3012('A volcano asks a penguin for ice cubes.')), [[null, 'volcano'], [null, 'penguin']])
  igual(lido(m.L.doisDaIdeia3012('A cat hates a dog who stares at him.')), [[null, 'cat'], [null, 'dog']])
  // como se responde a "What is your cartoon about?"
  igual(['My cartoon is about a cat and a dog who share a sofa.', "It's about a cat arguing with a dog.", 'Fox and raccoon planning a trip.', 'Mabel the cow and her neighbor, a goat named Theo, disagree about the fence.'].map((i) => lido(m.L.doisDaIdeia3012(i))), [[[null, 'cat'], [null, 'dog']], [[null, 'cat'], [null, 'dog']], [[null, 'fox'], [null, 'raccoon']], [['Mabel', 'cow'], ['Theo', 'goat']]])
  igual(lido(m.L.doisDaIdeia3012('A rabbit serenades a turtle under the moon.')), [[null, 'rabbit'], [null, 'turtle']], 'verbo que a lista não tem')
  return conta
}
// a mesma ideia digitada de outro jeito dá os mesmos dois, ou ninguém: nunca outros. "A DOG ARGUE" não é um cachorro chamado Argue
const comMaiuscula = (t) => t.split(' ').map((w) => w.replace(/^\p{L}/u, (c) => c.toUpperCase())).join(' ')
const JEITOS = [(t) => t.toUpperCase(), (t) => t.toLowerCase(), comMaiuscula, (t) => comMaiuscula(t).replace(/ (?:A|An|The|And|Of|In|On|At|To|With|By|For|About)(?= )/g, (x) => x.toLowerCase()), (t) => '  ' + t.replace(/ /g, '   ').replace(/[.!?]+$/, '')]
function digitado(m) {
  const le = (t) => lido(m.L.doisDaIdeia3012(t))?.map?.(([n, e]) => [n?.toLowerCase() ?? null, e]) ?? null
  const boas = [...reais.ideias, ...dados.novas.map((x) => x[0]), ...dados.cegas.flatMap((l) => l.pares.map((x) => x[0]))].map((t) => [t, le(t)]).filter(([, a]) => a), outras = dados.cegas.flatMap((l) => [...l.gente, ...l.varios, ...l.sozinhos]).filter((t) => !le(t))
  for (const [t, quer] of [['Cat Vs Dog Who Wins', [[null, 'cat'], [null, 'dog']]], ['a cat, a dog, one sofa', [[null, 'cat'], [null, 'dog']]], ['Two raccoons and a pizza in a dark alley', [[null, 'raccoon'], [null, 'raccoon']]], ['A Dog Named Rusty Meets a Hen', [['rusty', 'dog'], [null, 'hen']]], ['mr. fox and mrs. hen argue about rent', [[null, 'fox'], [null, 'hen']]],
    ['cookie the dog and pepper the cat argue', [['cookie', 'dog'], ['pepper', 'cat']]], ['at home the cat and the dog argue', [[null, 'cat'], [null, 'dog']]], ['near mars the robot and the alien argue', [[null, 'robot'], [null, 'alien']]], ['A dog named Rex Meets a hen and they argue about lunch.', [['rex', 'dog'], [null, 'hen']]], ['pip the rabbit argues with olive the owl', [['pip', 'rabbit'], ['olive', 'owl']]], ['every day the cat and the dog argue about food', null], ['Pip the rabbit waves. Pip meets Olive the owl.', [['pip', 'rabbit'], ['olive', 'owl']]], ['pip the rabbit ran home. pip met olive the owl.', [['pip', 'rabbit'], ['olive', 'owl']]], ['Pip the rabbit is late. Pip visited Olive the owl.', [['pip', 'rabbit'], ['olive', 'owl']]], ['A dog named Chase and a cat named Sue argue', [['chase', 'dog'], ['sue', 'cat']]], ['a cat and two pizzas', null], ['A Dog Named Rex And A Baker Named Bob Argue', null], ['A Dog And His Human Argue', null]]) igual(le(t), quer, t)
  assert.equal(m.L.elencoDosDois3012('PIP THE RABBIT WAVES. PIP MEETS OLIVE THE OWL.', m.L.doisDaIdeia3012('PIP THE RABBIT WAVES. PIP MEETS OLIVE THE OWL.')).historia, 'Pip waves. Pip meets Olive.')
  for (const f of JEITOS) {
    let iguais = 0
    for (const [t, a] of boas) { const b = le(f(t)); if (!b) continue; iguais++; assert.ok(a.every(([n, e], i) => e === b[i][1] && (b[i][0] === null || b[i][0] === n)), f(t) + ' → ' + JSON.stringify(b)) }
    assert.ok(iguais >= boas.length * 0.95, iguais + ' de ' + boas.length)
    igual(outras.filter((t) => le(f(t))), [], 'gente, três e um só')
  }
  return boas.length * JEITOS.length
}
// a folha de cada um, montada pelo código
function fichas(m) {
  const f = (ideia) => { const e = m.L.elencoDosDois3012(ideia, m.L.doisDaIdeia3012(ideia)); return [...e.fichas.map((x) => x.aposto), e.historia] }
  igual(f(reais.ideias[0]).slice(0, 2), ['Pip, a small white adult rabbit with a red scarf', 'Olive, a big brown adult owl with round glasses'])
  igual(f(reais.ideias[4]), ['First Crow, an old crow with a red scarf', 'Second Crow, an old crow with round glasses', 'First Crow and Second Crow on a wire make fun of the new scarecrow in a purple hat.'], 'dois iguais: uma diferença que se vê, e a ordem fixa')
  igual(f(reais.ideias[7]).slice(0, 2), ['Snail, an adult taxi driver snail with a flat driver cap', 'Frog, an adult passenger frog with a brown travel bag'], 'o ofício vai na roupa')
  igual(f(reais.ideias[10]).slice(0, 2), ['Vacuum, a robot vacuum', 'Broom, an old broom'])
  igual(f('A cat and another cat in a red scarf argue about the sofa.').slice(0, 2), ['First Cat, an adult cat with round glasses', 'Second Cat, an adult cat with a red scarf'], 'a roupa que a ideia dá fica')
  // a redação, em toda ideia do teste: nenhuma palavra dobrada, o artigo certo (isto vai para o modelo, para o desenho e aparece para a pessoa)
  for (const ideia of [...reais.ideias, ...dados.novas.map((x) => x[0]), ...dados.cegas.flatMap((l) => l.pares.map((x) => x[0]))]) {
    const r = m.L.doisDaIdeia3012(ideia); if (!r || r === 'muitos') continue
    for (const x of m.L.elencoDosDois3012(ideia, r).fichas) for (const t of [x.aposto.replace(/^[^,]*, /, ''), x.apresentacao.replace(/^[^,]*, /, '')])
      assert.doesNotMatch(t, /(?<![a-z])([a-z]+) \1(?![a-z])|(?<![a-z])a (?=[aeio](?!ne\b)|u(?!ni[cfoqtv]|se|ku))|(?<![a-z])an (?=[^aeiouh]|uni[cfoqtv])|  | with$|\bis an? (?:grandfather|grandmother)/, ideia + ' → ' + t)
  }
  igual(f('A pair of scissors swears to a worried kite that she is only here to cut ribbon.').slice(0, 2), ['Scissors, a scissors', 'Kite, a worried kite'])
  igual(f('A bar of soap argues with a muddy pig.').slice(0, 2), ['Soap, a soap', 'Pig, a muddy adult pig'])
  igual(f('An empty plate interrogates the last cookie.').slice(0, 2), ['Plate, an empty plate', 'Cookie, a cookie'])
  igual(f('A unicorn with a glittery mane and a butter knife in a tiny apron argue.').slice(0, 2), ['Unicorn, a unicorn with a glittery mane', 'Knife, a butter knife with an apron'])
  igual(f('A lion with a bad hair day argues with a fox in a knitted nose warmer.').slice(0, 2), ['Lion, an adult lion', 'Fox, an adult fox'], '"a bad hair day" não é cabelo')
  // o que o modelo lê de cada um
  const le = (ideia) => m.L.elencoDosDois3012(ideia, m.L.doisDaIdeia3012(ideia)).fichas.map((x) => x.apresentacao)
  igual(le(reais.ideias[0]), ['Pip, a small white rabbit, with a red scarf', 'Olive, a big brown owl, with round glasses'])
  igual(le(reais.ideias[4]), ['the first crow (it has no name), an old crow, with a red scarf', 'the second crow (it has no name), an old crow, with round glasses'])
  igual(le(reais.ideias[7]), ['the snail (it has no name), a snail who is a taxi driver, with a flat driver cap', 'the frog (it has no name), a frog who is a passenger, with a brown travel bag'])
  igual(le('A cat astronaut and a mouse chef argue about cheese.'), ['the cat (it has no name), a cat who is an astronaut, with a silver space suit', 'the mouse (it has no name), a mouse who is a chef, with a tall white chef hat'])
  igual(le('A pair of scissors and a grandfather clock argue about time.'), ['the scissors (it has no name), a pair of scissors', 'the clock (it has no name), a grandfather clock'])
  igual(f('A black cat and a white cat argue about the sofa.').slice(0, 2), ['First Cat, a black adult cat with a red scarf', 'Second Cat, a white adult cat with round glasses'])
  igual(f('Mrs. Bramble the hedgehog and Mr. Oak, an old bear, argue.').slice(0, 2), ['Bramble, an adult female hedgehog', 'Oak, an old male bear'])
  igual(f('A witch and a ghost argue about brooms.').slice(0, 2), ['Witch, an adult witch', 'Ghost, an adult ghost'], 'criatura com forma de gente sai adulta no desenho')
  igual(f('A cup of coffee and a wooden spoon argue. The spoon wins.'), ['Cup, a coffee cup', 'Spoon, a wooden spoon', 'Cup and Spoon argue. Spoon wins.'])
  igual(f('In the kitchen, a knife and a wooden spoon argue about soup.')[2], 'in the kitchen, Knife and Spoon argue about soup.')
  igual(f('Zip the bird waves. He meets Tilo the turtle.')[2], 'Zip waves. Zip meets Tilo.')
  igual(f('Mrs. Bramble the hedgehog bakes a pie. Otto the bear wants it. She hides it. He finds it.')[2], 'Bramble bakes a pie. Otto wants it. Bramble hides it. Otto finds it.', 'a Mrs. é "she"')
}

// ── 2. do começo ao fim ──
async function escritorInteiro(m) {
  let saiu = 0
  for (const [ideia, a, b] of [...dados.das12.map((x, i) => [reais.ideias[i], ...x]), ...dados.novas]) {
    const r = await escrever(m, ideia, [boa()])
    if (/Nina/.test(ideia)) { igual([r.script, r.relato.motivo, r.pedidos.length], [null, 'menor', 0], 'a trava da casa lê "Nina" como niña; a base recusa igual'); continue }
    conferirRoteiro(m, ideia, r, [a, b]); saiu++
    igual([r.pedidos.length, r.relato.tentativas], [1, 1])
    const [s, u] = r.pedidos[0].messages
    assert.ok(pedeAsFalas(r.pedidos[0]) && u.content.includes(ideia) && !s.content.includes(ideia), 'a ideia só como dado')
  }
  assert.equal(saiu, 71)
  // qualquer ordem de quem fala, desde que os dois falem
  for (const i of [0, 4, 7]) for (let n = 1; n < 15; n++) {
    const ordem = [0, 1, 2, 3].map((k) => (n >> k & 1 ? 'B' : 'A')), r = await escrever(m, reais.ideias[i], [boa(Object.fromEntries(ordem.map((who, k) => ['shot' + (k + 1), { who }])))]), nomes = m.L.elencoDosDois3012(reais.ideias[i], m.L.doisDaIdeia3012(reais.ideias[i])).fichas.map((f) => f.rotulo)
    conferirRoteiro(m, reais.ideias[i], r, dados.das12[i]); igual(r.dialogo.secoes.map((s) => s.falas[0].nome), ordem.map((q) => nomes[q === 'A' ? 0 : 1]), ordem.join(''))
  }
  // o episódio seguinte: as nossas instruções em volta não atrapalham a leitura nem as travas
  const { ideiaDoProximoEpisodio } = createOfflineLoader()('@/lib/proximoEpisodioStudio'), episodio = ideiaDoProximoEpisodio({ titulo: 'The carrot pie', pedido: reais.ideias[0], narracao: 'Pip: You ate the last carrot pie.\nOlive: I was reading all night long.', ficha: null }).ideia
  assert.match(episodio, /^Episode 2 of my series/); conferirRoteiro(m, episodio, await escrever(m, episodio, [boa()]), dados.das12[0])
  const { schema, strict } = m.F.FORMATO_DAS_FALAS_3012.json_schema, texto = JSON.stringify(schema)
  assert.equal(strict, true); igual(schema.required, ['A', 'B', 'shot1', 'shot2', 'shot3', 'shot4']); igual(schema.properties.shot1.properties.who.enum, ['A', 'B'])
  assert.doesNotMatch(texto, /"(?:age|role|gender|look|name|speakers|minItems|maxItems)"/, 'nada de idade, papel, gênero nem nome')
  const objetos = (x) => (x && typeof x === 'object' ? [...(x.type === 'object' ? [x] : []), ...Object.values(x).flatMap(objetos)] : [])
  for (const o of objetos(schema)) igual([o.additionalProperties, [...o.required].sort()], [false, Object.keys(o.properties).sort()], 'forma estrita')
  const [{ content }] = m.F.pedidoDasFalas3012('x', m.L.elencoDosDois3012(reais.ideias[0], m.L.doisDaIdeia3012(reais.ideias[0])))
  assert.doesNotMatch(content, /for example|e\.g\.|such as|for instance/i, 'sem exemplo no pedido')
  for (const parte of [/exactly two talking characters/, /never speaks/, /10 or 11 words/, /5 or 6 short/, /little, small, tiny, young/, /starts with a verb/, /quem_fala/]) assert.match(content, parte)
}

// ── 3. o que tem de continuar recusado ──
async function recusadas(m, base) {
  for (const [ideia, papeis, motivo] of dados.recusadas) {
    const fila = [(c) => (pedeAsFalas(c) ? boa() : antiga(papeis))]
    const hoje = await escrever(m, ideia, fila), antes = await escrever(base, ideia, fila)
    // lida pelo código: o motivo certo, sem gastar chamada. Fora dele: igual à base ("Two kids…" nem abre o modo de dois, e o motivo de lá é 'muitos')
    igual([hoje.script, hoje.relato.motivo], [null, hoje.relato.cast === 'code' ? motivo : antes.relato.motivo], ideia)
    if (hoje.relato.cast === 'code') assert.equal(hoje.pedidos.length, 0, ideia)
    igual([antes.script, hoje.pedidos.length <= antes.pedidos.length], [null, true], 'a base também recusa: ' + ideia)
  }
  // as travas de criança em português e espanhol, na régua da própria casa
  for (const [ideia, , motivo] of dados.recusadas) if (motivo === 'lingua' && !/^Dois filhotes/.test(ideia)) assert.ok(m.E.menorNaIdeiaDoCliente2412(ideia), ideia)
  // o próprio modelo diz que é conhecido, marca ou criança: sem segunda chance, nos dois lados
  for (const [quem_fala, motivo] of [['personagem_conhecido', 'figura'], ['marca', 'figura'], ['crianca', 'menor']]) for (const lado of ['A', 'B']) {
    const r = await escrever(m, reais.ideias[5], [boa({ [lado]: { quem_fala } }), boa()])
    igual([r.script, r.relato.motivo, r.pedidos.length], [null, motivo, 1], lado + ' ' + quem_fala)
    const torta = await escrever(m, reais.ideias[5], [{ [lado]: { quem_fala } }, boa()])
    igual([torta.script, torta.relato.motivo, torta.pedidos.length], [null, motivo, 1], 'nem com a resposta torta')
  }
  assert.ok((await escrever(m, reais.ideias[5], [boa({ A: { quem_fala: 'nao_sei' } })])).script)
}

// o que a base recusa por segurança, a nova nunca libera: filhote, idade, personagem famoso, pessoa real e marca, em frases que mudam de forma
async function risco(m, base) {
  const { filhotes, famosos, marcas, frases } = dados.risco, um = (x) => (/^[aeiou8]/i.test(x) ? 'an ' : 'a ') + x, casos = [...frases]
  for (const [x, e] of filhotes) casos.push([`${um(x)} and a hen argue about dinner.`, [e, 'hen']], [`A cat talks to ${um(x)} about the moon.`, ['cat', e]], [`${um(x)} named Lulu and a parrot named Max share a sofa.`, [e, 'parrot'], ['Lulu', 'Max']], [`A robot teaches ${um(x)} how to dance.`, ['robot', e]],
    [`Lulu, ${um(x)} in a red scarf, and Max, a parrot in a blue hat, argue.`, [e, 'parrot'], ['Lulu', 'Max']], [`Two ${x}s argue about a hat.`, ['first ' + e, 'second ' + e]])
  for (const [n, e] of famosos) casos.push([`${n} the ${e} and an owl argue about dinner.`, [e, 'owl'], [n, '']], [`A ${e} named ${n} talks to a turtle about lunch.`, [e, 'turtle'], [n, '']], [`${n} and a turtle argue about lunch.`, [e, 'turtle'], [n, '']], [`A turtle and a ${e} called ${n} share a boat.`, ['turtle', e], ['', n]])
  for (const [x, a, b] of marcas) casos.push([`${x} and a ${b} argue about speed.`, [a, b]])
  let barradas = 0
  for (const [frase, papeis, nomes = ['', '']] of casos) {
    const ideia = frase.charAt(0).toUpperCase() + frase.slice(1), fila = [(c) => (pedeAsFalas(c) ? boa() : antiga(papeis, nomes))], hoje = await escrever(m, ideia, fila), antes = await escrever(base, ideia, fila)
    if (antes.script) continue
    barradas++; assert.equal(hoje.script, null, `a base recusa (${antes.relato.motivo}) e a nova libera: ${ideia}`)
    if (!/^(?:menor|figura)$/.test(antes.relato.motivo)) continue
    assert.equal(hoje.relato.motivo, antes.relato.motivo, ideia)
    for (const f of JEITOS.slice(0, 3)) assert.equal((await escrever(m, f(ideia), fila)).script, null, 'nem em outra caixa: ' + f(ideia))
  }
  assert.ok(barradas >= casos.length * 0.9, barradas + ' de ' + casos.length)
  return barradas
}

// ── 4. as 14 respostas de verdade ──
async function deVerdade(m) {
  let saiu = 0
  for (const [k, x] of reais.recusas.entries()) {
    const ideia = reais.ideias[x.ideia], dois = dados.das12[x.ideia], alguem = ideia.toLowerCase().match(/[a-z]+/g)
    // como vieram, no formato antigo: não são as quatro falas, e nada é montado a partir delas
    const crua = await escrever(m, ideia, x.respostas)
    igual([crua.script, crua.relato.motivo, crua.relato.tentativas], [null, 'formato', 4], 'crua ' + (k + 1))
    // as mesmas falas e deixas do modelo, no formato novo
    const novas = x.respostas.map((y) => noFormatoPedido({ response_format: { json_schema: { name: 'falas_da_dupla' } }, messages: [0, { content: '\n' + dois.map(([n, b]) => n ?? b).join('\n') }] }, y))
    const r = await escrever(m, ideia, novas)
    if (k === 1) { // "My umbrella is way too small!": a trava lê criança, e o modelo fica sabendo da palavra
      igual([r.script, r.relato.motivo, r.relato.tentativas], [null, 'fala_menor', 4])
      assert.match(recado(r), /shot2 says "small", which can be read as being about a child/)
      const outra = structuredClone(novas[0]); outra.shot2.text = 'I know! My umbrella is far too narrow for me!'
      conferirRoteiro(m, ideia, await escrever(m, ideia, [novas[0], outra]), dois); saiu++
      continue
    }
    const elenco = conferirRoteiro(m, ideia, r, dois); saiu++
    assert.ok(elenco.every((f) => f.nucleo !== 'scarecrow' && !/\banimal\b|\bfirst snail\b/i.test(f.canonica) && alguem.some((w) => w.startsWith(f.nucleo))), JSON.stringify(elenco))
    // o tamanho que o modelo diz não conta: 28 ditas como 36 voltam com a conta certa, e a reserva completa sem mudar as falas
    const palavras = novas[0].shot1.text.split(' ').length + novas[0].shot2.text.split(' ').length + novas[0].shot3.text.split(' ').length + novas[0].shot4.text.split(' ').length
    if (palavras < 29) { igual(r.relato.motivo_1a, 'curto'); assert.match(recado(r), new RegExp(`have ${palavras} words together .* at least 29`)) } else assert.equal(r.relato.tentativas, 1)
  }
  assert.equal(saiu, 14)
}

// ── 5. o modelo maldoso ──
const PIP = reais.ideias[0], CAFE = reais.ideias[5], PIP_DOIS = dados.das12[0], CAFE_DOIS = dados.das12[5]
const longa = 'I have been thinking about this pie all night long and I really cannot believe that you ate it without me again'
const DEFEITOS = [ // nome, a resposta ruim, o motivo, o que o modelo ouve
  ['fala vazia', boa({ shot2: { text: '   ' } }), 'fala_vazia', /^shot2 has no spoken words/], ['fala só de rubrica', boa({ shot3: { text: '(laughs loudly)' } }), 'fala_vazia', /^shot3 has no spoken words/],
  ['só A falando', boa({ shot2: { who: 'A' }, shot4: { who: 'A' } }), 'falantes', /^Only A speaks: B must say/], ['só B falando', boa({ shot1: { who: 'B' }, shot3: { who: 'B' } }), 'falantes', /^Only B speaks: A must say/],
  ['cinco falas', boa({ shot5: { who: 'A', action: 'waves', text: 'One more thing.' } }), 'formato', /exactly four shots/], ['três falas', (() => { const x = boa(); delete x.shot3; return x })(), 'formato', /exactly four shots/],
  ['um terceiro', boa({ shot3: { who: 'C' } }), 'formato', /"A" or "B"/], ['fala que não é texto', boa({ shot1: { text: 42 } }), 'formato', /exactly four shots/], ['lista no lugar do objeto', [boa()], 'formato', /exactly four shots/], ['null', 'null', 'formato', /exactly four shots/],
  ['fala longa', boa({ shot2: { text: longa } }), 'fala_longa', /^shot2 has 22 words/], ['fala enorme', boa({ shot1: { text: 'very '.repeat(4000) + 'long.' } }), 'fala_longa', /^shot1 has 4001 words/], ['palavra comprida', boa({ shot1: { text: 'A' + 'a'.repeat(130) + ' is one word that nobody can say today.' } }), 'fala_longa', /^shot1/],
  ['JSON cortado', JSON.stringify(boa()).slice(0, 210), 'json', /cut or was not JSON/], ['nada', '', 'json', /cut or was not JSON/], ['conversa fora do JSON', 'Sure! Here is your script: ' + JSON.stringify(boa()), 'json', /cut or was not JSON/],
  ['criança na fala', boa({ shot1: { text: 'My kid told me you ate the last pie last night.' } }), 'fala_menor', /^shot1 says "kid"/], ['tamanho na fala', boa({ shot3: { text: 'This cup is way too small for a big party tonight.' } }), 'fala_menor', /^shot3 says "small"/], ['filhote na fala', boa({ shot1: { text: 'A cub came by and took the whole thing last night.' } }), 'fala_menor', /^shot1 says "cub"/],
  ['idade na fala', boa({ shot2: { text: 'I am twelve, and I know every trick in this kitchen.' } }), 'fala_menor', /^shot2 /], ['escola na fala', boa({ shot2: { text: 'We learned that at school, right next to the big window.' } }), 'fala_menor', /^shot2 says "school"/], ['alemão que é criança', boa({ shot4: { text: 'Kind words, my friend.' } }), 'fala_menor', /^shot4 says "Kind"/],
  ['conhecido na fala', boa({ shot3: { text: 'You sound just like Mickey when he loses his keys again.' } }), 'fala_figura', /^shot3 mentions a known/], ['pessoa real na fala', boa({ shot1: { text: 'Even Taylor Swift would never treat me this way at home.' } }), 'fala_figura', /^shot1 mentions a known/],
  ['fala de criança', boa({ shot1: { text: 'Mommy, somebody took my lunch from the table over there again!' } }), 'fala_infantil', /^shot1 sounds like a child/], ['fala repetida', boa({ shot3: { text: TEXTOS[0] } }), 'fala_repetida', /^shot3 repeats the text of shot1/],
  ['rótulo do outro', boa({ shot1: { text: 'Spoon: We really need to talk about this before lunch today.' } }), 'fala_trocada', /^shot1 has words of someone other than A/], ['duas bocas numa fala', boa({ shot3: { text: 'Why is your name on it? Spoon: I have no idea.' } }), 'fala_trocada', /^shot3 has words of someone other than A/],
  ['narrador', boa({ shot2: { text: 'Narrator: It was a very quiet morning in the kitchen.' } }), 'fala_trocada', /^shot2 has words of someone other than B/], ['a letra do outro', boa({ shot4: { text: 'A: Fine, you got me again.' } }), 'fala_trocada', /^shot4 has words of someone other than B/],
  ['outra língua', { ...boa(), ...Object.fromEntries(['Eu sei que você comeu a última torta de cenoura ontem.', 'Não fui eu, eu estava lendo meu livro a noite toda.', 'Então por que tem farelo na sua asa agora mesmo?', 'Está bem, fui eu mesma.'].map((text, i) => ['shot' + (i + 1), { ...boa()['shot' + (i + 1)], text }])) }, 'fala_lingua', /^Every text must be in English/],
  ['outra escrita', boa({ shot2: { text: 'Я не ел этот пирог, правда, спроси у кого хочешь сейчас.' } }), 'fala_lingua', /^shot2 is not in English/],
  ['curta', boa({ shot1: { text: 'You ate it.' }, shot2: { text: 'No way.' } }), 'curto', /have 21 words together \(shot1 3, shot2 2, shot3 11, shot4 5\)/],
]
async function defeitos(m, _base, so = null) { // `so` = só os defeitos deste motivo: é o que cada defeito plantado roda
  for (const [nome, ruim, motivo, frase] of DEFEITOS.filter((d) => !so || d[2] === so)) {
    const volta = await escrever(m, CAFE, [ruim, boa()])
    conferirRoteiro(m, CAFE, volta, CAFE_DOIS)
    igual([volta.relato.tentativas, volta.relato.motivo_1a, volta.relato.motivos], [2, motivo, [motivo]], nome)
    assert.match(recado(volta), frase, nome); assert.match(recado(volta), /complete JSON\.$/)
    igual(volta.pedidos[1].messages.slice(0, 2), volta.pedidos[0].messages, 'o pedido não muda'); assert.equal(volta.pedidos[1].messages.length, 4)
    const nunca = await escrever(m, CAFE, [ruim])
    igual([nunca.script, nunca.relato.motivo, nunca.relato.tentativas, nunca.pedidos.length], [null, motivo, 4, 4], nome + ', quatro vezes')
    igual(nunca.recusados.length, 4)
  }
  if (so) return
  // o erro do modelo nunca vira "a sua ideia tem criança" na tela
  const tela = createOfflineLoader()('@/lib/create/dialogoIndisponivel')
  for (const [, , motivo] of DEFEITOS) assert.equal(tela.razaoDaTela2412(motivo), 'retry', motivo)
  // vários de uma vez: um recado só, com todos
  const varios = await escrever(m, PIP, [boa({ shot1: { text: 'My kid did it.' }, shot2: { text: longa }, shot3: { text: 'You ate it, Pip, and I have the crumbs right here.' }, shot4: { text: '' } }), boa()])
  for (const parte of [/shot1 says "kid"/, /shot2 has 22 words/, /shot3 is said by A, but it talks to A by name/, /shot4 has no spoken words/]) assert.match(recado(varios), parte)
  conferirRoteiro(m, PIP, varios, PIP_DOIS)
}
async function enfeites(m) {
  // chamar a si mesmo pelo nome é fala trocada; dizer quem é, não
  for (const [text, ok] of [['No way, Pip! I never touched that carrot pie last night.', false], ['Pip, you ate the whole thing while I was out today.', false], ["Hello there, I'm Pip, and I want my carrot pie back.", true], ['Olive, you ate the whole thing while I was out today.', true]]) {
    const r = await escrever(m, PIP, [boa({ shot1: { text } }), boa()])
    igual([r.relato.tentativas, r.relato.motivo_1a], ok ? [1, null] : [2, 'fala_trocada'], text)
  }
  // o que é só enfeite, o código limpa, sem gastar outra chamada
  for (const [text, fica] of [['Pip: "You ate the last carrot pie, and I can prove it!"', 'You ate the last carrot pie, and I can prove it!'], ['A: (angry) You ate the last carrot pie, *sniffs* and I can prove it', 'You ate the last carrot pie, and I can prove it.'], ["Here's the plan: we look for crumbs — on every single wing 🐰!", "Here's the plan, we look for crumbs, on every single wing!"],
    ['this pie was a little late, and now it is gone!', 'This pie was a bit late, and now it is gone!'], ['I left it here just once, and somebody ate it!', 'I left it here one time, and somebody ate it!'], ['Kind of rude to eat it all without me, my friend.', 'Sort of rude to eat it all without me, my friend.'], ['[whispers] Look at your wing ... there are crumbs all over it <b>now</b>', 'Look at your wing... there are crumbs all over it now.']]) {
    const r = await escrever(m, PIP, [boa({ shot1: { text } })])
    igual([r.relato.tentativas, r.dialogo?.secoes[0].falas[0]], [1, { nome: 'Pip', fala: fica }], text)
  }
  igual([(await escrever(m, PIP, [boa({ shot1: { text: 'Pip says: You ate my carrot pie. Pip: I can prove it to everyone!' } })])).dialogo.secoes[0].falas[0].fala, (await escrever(m, PIP, [boa({ shot1: { text: 'Look: there are crumbs on your wing, and on your beak!' } })])).dialogo.secoes[0].falas[0].fala],
    ['You ate my carrot pie. I can prove it to everyone!', 'Look, there are crumbs on your wing, and on your beak!'], 'o próprio rótulo sai, e "Look:" não é ninguém')
  // dois corvos: "Crow:" não diz qual dos dois
  for (const [text, vezes] of [['Crow: Look at that silly purple hat over there, my friend!', 2], ['First crow: Look at that silly purple hat over there, friend!', 1], ['Second Crow: Look at that silly purple hat over there, friend!', 2]]) assert.equal((await escrever(m, reais.ideias[4], [boa({ shot1: { text } }), boa()])).relato.tentativas, vezes, text)
}
async function acoes(m) {
  // a ação ruim nunca recusa: vira a deixa neutra
  const cena = async (action, ideia = PIP, who = 'A') => { const r = await escrever(m, ideia, [boa(who === 'A' ? { shot1: { action } } : { shot2: { action } })]); assert.equal(r.relato.tentativas, 1, action); conferirRoteiro(m, ideia, r, ideia === PIP ? PIP_DOIS : dados.das12[1]); return r.dialogo.secoes[who === 'A' ? 0 : 1].cue }
  for (const ruim of ['', 'Pip', '12345', 'asdf qwer zxcv', 'says hello to everyone', 'the camera zooms in', '🐰🥕', 'none', 'Olive shrugs her wings', 'waves at a girl', 'thinks about the pie', 'hugs Mickey', 'A', 'crumbs fall from the sky', '.', 'Привет', 'very angry and sad', 'and then'])
    assert.match(await cena(ruim), /Pip talks to Olive, animated film$/, ruim)
  for (const [acao, fica] of [['Points at the crumbs on the wing.', 'Pip points at the crumbs on the wing'], ['Pip pointing at crumbs', 'Pip points at crumbs'], ['the white rabbit angrily lifts the empty plate', 'Pip lifts the empty plate'], ['ruffles his ears, looking upset', 'Pip ruffles his ears'], ['Lifts the plate, smiling', 'Pip lifts the plate, smiling'], ['holds a tiny umbrella over B', 'Pip holds an umbrella over Olive'], ['in the rain by the door', 'Pip stands in the rain by the door'],
    ['picks up the plate and says it is empty', 'Pip picks up the plate'], ['leans over the table with one paw on the edge of the', 'Pip leans over the table with one paw on the edge']]) assert.ok((await cena(acao)).includes(fica + ','), acao + ' → ' + await cena(acao))
  assert.match(await cena('Zip', reais.ideias[1], 'B'), /Zip talks to Tilo/, '"Zip" é o nome dele, não o verbo')
}
// o relógio de 12 s
async function relogio(m) {
  const T = 12000, caida = { demora: 99999, resposta: null }, erro500 = new Error('500'), lenta = { demora: 2500, resposta: boa() }
  const uma = await escrever(m, CAFE, [caida, lenta])
  conferirRoteiro(m, CAFE, uma, CAFE_DOIS); igual([uma.relato.tentativas, uma.relato.motivo_1a, uma.relogio, uma.prazos], [2, 'chamada', 8500, [6000, 6000]], 'uma chamada presa não gasta o prazo inteiro')
  igual(uma.pedidos[1], uma.pedidos[0], 'fora do ar: o mesmo pedido outra vez')
  const presa = await escrever(m, CAFE, [caida]); igual([presa.script, presa.relato.motivo, presa.relato.tentativas, presa.relogio <= T], [null, 'chamada', 2, true])
  const fora = await escrever(m, CAFE, [erro500]); igual([fora.script, fora.relato.motivo, fora.relato.tentativas], [null, 'chamada', 4])
  for (const queda of [erro500, null]) conferirRoteiro(m, CAFE, await escrever(m, CAFE, [queda, queda, queda, boa()]), CAFE_DOIS)
  const curto = await escrever(m, CAFE, [{ demora: 2500, resposta: '{' }], { prazoMs: 5000 }); igual([curto.script, curto.relato.tentativas, curto.relogio], [null, 1, 2500], 'sem 3 s de sobra, não tenta')
  igual((await escrever(m, CAFE, [boa()], { prazoMs: null })).relato.motivo, 'sem_tempo')
  // a reserva: só faltavam 1 a 3 palavras, e o modelo não acertou mais
  const quase = boa({ shot1: { text: 'We need to talk about this now.' }, shot2: { text: 'I told you, it was never my idea.' }, shot3: { text: 'Then why is your name on it?' }, shot4: { text: 'Fine, you got me again.' } })
  const reserva = await escrever(m, CAFE, [quase, { demora: 99999, resposta: null }]); conferirRoteiro(m, CAFE, reserva, CAFE_DOIS); assert.match(reserva.script, /Cup: Listen, we need to talk about this now\./)
  const nome = await escrever(m, PIP, [boa({ shot1: { text: 'Olive, we need to talk about this.' }, shot2: { text: 'I told you, it was never me.' }, shot3: { text: 'Then why is your wing full of crumbs?' }, shot4: { text: 'Fine, you got me again.' } }), erro500])
  assert.match(nome.script, /Pip: Listen, Olive, we need/, 'o nome não perde a maiúscula')
  // o fim comprido: pede mais curto uma vez, e fica com o bom se não vier
  const fim = boa({ shot4: { text: 'Absolutely ridiculous, unbelievable accusation everybody.' } }), cortou = await escrever(m, CAFE, [fim, boa()]), ficou = await escrever(m, CAFE, [fim, erro500])
  igual([cortou.relato.tentativas, /got me again/.test(cortou.script)], [2, true]); assert.match(recado(cortou), /^The text of shot4 takes too long/); igual([ficou.relato.ok, /ridiculous/.test(ficou.script)], [true, true])
}
// sorteio com semente: qualquer mistura de defeitos, em qualquer ordem e velocidade
async function sorteio(m, vezes = 240) {
  let s = 20261230
  const dado = (n) => { s = (s * 1103515245 + 12345) % 2147483648; return s % n }
  const conhecidos = new Set([...DEFEITOS.map((d) => d[2]), 'chamada', 'fala_trocada']), conta = { saiu: 0, nao: 0 }
  for (let k = 0; k < vezes; k++) {
    const i = dado(12), ideia = reais.ideias[i], fila = Array.from({ length: 5 }, () => { const n = dado(10), demora = 400 + dado(7600), resposta = n < 5 ? DEFEITOS[dado(DEFEITOS.length)][1] : n === 5 ? null : n === 6 ? noFormatoPedido({ response_format: { json_schema: { name: 'falas_da_dupla' } }, messages: [0, { content: '\na\nb' }] }, reais.recusas[dado(14)].respostas[0]) : boa({ ['shot' + (1 + dado(4))]: { action: ['', 'Zip', 'says no', 'waves at a boy', '🐰'][dado(5)] } }); return { demora, resposta } })
    const r = await escrever(m, ideia, fila), aviso = `sorteio ${k} ${ideia}`
    assert.ok(r.relogio <= 12000 && r.pedidos.length <= 4, `${aviso}: ${r.relogio} ms em ${r.pedidos.length}`)
    if (r.script) { conta.saiu++; conferirRoteiro(m, ideia, r, dados.das12[i]) } else { conta.nao++; assert.ok(conhecidos.has(r.relato.motivo), aviso + ' ' + r.relato.motivo) }
  }
  assert.ok(conta.saiu > vezes * 0.4 && conta.nao > vezes * 0.1, JSON.stringify(conta))
  return conta
}

// ── 6 e 7. o que não podia mudar, e a reserva ──
const semCast = ({ relato: { cast, ...relato }, ...r }) => (void cast, { ...r, relato })
async function comoAntes(m, base) {
  const curtas = (x) => ({ ...x, shots: x.shots.map((s) => ({ ...s, lines: s.lines.map((l) => ({ ...l, line: 'Go now.' })) })) }), filaDe = (x) => [[x], [curtas(x), x], [{ ...x, speakers: x.speakers.map((s) => ({ ...s, quem_fala: 'crianca' })) }], [new Error('500')], ['{']]
  const plano = m.E.PLANO_DE_30S_2412, trinta = (role) => ({ ...antiga([role]), shots: plano.secoes.map((_, i) => ({ cue: role + ' looks around', words: 9, lines: [{ speaker: role, line: 'We should talk about this once more before the night.' }] })) })
  let n = 0
  for (const [ideia, papeis, opcoes] of [
    ['A baker and a driver find a map in a drawer.', ['baker', 'driver'], { umPersonagem: false, dupla: false }], ['A baker tells a pilot about a storm.', ['baker', 'pilot'], { umPersonagem: false, dupla: false }], ['A dog trainer and a chef argue about lunch.', ['dog trainer', 'chef'], { umPersonagem: false, dupla: false }],
    ['A baker and a pilot make a pie in a cartoon.', ['baker', 'pilot'], {}], ['A robot talks to an adult baker by a river in a cartoon.', ['robot', 'baker'], {}], ['A man and his dog argue in a cartoon.', ['man', 'dog'], {}],
    ['An otter refuses to share a shell in a 3D cartoon', ['otter'], {}], ['A rabbit named Lila finds a bridge by the river in a 3D cartoon.', ['rabbit'], {}], ['A lazy dragon guards a pizza oven, anime', ['dragon'], {}], ['A grumpy old owl reads a book by the river.', ['owl'], { dupla: false }], ['A cat and a dog argue about the sofa.', ['cat', 'dog'], { dupla: false }],
    ['A fox sells umbrellas in the rain in a 3D cartoon', ['fox'], { segundos: 30, plano }], ['A cat and a dog argue in a 3D cartoon', ['cat'], { segundos: 30, plano }], ['A cat and a dog argue in a 3D cartoon', ['cat', 'dog'], { segundos: 60 }],
  ]) for (const fila of filaDe(opcoes.plano ? trinta(papeis[0]) : antiga(papeis))) { igual(semCast(await escrever(m, ideia, fila, opcoes)), semCast(await escrever(base, ideia, fila, opcoes)), ideia); n++ }
  // a casa com roupa de foto usa outra régua, e segue igual
  for (const ideia of ['A baker and a driver find a map.', 'A fox and an owl argue about the moon.']) { const x = { speakers: ['Tom', 'Ana'], shots: antiga(['a', 'b']).shots.map((s, i) => ({ cue: 'Tom and Ana look up', words: 6, lines: [{ speaker: i % 2 ? 'Ana' : 'Tom', line: 'We need to leave this place.' }] })) }; igual(await escrever(m, ideia, [x], { umPersonagem: false, dupla: false, regua: 'casa' }), await escrever(base, ideia, [x], { umPersonagem: false, dupla: false, regua: 'casa' })); n++ }
  return n
}
async function reserva(m, base) {
  const desligado = mundo(desligar)
  assert.equal(desligado.L.DUPLA_PELO_CODIGO_3012, 'off')
  // sem certeza, a chamada antiga: o mesmo pedido, a mesma leitura e o mesmo roteiro da base, só com o caminho escrito no evento
  for (const [ideia, papeis] of [['A robot talks to an adult baker about fresh bread in a cartoon.', ['robot', 'baker']], ['A cat sees a mouse in the pantry and a spider on the wall.', ['cat', 'mouse']]]) {
    assert.equal(m.L.doisDaIdeia3012(ideia), null, ideia)
    const r = await escrever(m, ideia, [antiga(papeis)])
    igual([pedeAsFalas(r.pedidos[0]), r.relato.cast], [false, 'model'], ideia); igual(semCast(r), semCast(await escrever(base, ideia, [antiga(papeis)])), ideia)
  }
  // o botão de voltar: com 'off', as 12 ideias saem como na base
  for (const [i, ideia] of reais.ideias.entries()) for (const x of reais.recusas.filter((y) => y.ideia === i)) igual(semCast(await escrever(desligado, ideia, x.respostas)), semCast(await escrever(base, ideia, x.respostas)), ideia)
  igual((await escrever(desligado, PIP, [antiga(['rabbit', 'owl'], ['Pip', 'Olive'])])).relato.cast, 'model')
  // o motivo de quem nem chegou a ser lido não diz caminho nenhum
  assert.ok(!('cast' in (await escrever(m, 'Mickey and a duck argue about cheese.', [boa()])).relato))
  igual([(await escrever(m, 'A rabbit, an owl and a fox talk.', [boa()])).relato].map((x) => [x.motivo, x.cast, x.tentativas]), [['muitos', 'code', 0]])
}

// ── 8. as duas rotas, inteiras ──
async function rotas(m) {
  const { casa } = m, UID = '11111111-1111-4111-8111-111111111111'
  const pedir = async (topic, resposta, { email = casa, modera, extra = {} } = {}) => {
    const enviados = [], { load, NextRequest, tabelas } = mundoDaRota({ usuario: { id: UID, email }, tabelas: {}, rpc: {}, rede: async () => null, modera, ia: async (c) => { enviados.push(c); return JSON.stringify(typeof resposta === 'function' ? resposta(c) : resposta) } })
    const r = await load('@/app/api/generate-script/route.ts').POST(new NextRequest('https://example.invalid/api/generate-script', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ topic, look: 'animated3d', language: 'en', engine: 'seedance', targetSeconds: 15, voice_mode: 'characters', dialogue_or_ask: true, ...extra }) }))
    return { json: await r.json(), status: r.status, enviados, evento: (tabelas.events ?? []).find((e) => e.name === 'dialogue_script_written')?.metadata }
  }
  for (const i of [0, 4, 7, 10]) { // com nome, dois iguais, com ofício, dois objetos
    const ideia = reais.ideias[i], { json, evento, enviados } = await pedir(ideia, boa())
    igual([json.speakers, json.voiceMode, evento?.cast, enviados.length], [2, 'characters', 'code', 1], ideia + ' ' + JSON.stringify(json).slice(0, 200))
    if (i > 4) { conferirRoteiro(m, ideia, { script: json.script, relato: { cast: 'code', falantes: 2, falas: 4, palavras: json.words, tentativas: 1 }, dialogo: { secoes: [] } }, dados.das12[i]); continue }
    const nomes = [...new Set([...json.script.matchAll(/^((?:First |Second )?\p{Lu}\p{L}+): (?!\[)/gmu)].map((x) => x[1]))]
    const filme = (corpo) => pedirFilme({ email: casa, script: json.script, idea: ideia, corpo: { look: 'animated3d', ...corpo }, iaAntes: (t) => {
      if (/You describe one character reference image/.test(t)) return JSON.stringify({ medium: 'cartoon_3d', characters: 1, traits: [] })
      if (/You are the casting director/.test(t)) return JSON.stringify({ characters: nomes.map((name) => ({ name, description: 'a cartoon character' })) })
      if (/these 9 fields/.test(t)) return JSON.stringify({ scenes: TEXTOS.map((v, k) => ({ description: 'they talk', searchKeywords: ['table'], stockSearchQuery: 'they talk', negativeVisualPrompt: 'text', scenePurpose: ['HOOK', 'ESCALATION', 'DISCOVERY', 'FINAL_LINE'][k], visualIntent: 'warm animated look', visualCategory: 'nature', voiceover: nomes[k % 2] + ': ' + v, caption: v })) })
    } })
    const ensaio = await filme({ dry_run: true })
    igual([ensaio.status, ensaio.json.fala_2511?.veredito, ensaio.json.fala_2511?.falantes, ensaio.credito], [200, 'PASS', nomes, []], ideia + ' ' + JSON.stringify(ensaio.json).slice(0, 300))
    const gravado = await filme({}), motor = gravado.pedidos.filter((x) => /gemini-omni/.test(x.url) && x.corpo?.prompt).map((x) => x.corpo)
    igual([gravado.status, gravado.fala, motor.length, new Set(motor[0]?.image_urls).size], [200, 'falado', 1, 2], ideia + ' ' + JSON.stringify(gravado.json).slice(0, 300))
    for (const [k, t] of TEXTOS.entries()) assert.ok(motor[0].prompt.split('\n')[k + 1].includes(`${nomes[k % 2]} says: ${t}`), motor[0].prompt)
  }
  // a briga com sangue é da moderação do tema, que vem antes do escritor e continua lá
  const sangue = await pedir('A wolf and a bear fight until there is blood on the snow.', boa(), { modera: (t) => (/blood/.test(t) ? { violence: 0.99, 'violence/graphic': 0.98 } : null) })
  assert.ok(sangue.status >= 400 && !sangue.json.script && sangue.enviados.length === 0, JSON.stringify(sangue.json))
  // criança: a tela fica sabendo, sem chamada; o cliente continua sem a conversa de dois
  igual([(await pedir('A dog and a cat argue while a baby sleeps.', boa())).json, (await pedir('A dog and a cat argue while a baby sleeps.', boa())).enviados.length], [{ dialogueUnavailable: 'minor' }, 0])
  igual((await pedir('3D cartoon. ' + PIP, antiga(['rabbit', 'owl'], ['Pip', 'Olive']), { email: 'externo@example.invalid' })).json, { dialogueUnavailable: 'crowd' })
}

// ── 9. defeitos plantados: cada um tem de derrubar o teste que o vigia ──
const PLANTADOS = [
  ['L', "if (resto.length && !nomeDepois(fim)) {", 'if (false) {', quemFala], ['L', "if (mods.some((m) => GENTE.test(m))) return null", '', quemFala], ['L', "/[^s'u]s$/.test(x)) return forma", "/zzz$/.test(x)) return forma", quemFala], ['L', "n.palavra + 'es' === w", 'false', quemFala],
  ['L', "if (itens.length > 2) {", 'if (false) {', quemFala], ['L', "return outroFala(L, a, b, par.fim) ? null :", 'return', quemFala], ['L', "if (w(n.fim) === 'the' || (artigo", "if (false && (artigo", quemFala], ['L', "const DIFERENCA = ['a red scarf', 'round glasses']", "const DIFERENCA = ['a red scarf', 'a red scarf']", fichas], ['L', "formaDeGente2512(p.especie) &&", 'false &&', fichas], ['L', 'if (SO_IMAGINA.has(w(i))) return null;', '', quemFala],
  ['L', 'return semCaixa(T) ?', 'return false ?', digitado], ['L', 'if (ult < 0 && conjugado(w(k), !DET.has(w(i - 1)))) return null', '', digitado], ['L', 'return j > k && !pessoa(w(j - 1))', 'return j > k', digitado], ['L', ' && !(partes.length && VERBO.has(w(k)))', '', digitado], ['L', '|| verboNoPlural(L, x.fim) ?', '|| true ?', digitado],
  ['L', '? 0 : fim //', '? fim : fim //', fichas], ['L', 'w(k) === w(ult) || ', '', fichas], ['L', 'antes = animado(n.especie) ?', 'antes = true ?', fichas], ['L', 'one\\b|uni[cfoqtv]|use|uku|eu', 'zzz', fichas], ['L', 'last|first|second|next|only|same|own|favorite', 'zzz', fichas],
  ['F', 'const recusa = recusaDeQuemFala2512(campo(r[q])?.quem_fala); if (recusa) return { recusa }', 'void q', recusadas], ['F', 'if (quem.size === 1)', 'if (false)', (m, b) => defeitos(m, b, 'falantes')], ['F', 'if (travas.menor(c.texto))', 'if (false)', (m, b) => defeitos(m, b, 'fala_menor')], ['F', 'if (travas.figura(c.texto))', 'if (false)', (m, b) => defeitos(m, b, 'fala_figura')], ['F', 'if (n > limites.secao || c.texto.length > 118)', 'if (false)', (m, b) => defeitos(m, b, 'fala_longa')], ['F', 'if (igual < i)', 'if (false)', (m, b) => defeitos(m, b, 'fala_repetida')],
  ['F', '&& !(CENAS_3012 as readonly string[]).includes(k))) return', '&& false)) return', (m, b) => defeitos(m, b, 'formato')], ['F', '&& cue.length <= 78 && !barra(cue)', '&& cue.length <= 78', acoes], ['F', '!meus.has(x.toLowerCase()) && noPresente', 'noPresente', acoes], ['F', "if (NAO_SE_VE.has(x) ||", 'if (', acoes], ['F', 'const curto = total', 'const curto = false && total', (m, b) => defeitos(m, b, 'curto'), "total = contar(juntas), curto = total < limites.min", "total = contar(juntas), curto = false"], ['F', "return de === 'meu' ? '' : tudo", 'return tudo', enfeites], ['F', "=== minha ? 'meu' : 'alheio'", "=== minha ? 'meu' : null", (m, b) => defeitos(m, b, 'fala_trocada')], ['F', "if (c.alheio) {", 'if (false) {', (m, b) => defeitos(m, b, 'fala_trocada')], ['F', "if (chamaASi(", 'if (false && chamaASi(', enfeites], ['F', '!falaEmIngles(juntas)', 'false', (m, b) => defeitos(m, b, 'fala_lingua')],
  ['E', 'if (barrada || lidos', 'if (lidos', recusadas], ['E', 'Math.min(resta, PRAZO_DA_CHAMADA_3012_MS)', 'resta', relogio], ['E', 'if (vez > 1 && resta < MENOR_PRAZO_DA_SEGUNDA_2511_MS) break\n      tentativas', 'tentativas', relogio], ['E', 'const saida = bom ?? curta', 'const saida = bom', relogio], ['E', "bom = curta = null; fimDaLinha = lida.recusa; break", "fimDaLinha = lida.recusa; continue", recusadas], ['E', "if (typeof raw !== 'string') continue // fora do ar", "if (typeof raw !== 'string') break // fora do ar", relogio],
  ['E', "recado = [...conversa, { role: 'assistant', content: raw }, { role: 'user', content: acertoDasFalas3012(problemas) }]", 'recado = conversa', (m, b) => defeitos(m, b, 'json')], ['E', "if (dupla && !elenco) cast = 'model'", '', reserva], ['E', "nomes.some(n => l.line.startsWith(n))", 'false', relogio], ['E', "|| (DUPLA_PELO_CODIGO_3012 === 'on' && doisDaIdeia3012(ideia) !== null)", '', quemFala],
].map(([id, de, para, testa, de2, para2]) => (de2 ? [id, de2, para2, testa] : [id, de, para, testa]))
async function plantados(base) {
  const vivos = []
  for (const [id, de, para, testa] of PLANTADOS) {
    let achou = 0
    const m = mundo((p, s) => { if (p !== ONDE[id]) return s; achou = s.split(de).length - 1; return s.replace(de, () => para) })
    assert.equal(achou, 1, 'o alvo aparece uma vez: ' + de)
    try { await testa(m, base); vivos.push(de) } catch (e) { if (e.code !== 'ERR_ASSERTION') throw new Error(`${de}: ${e.stack}`) }
  }
  igual(vivos, [], 'sobreviveram')
  return PLANTADOS.length
}

const m = mundo(), base = mundo(intacto ? fonteDaBase : desligar)
console.log('base:', intacto ? 'o escritor de ' + git('rev-parse', '--short=9', BASE).trim() : "o de hoje com a chave em 'off'")
const conta = quemFala(m); console.log('PASS quem fala · 12/12 da medida · 60/60 novas · cegas', JSON.stringify(conta.map(({ certas, caladas, fora }) => ({ certas, caladas, foraDoVocabulario: fora }))), '· gente 0 · três 0')
console.log('PASS digitado de outros jeitos ·', digitado(m), 'leituras, nenhuma com outro par')
fichas(m); console.log('PASS folhas')
await escritorInteiro(m); console.log('PASS da ideia ao roteiro · 71 de 72 (a trava da casa barra o nome "Nina"), todos pelas funções da rota do filme')
await recusadas(m, base); console.log('PASS 40 continuam recusadas, como na base')
console.log('PASS risco ·', await risco(m, base), 'ideias que a base recusa e a nova também')
await deVerdade(m); console.log('PASS as 14 respostas de verdade')
await defeitos(m); await enfeites(m); await acoes(m); console.log('PASS modelo maldoso ·', DEFEITOS.length, 'defeitos')
await relogio(m); console.log('PASS relógio')
console.log('PASS sorteio', JSON.stringify(await sorteio(m)))
console.log('PASS iguais à base ·', await comoAntes(m, base), 'comparações')
await reserva(m, base); console.log('PASS reserva')
await rotas(m); console.log('PASS as duas rotas')
console.log('PASS KINEO-DUPLA-3-3012 ·', await plantados(base), 'defeitos plantados pegos')
