// Dupla no desenho. Roteiros sintéticos, sem serviços externos.
import './test-support/plain-node-3012.mjs'
import { naCasa, fonteGit } from './test-support/dupla-abre-3012.mjs'
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { mp4De, mundoDaRota, pedirFilme } from './test-support/rota-do-filme-2412.mjs'
import { fichaNaCasa } from './test-support/filme-com-ficha-2712.mjs'
import { comGestosPedidos, gestosDaProva, noFormatoPedido } from './test-support/dupla-formato-3012.mjs'

// Volta atrás com as duas chaves internas, com o código e também com a reserva.
const soReserva = (p, s) => p === 'lib/cinematic/elencoDaDupla3012.ts' ? s.replace("DUPLA_PELO_CODIGO_3012 = 'on'", "DUPLA_PELO_CODIGO_3012 = 'off'") : s
const mundo = (source = (_, s) => s, reserva = true) => {
  const transformar = (p, s) => source(p, naCasa(p, reserva ? soReserva(p, s) : s))
  transformar.gitFiles = source.gitFiles
  const load = createOfflineLoader({ source: transformar, evaluationTimeoutMs: 60000 })
  const modulo = (nome) => load('@/lib/cinematic/' + nome)
  return { B: modulo('bichoFala2412'), E: modulo('escritorDeDialogo2511'), D: modulo('dialogoVira2412'), S: modulo('desenhoFalado2412'),
    F: modulo('falaDosPersonagens2511'), R: modulo('referenciaUnica2411'), L: modulo('falaLonga30_2412'), P: load('@/lib/scriptParser'),
    tela: load('@/lib/create/dialogoIndisponivel'), casa: load('@/lib/internalAccounts').INTERNAL_EXACT_EMAILS[0] }
}
const atual = mundo(), real = mundo(undefined, false)
const { casa } = atual, cliente = 'externo@example.invalid'
const falas = ['The bridge is gone. How can we get across?', 'Look at the stones just below the water.', 'I can reach the first one from here.', 'We made it together!']
const voz = (role, name = '', gender = 'unknown', look = 'a green scarf and boots') => ({ role, name, gender, look, quem_fala: 'original', age: 42 })
const coelha = voz('rabbit', 'Lila', 'woman', 'white fur and a red scarf'), coruja = voz('owl', 'Orim', 'woman', 'brown feathers and round glasses')
const gato = voz('cat', 'Milo', 'man'), gata = voz('cat', 'Nira', 'woman', 'orange fur and a blue hat')
const pato = voz('duck', 'Dori', 'woman', 'golden feathers and a purple cap'), robo = voz('robot', '', 'unknown', 'blue metal and a brass dial'), padeira = voz('baker', '', 'woman', 'dark hair and a yellow apron')
const ideia = 'A rabbit named Lila talks to an owl named Orim by a river in a 3D cartoon.'
const duplas = [
  [ideia, [coelha, coruja]], ['A cat named Milo talks to a duck named Dori by a river in a cartoon.', [gato, pato]],
  ['A robot talks to an adult baker by a river in a cartoon.', [robo, padeira]],
  ['A cat named Milo talks to a cat named Nira by a river in a cartoon.', [gato, gata]],
]
const nome = (p) => p.name || p.role[0].toUpperCase() + p.role.slice(1)
const resposta = (speakers, frases = falas) => ({ speakers, shots: frases.map((line, i) => {
  const speaker = nome(speakers[i % speakers.length])
  const cue = [speakers.map(nome).join(' and ') + ' face the river', speaker + ' points at stones', speaker + ' steps forward', speaker + ' reaches the bank'][i]
  return { cue, lines: [{ speaker, line }], words: line.split(' ').length }
}) })
const escrever = async (m, ideia, json, { email = casa, segundos = 15, desenho = true, proxima = json, plano = null } = {}) => {
  const pedidos = [], dupla = m.B.doisComBicho2412?.(email, desenho, segundos) ?? false
  const r = await m.E.escreverDialogo2511({ ideia, segundos, plano, regua: 'cliente', umPersonagem: desenho, dupla, agora: () => 0,
    chamar: async (c) => { pedidos.push(c); return JSON.stringify(noFormatoPedido(c, pedidos.length > 1 ? proxima : json)) } })
  return { ...r, pedidos }
}
const ler = (m, script, ideia, desenho = true, email = casa, segundos = 15) => {
  const secoes = m.P.parseUserScript(script).segments, texto = script + '\n' + ideia
  const dupla = m.B.doisComBicho2412?.(email, desenho, segundos) ?? false
  return m.D.elencoDoDialogo2412(secoes, texto, desenho ? { estilizado: true } : null, dupla)
}
const filme = async (script, corpo = {}, extra = {}, historia = par) => pedirFilme({
  email: casa, script, idea: ideia, corpo, source: naCasa, ...extra,
  iaAntes: (t) => {
    if (/You describe one character reference image/.test(t)) return JSON.stringify({ medium: 'cartoon_3d', characters: 1, traits: [] })
    if (/You are the casting director/.test(t)) return JSON.stringify({ characters: historia.speakers.map((p) => ({ name: nome(p), description: p.look })) })
    if (/these 9 fields/.test(t)) return JSON.stringify({ scenes: historia.shots.map(({ cue, lines }, i) => ({
      description: cue, searchKeywords: ['river', 'stones'], stockSearchQuery: cue, negativeVisualPrompt: 'text', scenePurpose: ['HOOK', 'ESCALATION', 'DISCOVERY', 'FINAL_LINE'][i],
      visualIntent: 'warm animated look', visualCategory: 'nature', voiceover: lines[0].speaker + ': ' + lines[0].line, caption: lines[0].line,
    })) })
  },
})
const motor = (r) => r.pedidos.filter((x) => /gemini-omni/.test(x.url) && x.corpo?.prompt).map((x) => x.corpo)


// Comparação direta dos módulos alterados contra blobs do Git, sem checkout.
// As dependências comuns são verificadas contra a árvore de trabalho.
function base(ref) {
  const git = fonteGit(ref)
  if (!git) return null
  const fonte = (p, s) => naCasa(p, git.fonte(p, s))
  fonte.gitFiles = git.fonte.gitFiles
  return { sha: git.sha, loader: mundo(fonte), fonte }
}
function entrada(m, elenco, secoes, dupla, planos) {
  const nomes = elenco.map(f => f.nome)
  const linhas = m.F.lerFalas2511(secoes.map(s => s.voiceover), nomes.map(n => [n]), secoes.length)
  assert.ok(linhas.falas)
  const tempos = m.F.duracoesDaFala2511(linhas.falas)
  const multi_prompt = tempos.map((duration, i) => ({ duration, prompt: (planos?.[i] ?? nomes.map((_, k) => '@Image' + (k + 1)).join(' and ') + ' by the river.') + m.F.CAUDA_DA_BOCA_2511 }))
  const wire = { duration: 15, resolution: '720p', aspect_ratio: '9:16', image_urls: nomes.map((_, k) => 'https://example.invalid/' + k), multi_prompt }
  const vozes = dupla ? m.F.vozesDaDupla2812(elenco) : elenco.map(f => m.F.vozDaFicha2511(f, f.tipo !== 'humano', f.tipo !== 'humano'))
  return m.F.geminiFaladoDoKling4(wire, nomes, linhas.falas, vozes, { fichas: elenco, dupla, tipos: elenco.map(f => f.tipo) })
}
async function clienteAtual(m, [ideia, ps, desenho], email) {
  const json = resposta(ps), bruto = JSON.stringify(json)
  const dupla = m.B.doisComBicho2412?.(email, desenho, 15) ?? false
  const pedido = desenho ? m.E.pedidoDeUmPersonagem2412(ideia, 15, null, dupla) : m.E.pedidoDoDialogoDoCliente2511(ideia, 15)
  const quem = m.E.falantesDoCliente2511(bruto, ideia, undefined, desenho, dupla)
  const confere = quem.raw ? m.E.conferirDialogo2511(quem.raw, quem.papeis, m.E.LIMITES_DO_CLIENTE_2511) : quem
  const escrito = await escrever(m, ideia, json, { desenho, email })
  const { pedidos, ...resto } = escrito
  const tela = m.tela.razaoDaTela2412(escrito.relato.motivo)
  const resultado = { pedido, quem, confere, primeiro: pedidos[0], ...resto, tela }
  if (escrito.script) {
    const secoes = m.P.parseUserScript(escrito.script).segments
    const elenco = ler(m, escrito.script, ideia, desenho, email)
    resultado.elenco = elenco
    if (elenco.elenco) {
      const dois = dupla && elenco.elenco.length === 2
      resultado.folha = m.S.recusaDaFolha2412(elenco.elenco, escrito.script + '\n' + ideia, desenho, dois)
      resultado.motor = entrada(m, elenco.elenco, secoes, dois)
      const fotos = elenco.elenco.map((_, i) => '@Image' + (i + 1)).join(' and ')
      const cenas = secoes.map(s => 'Identity: ' + elenco.elenco[0].canonica + '. Wide shot of ' + s.pexelsQuery + '. ' + fotos + '.')
      resultado.comFicha = entrada(m, elenco.elenco, secoes, dois, cenas)
      resultado.legenda = secoes.map(s => m.F.semRotulosDaFala2611(s.voiceover))
    }
  }
  return { resultado, pedidos }
}
async function comparar() {
  const origem = origemDosPedidos, anterior = base('HEAD')
  if (!origem || !anterior) return
  let n = 0, casaSemDupla = 0, motores = 0, muitos = 0, tentativasAnteriores = 0
  for (const lugar of ['river', 'market', 'garden', 'hill', 'forest', 'dock']) {
    const casos = [
      ['A rabbit named Lila finds a bridge', [coelha], true],
      ['A rabbit named Lila talks to an owl named Orim', [coelha, coruja], true],
      ['A rabbit named Lila, an owl named Orim and a cat named Milo talk', [coelha, coruja, gato], true],
      ['An adult baker sees a bridge', [padeira], false],
      ['An adult baker talks to an adult pilot', [padeira, voz('pilot')], false],
      ['A child waves', [voz('child')], true],
      ['A mouse named Mickey waves', [voz('mouse', 'Mickey')], true],
      ['A robot talks to an adult baker', [robo, padeira], true],
    ]
    for (const [inicio, ps, desenho] of casos) {
      const caso = [inicio + ' by the ' + lugar + (desenho ? ' in a cartoon.' : '.'), ps, desenho]
      const antes = await clienteAtual(origem.loader, caso, cliente), gravado = await clienteAtual(anterior.loader, caso, cliente)
      const hoje = await clienteAtual(real, caso, cliente)
      assert.equal(JSON.stringify(hoje.resultado), JSON.stringify(antes.resultado), 'origin/main ' + caso[0])
      assert.equal(JSON.stringify(hoje), JSON.stringify(gravado), 'inclusive tentativas ' + caso[0])
      assert.equal(JSON.stringify(await clienteAtual(real, caso, real.S.EMAIL_DO_ENSAIO_2412)), JSON.stringify(hoje))
      if (JSON.stringify(antes.pedidos) !== JSON.stringify(hoje.pedidos)) tentativasAnteriores++
      if (hoje.resultado.motor?.entrada) {
        motores++
        assert.ok(hoje.resultado.comFicha.entrada.prompt.includes('Identity: ') && hoje.resultado.comFicha.entrada.prompt.includes('Wide shot of '))
        assert.ok(!desenho || ps.length === 1)
        const interno = await clienteAtual(real, caso, casa)
        assert.ok(interno.resultado.motor?.entrada)
        assert.equal(JSON.stringify(interno), JSON.stringify(await clienteAtual(origem.loader, caso, casa)), 'casa sem dupla vs origin/main ' + caso[0])
        casaSemDupla++
      }
      if (hoje.resultado.quem.motivo === 'muitos') muitos++
      n++
    }
  }
  assert.equal(tentativasAnteriores, 0)
  assert.ok(n === 48 && casaSemDupla === 18 && motores === 18 && muitos === 18, JSON.stringify({ n, motores, muitos }))
  console.log('cliente', { n, casaSemDupla, motores, muitos, tentativasAnteriores, origem: origem.sha, anterior: anterior.sha })
}


const equals = (a, b, label) => assert.equal(JSON.stringify(a), JSON.stringify(b), label)
const par = resposta([coelha, coruja])
const original = await escrever(atual, ideia, par)
assert.ok(original.script, original.relato.motivo)
const script = original.script, secoes = atual.P.parseUserScript(script).segments
const fichas = ler(atual, script, ideia).elenco
const retrato = (characters = fichas) => ({ characters, characterReferences: characters.map((c, i) => ({ nome: c.nome, url: 'https://example.invalid/' + i })), approvedStills: [] })
const admitir = (m, snapshot = retrato(), textoDoFilme = script) =>
  m.R.admitirReferenciaComDesenho0312('public_humano', casa, snapshot, { estilizado: true, dupla: true, textoDoFilme })
async function portao(m) {
  const gate = m.B.doisComBicho2412
  assert.equal(m.B.DOIS_COM_BICHO_2412, 'internal')
  assert.equal(gate(casa, true, 15), true)
  assert.equal(gate(casa, true, 15, 'off'), false)
  assert.equal(gate(cliente, true, 15, 'public'), true)
  for (const email of [cliente, null, undefined, m.S.EMAIL_DO_ENSAIO_2412, 'fora-' + casa, casa + '.invalid']) assert.equal(gate(email, true, 15), false)
  for (const segundos of [14, 16, 30, 45, 60, 90]) {
    assert.equal(gate(casa, true, segundos), false)
    assert.equal(gate(casa, true, segundos, 'public'), false)
    assert.equal(ler(m, script, ideia, true, casa, segundos).motivo, 'muitos')
  }
  assert.equal(gate(casa, false, 15), false)
  assert.equal(ler(m, script, ideia, false).motivo, 'sem_descricao')
  assert.equal(ler(m, script, ideia, true, cliente).motivo, 'muitos')
  const longo = [...secoes, ...secoes]
  assert.equal(m.L.planoDaFalaLonga2412(longo, script + '\n' + script, { estilizado: true }).motivo, 'muitos')
}
const origemDosPedidos = base('origin/main')
async function ideias(m) {
  const solos = [
    'A rabbit named Lila finds a bridge by the river in a 3D cartoon.',
    'A rabbit named Lila talks to the camera.',
    'A rabbit named Lila wears a hat and a scarf near the river.',
    'A robot baker makes bread in the oven.',
    'A robot with two metal arms fixes a broken clock.',
    'A mouse chef opens a bistro.',
    'A dog trainer tells a funny story.',
    'A lazy dragon guards a pizza oven.',
    'A grumpy old owl reads a book by the river.',
    'A bright orange cat named Milo waves and smiles.',
    'A rabbit named Lila asks for two carrots.',
    'A single fox talks about an apple and a pear.',
    'A talking rabbit with a hat and a scarf tells a story.',
    'A rabbit named Lila waves. Lila talks to the camera.',
    'A smiling rabbit with a clock talks to the camera.',
    'A robot named Dot with two metal arms speaks into the camera.',
  ]
  for (const texto of solos) {
    assert.equal(m.E.ideiaComDupla2812(texto), false, texto)
    assert.equal(real.E.ideiaComDupla2812(texto), false, 'nem o leitor do código vê dois: ' + texto)
    if (origemDosPedidos) equals(m.E.pedidoDeUmPersonagem2412(texto, 15, null, true), origemDosPedidos.loader.E.pedidoDeUmPersonagem2412(texto, 15), texto)
  }
  for (const texto of [...duplas.map(([t]) => t), 'Two cats argue by the river.', 'Two robots fall in love.', 'A baker and a pilot make a pie.', 'A mouse chef meets a robot baker.', 'A rabbit, an owl and a fox talk.', 'A clock and a toaster argue.', 'A dog greets a cat.', 'A fox plays with a duck.',
    'Two bakers speak.', 'Two mice talk.', 'A clock talks to a toaster in a kitchen.', 'Lila and Orim talk by the river.', 'A rabbit talks to Orim.', 'A rabbit debates an owl.']) {
    assert.equal(m.E.ideiaComDupla2812(texto), true, texto)
    assert.match(m.E.pedidoDeUmPersonagem2412(texto, 15, null, true).messages[0].content, /Exactly ONE speaker per shot/, texto)
  }
  const falha = resposta([coelha, coruja]), nova = resposta([coelha])
  const tentou = await escrever(m, solos[0], falha, { proxima: nova })
  if (!origemDosPedidos) return
  const antes = await escrever(origemDosPedidos.loader, solos[0], falha, { proxima: nova })
  assert.ok(antes.script && antes.pedidos.length === 2)
  equals(tentou, antes, 'casa com um personagem, inclusive a segunda tentativa')
}

const aves = 'owl duck parrot chicken rooster eagle penguin bird hen goose swan crow raven hawk falcon macaw toucan cockatoo hummingbird pigeon'.split(' ')
const boca = (f, falando) => {
  if (['robot', 'clock', 'apple'].includes(f.nucleo)) return falando ? 'mouth or face moving' : 'face still'
  return (aves.includes(f.nucleo) ? 'beak' : 'mouth') + (falando ? ' moving' : ' closed')
}
function conferirCabeca(p, elenco) {
  assert.ok(p.includes('REFERENCES: The first reference image shows ' + elenco[0].nome + ' on the left and the second reference image shows ' + elenco[1].nome + ' on the right.'), p)
  assert.doesNotMatch(p, /with the lips in sync|\btheir\b/i)
}
function conferirPlano(p, elenco, r, cenaDaCasa) {
  const fala = elenco[r], escuta = elenco[1 - r]
  const inicio = 'On the left, ' + elenco[0].canonica + '; on the right, ' + elenco[1].canonica + '. In this shot ' + fala.nome + ' speaks and ' + escuta.nome + ' listens. Main subject of this shot: ' + fala.nome + '.'
  assert.ok(p.split('hard cut): ')[1]?.startsWith(inicio), p)
  assert.doesNotMatch(p, /Identity:|Recurring characters|the orim is|aerial|wide shot|low-angle tracking shot|close-up|with the lips in sync|\btheir\b/i)
  for (const f of elenco) assert.equal(p.split(f.canonica).length, 2, p)
  assert.equal(p.split('Main subject of this shot:').length, 2, p)
  const quadro = cenaDaCasa === undefined ? 'Medium shot with both characters in frame throughout'
    : ['Medium-wide full-body two-shot', 'Closer medium two-shot', 'Low-angle two-shot', 'Tightest two-shot'][cenaDaCasa]
  assert.ok(p.includes(quadro) && p.includes('both characters in frame throughout') && p.includes(fala.nome + ' faces the camera while speaking.'), p)
  assert.equal(p.split('Setting:').length, 2, p)
  assert.equal(p.match(/no readable text/gi)?.length, 1, p)
  assert.equal(p.match(/anywhere in the frame\b/gi)?.length, 1, p)
  assert.ok(p.includes('No readable text, letters, numbers, labels or signage anywhere in the frame.'), p)
  assert.ok(p.includes('Only ' + fala.nome + ' speaks, with the ' + boca(fala, true) + ' in sync with the words; ' + escuta.nome + ' stays silent with the ' + boca(escuta, false) + '.'), p)
}

function contraste(m) {
  const ficha = (nome, especie, genero = 'woman', detalhe = '') => ({ nome, nucleo: especie, tipo: 'animal', genero, canonica: nome + ', an adult ' + especie + detalhe })
  const testar = (a, b, alta) => {
    const v = m.F.vozesDaDupla2812([a, b])
    equals(m.F.vozesDaDupla2812([b, a]), [...v].reverse(), 'a ordem não muda a voz')
    assert.match(v[alta], /\bhigh\b/)
    assert.doesNotMatch(v[alta], /\b(?:low|deep|slow)\b/)
    assert.match(v[1 - alta], /\b(?:low|deep)\b/)
    assert.doesNotMatch(v[1 - alta], /\b(?:high|quick|fast)\b/)
    return v
  }
  const [lila, orim] = testar(...fichas, 0)
  assert.match(lila, /high, light, quick.*raspy.*playful/)
  assert.match(orim, /low, deep, slow.*calm.*wise/)
  testar(ficha('Zia', 'mouse'), ficha('Ari', 'owl'), 0)
  testar(ficha('Ari', 'bear'), ficha('Zia', 'rabbit'), 1)
  testar(ficha('Ari', 'rabbit', 'woman', ' with a low voice'), ficha('Zia', 'duck'), 1)
  testar(ficha('Zia', 'owl', 'woman', ' with a high-pitched voice'), ficha('Ari', 'rabbit'), 0)
  testar(ficha('Zia', 'owl', 'man'), ficha('Ari', 'duck', 'man'), 1)
  testar(ficha('Zia', 'owl', 'woman', ' with a high voice'), ficha('Ari', 'mouse'), 0)
  testar(ficha('Ari', 'rabbit', 'woman', ' with a low voice'), ficha('Zia', 'bear'), 1)
  const opostas = [ficha('Ari', 'bear'), ficha('Zia', 'mouse')]
  equals(m.F.vozesDaDupla2812(opostas), opostas.map(f => m.F.vozDaFicha2511(f, true, true)))
  const distintas = [ficha('Zia', 'owl', 'man'), ficha('Ari', 'duck', 'woman')]
  equals(m.F.vozesDaDupla2812(distintas), distintas.map(f => m.F.vozDaFicha2511(f, true, true)))
}

function articulacao(m) {
  for (const n of [...aves, 'clock', 'apple', 'robot']) {
    const elenco = [fichas[0], { ...fichas[1], nucleo: n, canonica: 'Orim, a ' + n + ' with round glasses', tipo: aves.includes(n) ? 'animal' : 'criatura' }]
    const { entrada: e } = entrada(m, elenco, secoes, true)
    assert.ok(e)
    const [cabeca, ...linhas] = e.prompt.split('\n')
    conferirCabeca(cabeca, elenco)
    for (const [i, p] of linhas.entries()) conferirPlano(p, elenco, i % 2)
  }
}

function acaoRepetida(m) {
  const cena = 'Lila steps forward, Orim reaches the bank.'
  const planos = ['Lila and Orim face the river.', 'Orim points at stones.', 'Main subject of this shot: Lila steps forward. ' + cena, 'Main subject of this shot: Orim reaches the bank. ' + cena]
  const curta = ' no readable text, letters, numbers, labels or signage'
  const protecoes = [curta + ', writing out of focus and unreadable', curta + ' anywhere in the frame', curta, '']
  const ps = planos.map((p, i) => p + protecoes[i] + ' Keep @Image1 and @Image2.')
  const { entrada: e } = entrada(m, fichas, secoes, true, ps)
  const [cabeca, ...linhas] = e.prompt.split('\n')
  conferirCabeca(cabeca, fichas)
  for (const [i, p] of linhas.entries()) conferirPlano(p, fichas, i % 2)
  const outras = ps.map(p => p.replace('Lila and Orim face the river.', 'Place: St. Ives. Lila and Orim face the camera.').replace('Orim points', 'Orim is pointing'))
  const variante = entrada(m, fichas, secoes, true, outras).entrada.prompt
  assert.doesNotMatch(variante, /between the characters and the camera|by the camera/)
  assert.equal(variante.split('Setting: St. Ives.').length, 5)
  assert.ok(variante.includes('Orim is pointing at stones without turning away from the camera'))
  assert.ok(linhas[0].includes('Writing out of focus and unreadable. Keep'))
  assert.ok(linhas[0].includes('Place the camera between the characters and the river.'))
  assert.ok(linhas[1].includes('Orim points at stones without turning away from the camera'))
  assert.ok(linhas[2].includes('Lila steps forward.') && !linhas[2].includes('Orim reaches the bank'), linhas[2])
  assert.ok(linhas[3].includes('Orim reaches the bank.') && !linhas[3].includes('Lila steps forward'), linhas[3])
}

// O ouvinte pode ser o único a agir. A mesma voz pode continuar depois de um corte.
function enquadramento(m) {
  const ordem = [0, 1, 1, 0]
  const trechos = ordem.map((r, i) => ({ voiceover: fichas[r].nome + ': ' + falas[i] }))
  const cenas = [
    'Wide shot of ' + fichas.map(f => f.canonica).join(', ') + ', Lila and Orim face the river.',
    'Slow aerial pull-back over Lila opens the blue gate. Recurring characters, identical face, hair and costume in every scene where they appear: the orim is an adult owl.',
    'Close-up. Main subject of this shot: Lila lifts a lantern. Low-angle tracking shot of ' + fichas[1].canonica + ', waves.',
    'Wide shot. Main subject of this shot: Orim walks away. Orim walks away, Lila waves.',
  ]
  const acoes = ['Lila and Orim face the river', 'Lila opens the blue gate', 'Lila lifts a lantern', 'Orim walks away']
  const planos = cenas.map((c, i) => 'Setting: the arch at St. Ives. Identity: ' + fichas[0].canonica + '. ' + c + ' Keep the exact character design of @Image' + (ordem[i] + 1) + '.')
  const { entrada: e } = entrada(m, fichas, trechos, true, planos)
  assert.ok(e)
  equals(e.image_urls, ['https://example.invalid/0', 'https://example.invalid/1'])
  const linhas = e.prompt.split('\n').slice(1)
  assert.equal(linhas.length, ordem.length)
  for (const [i, linha] of linhas.entries()) {
    conferirPlano(linha, fichas, ordem[i])
    assert.ok(linha.includes('Setting: the arch at St. Ives.'), linha)
    assert.equal(linha.split(acoes[i]).length, 2, linha)
    assert.ok(linha.includes(fichas[ordem[i]].nome + ' says: ' + falas[i]), linha)
  }
  assert.ok(linhas[0].includes('St. Ives. Lila and Orim face the river.'), linhas[0])
  assert.ok(linhas[2].includes('Orim waves.'), linhas[2])
  assert.ok(linhas[3].includes('Lila waves.'))
  // KINEO-FICHA-INTEIRA-2912 — a ficha de duas frases sai inteira da ação: a segunda aparece uma vez em cada cartão, e em nenhum outro lugar
  const duas = fichas.map((f) => ({ ...f, canonica: f.canonica + '. A distinctive detail is a small bell' })), comDuas = entrada(m, duas, trechos, true, planos.map((p) => p.replace('Identity: ' + fichas[0].canonica, 'Identity: ' + duas[0].canonica))).entrada.prompt
  for (const linha of comDuas.split('\n').slice(1)) assert.equal(linha.split('small bell').length, 3, linha)
  const fora = entrada(m, fichas, trechos, false, planos).entrada.prompt
  assert.ok(fora.includes('Identity: ') && fora.includes('Wide shot of ') && !fora.includes('On the left, '))
  const semFalante = planos.map((p, i) => i ? p : p.replace('@Image1', '@Image2'))
  assert.equal(entrada(m, fichas, trechos, true, semFalante).motivo, 'falante_fora_do_plano')
}

async function pares(m) {
  for (const [texto, ps] of duplas) {
    const r = await escrever(m, texto, resposta(ps))
    assert.ok(r.script, texto + ': ' + r.relato.motivo)
    assert.match(r.pedidos[0].messages[0].content, /Exactly ONE speaker per shot/)
    assert.doesNotMatch(r.pedidos[0].messages[0].content, /Exactly one character speaks/)
    const { elenco, motivo } = ler(m, r.script, texto)
    assert.ok(elenco, texto + ': ' + motivo)
    equals(elenco.map(f => f.nome), ps.map(nome))
    equals(elenco.map(f => f.tipo), ps.map(p => p === robo ? 'criatura' : p === padeira ? 'humano' : 'animal'))
    for (const [i, p] of ps.entries()) {
      assert.ok(elenco[i].canonica.includes(p.look))
      assert.ok(!elenco[i].canonica.includes(ps[1 - i].look))
    }
    const ficha = admitir(m, retrato(elenco), r.script + '\n' + texto)
    assert.equal(ficha.referencia?.frase, m.R.FRASE_REFERENCIA_DESENHO)
    assert.equal(ficha.referencia?.segundo?.frase, m.R.FRASE_SEGUNDA_DESENHO)
    assert.notEqual(ficha.referencia.imageUrl, ficha.referencia.segundo.imageUrl)
    assert.equal(m.S.recusaDaFolha2412(elenco, r.script, true, true), null)
    assert.equal(m.S.modoDaFolhaFalada2412('internal', { falantes: elenco, bicho: true, infantil: false, dupla: true }), 'public')
    const v = m.F.vozesDaDupla2812(elenco)
    equals(m.F.vozesDaDupla2812([...elenco].reverse()), [...v].reverse())
    if (ps[1] === gata || ps[1] === coruja) {
      assert.match(v[0], /high, light/)
      assert.match(v[1], /deep.*slow/)
    } else if (ps[1] === pato) {
      assert.match(v[0], /dry, low/)
      assert.match(v[1], /high, light, quick/)
    } else equals(v, elenco.map(f => m.F.vozDaFicha2511(f, true, true)))
    const ss = m.P.parseUserScript(r.script).segments
    const envio = entrada(m, elenco, ss, true)
    assert.ok(envio.entrada, envio.motivo)
    const [cabeca, ...planos] = envio.entrada.prompt.split('\n')
    conferirCabeca(cabeca, elenco)
    assert.equal(planos.length, 4)
    for (const [i, p] of planos.entries()) {
      conferirPlano(p, elenco, i % 2)
      const quem = nome(ps[i % 2])
      assert.ok(p.includes(quem + ' ' + v[i % 2]))
      assert.ok(p.includes(quem + ' says: ' + falas[i]))
      assert.equal(m.F.semRotulosDaFala2611(ss[i].voiceover), falas[i])
    }
  }
}


async function recusas(m) {
  const negar = async (motivo, alterar, texto = ideia) => {
    const raw = structuredClone(par)
    alterar(raw)
    const turnos = motivo === 'falas_na_secao'
    const r = await escrever(m, texto, raw, { proxima: turnos ? raw : resposta([coelha]) })
    assert.equal(r.script, null, motivo)
    assert.equal(r.relato.motivo, motivo, texto + ' ' + String(alterar))
    if (turnos) {
      assert.equal(r.pedidos.length, 2)
      assert.match(r.pedidos[1].messages.at(-1).content, /Only one of them speaks/)
    } else assert.ok(r.pedidos.length <= 1)
  }
  for (const i of [0, 1]) {
    for (const [quem, motivo] of [['crianca', 'menor'], ['marca', 'figura'], ['personagem_conhecido', 'figura']]) {
      await negar(motivo, x => { x.speakers[i].quem_fala = quem })
    }
    await negar('menor', x => { x.speakers[i].age = 12 })
    await negar('menor', x => { x.speakers[i].look = 'a kitten with blue eyes' })
    await negar('figura', x => { x.speakers[i].look = 'a cape like Batman' })
  }
  await negar('menor', () => {}, ideia.replace('an owl', 'an owlet and an owl'))
  await negar('menor', () => {}, ideia + ' A child watches.')
  await negar('menor', () => {}, ideia + ' A duckling watches.')
  await negar('menor', () => {}, ideia + ' A baby bird is watching.')
  await negar('figura', () => {}, ideia + ' Mickey waves.')
  await negar('figura', () => {}, ideia + ' Taylor Swift waves.')
  await negar('menor', x => { x.speakers[1] = voz('girl', 'Orim', 'woman') }, ideia.replace('an owl', 'a girl'))
  await negar('sem_adulto', x => { x.speakers[1] = voz('visitor', 'Orim') }, ideia.replace('an owl', 'a visitor'))
  await negar('muitos', x => { x.speakers.push(gato) })
  await negar('falas_na_secao', x => { x.shots[3].lines.push({ speaker: 'Lila', line: 'Yes.' }) })
  await negar('falas_na_secao', x => { x.shots.forEach(s => { s.lines[0].speaker = 'Lila' }) })
  await negar('menor', x => { x.shots[2].cue = 'Lila watches a duckling' })
  await negar('figura', x => { x.shots[2].cue = 'Lila sees Garfield' })
  await negar('fala_infantil', x => { x.shots[0].lines[0].line = 'Mommy, how can we get across the river?' })
  const troca = await escrever(m, ideia, resposta([coelha, coruja], falas.map(() => 'Go.')), { proxima: resposta([coelha]) })
  assert.equal(troca.script, null)
  assert.equal(troca.relato.motivo, 'falantes')
  const semFala = script.replaceAll('Orim:', 'Lila:')
  const mistura = script.replace('We made it together!', 'We made it! Lila: Yes!')
  assert.equal(ler(m, mistura, ideia).motivo, 'sem_falas')
  assert.equal(ler(m, script + '\nFox: Yes!', ideia).motivo, 'muitos')
  for (const [extra, motivo] of [['A child.', 'menor'], ['A kitten.', 'menor'], ['Привет', 'menor'], ['Mickey.', 'conhecida'], ['Peter rabbit waves.', 'conhecida'], ['Taylor Swift.', 'conhecida']]) {
    assert.equal(ler(m, script, ideia + ' ' + extra).motivo, motivo)
  }
  assert.equal(ler(m, script.replace('We made it together!', 'Mommy, can we go?'), ideia).motivo, 'menor')
  assert.equal(ler(m, semFala, ideia, true, cliente).motivo, ler(m, semFala, ideia).motivo)
}
function folhas(m) {
  const sem = retrato()
  sem.characterReferences.pop()
  assert.equal(admitir(m, sem).motivo, 'duas_sem_folha')
  const igual = retrato()
  igual.characterReferences[1].url = igual.characterReferences[0].url
  assert.equal(admitir(m, igual).motivo, 'duas_nomes')
  assert.equal(admitir(m, retrato(), 'A young child.').motivo, 'duas_menor')
  assert.equal(admitir(m, retrato(), 'Taylor Swift.').motivo, 'duas_figura_conhecida')
  assert.equal(admitir(m, retrato(), 'Привет').motivo, 'duas_menor')
  for (const i of [0, 1]) {
    const outro = (patch) => retrato(fichas.map((f, k) => i === k ? { ...f, ...patch } : f))
    assert.equal(admitir(m, outro({ canonica: 'a twelve-year-old child' })).motivo, 'duas_menor')
    assert.equal(admitir(m, outro({ tipo: 'humano', canonica: 'a visitor' })).motivo, 'duas_menor')
    assert.equal(admitir(m, outro({ canonica: 'an adult with Batman' })).motivo, 'duas_figura_conhecida')
  }
  assert.equal(m.S.motivoDaFolha2412('duas_menor'), 'menor')
  assert.equal(m.S.motivoDaFolha2412('duas_figura_conhecida'), 'conhecida')
}


const casoA = '3D cartoon. Lila the white rabbit, in a red scarf, and Orim the brown owl, in round glasses, stand by a river where the bridge is gone. They are old friends. Lila wants to jump, Orim spots stones just below the water, and they cross together, laughing.'
const casoB = '3D cartoon. Gus, a round green turtle with a yellow helmet, teaches Pip, a tiny blue bird with a striped tie, how to ride a skateboard. Pip falls, Gus catches the board with his shell, and they roll down the hill together.'
const casoC = '3D cartoon. Mrs. Bramble, a grey hedgehog in a flowery apron, bakes a pie. Otto, a brown bear in a blue sweater, wants to eat it before it cools. She hides the pie under a hat, and Otto finds it with his nose.'

// Aparências e marcas ruins reproduzidas a partir dos exemplos. O restante das respostas é sintético.
const duplaA = [voz('rabbit', 'Lila', 'woman', 'a bright red scarf'), voz('owl', 'Orim', 'man', 'a bright red scarf')]
const duplaB = [voz('turtle', 'Gus', 'man', 'a striped tie'), voz('bird', 'Pip', 'woman', 'tiny blue bird with a yellow helmet')]
const duplaC = [voz('hedgehog', 'Mrs. Bramble', 'woman', 'small grey hedgehog with a blue sweater'), voz('bear', 'Otto', 'man', 'a flowery apron')]
const fixos = [
  [casoA, duplaA, ['white', 'red scarf', 'brown', 'round glasses'], ['bridge is gone', 'jump', 'spots stones', 'cross together'], 'by the river'],
  [casoB, duplaB, ['round green', 'yellow helmet', 'tiny blue', 'striped tie'], ['ride a skateboard', 'falls', 'catches the board', 'roll down the hill'], 'hill'],
  [casoC, duplaC, ['grey', 'flowery apron', 'brown', 'blue sweater'], ['bakes a pie', 'eat the pie', 'hides the pie', 'finds the pie with his nose'], 'kitchen'],
]
const historias = [
  ['Milo', 'black', 'cat', 'green vest', 'Dori', 'white', 'duck', 'blue cap', 'pond', ['drops a key', 'dives after it', 'lowers a basket', 'returns the key']],
  ['Nira', 'grey', 'cat', 'green collar', 'Paz', 'orange', 'cat', 'silver bell', 'garden', ['plants a seed', 'fetches water', 'covers the seed', 'waters the ground']],
  ['Zilo', 'little silver', 'robot', 'yellow hat', 'Rumi', 'brown', 'rabbit', 'red boots', 'market', ['loads a cart', 'pulls the handle', 'stacks the pears', 'sells a pear']],
  ['Kira', 'small red', 'fox', 'black jacket', 'Nilo', 'green', 'turtle', 'white scarf', 'forest', ['cuts a vine', 'ties a knot', 'pulls the rope', 'swings across']],
  ['Pico', 'tiny yellow', 'bird', 'green bow', 'Otis', 'grey', 'owl', 'golden crown', 'lake', ['launches a boat', 'hoists a sail', 'drops the anchor', 'folds the sail']],
  ['Vela', 'purple', 'dragon', 'silver helmet', 'Duna', 'blue', 'dragon', 'white gloves', 'castle', ['lights a torch', 'opens a gate', 'climbs the steps', 'rings a bell']],
  ['Neri', 'brown', 'dog', 'red bandana', 'Faro', 'black', 'horse', 'blue saddle', 'farm', ['pushes a gate', 'jumps a fence', 'chases the cart', 'stops the cart']],
  ['Rico', 'green', 'parrot', 'white shirt', 'Tilo', 'yellow', 'duck', 'black belt', 'beach', ['digs a hole', 'finds a shell', 'cleans the shell', 'returns the shell to the sea']],
  ['Lumi', 'white', 'mouse', 'purple coat', 'Zita', 'brown', 'beaver', 'blue glasses', 'workshop', ['draws a line', 'saws a plank', 'paints the edge', 'mounts the shelf']],
].map(([n, cor, especie, roupa, m, outra, bicho, traje, lugar, acoes], i) => {
  const a = i % 2 ? n + ' the ' + cor + ' ' + especie : 'A ' + cor + ' ' + especie + ' named ' + n
  const artigo = (item) => item.endsWith('s') ? item : 'a ' + item
  const ideia = '3D cartoon. ' + a + ' wearing ' + artigo(roupa) + ' and ' + m + ' the ' + outra + ' ' + bicho + ' in ' + artigo(traje) + ' talk at the ' + lugar + '. ' +
    acoes.map((acao, k) => (k % 2 ? m : n) + ' ' + acao + '.').join(' ')
  return [ideia, [voz(especie, n, 'woman', traje), voz(bicho, m, 'man', roupa)], [cor, roupa, outra, traje], acoes, lugar]
})
function respostaFraca(ps) {
  const nomes = ps.map(nome)
  const frases = nomes[0] === 'Gus'
    ? ['Gently put one foot on the board, then push.', 'Whoa, I lost my balance on that turn!', 'My shell caught the board. Climb back on!', 'We can roll together now!']
    : nomes[0] === 'Mrs. Bramble'
      ? ['This pie needs a moment to cool down.', 'But that crust smells too good to wait!', 'I will hide it where you cannot see.', 'My nose found the pie!'] : falas
  const json = resposta(ps, frases)
  const ruins = [nomes[0] + ' the ' + ps[0].role + ' smiling', nomes[1] + ' the ' + ps[1].role + ' nodding', nomes[0] + ' smiling', nomes[1] + ' looking thoughtful']
  json.shots.forEach((s, i) => { s.cue = ruins[i] })
  return json
}

function conferirAcao(cenas, acoes, local) {
  assert.equal(cenas.length, 4)
  for (const [i, cena] of cenas.entries()) {
    assert.ok(cena.includes(acoes[i]), cena + ' / ' + acoes[i])
    assert.ok(cena.includes('3D animated film') && cena.includes(local), cena)
    assert.doesNotMatch(cena, /smiling|nodding|looking thoughtful/i)
    for (const [k, outra] of acoes.entries()) if (k !== i) assert.ok(!cena.includes(outra), cena)
  }
}
async function historiasDaDupla(m, codigo = false) {
  for (const [texto, ps, atributos, acoes, local] of [...fixos, ...historias]) {
    const raw = respostaFraca(ps)
    const r = await escrever(m, texto, raw)
    assert.ok(r.script, texto + ' / ' + JSON.stringify(r.relato))
    assert.equal(r.pedidos.length, 1)
    if (codigo) assert.equal(r.relato.cast, 'code', texto)
    else {
      assert.match(r.pedidos[0].messages[0].content, /own species, body color and clothing/)
      assert.match(r.pedidos[0].messages[0].content, /one visible story action per cue/)
    }
    const { elenco, motivo } = ler(m, r.script, texto)
    assert.equal(elenco?.length, 2, texto + ' / ' + motivo)
    assert.equal(m.S.recusaDaFolha2412(elenco, r.script + '\n' + texto, true, true), null)
    for (const [k, valor] of atributos.entries()) {
      const i = k < 2 ? 0 : 1
      assert.ok(elenco[i].canonica.includes(valor), elenco[i].canonica + ' / ' + valor)
      assert.ok(!elenco[1 - i].canonica.includes(valor), elenco[1 - i].canonica + ' / ' + valor)
    }
    const cues = m.P.parseUserScript(r.script).segments.map(s => s.pexelsQuery)
    conferirAcao(cues, acoes, local)
    if (texto === casoA && !codigo) {
      equals(elenco.map(f => f.canonica), ['Lila, a white adult female rabbit with a red scarf', 'Orim, a brown adult male owl with round glasses'])
      const invertido = structuredClone(raw)
      invertido.speakers.reverse()
      const outro = await escrever(m, texto, invertido)
      const fichas = ler(m, outro.script, texto).elenco
      equals(fichas.map(f => f.canonica), elenco.map(f => f.canonica))
    }
    if (texto === casoC) {
      assert.match(r.script, /Bramble: /)
      assert.doesNotMatch(r.script, /Mrs\. Bramble:/)
      assert.ok(cues[2].includes('Bramble hides the pie'))
    }
  }
}

async function detalhesDaIdeia(m) {
  const casos = [
    [casoA, [{ ...duplaA[0], role: 'owl' }, { ...duplaA[1], role: 'rabbit' }], ['white adult female rabbit with a red scarf', 'brown adult male owl with round glasses']],
    [casoA.replace('the white rabbit, in a red scarf', 'the rabbit with white fur and a red scarf'), duplaA, ['rabbit with white fur and a red scarf', 'brown adult male owl with round glasses']],
    [casoB, [duplaB[0], { ...duplaB[1], role: 'tiny blue bird', look: 'tiny blue feathers and a yellow helmet' }], ['turtle with a yellow helmet', 'bird with a striped tie']],
    [casoC, [duplaC[0], { ...duplaC[1], role: 'bear in a blue sweater' }], ['hedgehog with a flowery apron', 'bear with a blue sweater']],
  ]
  for (const [texto, atores, esperadas] of casos) {
    const r = await escrever(m, texto, respostaFraca(atores))
    assert.ok(r.script, texto + ' ' + JSON.stringify(r.relato))
    const { elenco } = ler(m, r.script, texto)
    assert.equal(elenco?.length, 2)
    for (const [i, parte] of esperadas.entries()) assert.ok(elenco[i].canonica.includes(parte), elenco[i].canonica + ' / ' + parte)
  }
  const poses = respostaFraca(duplaA)
  poses.shots[0].cue = 'smiling'
  poses.shots[1].cue = 'nodding'
  const trocou = await escrever(m, casoA, poses)
  assert.ok(trocou.script)
  conferirAcao(trocou.dialogo.secoes.map(s => s.cue), fixos[0][3], 'by the river')
  const r = await escrever(m, ideia, respostaFraca(duplaA))
  assert.ok(r.script, 'sem ação para substituir a pose, aproveitar a indicação disponível')
  assert.match(r.script, /looking thoughtful/)
  const parcial = respostaFraca(duplaA)
  parcial.shots[0].cue = 'Lila smiling'
  const curta = await escrever(m, 'Lila the rabbit drops a key. Orim the owl flies away.', parcial)
  assert.match(curta.script, /drops a key/)
}

async function protegidos(m) {
  const marcadores = ['baby', 'kid', 'child', 'puppy', 'kitten', 'cub', 'chick', 'duckling', 'young', '17-year-old', 'six-year-old', 'teenage']
  for (const sinal of marcadores) {
    const texto = casoB.replace('tiny blue bird', 'tiny ' + sinal + ' blue bird')
    const r = await escrever(m, texto, respostaFraca(duplaB))
    assert.equal(r.relato.motivo, 'menor', sinal)
    assert.equal(r.script, null)
    assert.equal(ler(m, script, texto).motivo, 'menor', 'filme / ' + sinal)
  }
  for (const humano of ['tiny baker', 'little dog trainer', 'small girl', 'tiny robot girl', 'little man', 'small visitor']) {
    const texto = casoB + ' A ' + humano + ' waves.'
    assert.equal((await escrever(m, texto, respostaFraca(duplaB))).relato.motivo, 'menor', humano)
  }
  for (const campo of [{ age: 17 }, { quem_fala: 'crianca' }, { look: 'a small grey cub with an apron' }]) {
    const r = await escrever(m, casoC, respostaFraca([{ ...duplaC[0], ...campo }, duplaC[1]]))
    assert.equal(r.relato.motivo, 'menor', JSON.stringify(campo))
  }
  const ruim = respostaFraca(duplaB)
  ruim.shots[2].cue = 'Gus catches a duckling'
  assert.equal((await escrever(m, casoB, ruim)).relato.motivo, 'menor')
  ruim.shots[2].cue = 'Gus sees Mickey'
  assert.equal((await escrever(m, casoB, ruim)).relato.motivo, 'figura')
}

function legendaConferida(m) {
  const falas = [[{ ref: 0, nome: 'Lila', texto: 'Come here, I can see the river from the last bridge.' }],
    [{ ref: 1, nome: 'Orim', texto: 'Stay on the path and we will reach that spot before the sun goes down.' }]]
  const certas = falas.flat().flatMap(l => l.texto.split(' '))
  const medir = (frase) => {
    const palavras = frase.map((word, i) => ({ word, start: i / 3, end: (i + 1) / 3 }))
    const c = m.F.conferirFala2511(frase, falas)
    const filtradas = m.F.legendaDaDupla2812(palavras, falas, c)
    return { palavras, filtradas, c }
  }
  for (const extras of [['LATER'], ['LATER', 'WAIT'], ['river']]) {
    const { palavras, filtradas, c } = medir([...certas.slice(0, 3), ...extras, ...certas.slice(3)])
    assert.ok(c.certa)
    assert.equal(c.inventadas, extras.length)
    equals(filtradas, palavras.filter((_, i) => i < 3 || i >= 3 + extras.length), 'só palavras alinhadas, com os tempos originais')
  }
  const junto = medir(['Come LATER', ...certas.slice(1)])
  equals(junto.filtradas[0], { ...junto.palavras[0], word: 'Come' })
  // Ouvida de outro jeito, a palavra aparece como no roteiro, no tempo em que foi dita.
  for (const [ouvida, onde, quantas, mostrada] of [['breach', 10, 1, 'bridge.'], ['thatspot', 19, 2, 'that spot'], ['1st', 9, 1, 'last']]) {
    const { palavras, filtradas, c } = medir([...certas.slice(0, onde), ouvida, ...certas.slice(onde + quantas)])
    assert.ok(c.certa && c.inventadas === 1 && c.faltando === quantas, ouvida)
    equals(filtradas, palavras.map((w, i) => i === onde ? { ...w, word: mostrada } : w), ouvida)
  }
  const ruim = medir(['LATER', ...certas.slice(8)])
  assert.ok(!ruim.c.certa && ruim.c.inventadas === 1)
  assert.equal(ruim.filtradas, ruim.palavras)
  const tres = medir(['ONE', 'TWO', 'LATER', ...certas])
  assert.ok(tres.c.certa && tres.c.inventadas === 3)
  assert.equal(tres.filtradas, tres.palavras)
}

async function legendaNaMontagem(script, historia, extra = {}) {
  const transcricao = ['LATER', ...falas.join(' ').split(' ')]
  const fontes = [], J = o => new Response(JSON.stringify(o), { headers: { 'content-type': 'application/json' } })
  const r = await filme(script, {}, {
    ...extra,
    escuta: async () => ({ text: '', words: transcricao.map((word, i) => ({ word, start: i * 0.42, end: i * 0.42 + 0.4 })) }),
    redeAntes: async (url, init) => {
      const m = /queue\.fal\.run\/google\/.*requests\/([0-9a-f-]+)(\/status)?$/.exec(url)
      if (m) return m[2] ? J({ request_id: m[1], status: 'COMPLETED' }) : J({ video: { url: 'https://fal.media/clipe0.mp4' } })
      if (/fal\.media\/clipe0/.test(url)) return new Response(mp4De(15, 0))
      if (/creatomate/.test(url)) { fontes.push(init.corpo); return J([{ id: 'render-1', status: 'planned' }]) }
      return null
    },
  }, historia)
  assert.equal(r.status, 200, JSON.stringify(r.json).slice(0, 140))
  const x = r.mundo, ids = encodeURIComponent(JSON.stringify(r.json.fal_request_ids))
  const st = await x.load('@/app/api/cinematic-clip-status/route.ts').GET(new x.NextRequest('https://www.usekineo.com/api/cinematic-clip-status?generationId=' + r.json.generationId + '&ids=' + ids))
  assert.equal(st.status, 200)
  const sj = await st.json()
  const cp = await x.load('@/app/api/compose/route.ts').POST(new x.NextRequest('https://www.usekineo.com/api/compose', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ generationId: r.json.generationId, clip_urls: sj.clips.map(c => c.url), voiceover_script: r.json.voiceover_script,
      duration: 15, quality: 'cinematic_ai', aspect: '9:16', language: 'en', title: 'River', scene_captions: [''] }),
  }))
  assert.equal(cp.status, 200, JSON.stringify(await cp.json()).slice(0, 200))
  const [c] = r.evento('fala_dos_personagens_2511_conferida')
  assert.ok(c.certa && c.inventadas === 1, JSON.stringify(c))
  const legendas = (fontes[0].source ?? fontes[0]).elements.filter(e => e.type === 'text' && e.track === 5).map(e => e.text).join(' ')
  assert.match(legendas, /bridge/i)
  assert.equal(motor(r).length, 1)
  return { legendas, entrada: motor(r)[0], texto: r.json.voiceover_script }
}

async function conferirMontagem() {
  const dupla = await legendaNaMontagem(script, par)
  assert.doesNotMatch(dupla.legendas, /later|Lila|Orim/i)
  const solo = resposta([coelha]), tema = 'A rabbit named Lila finds a bridge by the river in a 3D cartoon.'
  const opcoes = { idea: tema, email: cliente }
  // O texto da montagem solo já mudou entre origin/main e a base desta obra. Compare com o que chegou a esta branch.
  const anterior = base('82cb0b9a2') // pai de 0de20cf24, antes da conversa nesta base
  if (anterior) {
    const antes = await escrever(anterior.loader, tema, solo, { email: cliente })
    const montar = (script, fonte) => legendaNaMontagem(script, solo, { ...opcoes,
      source: Object.assign((p, s) => fichaNaCasa(p, fonte(p, s)), { gitFiles: fonte.gitFiles }) })
    const controle = await montar(antes.script, anterior.fonte)
    const hoje = await escrever(atual, tema, solo, { email: cliente })
    equals(await montar(hoje.script, naCasa), controle, 'pedido do motor, texto e legenda montada com um falante')
  }
  if (origemDosPedidos) for (const [texto, ps] of fixos) {
    const raw = respostaFraca(ps)
    equals(await escrever(atual, texto, raw, { email: cliente }), await escrever(origemDosPedidos.loader, texto, raw, { email: cliente }), texto)
  }
}

// As alterações rodam em memória. Só uma asserção funcional pode matar um mutante.
const mutantes = [
  ['F', 'if (!c.certa || !c.inventadas || c.inventadas > 2)', 'if (false)', legendaConferida],
  ['F', 'c.inventadas > 2', 'c.inventadas > 3', legendaConferida],
  ['F', 'mostra.get(k++)', 'soltas[k++]', legendaConferida],
  ['F', 'Math.min(faltam.length, j - j0)', '0', legendaConferida],
  ['E', 'if (titulo && naoHumano2412', 'if (false && naoHumano2412', historiasDaDupla],
  ['E', 'own species, body color and clothing', 'any clothing', historiasDaDupla],
  ['E', 'one visible story action per cue', 'any cue', historiasDaDupla],
  ['E', 'dizFilhote2412(tamanhoNasFalas3012(cru, c.dialogo))', 'false', protegidos],
  ['Q', "return nucleo ? '' : m", 'return m', historiasDaDupla],
  ['Q', "if (!naoHumano2412(w) && !(corpo && PARTE_DO_CORPO.test(w))) return m", "if (!naoHumano2412(w)) break", protegidos],
  ['H', 'if (!descrita) continue', 'continue', historiasDaDupla],
  ['H', 'adjetivos: f.adjetivos', 'adjetivos: []', historiasDaDupla],
  ['H', 'traje: f.traje', 'traje: fichas[0].traje', historiasDaDupla],
  ['H', 'acoes[posicao]', 'acoes[0]', historiasDaDupla],
  ['H', 'if (trocadas.every', 'if (false && trocadas.every', detalhesDaIdeia],
  ['H', 'const complemento = extra ?', 'const complemento = false ?', detalhesDaIdeia],
  ['H', 'fraca ? acoes[i]', 'false ? acoes[i]', detalhesDaIdeia],
  ['E', " ? 'Character ' + cue.trim()", ' ? cue', detalhesDaIdeia],
  ['E', 'if (objeto && /', 'if (false && /', detalhesDaIdeia],
  ['E', 'semTamanhoDeBicho2812(look, !!objeto)', 'semTamanhoDeBicho2812(look, false)', detalhesDaIdeia],
  ['H', "local : '', estilo", "'' : '', estilo", historiasDaDupla],
  ['H', "local : '', estilo", "local : ''", historiasDaDupla],
  ['B', 'desenho && segundos === 15', 'desenho', portao],
  ['B', 'desenho && segundos === 15', 'segundos === 15', portao],
  ['B', 'segundos === 15 && bichoFalaLigado2412(email, modo)', 'segundos === 15', portao],
  ['Q', "x === 'marca'", 'false', recusas],
  ['Q', "x === 'personagem_conhecido'", 'false', recusas],
  ['Q', "x === 'crianca'", 'false', recusas],
  ['R', 'textoDizMenor2511(textoDoFilme) || escritaNaoLatina2511(textoDoFilme)', 'false', folhas],
  ['R', '|| mentionsRealPerson(textoDoFilme)', '|| false', folhas],
  ['R', 'if (!snapshot.characters.every((c) => snapshot.characterReferences.some', 'if (false && !snapshot.characters.every((c) => snapshot.characterReferences.some', folhas],
  ['D', 'if (desenhoFamoso2412(textoDoFilme))', 'if (false)', recusas],
  ['E', 'Exactly ONE speaker per shot', 'Speakers may interrupt', pares],
  ['E', 'r.speakers.length > 1 && !dupla', 'r.speakers.length > 3 && !dupla', recusas],
  ['E', 'if (recusado2512 && !filhote2512)', 'if (false)', recusas],
  ['E', 'const filhote2512 = !dupla &&', 'const filhote2512 =', recusas],
  ['E', 'Number(x.age) < 18', 'false', recusas],
  ['E', 'dizFilhote2412(ficha)', 'false', recusas],
  ['E', 'if (dupla && ideiaDaDuplaBarrada3012(ideia))', 'if (false)', recusas],
  ['E', "if (quem === 'sem_adulto') return", 'if (false) return', recusas],
  ['E', 'if (dupla && !(MOTIVOS_DE_TAMANHO_2511', 'if (false && !(MOTIVOS_DE_TAMANHO_2511', recusas],
  ['E', 'if (manterDois && apostos.length !== 2)', 'if (false)', recusas],
  ['E', 'c.dialogo.secoes.some((s) => new Set(s.falas.map((l) => l.nome)).size !== 1)', 'false', recusas],
  ['E', 'new Set(c.dialogo.secoes.map((s) => s.falas[0].nome)).size !== 2', 'false', recusas],
  ['E', 'if (bicho && soaDeCrianca2412(', 'if (false && soaDeCrianca2412(', recusas],
  ['D', 'if (rotulos.length > 2)', 'if (rotulos.length > 3)', recusas],
  ['D', 'if (dupla && lidas.falas.some', 'if (false && lidas.falas.some', recusas],
  ['D', 'formasDaIdeia2412(semVocativoNasFalas3012(textoDeIdade, vozes)).some(f => dizFilhote2412(semTamanhoDeBicho2812(f)))', 'false', recusas],
  ['D', 'lidas.falas.flat().some((l) => soaDeCrianca2412(l.texto))', 'false', recusas],
  ['D', "descricao?.split(',', 2).join(',')", 'descricao', pares],
  ['R', 'if (filme.dupla && filme.estilizado)', 'if (false)', folhas],
  ['R', 'url === ref.imageUrl', 'false', folhas],
  ['R', 'if (!snapshot.characters.every((c) => (desenho', 'if (false && !snapshot.characters.every((c) => (desenho', folhas],
  ['R', 'pareceMenor2511(desenho ? semMedidaDeEstilo2412(c) : c)', 'false', folhas],
  ['R', 'snapshot.characters.some((c) => figuraNaReferencia2511(c, textoDoFilme))', 'false', folhas],
  ['S', 'prevista-${i}.png', 'prevista.png', pares],
  ['S', 'a.dupla && a.falantes?.length === 2', 'false', pares],
  ['E', 'const dupla = permiteDupla && segundos === 15 && !plano && ideiaComDupla2812(ideia)', 'const dupla = permiteDupla', ideias],
  ['E', 'permite && (!!args.returning || ideiaComDupla2812(args.ideia))', 'permite', ideias],
  ['E', 'if (plural &&', 'if (false &&', ideias],
  ['E', 'i = termos.indexOf(candidato[1].toLowerCase())', 'continue', ideias],
  ['E', 'return vistos.size > 1', 'return vistos.size > 0', ideias],
  ['E', 'if (vistos.has(w)', 'if (false && vistos.has(w)', ideias],
  ['F', 'tons[0] !== tons[1] ? (tons[0] > tons[1] ? 0 : 1)', 'tons[0] !== tons[1] ? (tons[0] < tons[1] ? 0 : 1)', contraste],
  ['F', 'fichas[0]?.genero !== fichas[1]?.genero', 'true', contraste],
  ['F', 'i === aguda ?', 'i === 0 ?', contraste],
  ['F', 'high, light, quick ', 'quick ', contraste],
  ['F', 'low, deep, slow ', 'slow ', contraste],
  ['F', 'if (opcoes.dupla) {', 'if (false) {', pares],
  ['F', 'BICOS_2812.has(e.palavra)', 'false', articulacao],
  ['F', "'mouth or face moving'", "'beak moving'", articulacao],
  ['F', 'stays silent with the', 'speaks with the', enquadramento],
  ['F', 'i === r)', 'i !== r)', articulacao],
  ['F', 'planoDaDupla2812(corpo, doPlano[0].ref,', 'planoDaDupla2812(corpo, k % 2,', enquadramento],
  ['F', 'On the left, ${cartoes[0]}', 'On the left, ${cartoes[r]}', enquadramento],
  ['F', 'on the right, ${cartoes[1]}', 'on the right, ${cartoes[0]}', enquadramento],
  ['F', 'shows ${quem[0]} on the left', 'shows ${quem[0]} on the right', acaoRepetida],
  ['F', "opcoes.dupla ? '' : ', with the lips in sync'", "', with the lips in sync'", acaoRepetida],
  ['F', "semFichaDoPlano(corpo, fichas.map((f) => String(f?.canonica ?? '')))", 'corpo', enquadramento],
  ['F', "semFichaDoPlano(corpo, fichas.map((f) => String(f?.canonica ?? '')))", 'semFichaDoPlano(corpo)', enquadramento],
  ['F', 'On the left, ', 'Identity: Lila. On the left, ', enquadramento],
  ['F', 'listens. Main subject', 'listens. The orim is an owl. Main subject', enquadramento],
  ['F', "acao.replace(antesDoSujeito, '')", 'acao', enquadramento],
  ['F', "'giu'), () => nome)", "'giu'), () => '')", enquadramento],
  ['F', 'opcoes.dupla ? planoDaDupla2812', 'true ? planoDaDupla2812', enquadramento],
  ['F', 'Main subject of this shot: ${nomes[r]}', 'Main subject of this shot: ${nomes[1 - r]}', enquadramento],
  ['F', "'' : `${foco}. `", "'' : ''", enquadramento],
  ['F', 'Medium shot with both characters in frame throughout', 'Single shot', enquadramento],
  ['F', '${nomes[r]} faces the camera', '${nomes[1 - r]} faces the camera', enquadramento],
  ['F', 'wide|medium|aerial', 'medium|aerial', enquadramento],
  ['F', 'aerial pull-back', 'unused pull-back', enquadramento],
  ['F', 'low-angle tracking|tracking', 'unused', enquadramento],
  ['F', 'doFalante.length === 1 ? doFalante[0] : t', 't', acaoRepetida],
  ['F', 'if (!cenas.some', 'if (false && !cenas.some', enquadramento],
  ['F', 'points?|is pointing', 'points?', acaoRepetida],
  ['F', 'without turning away from the camera', 'turning away', acaoRepetida],
  ['F', 'Place the camera between the characters', 'Place the camera behind the characters', acaoRepetida],
  ['F', '${semTexto}.', '${semTexto}', acaoRepetida],
  ['F', 'extra ? ', 'false ? ', acaoRepetida],
  ['F', 'curta + ', 'escapa(semTexto) + ', acaoRepetida],
  ['F', '2 * altura(dada[0])', 'altura(dada[0])', contraste],
  ['F', '${ambiente}${acao.trim()', '${acao.trim()', acaoRepetida],
  ['F', '|| !refs.has(l.ref)', '', enquadramento],
]
const caminhos = { H: 'duplaDesenho2812', Q: 'quemFala2512', B: 'bichoFala2412', E: 'escritorDeDialogo2511', D: 'dialogoVira2412', F: 'falaDosPersonagens2511', S: 'desenhoFalado2412', R: 'referenciaUnica2411' }
async function contraprovas() {
  const vivos = []
  for (const [id, de, para, testar] of mutantes) {
    let alterou = false
    const m = mundo((p, s) => {
      if (!p.endsWith('/' + caminhos[id] + '.ts')) return s
      assert.ok(s.includes(de), de)
      alterou = true
      return s.replaceAll(de, () => para)
    })
    assert.ok(alterou)
    try { await testar(m); vivos.push(de) } catch (e) { if (e.code !== 'ERR_ASSERTION') throw e }
  }
  assert.deepEqual(vivos, [])
  console.log('Contraprovas', mutantes.length)
}


const cortes = { camera_3112:'antes' }
async function formatos0101() {
  const atual = await filme(script)
  const [{ prompt, image_urls }] = motor(atual)
  assert.equal(new Set(image_urls).size,2)
  const [cabeca,...partes] = prompt.split('\n')
  assert.match(cabeca,/ONE continuous moving shot, no cuts/)
  assert.match(cabeca,/Lila speaks in a high, light, quick.*Orim speaks in a low, deep, slow/)
  assert.equal(partes.length,4)
  assert.doesNotMatch(prompt,/hard cut/)
  for (const [i,t] of falas.entries()) {
    const fala = (i%2?'Orim':'Lila')+' says: "'+t+'"'
    assert.ok(partes[i].includes(fala),partes[i])
    assert.equal(prompt.split(fala).length,2)
  }
  const clienteReal = source=>filme(script.replace(']','; life rain taps the window]'),{look:'animated3d',look_source:'create_film'},{email:cliente,source})
  const novo = await clienteReal(undefined)
  const antigo = await clienteReal(fonteGit('25009db68').fonte)
  assert.equal(novo.status,200,JSON.stringify(novo.json).slice(0,180))
  const [pedido]=motor(novo)
  assert.equal(pedido.prompt.match(/hard cut\)/g)?.length,5,pedido.prompt)
  equals(pedido,motor(antigo)[0],'cinco planos de cliente')
  console.log('PASS tomada da casa e cinco planos de cliente')
}
async function rota() {
  const dry = await filme(script, { ...cortes, dry_run: true })
  assert.equal(dry.status, 200)
  const ensaio = dry.json.fala_2511
  assert.equal(ensaio.veredito, 'PASS', JSON.stringify(ensaio))
  equals(ensaio.falantes, ['Lila', 'Orim'])
  equals(ensaio.vozes, atual.F.vozesDaDupla2812(fichas))
  equals(ensaio.fichas.map(f => f.nome), ensaio.falantes)
  assert.equal(ensaio.planos.length, 4)
  equals(dry.credito, [])
  assert.equal(dry.json.charged, false)
  assert.equal(dry.envios.length, 0)
  const r = await filme(script, { ...cortes, dialogue_or_ask: undefined })
  assert.equal(r.status, 200, JSON.stringify(r.json).slice(0, 200))
  assert.equal(r.fala, 'falado')
  equals(r.credito, [-10])
  assert.equal(motor(r).length, 1)
  const [{ prompt, image_urls }] = motor(r)
  assert.equal(new Set(image_urls).size, 2)
  const [cabeca, ...linhas] = prompt.split('\n')
  conferirCabeca(cabeca, fichas)
  assert.match(cabeca, /Lila speaks in a high, light, quick.*Orim speaks in a low, deep, slow/)
  assert.equal(linhas.length, 4)
  for (const [i, linha] of linhas.entries()) {
    conferirPlano(ensaio.planos[i], fichas, i % 2, i)
    conferirPlano(linha, fichas, i % 2, i)
    const acao = par.shots[i].cue
    assert.ok(linha.includes(acao) && ensaio.planos[i].includes(acao), linha)
    for (const item of [coelha.look, coruja.look]) assert.equal(linha.split(item).length, 2, linha)
    const nome = ensaio.falantes[i % 2], voz = ensaio.vozes[i % 2]
    for (const plano of [linha, ensaio.planos[i]]) {
      assert.ok(plano.includes(nome + ' ' + voz + '.') && plano.includes(nome + ' says: ' + falas[i]), plano)
      assert.ok(plano.includes('Setting: by the river.'), plano)
      if (i === 1) assert.ok(plano.includes('Orim points at stones without turning away from the camera'), plano)
    }
  }
  assert.ok(!linhas[2].includes(par.shots[3].cue) && !linhas[3].includes(par.shots[2].cue))
  console.log('Pedido capturado no transporte simulado\n' + prompt)
  for (const [corpo, extra, motivo] of [
    [{ dry_run: true, como_cliente: true }, {}, 'crowd'],
    [{}, { email: cliente }, 'crowd'],
    [{ dialogue_or_ask: undefined }, { idea: ideia + ' A kitten watches.' }, 'minor'],
    [{}, { idea: ideia + ' Mickey waves.' }, 'known'],
  ]) {
    const recusa = await filme(script, corpo, extra)
    assert.equal(recusa.status, 422)
    assert.equal(recusa.razao, motivo)
    equals(recusa.credito, [])
    equals(recusa.envios, [])
  }
  const falha = await filme(script, { dialogue_or_ask: undefined }, { recusaDoMotor: true })
  assert.equal(falha.status, 422)
  assert.equal(motor(falha).length, 1)
  equals(falha.credito, [-10, 10])
}

async function roboPadeira() {
  const tema = 'A robot talks to an adult baker about fresh bread in a bakery in a 3D cartoon.'
  const frases = ['My timer stopped. Is the bread ready to come out?', 'That golden crust means it is ready to eat.', 'I will lift it with my metal hands.', 'Here is your very first slice!']
  const par = resposta([robo, padeira], frases)
  const acoes = ['Robot and Baker face the oven', 'Baker points at the golden crust', 'Robot lifts the warm loaf', 'Baker cuts a slice']
  par.shots.forEach((s, i) => { s.cue = acoes[i] })
  const escrita = await escrever(atual, tema, par)
  assert.ok(escrita.script, JSON.stringify(escrita.relato))
  const elenco = ler(atual, escrita.script, tema).elenco
  const r = await filme(escrita.script, cortes, { idea: tema }, par)
  assert.equal(r.status, 200, JSON.stringify(r.json).slice(0, 230))
  assert.equal(r.fala, 'falado')
  assert.equal(motor(r).length, 1)
  const [{ prompt, image_urls }] = motor(r)
  assert.equal(new Set(image_urls).size, 2)
  const [cabeca, ...linhas] = prompt.split('\n')
  conferirCabeca(cabeca, elenco)
  assert.match(cabeca, /Robot speaks in a light metallic.*Baker speaks in a clear, natural adult cartoon woman's voice/)
  assert.equal(linhas.length, 4)
  for (const [i, linha] of linhas.entries()) {
    conferirPlano(linha, elenco, i % 2, i)
    assert.ok(linha.includes(acoes[i]), linha)
    assert.ok(linha.includes(elenco[i % 2].nome + ' says: ' + frases[i]), linha)
  }
  // A padaria e o texto inteiro da versão com movimento devem atravessar a junção intactos.
  const ref = base('6d09fc488')
  assert.ok(ref)
  const antes = await filme(escrita.script, {}, { idea: tema, source: ref.fonte }, par)
  // Só o objeto que a história carrega entrou no cenário. Todo o resto do pedido é o mesmo.
  const fixo = ', keep visible throughout: the warm loaf'
  assert.equal(prompt.split(fixo).length, 5)
  assert.equal(prompt.replaceAll(fixo, ''), motor(antes)[0].prompt)
  for (const linha of linhas) assert.ok(linha.includes('Setting: in the bakery' + fixo + '.'), linha)
  assert.ok(!linhas[2].includes(acoes[3]) && !linhas[3].includes(acoes[2]))
  console.log('Robô e padeira no transporte simulado\n' + prompt)
}

for (const f of [portao, ideias, pares, enquadramento, acaoRepetida, contraste, articulacao, recusas, folhas, historiasDaDupla, detalhesDaIdeia, protegidos, legendaConferida]) { await f(atual); console.log('PASS', f.name) }
await historiasDaDupla(real, true)
console.log('PASS as mesmas histórias com o código escolhendo os dois')
await comparar()
await formatos0101()
await rota()
await roboPadeira()
await conferirMontagem()
console.log('PASS rota')
await contraprovas()

async function rotaDoEscritor() {
  const pedir = async (email, extra = {}, resposta = par, enviados = []) => {
    const { load, NextRequest } = mundoDaRota({ source: naCasa, usuario: { id: '11111111-1111-4111-8111-111111111111', email },
      tabelas: {}, rpc: {}, rede: async () => null, ia: async (corpo) => { enviados.push(corpo); return JSON.stringify(comGestosPedidos(corpo, noFormatoPedido(corpo, resposta))) } })
    const body = { topic: ideia, language: 'en', engine: 'seedance', targetSeconds: 15, voice_mode: 'characters', dialogue_or_ask: true, ...extra }
    const r = await load('@/app/api/generate-script/route.ts').POST(new NextRequest('https://example.invalid/api/generate-script', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
    }))
    return r.json()
  }
  for (const [topic, ps, , acoes, local] of fixos) {
    const json = respostaFraca(ps)
    const resposta = await pedir(casa, { topic }, json)
    assert.equal(resposta.speakers, 2, JSON.stringify(resposta).slice(0, 180))
    const ensaio = await filme(resposta.script, { ...cortes, dry_run: true }, { idea: topic }, json)
    assert.equal(ensaio.json.fala_2511?.veredito, 'PASS', JSON.stringify(ensaio.json).slice(0, 250))
    conferirAcao(ensaio.json.fala_2511.planos, acoes, local)
    const gravacao = await filme(resposta.script, cortes, { idea: topic }, json)
    assert.equal(gravacao.status, 200, JSON.stringify(gravacao.json).slice(0, 180))
    const [chamada] = motor(gravacao)
    conferirAcao(chamada.prompt.split('\n').slice(1), acoes, local)
  }
  const enviados = [], solo = 'A rabbit named Lila finds a bridge by the river in a 3D cartoon.'
  const antes = await escrever(origemDosPedidos?.loader ?? atual, solo, resposta([coelha]))
  const unico = await pedir(casa, { topic: solo }, resposta([coelha]), enviados)
  assert.equal(unico.speakers, 1)
  assert.equal(unico.script, antes.script)
  equals(enviados, antes.pedidos, 'rota da casa com um falante, corpo enviado ao escritor')
  const dupla = await pedir(casa)
  assert.equal(dupla.speakers, 2, JSON.stringify(dupla).slice(0, 180))
  let cena = 0
  const esperado = (await escrever(real, ideia, par)).script.replace(/\[Pexels:[^\]]*\]/g, trecho => trecho.slice(0,-1) + (cena === 0 ? '; place in the room' : '') + '; listener ' + gestosDaProva[cena++].replaceAll('_',' ') + ']')
  assert.equal(cena, 4)
  assert.equal(dupla.script, esperado)
  const menor = structuredClone(par)
  menor.speakers[1].quem_fala = 'crianca'
  assert.equal((await pedir(casa, { dialogue_or_ask: undefined }, menor)).dialogueUnavailable, 'minor')
  assert.equal((await pedir(cliente)).dialogueUnavailable, 'crowd')
  assert.equal((await pedir(casa, { como_cliente: true })).dialogueUnavailable, 'crowd')
  for (const targetSeconds of [30, 45, 60]) {
    const longo = await pedir(casa, { targetSeconds })
    assert.equal(longo.dialogueUnavailable, targetSeconds === 30 ? 'crowd' : 'duration')
  }
}

await rotaDoEscritor()
console.log('PASS rota do escritor')
