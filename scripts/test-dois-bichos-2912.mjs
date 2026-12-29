// Sem rede nem dados reais. node scripts/test-dois-bichos-2912.mjs
// BASE_Z=1 usa a rota do SHA da missão, GRAVAR_Z=1 guarda os pedidos locais.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'
import { pedirFilme } from './test-support/rota-do-filme-2412.mjs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const CASA = createOfflineLoader()('lib/internalAccounts.ts').INTERNAL_EXACT_EMAILS[0], ROTA = 'app/api/generate-video-cinematic/route.ts', LIB = 'lib/cinematic/doisBichos2912.ts'
const fonte = p => fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n')
const nome = s => 'the ' + s
const cesta = ['fr', 'cat dog', 'Un chaton offre son dernier pain à un chien devant une porte verte.', 'A kitten offers its last loaf to a hungry dog beside a green door.']
async function filme([language, dupla, fala, plano], { email = CASA, corpo = {}, f = {}, perfil = {}, respostas, terceira = 'ok', inversa = false, demais } = {}) {
  const seres = dupla.split(' '), elenco = seres.map(s => ({ name: nome(s), role: nome(s), kind: s === 'robot' ? 'creature' : s === 'man' ? 'human' : 'animal', species: s === 'man' ? null : s, age_text: null }))
  const depois = seres[1] ?? seres[0]
  const partes = [[plano, fala], ...(demais ?? [['The sun rises over an empty street.', finais[language][0]], ['The ' + depois + ' drives a car full of food around the corner.', finais[language][1]]])]
  if (!demais && partes.map(p => p[1]).join(' ').split(/\s+/).length < 30) partes[1][1] += ' ' + ({ fr: 'La lumière traverse les fenêtres.', en: 'Light pours through the windows.', es: 'La luz atraviesa las ventanas.', pt: 'A luz atravessa as janelas.', de: 'Licht fällt durch die Fenster.' })[language]
  const script = partes.map(([p, x], i) => ['HOOK', 'MICRO REWARD 1', 'PAYOFF'][i] + ': [Pexels: ' + p + '] ' + x).join('\n\n')
  const imagens = [], pedidos = [], J = x => new Response(JSON.stringify(x), { status: 200 })
  const porId = new Map()
  const redeAntes = async (url, init) => {
    const x = url.split('?')[0].match(/^https:\/\/queue\.fal\.run\/(fal-ai\/flux\/dev|bytedance\/seedream\/v5\/pro\/text-to-image|fal-ai\/nano-banana-pro\/edit)(?:\/requests\/([^/]+)(\/status)?)?$/)
    if (!x) return null
    if (!x[2]) {
      const { prompt, seed, image_urls } = init.corpo
      const edit = !!image_urls, pro = x[1].includes('seedream'), abertura = prompt.includes('Opening shot:') || prompt.includes(plano)
      const id = pro ? 'terceira' : edit ? 'edit' + imagens.length : abertura ? (imagens.some(i => i.id === 'segunda') ? 'primeira' : 'segunda') : 'foto' + imagens.length
      const info = { id, modelo: x[1], prompt, seed, image_urls, abertura }
      imagens.push(info); porId.set(id, info)
      return J({ request_id: id })
    }
    const info = porId.get(x[2])
    if (info.id === 'terceira' && terceira === 'lenta') return new Promise(() => { })
    if (x[3]) return J({ status: 'COMPLETED' })
    return J({ images: [{ url: 'https://fal.media/' + info.id + '.png' }], has_nsfw_concepts: [info.id === 'terceira' && terceira === 'bloqueada'] })
  }
  const r = await pedirFilme({
    email, perfil, redeAntes, idea: fala, script, source: (p, t) => f[p] ?? t, folha: { medium: '3d_animation', characters: 1, traits: [] }, corpo: { language, duration: 15, voice_mode: 'narrator', dialogue_or_ask: undefined, dialogue_idea: undefined, script_mode: 'verbatim', look: 'animated3d', look_source: 'create_film', juiz_do_pedido_2712: false, ...corpo },
    iaAntes: (t, c) => {
      if (t.includes('Count visible characters in each picture')) {
        const imgs = c.messages.at(-1).content.filter(x => x.image_url).map(x => x.image_url.url.split('/').pop().split('.')[0])
        pedidos.push({ imgs, t })
        if (respostas === 'falha') return '{}'
        const certas = seres, erradas = [seres[0], seres[0]]
        const porFoto = respostas ?? (inversa ? { primeira: certas, segunda: erradas } : { primeira: erradas, segunda: certas })
        const [one, two] = imgs.map(x => porFoto[x])
        return JSON.stringify({ one, two, better: imgs[0] === (inversa ? 'segunda' : 'primeira') ? '1' : '2' })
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
  // Não manter vivo o contexto inteiro da rota entre casos.
  return JSON.parse(JSON.stringify({ imagens, pedidos, evento, motor, banco: r.json.banco_prova, critico: r.evento('cinematic_still_critic'), body: r.body }))
}
const off = { [LIB]: fonte(LIB).replace("DOIS_BICHOS_2912: Modo = 'casa'", "DOIS_BICHOS_2912: Modo = 'off'") }
const ambos = { primeira: ['cat', 'cat'], segunda: ['dog'], terceira: ['cat', 'dog'] }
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
  const ab = r.imagens.filter(i => i.abertura)
  assert.equal(ab.length, 2, JSON.stringify(ab.map(i => [i.id, i.prompt.slice(0, 180)])))
  assert.equal(ab[0].prompt, ab[1].prompt)
  assert.equal(ab.find(x => x.id === 'segunda').seed, (ab.find(x => x.id === 'primeira').seed + 7919 * 701) % 2147483647)
  assert.notEqual(ab[0].seed, ab[1].seed)
  assert.ok(ab[0].prompt.includes('left — one ' + especies[0]) && ab[0].prompt.includes('right — one ' + especies[1]))
  assert.ok(ab[0].prompt.includes('Keep background colors off'))
  assert.equal(r.pedidos.length, 2)
  assert.deepEqual([...r.pedidos[0].imgs], [...r.pedidos[1].imgs].reverse())
  assert.equal(r.evento?.escolhida, esperada === 'segunda' ? 2 : 1)
  if (!r.banco) {
    assert.equal(r.motor?.image_url, 'https://fal.media/' + esperada + '.png')
    assert.ok(r.critico.some(e => e.url_final === r.motor.image_url))
  }
}
async function matriz() {
  // Uma VM por filme. O processo pai espera cada lote terminar antes de abrir o seguinte.
  if (!process.env.LOTE_Z) {
    for (const lote of ['0', '1', '2']) {
      execFileSync(process.execPath, [fileURLToPath(import.meta.url)], { stdio: 'inherit', env: { ...process.env, PARTE_Z: 'matriz', LOTE_Z: lote } })
      if (process.env.GRAVAR_Z) prova.push(...JSON.parse(fs.readFileSync(raiz + 'z-matriz-' + lote + '.json', 'utf8')))
    }
    if (process.env.GRAVAR_Z) { assert.equal(prova.length, 30); grava('z-antes-depois.json', prova) }
    return
  }
  for (const [n, [dupla, plano, ...falas]] of casos.entries()) for (const [i, language] of idiomas.entries()) {
    if (Math.floor(n / 2) !== Number(process.env.LOTE_Z)) continue
    const caso = [language, dupla, falas[i], plano], corpo = i === 0 ? {} : ensaio
    const a = await filme(caso, { corpo, f: antes }), b = await filme(caso, { corpo })
    if (n < 3) {
      confere(b, dupla.split(' '))
      assert.ok(b.imagens.find(i => i.abertura).prompt.includes(plano.slice(0, -1)))
      if (i === 0) assert.equal(a.imagens.filter(i => i.abertura && i.modelo.includes('flux')).length, 1)
    } else {
      assert.deepEqual(imagens(b), imagens(a))
      assert.equal(b.pedidos.length, 0)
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
  assert.equal(Z.PRAZO_2912, 6000)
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
  assert.equal(le('A dog, a cat and a rabbit.').especies.join(','), 'dog,cat,rabbit')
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
  assert.equal(Z.erros2912(['cat', 'dog'], ['dog', 'cat']), 0)
  assert.ok(Z.erros2912(['cat', 'dog'], ['cat', 'dog', 'cat']) > 0)
  assert.equal(Z.erros2912(['cat', 'dog'], ['unknown']), null)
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
}
async function limites() {
  // O preço medido dos leitores pode ultrapassar a reserva. O terceiro POST fica vedado.
  for (const [usd, inicio] of [[0.04, Date.now()], [0.001, Date.now() - 6000]]) {
    let chamadas = 0
    const L = createOfflineLoader({
      globals: { AbortController, setTimeout, clearTimeout, fetch: async () => new Response(null, { status: 200 }) },
      mocks: {
        '@/lib/cinematic/olhoDaFal2712': {
          ...load('lib/cinematic/olhoDaFal2712.ts'),
          olharPelaFal2712: async () => ({ usd, conteudo: JSON.stringify({ one: ['cat', 'cat'], two: ['cat', 'cat'], better: 'same' }) })
        }
      }
    })
    const r = await L(LIB).comparar2912(le(par), { tipo: 'ideia', pedido: 'test', fala: '', mostra: par }, ['a', 'b'], inicio, async () => { chamadas++; return 'c' })
    assert.equal(chamadas, 0)
    assert.equal(r.e.tentou, false)
    if (usd === 0.04) assert.equal(r.e.usd, 0.08)
  }
}
async function variacoes() {
  const terceira = await filme(cesta, { respostas: ambos })
  assert.equal(terceira.motor?.image_url, 'https://fal.media/terceira.png', JSON.stringify(terceira.evento))
  assert.equal(terceira.evento.escolhida, 3)
  assert.equal(terceira.imagens.filter(x => x.id === 'terceira').length, 1)
  assert.ok(terceira.evento.usd + 0.015 <= 0.15)
  assert.equal(terceira.pedidos.length, 4)
  for (const [como, op] of [['errada', { respostas: { ...ambos, terceira: ['dog', 'dog'] } }], ['bloqueada', { respostas: ambos, terceira: 'bloqueada' }], ['lenta', { respostas: ambos, terceira: 'lenta' }]]) {
    const b = await filme(cesta, op)
    assert.equal(b.motor?.image_url, 'https://fal.media/segunda.png', como)
    assert.ok(b.evento.tentou && b.evento.ms <= 6000)
    console.log(como, b.evento.ms)
  }
  const indisponivel = await filme(cesta, { respostas: 'falha' })
  assert.equal(indisponivel.evento.tentou, false)
  assert.equal(indisponivel.motor.image_url, 'https://fal.media/primeira.png')
  confere(await filme(cesta, { inversa: true }), ['cat', 'dog'], 'primeira')
  const cliente = { email: 'externo@example.org', perfil: { plan: 'creator', has_paid: true, trial_status: null, video_credits: 150 }, corpo: { duas_fotos_2812: true } }
  assert.deepEqual(imagens(await filme(cesta, cliente)), imagens(await filme(cesta, { ...cliente, f: antes })))
  confere(await filme(cesta, { ...cliente, f: { [LIB]: fonte(LIB).replace("DOIS_BICHOS_2912: Modo = 'casa'", "DOIS_BICHOS_2912: Modo = 'public'") } }), ['cat', 'dog'])
}
async function contraprovas() {
  const mutantes = [
    [LIB, 'soma(1) < soma(0)', 'false'],
    [LIB, 'Keep background colors off', 'Use background colors on'],
    [ROTA, 'if (typeof aberturaBichos', 'if (false && typeof aberturaBichos'],
    [ROTA, "const quais2812 = aberturaBichos ?", 'const quais2812 = false ?'],
  ]
  for (const [p, de, para] of mutantes) {
    const t = fonte(p)
    assert.equal(t.split(de).length, 2, de)
    const r = await filme(cesta, { f: { [p]: t.replace(de, para) } })
    assert.throws(() => confere(r, ['cat', 'dog']), assert.AssertionError, de)
    console.log('contraprova reprovada', de)
  }
}
for (const teste of [regras, limites, cenaTres, preparar, variacoes, contraprovas, matriz]) {
  if (!process.env.PARTE_Z || process.env.PARTE_Z.split(',').includes(teste.name)) { await teste(); console.log('OK', teste.name) }
}
