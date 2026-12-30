import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const leitor = 'lib/cinematic/quemAparece2812.ts'
const load = createOfflineLoader()
const { vetoDaFicha2812, foraDosCurtos2912 } = load('lib/cinematic/fichaSoOndeCita3011.ts')
const { imagensAvulsas2912, planoDaImagem2912, unicoQueFicou2912 } = load('lib/cinematic/quemNoPlanoCurto2912.ts')
const porta = ligada => createOfflineLoader({ source: (rel, t) => rel === leitor ?
  t.replace(/CLIENTE_OMNI_ELENCO_2912: boolean = (?:true|false)/, 'CLIENTE_OMNI_ELENCO_2912: boolean = ' + ligada) : t })(leitor)
const { valeNoOmni2912 } = porta(true)
const { referenciaUnicaDoFilme } = load('lib/cinematic/referenciaUnica2411.ts')
const pessoa = (nome, nucleo, genero, cor, protagonista) => ({ nome, nucleo, genero, tipo: 'humano', origem: 'autor', protagonista, canonica: nome + ', a ' + genero + ' with a ' + cor })
const lio = pessoa('Lio Neri', 'florist', 'man', 'violet vest', true)
const eva = pessoa('Eva Alda', 'botanist', 'woman', 'silver scarf', false)
const elenco = [lio, eva], fotos = elenco.map(p => ({ descricao: p.nome, url: 'https://example.invalid/' + p.nucleo + '.png' }))

// Relógio e HTTP simulados. O corpo da primeira resposta pode ficar preso mesmo após abort.
for (const erro of ['prazo', 'erro', 'http', 'invalido']) for (const modo of ['vale', 'observa']) for (const recupera of [true, false]) {
  const tetos = [], sinais = []
  const { lerQuemAparece2812, eventoQuemAparece2812 } = createOfflineLoader({ env: {}, globals: {
    AbortController, clearTimeout, setTimeout: (fn, ms) => { tetos.push(ms); return setTimeout(fn, 5) },
  } })(leitor)
  const planos = Array(10).fill('Lio Neri picks a flower.')
  const fetchImpl = async (_url, op) => {
    sinais.push(op.signal)
    const falha = !recupera || sinais.length === 1
    if (falha && erro === 'prazo') return { ok: true, json: () => new Promise(() => {}) }
    if (falha && erro === 'erro') throw Error('offline')
    if (falha && erro === 'http') return { ok: false }
    const cenas = planos.map((_, i) => ({ cena: i + 1, camera: 'a florist', nomes: [lio.nome] }))
    return { ok: true, json: async () => ({ usage: { prompt_tokens: 100, completion_tokens: 50 }, choices: [{ message: { content: falha ? '{}' : JSON.stringify({ cenas }) } }] }) }
  }
  const r = await lerQuemAparece2812({ modo, planos, falas: planos, elenco, roteiro: '' }, { apiKey: 'offline', fetchImpl })
  const evento = eventoQuemAparece2812(r, [])
  assert.equal(evento.status, recupera && modo === 'vale' ? 'ok' : erro)
  assert.equal(evento.tentativas, modo === 'vale' ? 2 : 1)
  assert.deepEqual(tetos, Array(evento.tentativas).fill(4600))
  assert.equal(new Set(sinais).size, evento.tentativas)
  if (erro === 'prazo') assert.ok(sinais[0].aborted)
  if (erro === 'invalido') assert.equal(evento.usd, evento.tentativas * 45 / 1e6)
  assert.doesNotMatch(JSON.stringify(evento), /Lio|Eva|florist|vest/)
  const semChave = await lerQuemAparece2812({ modo, planos, falas: planos, elenco, roteiro: '' }, { apiKey: '', fetchImpl })
  assert.equal(semChave.tentativas, 0)
}

const base = { modo: 'observa', segundos: 30, blocos: true, estilizado: true, fotos, elenco }
assert.equal(load(leitor).CLIENTE_OMNI_ELENCO_2912,false)
assert.equal(load(leitor).modoQuemAparece2812(true,false),'vale')
assert.equal(load(leitor).modoQuemAparece2812(false,false),'observa')
assert.equal(load(leitor).valeNoOmni2912(base),false)
assert.equal(porta(false).valeNoOmni2912(base), false)
assert.equal(valeNoOmni2912(base), true)
for (const troca of [{ modo: 'off' }, { blocos: false }, { segundos: 15 }, { elenco: [{ ...eva, tipo: 'animal' }] }]) {
  assert.equal(valeNoOmni2912({ ...base, ...troca }), false, JSON.stringify(troca))
}
for (const troca of [{ estilizado: false }, { fotos: [] }, { fotos: fotos.slice(1) }, { elenco: [lio] }]) {
  assert.equal(valeNoOmni2912({ ...base, ...troca }), true, JSON.stringify(troca))
}

const escrita = 'Eva places three red roses near the window'
const partes = [escrita, escrita.split(' ').slice(1).join(' '), escrita, escrita].map((pexelsQuery, i) => ({ pexelsQuery, voiceover: 'Line ' + i }))
const avulsas = imagensAvulsas2912(partes, ['Line 0', 'Line 1', 'Line 2 Line 3'], x => x)
assert.equal(avulsas.size, 1)
assert.equal(avulsas.get(0), escrita)
assert.equal(imagensAvulsas2912(partes, ['Other.'], x => x).size, 0)
const antes = 'A road is empty.'
assert.equal(planoDaImagem2912('Wide. ' + antes + ' Light: day.', antes, escrita, assert.fail), 'Wide. ' + escrita + '. Light: day.')
assert.equal(planoDaImagem2912('Different.', antes, escrita, x => x), escrita + '.')

const extra = 'Lio sings while ' + escrita + '.'
assert.equal(planoDaImagem2912(extra, extra, escrita, assert.fail), escrita + '.')
const restante = [eva], sai = new Set([lio.nome])
assert.equal(unicoQueFicou2912(elenco, restante, sai), true)
for (const [todos, sobrou, fora] of [[elenco, elenco, sai], [elenco, [], sai], [elenco, restante, new Set()], [restante, restante, sai], [elenco, [{ ...eva, tipo: 'animal' }], sai]]) {
  assert.equal(unicoQueFicou2912(todos, sobrou, fora), false)
}
const retrato = { characters: restante, characterReferences: [{ nome: eva.nome, url: fotos[1].url }], approvedStills: [] }
assert.equal(referenciaUnicaDoFilme(retrato), null)
assert.equal(referenciaUnicaDoFilme({ ...retrato, characters: [{ ...eva, protagonista: true }] }).imageUrl, fotos[1].url)
const { fotosDoBloco2812 } = load('lib/cinematic/omniMultiBloco0612.ts')
const fixo = { ...fotos[0], identityOnly: true }
assert.equal(fotosDoBloco2812([fixo], [{ texto: 'Trees', cena: 'Trees', semFoto2812: [lio.nome] }], true).length, 1)

// A pessoa avaliada é Lio. Na primeira imagem o leitor pode ter visto só a colega.
// A última imagem alterna entre Lio presente e Lio nunca reconhecido no filme.
const tabela = {}
function provar(grupo, imagem, fica, { leuEva = false, fala = 'Lio Neri left early.', visto = true, leuLio = false } = {}) {
  const imagens = [imagem, 'Eva Alda opens the greenhouse window.', visto ? 'Lio Neri plants a rose.' : 'A stone bridge at night.']
  const textos = imagens.map((im, i) => ({ imagem: im, marcador: im, fala: i ? im : fala }))
  const planos = imagens.map(im => im + ' Identity: ' + lio.canonica + '.')
  const l = { modo: 'vale', status: 'ok', elenco: elenco.map(({ nome, nucleo }, k) => ({ nome, papel: nucleo, indice: k + 1 })),
    cenas: [[...(leuEva ? [eva.nome] : []), ...(leuLio ? [lio.nome] : [])], [eva.nome], visto ? [lio.nome] : []].map((nomes, i) => ({ nomes, cena: i + 1, camera: 'people' })) }
  const curtos = textos.map((t, i) => ({ ...t, cena: i, parte: i, plano: planos[i] }))
  const fora = !!foraDosCurtos2912(l, curtos, elenco)[0]?.fora.includes(lio.nome)
  // O plano curto segue a lista. O veto antigo da cena continua com a cobertura da main.
  assert.equal(fora, !leuLio, imagem)
  const veto = vetoDaFicha2812(l, planos, textos, elenco, null).vetos.some(v => v.plano === 1 && v.nomes.includes(lio.nome))
  const linha = tabela[grupo] ??= { presentes: 0, cortesIndevidos: 0, ausentes: 0, retirados: 0 }
  if (fica) {
    linha.presentes++
    if (veto) linha.cortesIndevidos++
    assert.ok(!veto, JSON.stringify({ grupo, imagem, visto, fora, veto }))
  } else {
    linha.ausentes++
    if (fora && veto) linha.retirados++
    assert.ok(fora && veto, JSON.stringify({ grupo, imagem, visto, fora, veto }))
  }
}
for (const visto of [false, true]) {
  for (const im of ['Lio Neri arranges tulips.', 'Neri lights a candle.', 'The florist closes a drawer.', 'A traveler in a violet vest waves.']) provar('Nome, papel e aparência', im, true, { visto })
  for (const im of ['Eva Alda hugs a man on the platform.', 'A man hugs Eva Alda in the rain.', 'Eva Alda stands beside a pale figure.', 'Eva Alda takes him by the arm.']) {
    provar('Duas pessoas', im, true, { leuEva: true, visto, fala: 'Spring returned.' })
  }
  provar('Duas pessoas', 'Eva Alda hugs a man on the platform.', true, { visto, fala: 'The shop was named after Lio Neri.' })
  for (const im of ['A woman hugs a man upon arrival.', 'Two people embrace under a tree.', 'Two men meet in the garden.', 'A pilot hugs a man by the hangar.']) {
    provar('Dupla sem nomes', im, true, { visto, fala: 'Spring returned.' })
  }
  for (const im of ['A nurse stands behind him.', 'A rider circles around him.', 'The detective pauses as he opens a letter.', 'He waves at a rider.', 'A guard stops him.', 'A rider and a pilot wait for him.', 'A rider stares at the sky. He steps out.', 'A man walks with his dog.']) provar('Pronome incerto', im, true, { visto })
  for (const im of ['A festival rider crosses a meadow with petals swirling around him.', 'A courier rides past as he rings a bell.', 'An officer opens his umbrella in the rain.']) provar('Pronome local', im, false, { visto })
  for (const im of ['A full-face helmet rests on a bench.', 'A hands-free radio lights up.', 'An eye-level view of the empty dock.', 'A face-down map drifts downstream.', 'A people mover glides along an empty track.']) provar('Compostos', im, false, { visto })
  for (const im of ['A face appears beside a full-face helmet.', 'Two hands fold a face-down map.', 'Two people leave a people mover.']) provar('Pessoa junto ao composto', im, true, { visto })
  provar('Leitura confirma', 'A pilot adjusts his radio.', true, { visto, leuLio: true })
  provar('Sem o personagem', 'Eva Alda closes the store.', false, { visto, leuEva: true })
}
console.table(tabela)

// Executa o mesmo trecho que a rota usa entre o corte do elenco e a escolha de referência.
const rota = 'app/api/generate-video-cinematic/route.ts', texto = readFileSync(rota, 'utf8')
const recorte = (de, ate) => {
  const inicio = texto.indexOf(de), fim = texto.indexOf(ate, inicio)
  assert.ok(inicio >= 0 && fim > inicio)
  return texto.slice(inicio, fim)
}
const foto = recorte('const elencoDaFolha1311 = elencoSemFichaCortada(', 'const desenhoFicha0312 = decidirDesenhoFicha0312')
const objeto = recorte('if (combinam2612 && objeto2512 && (elenco2612.length', 'const juizInteiro2612 =')
const trecho = createOfflineLoader({ globals: { unicoQueFicou2912, ...load('lib/cinematic/fichaAntesDoRender1311.ts') },
  source: () => 'export async function decidir(elencoDoAjuste, semFolha2912, duration, modo2812, objeto2512, customLead = null) {' +
    'const desenhoInfantil = { ativo: false }, fichaCortada1311 = { trechos: elencoDoAjuste.filter(p => semFolha2912.has(p.nome)).map(p => p.canonica) };' +
    'const elenco2612 = elencoSemFichaCortada(elencoDoAjuste, fichaCortada1311), combinam2612 = true, styleAnchor = {}, epocaVisual = null;' +
    'let folhaDoObjetoP2612 = null, folhaDoObjeto2612 = null, chamadas = 0;' +
    'const aplicarEpocaVisual = p => p, promptDaFolhaDoObjeto2612 = o => o.nome, fazerFolhaDoObjeto2612 = async () => { chamadas++; return { url: "https://example.invalid/vaso.png" } };' +
    objeto + foto + 'return { characters: elencoDaFolha1311, folha: folhaDoObjeto2612, chamadas } }' })(rota)
for (const [duration, customLead, quer] of [[15, null, true], [30, null, false], [15, {}, false]]) {
  const q = await trecho.decidir(elenco, sai, duration, 'vale', null, customLead)
  const ref = referenciaUnicaDoFilme({ ...retrato, characters: q.characters })
  assert.equal(ref?.imageUrl ?? null, quer ? fotos[1].url : null)
  assert.equal(eva.protagonista, false)
}
const vaso = { nome: 'vase', visual: 'a tall porcelain vase with a blue stripe', palavras: ['porcelain'], fora: [], um: true }
const sozinho = await trecho.decidir([], new Set(), 30, 'vale', vaso)
assert.equal(sozinho.chamadas, 1)
assert.equal((await trecho.decidir([], new Set(), 30, 'observa', vaso)).chamadas, 0)
assert.equal((await trecho.decidir([], new Set(), 30, 'vale', null)).chamadas, 0)
const { despacharOmniMultiBloco0612 } = load('lib/cinematic/omniMultiBlocoDespacho0612.ts')
const { ensaioDasFotos2612 } = load('lib/cinematic/fotosQueCombinam2612.ts')
const cenas = ['A vase stands on a windowsill.', 'A vase reflects the moonlight.', 'A wooden gate opens near the canal.', 'Sunshine fills the courtyard.']
  .map((prompt, i) => ({ prompt, voiceover: prompt, seconds: 8, stillUrl: 'https://example.invalid/scene' + i + '.png' }))
const ensaio = ensaioDasFotos2612({ pessoas: [], blocos: [{ prompt: 'Header.\nA vase stands on a bench.', planos: [{ cenaIndice: 0 }] }], objeto: vaso,
  textos: cenas.map(c => c.prompt), comPessoa: new Set(), fotosDasCenas: false, objetoSemElenco2912: true })
assert.equal(ensaio.blocos[0].imagens.join(), 'folha do objeto: vase')
for (const recusa of [false, true]) {
  const envios = []
  const resposta = await despacharOmniMultiBloco0612({ modo: 'public', casaExata: true, ehStandard: true, estrelaAtiva: false, segundosAlvo: 30, aspecto: '9:16', manualShots: true,
    cenas, narracaoCompleta: cenas.map(c => c.voiceover).join(' '), referencias: [], objetoDaHistoria: vaso, folhaDoObjeto: sozinho.folha.url, objetoSemElenco2912: true,
    submit: async (pedido, model) => {
      envios.push({ pedido, model })
      if (recusa && pedido.image_urls) throw Object.assign(Error('offline'), { http: 422 })
      return { requestId: String(envios.length), model, submittedAt: 'offline' }
    } })
  assert.ok(resposta?.ok)
  const ref = envios.find(e => e.pedido.image_urls)
  assert.match(ref.model, /reference-to-video/)
  assert.equal(ref.pedido.image_url, undefined)
  assert.equal(ref.pedido.image_urls.join(), sozinho.folha.url)
  assert.match(ref.pedido.prompt, /<IMAGE_REF_0>/)
  assert.ok(envios.some(e => !e.pedido.image_urls && !/KEY OBJECT/.test(e.pedido.prompt)))
  if (recusa) assert.ok(envios.some(e => /image-to-video/.test(e.model) && e.pedido.image_url && /KEY OBJECT/.test(e.pedido.prompt) && !/IMAGE_REF/.test(e.pedido.prompt)))
}
console.log('ok: coadjuvante, objeto sem elenco, ensaio, pedido e volta após recusa')
