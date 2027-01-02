// Sem rede nem dados reais. node scripts/test-dois-bichos-2912.mjs
// BASE_Z=1 usa a rota do SHA da missão, GRAVAR_Z=1 guarda os pedidos locais.
import assert from 'node:assert/strict'
import { fotosGemini, conferirFotos, noAr } from './test-support/fotos-gemini-0201.mjs'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'
import { pedirFilme } from './test-support/rota-do-filme-2412.mjs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const CASA = createOfflineLoader()('lib/internalAccounts.ts').INTERNAL_EXACT_EMAILS[0], ROTA = 'app/api/generate-video-cinematic/route.ts', LIB = 'lib/cinematic/doisBichos2912.ts'
const fonte = p => fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n')
const nome = s => 'the ' + s
const cesta = ['fr', 'cat dog', 'Un chaton offre son dernier pain à un chien devant une porte verte.', 'A kitten offers its last loaf to a hungry dog beside a green door.']
async function filme([language, dupla, fala, plano], { email = CASA, corpo = {}, f = {}, perfil = {}, respostas, inversa = false, demais } = {}) {
  const seres = dupla.split(' '), elenco = seres.map(s => ({ name: nome(s), role: nome(s), kind: s === 'robot' ? 'creature' : s === 'man' ? 'human' : 'animal', species: s === 'man' ? null : s, age_text: null }))
  const depois = seres[1] ?? seres[0]
  const partes = [[plano, fala], ...(demais ?? [['The sun rises over an empty street.', finais[language][0]], ['The ' + depois + ' drives a car full of food around the corner.', finais[language][1]]])]
  if (!demais && partes.map(p => p[1]).join(' ').split(/\s+/).length < 30) partes[1][1] += ' ' + ({ fr: 'La lumière traverse les fenêtres.', en: 'Light pours through the windows.', es: 'La luz atraviesa las ventanas.', pt: 'A luz atravessa as janelas.', de: 'Licht fällt durch die Fenster.' })[language]
  const script = partes.map(([p, x], i) => ['HOOK', 'MICRO REWARD 1', 'PAYOFF'][i] + ': [Pexels: ' + p + '] ' + x).join('\n\n')
  const imagens = [], pedidos = [], J = x => new Response(JSON.stringify(x), { status: 200 })
  const porId = new Map()
  const redeAntes = async (url, init) => {
    const x = url.split('?')[0].match(/^https:\/\/queue\.fal\.run\/(fal-ai\/flux\/dev|fal-ai\/nano-banana-pro\/edit)(?:\/requests\/([^/]+)(\/status)?)?$/)
    if (!x) return null
    if (!x[2]) {
      const { prompt, seed, image_urls } = init.corpo
      const edit = !!image_urls, abertura = prompt.includes('Opening shot:') || prompt.includes(plano)
      const id = edit ? 'edit' + imagens.length : abertura ? (imagens.some(i => i.id === 'segunda') ? 'primeira' : 'segunda') : 'foto' + imagens.length
      const info = { id, modelo: x[1], prompt, seed, image_urls, abertura }
      imagens.push(info); porId.set(id, info)
      return J({ request_id: id })
    }
    const info = porId.get(x[2])
    if (x[3]) return J({ status: 'COMPLETED' })
    return J({ images: [{ url: 'https://fal.media/' + info.id + '.png' }], has_nsfw_concepts: [false] })
  }
  const r = await pedirFilme({
    email, perfil, redeAntes, idea: fala, script, source: typeof f === 'function' ? f : (p, t) => f[p] ?? t, folha: { medium: '3d_animation', characters: 1, traits: [] }, corpo: { language, duration: 15, voice_mode: 'narrator', dialogue_or_ask: undefined, dialogue_idea: undefined, script_mode: 'verbatim', look: 'animated3d', look_source: 'create_film', juiz_do_pedido_2712: false, ...(email === CASA && { motor_0201: 'gemini' }), ...corpo },
    iaAntes: (t, c) => {
      if (t.includes('Count visible characters in each picture')) throw Error('juiz de espécies inesperado')
      if (t.includes('Two pictures of this same shot were made')) {
        const imgs = c.messages.at(-1).content.filter(x => x.image_url).map(x => x.image_url.url.split('/').pop().split('.')[0])
        pedidos.push({ imgs, t })
        if (respostas === 'falha') return '{}'
        return JSON.stringify({ better: respostas === 'empate' ? 'same' : imgs[0] === (inversa ? 'primeira' : 'segunda') ? '1' : '2' })
      }
      if (t.includes('inspect ONE picture')) return '{"verdict":"PASS","issues":[],"score":90}'
      if (/return its CAST/.test(t)) return JSON.stringify({ protagonist: elenco[0], supporting: elenco.slice(1), places_and_orgs: [] })
      if (/You are the casting director/.test(t)) return JSON.stringify({ characters: seres.map(s => ({ name: nome(s), description: 'a small ' + s + ' with round dark eyes and a patch of white on the chest' })) })
      if (/inspect ONE still/.test(t)) return JSON.stringify({ ground_side: 'bottom', head_from_body: 'above', turn_needed: 0, seen: 'x', medium: '3d_animation', people_visible: 0, anatomy_defect: false, garbled_text: false, artifact: false, pictures: 1, figures: seres.map(kind => ({ kind })), era_violation: false, origin_mismatch: false, reason: '', subject_kind_ok: true })
      if (/You check short video-generation prompts/.test(t)) return '{"achados":[]}'
      if (/You are a cinematographer/.test(t)) return JSON.stringify({ descriptions: partes.map(([v]) => v) })
      if (/continuity supervisor/.test(t)) return '{"scenes":[]}'
      return null
    }
  })
  const evento = r.evento('duas_fotos_2812')[0], motor = r.pedidos.find(x => x.url.includes('google/gemini-omni'))?.corpo
  assert.equal(r.status, 200, JSON.stringify(r.json).slice(0, 300))
  assert.equal(r.body.prompt, script)
  assert.ok(!r.pedidos.some(p => p.url.includes('seedream')), 'não pedir terceira foto')
  // Não manter vivo o contexto inteiro da rota entre casos.
  return JSON.parse(JSON.stringify({ imagens, pedidos, evento, motor, enviadas: fotosGemini(r), banco: r.json.banco_prova, critico: r.evento('cinematic_still_critic'), body: r.body }))
}
const off = { [LIB]: fonte(LIB).replace("DOIS_BICHOS_2912: Modo = 'casa'", "DOIS_BICHOS_2912: Modo = 'off'") }
const resto = [
  [['The spool rolls under a locked gate.', 'La bobine passe sous une grille fermée.'], ['A dog pulls the thread to ring a bell.', 'Le chien tire sur le fil et la cloche réveille tout le marché.']],
  [['A path of luminous pebbles grows through tiny trees.', 'Uma trilha de pedrinhas luminosas surge entre as árvores.'], ['A rabbit steps into the miniature forest.', 'O coelho dá um passo e desaparece na floresta da mala.']],
  [['A silver feather spins through the air.', 'Una pluma de plata flota en el aire.'], ['A bird perches on a robot shoulder.', 'El pájaro vuelve a volar y se posa en el hombro de su amigo.']],
  [['The sled leaves twin tracks in the sand.', 'Zwei Spuren führen bis zum Wasser.'], ['A turtle swims out to sea.', 'Die Schildkröte erreicht das Meer und schwimmt in die Sonne.']],
  [['The telescope reveals a small island in the clouds.', 'Between two clouds a tiny island comes into view.'], ['A cat points up at the sky.', 'The cat points at the island and the roof begins to float.']],
  [['The bubble rises above the trees.', 'A bolha sobe e passa por cima das árvores.'], ['A dragon blows a cloud of bubbles into the sky.', 'O dragão tenta imitar o coelho e enche o céu de bolhas.']],
]
const finais = {
  fr: ['Le lendemain, le soleil se lève sur la ville.', 'La voiture revient avec des provisions pour tout le quartier.'],
  pt: ['Na manhã seguinte, o sol nasce sobre a rua vazia.', 'Um carro chega com comida para todo o bairro.'],
  en: ['At dawn the sun rises over the empty street.', 'A car arrives carrying food for the whole neighborhood.'],
  es: ['Al amanecer sale el sol sobre la calle vacía.', 'Llega un coche con comida para todo el barrio.'],
  de: ['Die Sonne geht über der leeren Straße auf.', 'Ein Auto bringt Essen für die ganze Nachbarschaft.'],
}
const idiomas = ['fr', 'pt', 'en', 'es', 'de']
const casos = [
  ['cat dog', cesta[3], cesta[2], 'Um gatinho oferece seu último pão a um cachorro faminto diante de uma porta verde.', 'A kitten offers its last loaf to a hungry dog beside a green door.', 'Un gatito ofrece su último pan a un perro hambriento junto a una puerta verde.', 'Ein Kätzchen gibt einem hungrigen Hund vor einer grünen Tür sein letztes Brot.'],
  ['fox rabbit', 'A fox shelters a rabbit under a blue umbrella.', 'Un renard abrite un lapin sous un parapluie bleu.', 'Uma raposa protege um coelho com um guarda-chuva azul.', 'A fox shelters a rabbit under a blue umbrella.', 'Un zorro protege a un conejo bajo un paraguas azul.', 'Ein Fuchs schützt ein Kaninchen unter einem blauen Schirm.'],
  ['robot bird', 'A robot lifts a bird toward a copper nest.', 'Un robot soulève un oiseau vers un nid de cuivre.', 'Um robô ergue um passarinho até um ninho de cobre.', 'A robot lifts a bird toward a copper nest.', 'Un robot levanta un pájaro hasta un nido de cobre.', 'Ein Roboter hebt einen Vogel zu einem Nest aus Kupfer.'],
  ['cat cat', 'Two cats pull a ribbon out of a box.', 'Deux chats tirent un ruban hors de la boîte.', 'Dois gatos puxam uma fita de uma caixa.', 'Two cats pull a ribbon out of a box.', 'Dos gatos sacan una cinta de una caja.', 'Zwei Katzen ziehen ein Band aus einer Kiste.'],
  ['cat man', 'A cat hands a key to a man.', 'Un chat donne une clé à un homme.', 'Um gato entrega uma chave a um homem.', 'A cat hands a key to a man.', 'Un gato entrega una llave a un hombre.', 'Eine Katze gibt einem Mann einen Schlüssel.'],
  ['cat', 'A cat opens a red tin on a windowsill.', 'Un chat ouvre une boîte rouge sur le rebord de la fenêtre.', 'Um gato abre uma lata vermelha na janela.', 'A cat opens a red tin on a windowsill.', 'Un gato abre una lata roja en la ventana.', 'Eine Katze öffnet eine rote Dose am Fenster.'],
]
const nossas = [
  ['fr', 'cat dog', 'Un chat noir roule une bobine vers un chien devant un kiosque vert.', 'A black cat rolls a spool toward a dog by a green kiosk.'],
  ['pt', 'fox rabbit', 'Uma raposa e um coelho abrem uma mala amarela e encontram um jardim em miniatura.', 'A fox and a rabbit open a yellow suitcase to reveal a miniature garden.'],
  ['es', 'robot bird', 'Un robot seca las alas de un pájaro en una lavandería violeta.', 'A robot dries the wings of a bird inside a violet laundry.'],
  ['de', 'dog turtle', 'Ein Hund zieht eine Schildkröte auf einem blauen Schlitten über den Sand.', 'A dog pulls a turtle on a blue sled across the sand.'],
  ['en', 'owl cat', 'An owl hands a tiny brass telescope to a white cat on a red roof.', 'An owl hands a tiny brass telescope to a white cat on a red roof.'],
  ['pt', 'rabbit dragon', 'Um coelho sopra uma bolha de sabão que reflete o focinho de um dragão na ponte verde.', 'A rabbit blows a soap bubble beside a dragon on a green bridge.'],
]
const ensaio = { dry_run: 'stills', banco_prova: { caso: 'dupla', simples: true, so_abertura: true }, duas_fotos_2812: true }
const raiz = 'scripts/.obra-local/'
const grava = (arq, x) => { if (process.env.GRAVAR_Z) { fs.mkdirSync(raiz, { recursive: true }); fs.writeFileSync(raiz + arq, JSON.stringify(x, null, 2) + '\n') } }
const antes = process.env.BASE_Z ? { [ROTA]: execFileSync('git', ['show', '1e80432c6:' + ROTA], { encoding: 'utf8', maxBuffer: 4e6 }) } : off
const prova = [], imagens = r => r.imagens.map(({ seed, ...x }) => x)
function confere(r, especies, esperada = 'segunda') {
  const ab = r.imagens.filter(i => i.abertura && !i.image_urls)
  assert.equal(ab.length, r.evento ? 2 : 1, JSON.stringify(ab.map(i => [i.id, i.prompt.slice(0, 180)])))
  assert.ok(ab[0].prompt.includes('left — one ' + especies[0]) && ab[0].prompt.includes('right — one ' + especies[1]))
  assert.ok(ab[0].prompt.includes('Keep background colors off'))
  if (r.banco) assert.ok(r.evento, 'ensaio simples exige as duas fotos')
  if (!r.evento) {
    assert.equal(r.pedidos.length, 0)
    return
  }
  assert.equal(ab[0].prompt, ab[1].prompt)
  assert.equal(ab.find(x => x.id === 'segunda').seed, (ab.find(x => x.id === 'primeira').seed + 7919 * 701) % 2147483647)
  assert.notEqual(ab[0].seed, ab[1].seed)
  assert.equal(r.evento.versao, 'duas_fotos_2812_v1')
  assert.equal(r.pedidos.length, 4)
  assert.equal(r.pedidos.filter(p => p.imgs[0] === 'segunda').length, 2)
  assert.ok(r.pedidos.every(p => p.imgs.slice().sort().join() === 'primeira,segunda'))
  assert.equal(r.evento?.escolhida, esperada === 'segunda' ? 2 : 1)
  if (r.banco) {
    assert.equal(r.banco.detalhe[0].url, 'https://fal.media/' + esperada + '.png')
  } else {
    assert.equal(r.motor?.image_url, 'https://fal.media/' + esperada + '.png')
    assert.ok(r.critico.some(e => e.url_final === r.motor.image_url))
  }
}
async function matriz() {
  // Uma VM por filme. O processo pai espera cada lote terminar antes de abrir o seguinte.
  if (!process.env.LOTE_Z) {
    for (const lote of casos.keys()) {
      execFileSync(process.execPath, [fileURLToPath(import.meta.url)], { stdio: 'inherit', env: { ...process.env, PARTE_Z: 'matriz', LOTE_Z: String(lote) } })
      if (process.env.GRAVAR_Z) prova.push(...JSON.parse(fs.readFileSync(raiz + 'z-matriz-' + lote + '.json', 'utf8')))
    }
    if (process.env.GRAVAR_Z) { assert.equal(prova.length, 30); grava('z-antes-depois.json', prova) }
    return
  }
  for (const [n, [dupla, plano, ...falas]] of casos.entries()) for (const [i, language] of idiomas.entries()) {
    if (n !== Number(process.env.LOTE_Z)) continue
    const caso = [language, dupla, falas[i], plano], corpo = i === 0 ? {} : ensaio
    const a = await filme(caso, { corpo, f: antes }), b = await filme(caso, { corpo })
    assert.deepEqual(b.pedidos, a.pedidos)
    assert.equal(b.evento?.escolhida, a.evento?.escolhida)
    assert.equal(b.evento?.como, a.evento?.como)
    assert.equal(b.imagens.filter(x => !x.image_urls && x.abertura).length, a.imagens.filter(x => !x.image_urls && x.abertura).length)
    if (n < 3) {
      confere(b, dupla.split(' '))
      assert.ok(b.imagens.find(i => i.abertura).prompt.includes(plano.slice(0, -1)))
      if (i === 0) assert.equal(a.imagens.filter(i => i.abertura && i.modelo.includes('flux')).length, 1)
    } else {
      assert.deepEqual(imagens(b), imagens(a))
      assert.equal(b.evento?.versao, a.evento?.versao)
      assert.equal(b.motor?.image_url, a.motor?.image_url)
    }
    prova.push({ caso, antes: a.imagens, depois: b.imagens, escolha: b.evento, aberturaAntes: a.motor?.image_url, abertura: b.motor?.image_url })
    console.log(language, dupla, 'ok')
    grava('z-matriz-' + process.env.LOTE_Z + '.json', prova)
  }
}
async function preparar() {
  const req = []
  for (const [i, caso] of nossas.entries()) {
    const corpo = { ...ensaio, banco_prova: { ...ensaio.banco_prova, caso: 'z2912-' + (i + 1), seed: 291201 + i } }
    const r = await filme(caso, { corpo, demais: resto[i] })
    confere(r, caso[1].split(' '))
    assert.equal(r.banco.stills_flux, 2)
    assert.equal(r.imagens.length, 2)
    const { generationId, ...body } = r.body
    req.push({ body, pedido_imagem: r.imagens[0].prompt, sementes: r.imagens.map(i => i.seed) })
    grava('z-seis-aberturas.json', req)
  }
}

const load = createOfflineLoader()
const Z = load(LIB), ficha = load('lib/cinematic/folhaDePersonagem.ts')
const le = (visual, mais = {}, modo) => Z.abertura2912({ casa: true, comoCliente: false, protegido: false, elenco: [], visual, ...mais }, modo)
const par = 'A cat looks at a dog.'
function regras() {
  assert.equal(Z.DOIS_BICHOS_2912, 'casa')
  assert.ok(CASA)
  assert.equal(le(par, { casa: false, pedido: true }), null)
  assert.equal(le(par, { comoCliente: true }), null)
  assert.equal(le('A cat turns into a dog.'), null)
  assert.equal(le(par, { pedido: false }), null)
  assert.equal(le('Two kittens are waiting for a dog.'), null)
  assert.equal(le(par, { protegido: true }, 'public'), null)
  assert.ok(le(par, { casa: false }, 'public'))
  assert.equal(le(par, {}, 'off'), null)
  for (const p of ['A dog and a puppy.', 'A cat eats dog food.', 'A man and a dog.', 'A bird lands.', 'A dog and a cat watch a woman.', 'A cat sits without a dog.']) assert.equal(le(p), null, p)
  assert.equal(le('A cat waits.', { elenco: [{ nome: 'dog', nucleo: 'dog' }] }), null)
  assert.equal(le('Two cats pull a dog.').especies.join(','), 'cat,cat,dog')
  assert.equal(le('A dog, a cat and a rabbit.'), null)
  const C = load('lib/cinematic/criticoStill.ts')
  const visto = C.lerObservacaoDoCritico(JSON.stringify({ medium: '3d_animation', seen: 'two cats', figures: [{ kind: 'cat' }, { kind: 'cat' }], subject_kind_ok: true }), { estilo: 'desenho' })
  assert.deepEqual([visto.veredito, visto.nota], ['PASS', 90])
  const direcao = 'A white cat on the right nudges a brown dog on the left.'
  const pedido = Z.pintar2912(le(direcao), direcao)
  assert.ok(pedido.endsWith(direcao) && !pedido.includes('ginger') && !pedido.includes('left — one cat'))
  const descricao = ficha.canonicaDeterministica('the dog', 'animal', 'dog', 'a little dog', new Set())
  assert.match(descricao, /bright green dog/)
  const natural = Z.pintar2912(le(par), 'A green door. A blue cat and a dog. ' + descricao)
  assert.ok(natural.includes('green door') && natural.includes('blue cat') && !natural.includes('bright green dog'))
  assert.equal(Z.semRepetir2912(le(par), 'Main subject clearly visible in frame: a cat offering bread to a dog. A dog drives.'), 'A dog drives.')
}
// Reprodução controlada da saída da camada de ficha. A frase não foi escrita pelo autor.
// Exercita a correção antiga com o juiz acusando a ficha, depois põe essa saída
// nas duas versões da rota no mesmo ponto, antes da geração de imagens.
async function cenaTres() {
  const F = load('lib/cinematic/fichaAntesDoRender1311.ts')
  const ordem = 'The only person in this shot is the same main character (a kitten); any other person described below is replaced by this same character. '
  const sujeito = 'a cat offering a piece of bread to a dog'
  const marca = 'Main subject clearly visible in frame: ' + sujeito + '.'
  const fim = 'The dog drives a car full of food around the corner.'
  const veredito = { status: 'JUDGED', cenas: 3, falhas: ['a_ficha'], planos: [{ plano: 3, a: 'contradiz' }], defeitos: ['plano 3 · ficha contradiz "x"'], reprovado: true }
  const t = F.refazerPlanoDaFicha({ prompts: [cesta[3], 'The sun rises.', ordem + fim], veredito, pessoaDaIdeia: null, sujeitoDoPedido: { sujeito, tipo: 'criatura' } })
  assert.equal(t.prompts[2], marca + ' ' + fim)
  const simula = f => {
    const codigo = f[ROTA] ?? fonte(ROTA), alvo = '    const juizDoPedido2712 = '
    assert.equal(codigo.split(alvo).length, 2)
    return { ...f, [ROTA]: codigo.replace(alvo, '    classicScenePrompts[2] = ' + JSON.stringify(t.prompts[2].replace(fim, '')) + ' + classicScenePrompts[2]\n' + alvo) }
  }
  const anterior = await filme(cesta, { f: simula(antes) }), agora = await filme(cesta, { f: simula({}) })
  const fotos = r => r.imagens.filter(i => i.prompt.includes(fim.slice(0, -1))).map(i => i.prompt)
  grava('z-cena-3.json', { antes: fotos(anterior), depois: fotos(agora) })
  assert.ok(fotos(anterior).some(x => x.includes(marca)))
  assert.ok(fotos(agora).length > 0 && fotos(agora).every(x => !x.includes(sujeito)))
  assert.ok(!agora.motor.prompt.split('shot 3').at(-1).includes(sujeito))
  const neutro = 'A door opens on a quiet street.'
  const semNomes = await filme(cesta, { f: simula({}), demais: [['The sun rises.', finais.fr[0]], [neutro, finais.fr[1]]] })
  const noFim = semNomes.imagens.filter(i => i.prompt.includes(neutro.slice(0,-1)))
  assert.ok(noFim.length && noFim.every(x => x.prompt.includes('The cat and the dog are in this shot.') && !x.prompt.includes(sujeito)), JSON.stringify(noFim))
}
function limites() {
  // Compare a seleção integral, inclusive espera, chamadas, sementes e evento, com o pai da peça.
  const git = p => execFileSync('git', ['show', '1e80432c6:' + p], { encoding: 'utf8', maxBuffer: 4e6 }).replaceAll('\r','')
  const trecho = (s, de, ate) => {
    const i = s.indexOf(de), j = s.indexOf(ate,i)
    assert.ok(i >= 0 && j > i)
    return s.slice(i,j)
  }
  for (const [de,ate] of [['const quais2812 =', 'const combinam2612'],['const duasFotosDaCena2812 =','const soAAbertura2812']]) {
    const antigo = trecho(git(ROTA), de, ate)
    assert.equal(antigo.split('casa: casa2612, comoCliente:').length, de === 'const quais2812 =' ? 2 : 1)
    const original = antigo.replace('casa: casa2612, comoCliente:', 'casa: !!contaDaCasaNoEnsaio2412 || casa2612, comoCliente:')
    assert.equal(trecho(fonte(ROTA), de, ate), original)
    assert.notEqual(trecho(fonte(ROTA).replace(de, de+' /*extra*/'), de, ate), original)
  }
  const duas = 'lib/cinematic/duasFotos2812.ts'
  assert.equal(fonte(duas), git(duas))
  assert.doesNotMatch(fonte(ROTA) + fonte(LIB), /terceiraFoto2912|comparar2912|Count visible characters/)
}
async function variacoes() {
  for (const op of [{}, { inversa:true }, { respostas:'falha' }, { respostas:'empate' }]) {
    const a = await filme(cesta, { ...op, corpo:ensaio, f:antes })
    const b = await filme(cesta, { ...op, corpo:ensaio })
    assert.deepEqual(b.pedidos, a.pedidos)
    assert.equal(b.imagens.length, 2)
    assert.equal(b.evento.como, a.evento.como)
    assert.equal(b.evento.escolhida, a.evento.escolhida)
    assert.equal(b.evento.escolhida, op.inversa || op.respostas ? 1 : 2)
    assert.equal(b.banco.detalhe[0].url, a.banco.detalhe[0].url)
    assert.equal(b.banco.detalhe[0].url, b.evento.escolhida === 2 ? b.evento.segunda : b.evento.primeira)
  }
  const cliente = { email: 'externo@example.org', perfil: { plan: 'creator', has_paid: true, trial_status: null, video_credits: 150 }, corpo: { duas_fotos_2812: true } }
  const atual = await filme(cesta, cliente), publicado = await filme(cesta, { ...cliente, f: noAr })
  assert.deepEqual(imagens(atual), imagens(await filme(cesta, { ...cliente, f: antes })))
  assert.deepEqual(imagens(atual), imagens(publicado))
  conferirFotos(publicado.enviadas, atual.enviadas)
  confere(await filme(cesta, { ...cliente, f: { [LIB]: fonte(LIB).replace("DOIS_BICHOS_2912: Modo = 'casa'", "DOIS_BICHOS_2912: Modo = 'public'") } }), ['cat', 'dog'])
}
async function contraprovas() {
  const mutantes = [
    [LIB, 'Keep background colors off', 'Use background colors on'],
    [ROTA, 'if (cena === 0 && typeof aberturaBichos', 'if (false && typeof aberturaBichos'],
    [ROTA, 'const quais2812 = kling4TrialCandidate', 'const quais2812 = false && kling4TrialCandidate'],
    [ROTA, 'return e.escolhida === 2 ? segunda : primeira', 'return primeira'],
  ]
  for (const [p, de, para] of mutantes) {
    const t = fonte(p)
    assert.equal(t.split(de).length, 2, de)
    const r = await filme(cesta, { corpo:ensaio, f: { [p]: t.replace(de, para) } })
    assert.throws(() => confere(r, ['cat', 'dog']), assert.AssertionError, de)
    console.log('contraprova reprovada', de)
  }
}
if (!process.env.PARTE_Z) {
  for (const parte of ['regras,limites,cenaTres,preparar', 'variacoes', 'contraprovas', 'matriz']) {
    execFileSync(process.execPath, [fileURLToPath(import.meta.url)], { stdio: 'inherit', env: { ...process.env, PARTE_Z: parte } })
  }
  process.exit(0)
}
for (const teste of [regras, limites, cenaTres, preparar, variacoes, contraprovas, matriz]) {
  if (process.env.PARTE_Z.split(',').includes(teste.name)) { await teste(); console.log('OK', teste.name) }
}
