// Dupla no desenho. Roteiros sintéticos, sem serviços externos.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { mundoDaRota, pedirFilme } from './test-support/rota-do-filme-2412.mjs'

const mundo = (source) => {
  const load = createOfflineLoader({ source, evaluationTimeoutMs: 60000 })
  const modulo = (nome) => load('@/lib/cinematic/' + nome)
  return { B: modulo('bichoFala2412'), E: modulo('escritorDeDialogo2511'), D: modulo('dialogoVira2412'), S: modulo('desenhoFalado2412'),
    F: modulo('falaDosPersonagens2511'), R: modulo('referenciaUnica2411'), L: modulo('falaLonga30_2412'), P: load('@/lib/scriptParser'),
    tela: load('@/lib/create/dialogoIndisponivel'), casa: load('@/lib/internalAccounts').INTERNAL_EXACT_EMAILS[0] }
}
const atual = mundo()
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
    chamar: async (c) => { pedidos.push(c); return JSON.stringify(pedidos.length > 1 ? proxima : json) } })
  return { ...r, pedidos }
}
const ler = (m, script, ideia, desenho = true, email = casa, segundos = 15) => {
  const secoes = m.P.parseUserScript(script).segments, texto = script + '\n' + ideia
  const dupla = m.B.doisComBicho2412?.(email, desenho, segundos) ?? false
  return m.D.elencoDoDialogo2412(secoes, texto, desenho ? { estilizado: true } : null, dupla)
}
const filme = async (script, corpo = {}, extra = {}) => pedirFilme({
  email: casa, script, idea: ideia, corpo, ...extra,
  iaAntes: (t) => {
    if (/You describe one character reference image/.test(t)) return JSON.stringify({ medium: 'cartoon_3d', characters: 1, traits: [] })
    if (/You are the casting director/.test(t)) return JSON.stringify({ characters: [coelha, coruja].map((p) => ({ name: p.name, description: p.look })) })
    if (/these 9 fields/.test(t)) return JSON.stringify({ scenes: resposta([coelha, coruja]).shots.map(({ cue, lines }, i) => ({
      description: cue, searchKeywords: ['river', 'stones'], stockSearchQuery: cue, negativeVisualPrompt: 'text', scenePurpose: ['HOOK', 'ESCALATION', 'DISCOVERY', 'FINAL_LINE'][i],
      visualIntent: 'warm animated look', visualCategory: 'nature', voiceover: lines[0].speaker + ': ' + lines[0].line, caption: lines[0].line,
    })) })
  },
})
const motor = (r) => r.pedidos.filter((x) => /gemini-omni/.test(x.url) && x.corpo?.prompt).map((x) => x.corpo)


// Comparação direta dos módulos alterados contra blobs do Git, sem checkout.
// As dependências comuns são verificadas contra a árvore de trabalho.
const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 }).trimEnd()
function base(ref) {
  const sha = git('rev-parse', ref)
  const arquivos = new Set(git('diff', '--name-only', sha, '--', 'lib').split('\n'))
  const loader = mundo((p, t) => arquivos.has(p) ? git('show', sha + ':' + p) + '\n' : t)
  return { sha, loader }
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
  const origem = base('origin/main'), anterior = base('HEAD')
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
      const hoje = await clienteAtual(atual, caso, cliente)
      assert.equal(JSON.stringify(hoje.resultado), JSON.stringify(antes.resultado), 'origin/main ' + caso[0])
      assert.equal(JSON.stringify(hoje), JSON.stringify(gravado), 'inclusive tentativas ' + caso[0])
      assert.equal(JSON.stringify(await clienteAtual(atual, caso, atual.S.EMAIL_DO_ENSAIO_2412)), JSON.stringify(hoje))
      if (JSON.stringify(antes.pedidos) !== JSON.stringify(hoje.pedidos)) tentativasAnteriores++
      if (hoje.resultado.motor?.entrada) {
        motores++
        assert.ok(hoje.resultado.comFicha.entrada.prompt.includes('Identity: ') && hoje.resultado.comFicha.entrada.prompt.includes('Wide shot of '))
        assert.ok(!desenho || ps.length === 1)
        const interno = await clienteAtual(atual, caso, casa)
        assert.ok(interno.resultado.motor?.entrada)
        assert.equal(JSON.stringify(interno), JSON.stringify(await clienteAtual(anterior.loader, caso, casa)), 'casa sem dupla ' + caso[0])
        casaSemDupla++
      }
      if (hoje.resultado.quem.motivo === 'muitos') muitos++
      n++
    }
  }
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
function conferirPlano(p, elenco, r) {
  const fala = elenco[r], escuta = elenco[1 - r]
  assert.equal(p.split('hard cut): ')[1]?.startsWith('On screen: ' + fala.canonica + ', who is speaking; and ' + escuta.canonica + ', who listens.'), true, p)
  assert.ok(p.indexOf(fala.nome) < p.indexOf(escuta.nome), p)
  assert.doesNotMatch(p, /Identity:|Recurring characters|the orim is|aerial|wide shot|low-angle tracking shot|close-up/i)
  for (const f of elenco) assert.equal(p.split(f.canonica).length, 2, p)
  assert.equal(p.split('Main subject of this shot:').length, 2, p)
  assert.ok(p.includes('Main subject of this shot: ' + fala.nome + '.'), p)
  assert.ok(p.includes('Medium shot with both characters in frame throughout') && p.includes(fala.nome + ' faces the camera while speaking.'), p)
  assert.ok(p.includes('Only ' + fala.nome + ' moves their mouth.') && p.includes(escuta.nome + ' listens with the mouth closed.'), p)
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
  const fora = entrada(m, fichas, trechos, false, planos).entrada.prompt
  assert.ok(fora.includes('Identity: ') && fora.includes('Wide shot of ') && !fora.includes('On screen: '))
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
    if (ps[1] === gata) {
      assert.match(v[0], /high, light/)
      assert.match(v[1], /deep.*slow/)
    } else equals(v, elenco.map(f => m.F.vozDaFicha2511(f, true, true)))
    const ss = m.P.parseUserScript(r.script).segments
    const envio = entrada(m, elenco, ss, true)
    assert.ok(envio.entrada, envio.motivo)
    const planos = envio.entrada.prompt.split('\n').slice(1)
    assert.equal(planos.length, 4)
    for (const [i, p] of planos.entries()) {
      conferirPlano(p, elenco, i % 2)
      const quem = nome(ps[i % 2]), ouve = nome(ps[1 - i % 2])
      assert.ok(p.includes(quem + ' ' + v[i % 2]) && p.includes('Only ' + quem + ' moves their mouth.'))
      assert.ok(p.includes(ouve + ' listens with the mouth closed.'))
      assert.ok(p.includes(quem + ' says: ' + falas[i]))
      assert.equal(m.F.semRotulosDaFala2611(ss[i].voiceover), falas[i])
    }
  }
}


async function recusas(m) {
  const negar = async (motivo, alterar, texto = ideia) => {
    const raw = structuredClone(par)
    alterar(raw)
    const r = await escrever(m, texto, raw, { proxima: resposta([coelha]) })
    assert.equal(r.script, null, motivo)
    assert.equal(r.relato.motivo, motivo, texto + ' ' + String(alterar))
    assert.ok(r.pedidos.length <= 1)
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


// As alterações rodam em memória. Só uma asserção funcional pode matar um mutante.
const mutantes = [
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
  ['E', 'if (dupla && (menorNaIdeiaDoCliente2412(ideia)', 'if (false && (menorNaIdeiaDoCliente2412(ideia)', recusas],
  ['E', "if (quem === 'sem_adulto') return", 'if (false) return', recusas],
  ['E', 'if (dupla && !(MOTIVOS_DE_TAMANHO_2511', 'if (false && !(MOTIVOS_DE_TAMANHO_2511', recusas],
  ['E', 'if (manterDois && apostos.length !== 2)', 'if (false)', recusas],
  ['E', 'c.dialogo.secoes.some((s) => new Set(s.falas.map((l) => l.nome)).size !== 1)', 'false', recusas],
  ['E', 'new Set(c.dialogo.secoes.map((s) => s.falas[0].nome)).size !== 2', 'false', recusas],
  ['E', 'dizFilhote2412(script)', 'false', recusas],
  ['E', 'if (bicho && soaDeCrianca2412(', 'if (false && soaDeCrianca2412(', recusas],
  ['D', 'if (rotulos.length > 2)', 'if (rotulos.length > 3)', recusas],
  ['D', 'if (dupla && lidas.falas.some', 'if (false && lidas.falas.some', recusas],
  ['D', 'formas.some(dizFilhote2412)', 'false', recusas],
  ['D', 'lidas.falas.flat().some((l) => soaDeCrianca2412(l.texto))', 'false', recusas],
  ['D', "descricao?.split(',', 2).join(',')", 'descricao', pares],
  ['R', 'if (filme.dupla && filme.estilizado)', 'if (false)', folhas],
  ['R', 'url === ref.imageUrl', 'false', folhas],
  ['R', 'if (!snapshot.characters.every((c) => (desenho', 'if (false && !snapshot.characters.every((c) => (desenho', folhas],
  ['R', 'pareceMenor2511(desenho ? semMedidaDeEstilo2412(c) : c)', 'false', folhas],
  ['R', 'snapshot.characters.some((c) => figuraNaReferencia2511(c, textoDoFilme))', 'false', folhas],
  ['S', 'prevista-${i}.png', 'prevista.png', pares],
  ['S', 'a.dupla && a.falantes?.length === 2', 'false', pares],
  ['F', 'timbre(vozes[0]) !== timbre(vozes[1])', 'true', pares],
  ['F', 'i === aguda ?', 'i === 0 ?', pares],
  ['F', 'if (opcoes.dupla) {', 'if (false) {', pares],
  ['F', 'listens with the mouth closed.', 'speaks.', pares],
  ['F', 'planoDaDupla2812(corpo, doPlano[0].ref,', 'planoDaDupla2812(corpo, k % 2,', enquadramento],
  ['F', 'On screen: ${cartoes[r]}', 'On screen: ${cartoes[1 - r]}', enquadramento],
  ['F', 'semFichaDoPlano(corpo)', 'corpo', enquadramento],
  ['F', 'On screen: ', 'Identity: Lila. On screen: ', enquadramento],
  ['F', 'who listens.', 'who listens. The orim is an owl.', enquadramento],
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
  ['F', 'opcoes.dupla ? [0, 1] : [...refs].sort()', '[...refs].sort()', enquadramento],
  ['F', '|| !refs.has(l.ref)', '', enquadramento],
]
const caminhos = { Q: 'quemFala2512', B: 'bichoFala2412', E: 'escritorDeDialogo2511', D: 'dialogoVira2412', F: 'falaDosPersonagens2511', S: 'desenhoFalado2412', R: 'referenciaUnica2411' }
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


async function rota() {
  const dry = await filme(script, { dry_run: true })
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
  const r = await filme(script, { dialogue_or_ask: undefined })
  assert.equal(r.status, 200, JSON.stringify(r.json).slice(0, 200))
  assert.equal(r.fala, 'falado')
  equals(r.credito, [-10])
  assert.equal(motor(r).length, 1)
  const [{ prompt, image_urls }] = motor(r)
  assert.equal(new Set(image_urls).size, 2)
  const linhas = prompt.split('\n').slice(1)
  assert.equal(linhas.length, 4)
  for (const [i, linha] of linhas.entries()) {
    conferirPlano(ensaio.planos[i], fichas, i % 2)
    conferirPlano(linha, fichas, i % 2)
    const acao = par.shots[i].cue
    assert.ok(linha.includes(acao) && ensaio.planos[i].includes(acao), linha)
    for (const item of [coelha.look, coruja.look]) assert.equal(linha.split(item).length, 2, linha)
    const nome = ensaio.falantes[i % 2], voz = ensaio.vozes[i % 2]
    const dito = nome + ' ' + voz + '. Only ' + nome + ' moves their mouth. ' + nome + ' says: ' + falas[i]
    assert.ok(linha.includes(dito) && ensaio.planos[i].includes(dito))
    assert.ok(linha.includes(ensaio.falantes[1 - i % 2] + ' listens with the mouth closed.'))
  }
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

for (const f of [portao, pares, enquadramento, recusas, folhas]) { await f(atual); console.log('PASS', f.name) }
await comparar()
await rota()
console.log('PASS rota')
await contraprovas()

async function rotaDoEscritor() {
  const pedir = async (email, extra = {}, resposta = par) => {
    const { load, NextRequest } = mundoDaRota({ usuario: { id: '11111111-1111-4111-8111-111111111111', email },
      tabelas: {}, rpc: {}, rede: async () => null, ia: async () => JSON.stringify(resposta) })
    const body = { topic: ideia, language: 'en', engine: 'seedance', targetSeconds: 15, voice_mode: 'characters', dialogue_or_ask: true, ...extra }
    const r = await load('@/app/api/generate-script/route.ts').POST(new NextRequest('https://example.invalid/api/generate-script', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
    }))
    return r.json()
  }
  const dupla = await pedir(casa)
  assert.equal(dupla.speakers, 2, JSON.stringify(dupla).slice(0, 180))
  assert.equal(dupla.script, script)
  const menor = structuredClone(par)
  menor.speakers[1].quem_fala = 'crianca'
  assert.equal((await pedir(casa, { dialogue_or_ask: undefined }, menor)).dialogueUnavailable, 'minor')
  assert.equal((await pedir(cliente)).dialogueUnavailable, 'crowd')
  assert.equal((await pedir(casa, { como_cliente: true })).dialogueUnavailable, 'crowd')
  for (const targetSeconds of [30, 45, 60]) {
    const longo = await pedir(casa, { targetSeconds })
    assert.equal(longo.dialogueUnavailable, targetSeconds === 30 ? 'crowd' : 'style')
  }
}

await rotaDoEscritor()
console.log('PASS rota do escritor')
