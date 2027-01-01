// OBRA 34 — POST real, leitor de cenas e tela real em memória. Sem chaves, rede, serviços ou armazenamento reais.
import assert from 'node:assert/strict'
import { semPedidos0101 } from './test-support/modos-historia-0101.mjs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { mundoDaRota } from './test-support/rota-do-filme-2412.mjs'
import { amostra, ensaiar } from './test-support/ensaio-narracao-2912.mjs'
import { gerador, pessoa, ESCRITOR, ANALISE, FILMES } from './test-support/pessoa-na-tela-2712.mjs'

const trilha = [
  'At dawn a rider left the old station on a dirt bike.',
  'A baker by the gate saw his bright red coat.',
  'He took the trail behind the last row of houses.',
  'The sun was low and he rode into a wide dry valley.',
  'A storm swept across the hills and hid the road.',
  'By noon the phone in his bag had gone dead.',
  'Two men went out on foot to look for him.',
  'They saw marks in the sand below a lone tree.',
  'A dog barked from a shed at the next bend.',
  'The boy sat there with a flat tire.',
  'His red coat hung on the door to guide them home.',
].join(' ')
const moto = 'Create a vertical documentary. Have the narrator read this exact script: “' + trilha + '” Show a moving dirt bike rider, desert scenery, police investigating. Do not add facts.'
const cais = 'Mara ran to the end of the pier at dawn. A seal had a net on its tail. She cut it free and watched it dive under the cold blue sea.'
const curtas = [
  ['en', 'Narrator reads: «@» Music: piano.', cais],
  ['es', 'Guion exacto: @ Muestra la caja.', 'El sol ya se iba y la casa seguía vacía. Una niña vio una caja de luz en la sala. Al abrir la tapa vio la cara de su amigo de la infancia.'],
  ['pt', 'Narração: “@”\nEstilo: realista.', 'O sol caiu e o rio se calou. Lia viu uma luz no fim da rua e foi até lá. Era seu pai com a velha foto da mãe que os dois tanto amavam.'],
  ['fr', 'Voix off : « @ »', 'Au bout de la rue un chat noir suit mes pas. Je lui donne un peu de lait et il me mène chez lui. Dans le jardin trois petits chats ont faim.'],
  ['de', 'Sprechertext: „@“', 'Am See lag ein rotes Boot im Sand. Ein Kind lief ans Ufer und sah ein Licht auf dem See. Es war sein Vater mit der Lampe auf dem Weg nach Hause.'],
  ['it', 'Voce narrante: @' + '\nMusica: piano', 'Al calar del sole una luce si accese in fondo al mare. Il nonno prese la sua rete e andò a vedere. Nella rete trovò una stella di vetro blu.'],
  ['nl', 'Verteller zegt: ‘@’', 'Bij de brug lag een boot op zijn kant. Ik zag een vos met een wit oor in het gras. Hij keek op en liep naar het bos aan de rand van de stad.'],
  ['pl', 'Lektor czyta: „@”', 'Nad rzeką stał mały dom z oknem na las. W nocy Jan usłyszał szum za drzwiami. To był ten sam pies co rok temu i miał w pysku jego stary szal.'],
  ['ru', 'Голос за кадром: «@»', 'В тот день у реки я нашёл следы на льду. Мой пёс шёл за мной по тропе в лес. Вдруг из тени вышел лось и тихо ушёл к воде.'],
  ['tr', 'Seslendirme metni: @\nMüzik: yok', 'Gün doğdu ve sis yavaş yavaş yok oldu. Ali bir ses duydu ve suya doğru koştu. Küçük bir kuş eline kondu ve bir an sonra göğe doğru uçtu.'],
  ['id', 'Narasi: 「@」', 'Pagi itu aku tiba di tepi laut. Ada satu batu biru di atas pasir dan aku pun duduk di sana. Tak lama lagi ombak tiba dan batu itu pun hilang.'],
  ['hi', 'वॉइस ओवर: “@”', 'आज सुबह मैं नदी के पास गया। वहाँ एक छोटी सी नाव थी और उस पर एक लाल फूल था। मैंने उस फूल को उठाया और घर आकर माँ को दे दिया।'],
  ['ar', 'يقول الراوي: «@»', 'في صباح يوم هادئ رأى سامي طيرا على باب البيت. وضع له ماء في طبق صغير ثم جلس قربه حتى عاد الطير إلى عشه فوق شجرة في آخر الحي.'],
  ['en', "Say exactly '@'", "I don't know how the cat got in the van. We were on our way to the vet when she ran out of the bag and hid in the back seat."],
  ['en', 'Voice-over: @ Do not add music.', cais],
  ['en', 'Read this: 『@』', cais],
  ['en', 'VO: @ Style: ink.', cais],
].map(([language, molde, fala]) => ({ language, topic: molde.replace('@', fala), fala, alvo: 15 }))
const cenas = 'Scene 1: Pier\nNarration: Mara ran to the end of the pier at dawn.\nScene 2: Net\nVoiceover: "A seal had a net on its tail."\nScene 3: Water\nNarration: She cut it free and watched it dive under the cold blue sea.'
const sim = [
  { language: 'en', topic: moto, fala: trilha, alvo: 60 },
  { language: 'en', topic: 'Exact script: “' + trilha + '”', fala: trilha, alvo: 15, corte: true },
  { language: 'en', topic: cenas, fala: cais, alvo: 15 },
  ...curtas,
]
const nao = [
  ['en', 'A falling star over the sea'],
  ['en', 'Create a 60-second crime documentary. Show a bike at noon. Use a calm narrator and do not invent facts.'],
  ['en', 'Script: Ana: Why did you leave me alone at the station?\nLeo: The last train did not stop for me.'],
  ['en', 'Post caption: "The lake turns blue at the end of each long day."'],
  ['en', 'Voiceover: “This is my last day at sea.”'],
  ['en', 'Style example for narration: “The day began with a long walk to the old mill.”'],
  ['en', 'Song lyrics: "The wind loves the lake and my heart loves the rain."'],
  ['en', 'Write a script: show the last train crossing the bridge in the rain.'],
  ['es', 'Título: «Las cinco cosas que nadie te dice sobre vivir en el mar»'],
  ['pt', 'Texto na tela: “As coisas mais belas da vida não têm preço.”'],
  ['fr', 'Plan large du port au soleil, la caméra suit un oiseau.'],
  ['de', 'Anna: Heute fahre ich zum ersten Mal allein nach Berlin.\nJan: Viel Glück!'],
  ['it', 'Crea un video su una volpe nel bosco con una voce narrante calma.'],
  ['nl', 'Een lange weg langs een rivier vol kleine witte boten.'],
  ['pl', 'Opis posta: „Zobacz jak zmienił się nasz dom w ciągu tego roku.”'],
  ['ru', 'Текст на экране: «Солнце снова встает над нашим тихим городом у моря»'],
  ['tr', 'Kamera deniz kıyısında duran küçük bir çocuğu takip eder.'],
  ['id', 'Buat film tentang pasar malam. Gunakan narasi yang tenang dan musik lembut.'],
  ['hi', 'शीर्षक: “नदी के किनारे बसे इस छोटे से गाँव की कहानी”'],
  ['ar', 'ليلى: أريد أن أعود إلى البيت قبل غروب الشمس اليوم.\nعمر: سنعود معا.'],
].map(([language, topic]) => ({ topic, language, alvo: 15 }))

const local = createOfflineLoader({ evaluationTimeoutMs: 120000, mocks: { '@/lib/openai': { openai: {} }, 'server-only': {} } })
const casa = local('@/lib/internalAccounts').INTERNAL_EXACT_EMAILS[0]
const { narracaoPronta2812: extrair } = local('@/lib/narracaoPronta2812')
const { planoNarracao2812: planejar, lerNarracao2812: ler } = local('@/lib/create/planoNarracao2812')
const { parseUserScript, parseSpeed } = local('@/lib/scriptParser')
const { shortCaptionFromVoiceover } = local('@/lib/runway')
const { reguaDoServidorNaTela, falaNaReguaDaTela } = local('@/lib/contadorVoz')
const { selectedFilmLook } = local('@/lib/cinematic/filmLook2511Server')
const { textoDoLook } = local('@/lib/cinematic/textoDoLook2712')
const { deriveStyleAnchor } = local('@/lib/cinematic/sceneStyle')
const { resolveVerbatimSegments } = local('@/lib/cinematic/verbatimBeats')
const { cenasDoPlano } = local('@/lib/growth/planoDoFilme')
const { frasesDaFala2712: frases } = local('@/lib/cinematic/cortarPorFrases2712')
const { serveNoFilme15 } = local('@/lib/create/encurtarParaCaber')
const { narrationWordCount: contar } = local('@/lib/textLanguage')
const roteiroFalso = 'HOOK:\n[Pexels: clock] The tower clock in our town stopped last week.\nMICRO REWARD 1:\n[Pexels: boy] A boy brought a ladder to the tower door.\nMICRO REWARD 2:\n[Pexels: cat] Inside he found two cats asleep on the chains.\nPAYOFF:\n[Pexels: kittens] He woke them and the clock began ticking again.'
const rota = 'app/api/generate-script/route.ts'
// Inversa das três inserções, inclusive em checkout raso sem git. O escritor simulado é igual nos dois mundos.
function base(arquivo, codigo) {
  if (arquivo !== rota) return codigo
  const antes = codigo.replace(/^import .*planoNarracao2812.*\n/m, '')
    .replace(/^    \/\/ OBRA 34 .*?\n[^]*?(?=^    \/\/ Push #316)/m, '')
    .replace(/^    \/\/ OBRA 34 .*?\n[^]*?(?=^    \/\/ FALA-GRATIS-ANTES-2312)/m, '')
  assert.doesNotMatch(antes, /pronta2812|plano2812|planoNarracao2812|lerNarracao2812/)
  return antes
}
function mundo(source, email = casa) {
  const tabelas = { events: [], profiles: [] }, chamadas = []
  const { load, NextRequest } = mundoDaRota({
    usuario: { id: '11111111-1111-4111-8111-111111111111', email },
    tabelas, rpc: {}, source: semPedidos0101(source), rede: async () => null, ia: async corpo => { chamadas.push(corpo); return roteiroFalso },
  })
  const post = load('@/' + rota).POST
  return async ({ topic, language, alvo }, extra = {}) => {
    const ini = tabelas.events.length, n = chamadas.length
    const res = await post(new NextRequest('https://example.invalid/api/generate-script', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ topic, language, language_chosen: true, targetSeconds: alvo, engine: 'cinematic_ai', ...extra }),
    }))
    const texto = await res.text()
    const imagens = chamadas.slice(n).filter(c => c.response_format?.json_schema?.name === 'imagens2912')
    return { status: res.status, texto, json: JSON.parse(texto), eventos: tabelas.events.slice(ini), escritores: chamadas.length - n - imagens.length, imagens }
  }
}

function verificarCorte(antes, depois) {
  const partes = frases(antes), ficam = frases(depois)
  assert.ok(ficam.length > 0 && ficam.length < partes.length)
  assert.equal(ficam.at(-1), partes.at(-1))
  let inicio = 0
  for (const f of ficam) {
    const pos = partes.indexOf(f, inicio)
    assert.ok(pos >= inicio, 'frase inteira na ordem')
    inicio = pos + 1
  }
}
function ordem(texto, termos) {
  let pos = -1
  for (const t of termos) {
    const proxima = texto.indexOf(t, pos + 1)
    assert.ok(proxima > pos, 'pista ausente ou fora de ordem: ' + t)
    pos = proxima
  }
}
const pistas = ['moving dirt bike rider', 'desert scenery', 'police investigating']
assert.equal(sim.length, 20)
assert.equal(nao.length, 20)
assert.equal(new Set(sim.map(p => p.language)).size, 13)
assert.equal(new Set(nao.map(p => p.language)).size, 13)
const erros = []
for (const p of sim) {
  const r = extrair(p.topic), plano = r && planejar(r, p.alvo, 'cinematic_ai', p.language)
  if (r?.fala !== p.fala || !plano || (p.corte ? plano.resposta.script === p.fala : plano.resposta.script !== p.fala)) {
    erros.push([p.language, p.topic.slice(0, 18), !r ? 'sem fala' : r.fala !== p.fala ? r.fala : !plano ? 'sem plano' : plano.resposta.script])
  }
}
for (const p of nao) if (extrair(p.topic)) erros.push(['falso positivo', p.topic])
assert.deepEqual(erros, [])
assert.equal(extrair(cenas).como, 3)
assert.equal(extrair(cenas.replace(/: (Pier|Net|Water)/g, '')).fala, cais)
assert.equal(extrair(nao[2].topic.toLowerCase()), null)
assert.equal(contar(trilha), 113)
assert.equal(ler(moto, casa, 'off'), null)
assert.equal(ler(moto, 'cliente@example.invalid'), null)
assert.equal(ler(moto, 'cliente@example.invalid', 'public').fala, trilha)
// 41-B · p10/p17. A regra depende do tamanho do resto, inclusive com uma direção longa fora das aspas.
const gancho = "Your brain lies to you every single morning before you even open your eyes. Don't believe me? Try to remember the first dream you had last night. Most people remember nothing at all after five short minutes. That is because your brain deletes dreams to protect your real memories. Scientists in Geneva watched it happen live on a screen. The sleeping brain replays the day and then wipes the stage clean. So the next time you wake up with a strange feeling, write it down fast. In five minutes it will be gone forever."
assert.equal(contar(gancho), 94)
assert.equal(extrair('Narration: ' + gancho), null)
assert.equal(extrair('Narration: “' + gancho + '” ' + cais.repeat(8)).fala, gancho)
for (const inicio of ['Add', 'Use', 'Finish', '\nThe lesson:']) {
  const fala = 'This three ingredient bread changed my mornings forever and it takes ten minutes. ' + inicio + ' ' + cais
  assert.equal(extrair('Voiceover: ' + fala), null)
}
const comTempo = 'Narration:\n0:00 ' + cais + '\n0:15 ' + cais + '\n0:30 ' + cais
assert.equal(extrair(comTempo), null)
assert.equal(extrair('Narration: “0:00 ' + cais + '”'), null)
assert.equal(local('@/lib/narracaoPronta2812').semTempos2812(comTempo).replace(/\s+/g, ' '), 'Narration: ' + [cais, cais, cais].join(' '))
assert.equal(extrair('Narration: ' + cais + ' Show a boat.').fala, cais)
console.log('Extração OK, 20 com fala e 20 sem fala.')

const pedir = mundo(), antes = mundo(base)
for (const p of sim) {
  const { status, json, escritores, eventos, imagens } = await pedir(p, { language_chosen: false })
  assert.equal(status, 200, p.topic.slice(0, 40) + ' ' + JSON.stringify(json))
  assert.equal(escritores, 0, 'nenhum escritor ou classificador')
  const { script, targetSeconds, narracaoPronta: n } = json
  if (p.corte) {
    verificarCorte(p.fala, script)
    assert.equal(n.inteira, p.fala)
    assert.ok(serveNoFilme15(script, p.language))
  } else {
    assert.equal(script, p.fala)
    assert.equal(n.inteira, undefined)
  }
  assert.equal(targetSeconds, p.alvo === 60 ? 45 : 15)
  const lido = parseUserScript(n.plano)
  assert.equal(lido.narration.replace(/\s+/gu, ' '), script)
  const clipes = resolveVerbatimSegments(lido, targetSeconds === 15 ? 3 : Math.ceil(targetSeconds / 9))
  assert.equal(clipes.map(c => c.voiceover).join(' '), script)
  const cenas = cenasDoPlano(n.plano)
  assert.equal(cenas.map(c => c.texto).join(' '), script)
  if (p.topic === moto) ordem(cenas.map(c => c.visual).join(' '), pistas)
  if (p.topic === sim[2].topic) ordem(cenas.map(c => c.visual).join(' '), ['Pier', 'Net', 'Water'])
  const escritos = eventos.filter(e => e.name === 'script_written')
  assert.equal(escritos.length, 1)
  const meta = escritos[0].metadata
  const total = contar(p.fala, p.language), mantidas = contar(script, p.language)
  assert.deepEqual({ ...meta.narracao_pronta }, { como: extrair(p.topic).como, palavras_dela: total, palavras_no_roteiro: mantidas, mantidas_pct: Math.round(10000 * mantidas / total) / 100 })
  // o mesmo rastro de todo roteiro, e nenhum outro texto da pessoa
  assert.deepEqual(Object.keys(meta).filter(k => typeof meta[k] === 'string').sort(), ['engine', 'original_idea', 'script_head'].filter(k => typeof meta[k] === 'string'))
  assert.equal(imagens.length, targetSeconds === 15 ? 0 : 1)
  if (targetSeconds === 15) {
    assert.equal(meta.original_idea, p.topic.slice(0, 4000)); assert.equal(meta.script_head, script.slice(0, 200))
  } else {
    assert.equal(meta.original_idea, p.topic.slice(0, 4000)); assert.equal(meta.script_head, script.slice(0, 200))
    assert.equal(meta.imagens.aplicadas, 0, 'JSON inválido volta ao plano original')
    assert.ok(meta.imagens.ms >= 0 && meta.imagens.usd > 0)
  }
}
console.log('20 POSTs com fala, fidelidade, corte, pistas, duração e telemetria OK.')
for (const p of nao) {
  const a = await antes(p), b = await pedir(p)
  assert.equal(a.status, 200, p.topic)
  assert.ok(a.json.script && a.escritores > 0)
  assert.equal(b.status, a.status)
  assert.equal(b.texto, a.texto, p.topic)
  assert.equal(b.escritores, a.escritores)
}
const externo = mundo(undefined, 'externo@example.invalid')
assert.equal((await externo(sim[2])).texto, (await mundo(base, 'externo@example.invalid')(sim[2])).texto)
assert.equal((await pedir(sim[2], { como_cliente: true })).texto, (await antes(sim[2], { como_cliente: true })).texto)
const indivisivel = { ...sim[1], topic: 'Narration: "' + trilha.replaceAll('.', ',') + '"' }
const impossivel = await pedir(indivisivel)
assert.equal(impossivel.status, 200)
assert.equal(impossivel.texto, (await externo(indivisivel)).texto)
assert.equal(impossivel.json.narracaoPronta, undefined)
assert.ok(impossivel.escritores > 0)
console.log('20 respostas sem fala idênticas à base em bytes. Conta de fora, simulação de cliente e frase indivisível OK.')

const historia = 'On Sunday a young rider left the county jail on a dirt bike. His trip across the desert began before dawn. A deputy recognized the red helmet near the bridge. The rider turned east and took an old mining road. A dusty truck blocked his path at the next bend. He stopped and ran to a cabin on the hill. Police found him hiding inside with a bag of stolen smartphones. At trial the store clerk identified the serial numbers on the phones. The rider denied knowing where the phones came from. The jury found him guilty. The judge sentenced him on Tuesday to eight years in prison.'
const fala43 = historia + ' His sentence began that same night.'
const fala90 = historia.replace('At trial', 'A few hours later the sheriff made a public statement. At the store a night guard had found a broken window. He called the police and gave a description of the man. Then he looked for a list of everything that was gone. The shop owner kept a copy in a safe upstairs. That list helped the police track down all the missing phones. In the following weeks they asked everyone who lived near the cabin to come forward. A farmer saw the rider drop a key beside the gate. The key opened a garage where they found the empty boxes. In court the farmer explained why he remembered that day so well. It was the day his youngest daughter got married. The police showed the key to the court too. At trial')
const nove = 'One rider crossed the dry lake just before dawn.'
const direcao = 'Show a moving dirt bike rider, desert scenery, and police investigating, Desert scenery. Include readable white captions and subtle suspenseful sound effects. Label the visuals as AI-generated reenactments. Do not show the prison, a courtroom. Do not invent dialogue or additional facts.'
const animado = 'Use mature cinematic 3D animation with muted desert colors.'
const pedido = (fala, alvo, estilo = animado) => ({ fala, alvo, language: 'en',
  topic: 'Create a ' + alvo + '-second vertical 9:16 crime documentary. Use a deep, calm American narrator to read this exact script: “' + fala + '” ' + direcao + ' ' + estilo })
const contextoVisual = 'Use sober framing throughout the documentary. Keep the desert horizon level and the sunlight consistent between scenes. Keep the jacket, helmet and motorcycle identical in every shot. Use the same dry creek bed and distant hills for continuity. Do not show anyone speaking to the camera.'
const caso = pedido(historia, 60, contextoVisual + ' ' + animado)
const normal = pedido(historia.split(' The rider denied')[0], 35)
const maior = pedido(fala43, 30, 'Use photorealistic live-action footage.')
const gratis = { ...pedido(historia, 15, 'Use hand-drawn anime style.'), corte: true }
const longo = pedido(fala90, 60)
const curto = pedido(nove, 60)
const botoes = [15, 30, 35, 45, 60]
const segundos = script => falaNaReguaDaTela(script, reguaDoServidorNaTela({ script, engine: 'seedance', language: 'en', seconds: 45 }))
const planeja = (p, fn = planejar, opcoes = botoes) => fn(extrair(p.topic), p.alvo, 'seedance', 'en', opcoes)?.resposta
const visuais = plano => [...cenasDoPlano(plano)].map(c => c.visual)
const soImagens = plano => {
  const lista = visuais(plano)
  assert.deepEqual(lista.slice(0, 3), ['a moving dirt bike rider', 'desert scenery', 'police investigating'])
  assert.equal(lista.filter(v => /^desert scenery$/i.test(v)).length, 1)
  assert.doesNotMatch(lista.join('|'), /caption|sound|effect|label|reenactment|white|courtroom|^the prison|\|the prison|music|logo|watermark|voice|title|camera|duration|platform|style|format|text|instagram/i)
}
const velocidade = plano => {
  const ritmo = parseSpeed(plano)
  assert.ok(ritmo >= 0.88 && ritmo <= 0.99)
  assert.equal(ritmo, 0.89)
  assert.ok(108 / 2.85 / ritmo >= 45 * 0.945)
  const lido = parseUserScript(plano)
  assert.equal(lido.speed, ritmo)
  assert.equal(lido.narration.replace(/\s+/gu, ' '), historia)
  const cenas = resolveVerbatimSegments(lido, 5)
  assert.equal(cenas.map(c => c.voiceover).join(' '), historia)
  for (const c of cenas) assert.doesNotMatch(shortCaptionFromVoiceover(c.voiceover), /speed|0\.\d/i)
}
assert.equal(contar(historia), 108)
assert.ok(extrair(caso.topic).direcao.indexOf(animado) > 600)
assert.equal(planeja(normal).targetSeconds, 30)
assert.equal(parseSpeed(planeja(normal).narracaoPronta.plano), null)
assert.equal(Math.round(segundos(fala43)), 43)
assert.equal(Math.round(segundos(fala90)), 90)
assert.equal(contar(nove), 9)
assert.equal(planeja(curto).faltam, 21)
const semPlano = await pedir(curto, { language_chosen: false })
assert.equal(semPlano.status, 200)
assert.equal(semPlano.escritores, 0)
assert.equal(semPlano.json.script, nove)
assert.equal(planeja(caso).targetSeconds, 45)
assert.equal(planeja(caso).script, historia)
velocidade(planeja(caso).narracaoPronta.plano)
assert.equal(planeja(maior).targetSeconds, 45)
assert.equal(parseSpeed(planeja(maior).narracaoPronta.plano), 0.94)
assert.equal(planeja({ ...caso, alvo: 15 }).targetSeconds, 45, 'pagante também pode pedir 15')
assert.equal(planeja(caso, planejar, [15, 30, 35, 60]).targetSeconds, 35, 'sem botão de 45, preserva o texto pela tolerância do motor')
assert.equal(planeja(caso, planejar, [15, 30, 35, 60]).script, historia)
const vazia = 'Include logos, a watermark, screen text, a title, background music, voice, 9:16 format, duration, platform, Instagram, camera zoom, style. Do not show a cat, a dog.'
const pistasPara = direcao => planejar({ ...extrair(caso.topic), direcao }, 60, 'seedance', 'en', botoes).resposta.narracaoPronta.plano
assert.deepEqual(visuais(pistasPara(vazia)), visuais(pistasPara('')))
for (const e of ['and', 'e', 'y', 'et', 'und']) soImagens(pistasPara(direcao.replace('and police', e + ' police')))

// Tempo previsto antes da aceleração da montagem. A coluna final nunca esconde o veredito original.
for (const n of [8, 9, 15, 20]) {
  const fala = amostra(30).split(' ').slice(0, n).join(' ') + '.'
  const r = planeja(pedido(fala, 60))
  assert.equal(r.script, fala)
  assert.equal(r.faltam, 30 - n)
  assert.equal(r.narracaoPronta.plano, null)
  assert.equal(r.targetSeconds, 15)
}
const tamanhos = [30, 38, 43, 44, 50, 57, 60, 61, 70, 81, 90, 96, 99, 108, 122, 130, 140, 141, 150, 165, 188, 189, 230]
const { vozIngles2912, ritmo2912, acelerarPronta2912 } = local('@/lib/create/ritmoNarracao2912')
assert.deepEqual([44, 45, 49.12, 49.5, 49.6].map(t => acelerarPronta2912(t, 45)?.fator), [undefined, undefined, 1.092, 1.10, undefined])
assert.equal(acelerarPronta2912(16, 15), null)
const { segundosDaVoz2512 } = local('@/lib/create/vozDeVerdade2512')
const { limiteDoRoteiro } = local('@/lib/create/roteiroLongo')
assert.deepEqual([96,108,165].map(n => amostra(n).length), [543,695,1050])
assert.deepEqual([28.35, 28.34, 30, 33, 33.001, 21.12, 21.119].map(t => ritmo2912(t, 30)?.ordem), [1,2,1,3,undefined,4,undefined])
assert.equal(planeja(pedido(amostra(90), 30)).targetSeconds, 35, 'acalmar antes de acelerar')
assert.equal(planeja(pedido(amostra(140), 60)).targetSeconds, 45, 'acelerar antes de deixar seis segundos de música')
const tabela = []
function linha(n, s, fala, plano, opcao) {
  const { lido, relatorio } = ensaiar(local, plano, s)
  assert.equal(lido.narration, fala)
  const speed = lido.speed ?? 1
  const voz = s === 15 ? Math.max(falaNaReguaDaTela(plano, reguaDoServidorNaTela({ script: plano, engine: 'seedance', language: 'en', seconds: s })), segundosDaVoz2512(plano, 'en', 'meio')) : vozIngles2912(fala) / speed
  if (s > 15) {
    assert.ok(voz <= s * 1.1)
    if (opcao !== 'escolha') assert.ok(voz >= s - 6)
  }
  const registro = { n, opcao, s, speed, voz: +voz.toFixed(2), fim: +Math.max(0, s - voz).toFixed(2), ensaio: relatorio.pass ? 'PASS' : 'FAIL' }
  tabela.push(registro)
  console.log('MEDIDA', JSON.stringify(registro), relatorio.verdict)
}
for (const n of tamanhos) {
  const fala = amostra(n), r = planeja(pedido(fala, 60)), pronta = r.narracaoPronta
  assert.equal(contar(fala), n)
  assert.equal(r.script, fala)
  if (pronta.falaSegundos) {
    assert.ok(n > 188)
    const l = limiteDoRoteiro({ script: fala, language: 'en', engine: 'seedance', duration: 60, opcoes: botoes, saldo: null, custo: () => 1, falaDoServidor: pronta.falaSegundos, narracaoPronta: true })
    assert.equal(l.tipo, 'divide')
    assert.equal(l.parte1 + ' ' + l.parte2, fala)
    linha(n, l.segundos, l.parte1, l.parte1, 'parte1')
    console.log('PARTE2', n, contar(l.parte2), l.segundosDaParte2, ensaiar(local, l.parte2, l.segundosDaParte2).relatorio.verdict)
  } else {
    if (pronta.escolha) {
      assert.equal(r.targetSeconds, 30)
      assert.equal(parseSpeed(pronta.plano), 0.88)
      const corte = pronta.escolha.corte
      if (corte) {
        verificarCorte(fala, corte.script)
        assert.equal(ensaiar(local, corte.plano, 15).lido.narration, corte.script)
      }
    }
    linha(n, r.targetSeconds, fala, pronta.plano, pronta.escolha ? 'escolha' : 'plano')
  }
}
assert.equal(tabela.length, 23)
assert.deepEqual(tabela.map(r => r.s), [15,15,15,30,30,30,30,30,30,30,35,35,35,45,45,45,45,45,60,60,60,35,35])
assert.deepEqual(tabela.filter(r => r.speed !== 1).map(r => [r.n, r.speed]), [[44,.88],[50,.88],[57,.88],[60,.88],[61,.88],[70,.88],[90,.95],[108,.96],[150,.92]])
assert.deepEqual(tabela.filter(r => r.ensaio === 'PASS').map(r => r.n), [38,43,96,122,150,165])
console.table(tabela)
async function tela(p, esperado, look, troca) {
  let resposta
  const t = await gerador(pessoa(150), {
    texto: p.topic, segundos: p.alvo, mais: p.corte ? { free_film_from: '60' } : {},
    troca: [
      ['estilo anterior à prévia', 'lib/cinematic/estiloNoTexto0101.ts', "ESTILO_NO_TEXTO_0101: Modo = 'public'", "ESTILO_NO_TEXTO_0101: Modo = 'off'"],
      ...(troca ? [troca] : []),
    ],
    casa: (c, corpo) => {
      if (c === ESCRITOR) return pedir(p, corpo).then(r => {
        assert.equal(r.escritores, 0)
        resposta = r.json
        return [r.json, r.status]
      })
      if (!p.corte) return null
      if (c === '/api/me/plan') return [{ plan: 'free' }]
      if (c === '/api/credits' || c === '/api/me/credits') return [{ credits: 10, plan: 'free', hasPaid: false, filmsDelivered: 0, trialActive: false, seedance15: true, kineo1: false, entitlementsResolved: true, entitlementTier: 'free' }]
      return null
    },
  })
  try {
    const voltou = () => {
      assert.equal(t.idas.length, 1)
      assert.match(t.idas[0], /^\/create\/film(?:\?|$)/)
      assert.equal(JSON.parse(t.sessao.getItem('kineo:parada-editor:2812')).rascunho.text, p.topic)
      assert.equal(t.de(FILMES).length, 0)
      assert.ok(t.de(ANALISE).length <= 1)
    }
    if (p === longo || p.dividir) {
      await t.ate(() => t.acha(props => props['data-roteiro-longo'] === 'divide').length, 'oferece dividir')
      assert.equal(resposta.script, p.fala)
      assert.equal(t.de(FILMES).length + t.de(ANALISE).length, 0)
      if (esperado === 0) {
        await t.clica(t.acha(props => props['data-roteiro-longo-encurtar'] === '')[0])
        return voltou()
      }
      const seguir = t.acha(props => props['data-roteiro-longo-seguir'] === '')[0]
      await t.clica(seguir)
      await t.ate(() => t.de(ANALISE).length, 'a primeira parte chega à análise')
      const resto = t.aba.m('lib/create/parte2DoRoteiro').parte2Guardada('u1')
      assert.equal(t.de(ANALISE)[0].prompt + ' ' + resto.text, p.fala)
      if (p.dividir) {
        const { segundaNarracao2912 } = t.aba.m('lib/create/parte2DoRoteiro')
        assert.equal(segundaNarracao2912('u1', resto.text, 30), true)
        assert.equal(segundaNarracao2912('u2', resto.text, 30), false)
        assert.equal(segundaNarracao2912('u1', resto.text + '!', 30), false)
        assert.equal(segundaNarracao2912('u1', resto.text, 45), false)
      }
      console.log('As duas partes recompõem o texto de', contar(p.fala), 'palavras.')
      return
    }
    if (p.beco) {
      await t.ate(() => t.botao(/Make it 30 seconds/i), 'escolha de 30 s')
      const n = resposta.narracaoPronta
      assert.match(t.texto(t.acha(props => props['data-escolha-narracao'] === '')[0]), new RegExp(n.escolha.fim + ' s of music'))
      assert.equal(t.botao(/create my film/i), undefined)
      assert.equal(t.de(ESCRITOR).length, 1)
      assert.equal(t.de(FILMES).length, 0)
      assert.ok(t.de(ANALISE).length <= 1)
      if (esperado === 0) {
        await t.clica(t.botao(/Change my idea/i))
        return voltou()
      }
      await t.clica(t.botao(new RegExp('Make it ' + esperado + ' seconds', 'i')))
      if (esperado === 15) {
        verificarCorte(p.fala, n.escolha.corte.script)
        resposta = { ...resposta, targetSeconds: 15, script: n.escolha.corte.script }
      }
    }
    await t.ate(() => t.botao(/create my film/i), 'aguarda a confirmação')
    const [aviso] = t.acha(props => props['data-fluxo-filme-sem-cobranca'] === '')
    const s = resposta.targetSeconds
    assert.equal(s, esperado)
    assert.ok(t.de(ESCRITOR)[0].duration_options.includes(s))
    if (p.corte) {
      assert.deepEqual([...t.de(ESCRITOR)[0].duration_options], [15])
      verificarCorte(p.fala, resposta.script)
    } else if (!p.beco || s === 30) assert.equal(resposta.script, p.fala)
    const regra = t.aba.m('lib/credits/regraDaVitrine2612').REGRA_DA_VITRINE
    const custo = t.aba.m('lib/credits/engineCost').creditCostForDuration('cinematic_ai', true, s, regra)
    assert.ok(t.texto(aviso).includes(s + 's'), 'duração na revisão ' + t.texto(aviso))
    if (p.corte) assert.match(t.texto(aviso), /free/i)
    else {
      assert.ok(t.texto(aviso).includes(custo + ' credit'), t.texto(aviso))
      if (s !== p.alvo) assert.notEqual(custo, t.aba.m('lib/credits/engineCost').creditCostForDuration('cinematic_ai', true, p.alvo, regra))
    }
    // A leitura do roteiro começa enquanto a pessoa lê. O filme só depois do clique.
    assert.equal(t.de(FILMES).length, 0)
    assert.ok(t.de(ANALISE).length <= (p.beco ? 2 : 1)) // na escolha do tamanho, o texto novo pede leitura nova
    const leitor = t.aba.m('lib/create/parte2DoRoteiro')
    if (p.corte || (p.beco && s === 15)) {
      assert.equal(leitor.textoInteiroGuardado('u1')?.text, p.fala)
      assert.equal(leitor.textoInteiroGuardado('outra'), null)
    }
    const naTela = t.acha(props => props.className === 'ff-cena-texto').map(no => t.texto(no)).join(' ')
    assert.equal(naTela, resposta.script)
    await t.clica(t.botao(/create my film/i))
    await t.ate(() => t.de(FILMES).length > 0, 'confirmação chegou ao filme')
    const analise = t.de(ANALISE).at(-1), [filme] = t.de(FILMES)
    assert.ok(t.de(ANALISE).length <= (p.beco ? 2 : 1), 'o clique aproveita a leitura já feita')
    assert.equal(filme.narracao_pronta_2912, s > 15 ? true : undefined)
    if (p.beco && s === 30) assert.equal(parseSpeed(filme.prompt), 0.88)
    assert.deepEqual([t.de(ESCRITOR).length, t.de(FILMES).length, analise.duration, filme.duration, analise.scriptMode, filme.script_mode], [1, 1, s, s, 'verbatim', 'verbatim'])
    for (const f of [analise, filme]) {
      assert.equal(parseUserScript(f.prompt).narration.replace(/\s+/gu, ' '), resposta.script)
      if (p === caso) velocidade(f.prompt)
      if (p === sim[0]) ordem(f.prompt, pistas)
    }
    if (look) {
      assert.equal(filme.original_idea, extrair(p.topic).direcao, 'direção inteira no pedido do filme')
      const explicito = selectedFilmLook(filme.look, casa, filme)
      const estilo = deriveStyleAnchor(textoDoLook(filme.prompt, filme.original_idea), '', explicito)
      assert.equal(estilo.look, look, 'estilo no filme')
      if (p === caso) soImagens(filme.prompt)
    }
    console.log('Plano e confirmação', p.alvo, '→', s, t.texto(aviso), look ?? '', parseSpeed(filme.prompt) ?? 'normal')
  } finally { t.fala() }
}
// Com o jogo aberto, os dois grupos podem rodar em processos separados.
const grupo = process.argv[2]
if (grupo !== 'planos') {
await tela(caso, 45, 'animated3d')
await tela(maior, 45, 'photoreal')
await tela(gratis, 15, 'anime')
await tela(longo)
for (const alvo of [35, 0]) await tela({ ...pedido(amostra(189), 60), dividir: true }, alvo)
await tela(sim[0], 45)
await tela(sim[1], 15)
for (const alvo of [15, 30, 0]) await tela({ ...pedido(amostra(50), 60), beco: true }, alvo)

}
const arq = 'lib/create/planoNarracao2812.ts'
const alterado = (l, p) => planeja(p, l(arq).planoNarracao2812)
const contras = [
  ['aceitou sete palavras', 'lib/narracaoPronta2812.ts', 'length < 8', 'length < 7', l => assert.equal(l('@/lib/narracaoPronta2812').narracaoPronta2812(nao[4].topic), null)],
  ['abriu para cliente', 'lib/create/ritmoNarracao2912.ts', "ModoNarracao = 'internal'", "ModoNarracao = 'public'", l => assert.equal(l(arq).lerNarracao2812(moto, 'cliente@example.invalid'), null)],
  ['inverteu direção', arq, 'const visuais = pistas(direcao)', 'const visuais = pistas(direcao).reverse()', l => ordem(l(arq).planoNarracao2812(extrair(moto), 60, 'seedance', 'en').resposta.narracaoPronta.plano, pistas)],
  ['perdeu a última frase', arq, 'script, targetSeconds, words, pastedScript', "script: script.split('. ')[0] + '.', targetSeconds, words, pastedScript", l => verificarCorte(trilha, l(arq).planoNarracao2812(extrair(moto), 15, 'seedance', 'en').resposta.script)],
  ['manteve 60 s', arq, 'script, targetSeconds, words, pastedScript', 'script, targetSeconds: alvo, words, pastedScript', l => assert.equal(l(arq).planoNarracao2812(extrair(moto), 60, 'seedance', 'en').resposta.targetSeconds, 45)],
  ['trocou a voz normal pela calma', 'lib/create/ritmoNarracao2912.ts', 'passo = 100', 'passo = 99', l => assert.equal(parseSpeed(alterado(l, normal).narracaoPronta.plano), null)],
  ['pulou a voz calma', 'lib/create/ritmoNarracao2912.ts', 'passo >= 88', 'passo >= 100', l => velocidade(alterado(l, caso).narracaoPronta.plano)],
  ['deixou a velocidade virar fala', arq, 'comRitmo(melhor.plano, melhor.speed)', "comRitmo(melhor.plano, melhor.speed).replace('] ', '] Read at speed 0.95. ')", l => velocidade(alterado(l, caso).narracaoPronta.plano)],
  ['impediu subir de 30 para 45', arq, 'opcoes.includes(s)', 's <= alvo && opcoes.includes(s)', l => assert.equal(alterado(l, maior).targetSeconds, 45)],
  ['perdeu a oferta de divisão', arq, 'maior.tempo : undefined', 'undefined : undefined', l => assert.ok(alterado(l, longo).narracaoPronta.falaSegundos > 60)],
  ['perdeu a escolha de 30', arq, 'if (trinta?.plano)', 'if (false)', l => assert.ok(alterado(l, pedido(amostra(50), 60))?.narracaoPronta.escolha)],
  ['ignorou caracteres', 'lib/create/ritmoNarracao2912.ts', 'fala.length / 17', '0', l => assert.equal(parseSpeed(alterado(l, pedido(amostra(108), 60)).narracaoPronta.plano), 0.96)],
  ['voltou à régua de 13,5', 'lib/create/ritmoNarracao2912.ts', 'fala.length / 17', 'fala.length / 13.5', l => assert.equal(alterado(l, pedido(amostra(108), 60)).targetSeconds, 45)],
  ['fez cena de legendas e som', arq, 'TEXTO_OU_SOM.test(pista)', 'false', l => soImagens(alterado(l, caso).narracaoPronta.plano)],
  ['repetiu o deserto', arq, 'const chave = pista.toLowerCase()', 'const chave = pista', l => soImagens(alterado(l, caso).narracaoPronta.plano)],
  ['mostrou cena proibida', arq, '^(?:show|include|display', '^(?:do not show|show|include|display', l => assert.deepEqual([...l(arq).pistas('Do not show the prison, a courtroom.')], [])],
]
if (grupo !== 'telas') for (const [nome, arquivo, de, para, verifica] of contras) {
  let mudou = false
  const mutante = createOfflineLoader({ evaluationTimeoutMs: 120000, source: (f, codigo) => {
    if (f !== arquivo) return codigo
    mudou = codigo.split(de).length === 2
    return codigo.replace(de, para)
  } })
  assert.throws(() => verifica(mutante), { code: 'ERR_ASSERTION' }, nome)
  assert.ok(mudou, nome)
  console.log('CAIU', nome)
}
const contrasTela = [
  ['perdeu a direção na saída', 'original_idea: ideiaDoRoteiroRef.current.pronta ? ideiaDoRoteiroRef.current.ideia',
    "original_idea: ideiaDoRoteiroRef.current.pronta ? ''", /direção inteira no pedido do filme/],
  ['trocou animação por fotorreal', 'look: ideiaDoRoteiroRef.current.look', "look: 'photoreal'", /estilo no filme/],
  ['mostrou preço e duração antigos', 'setDuration(segundos)\n    setPrompt(data.script)', 'setPrompt(data.script)', /duração na revisão/],
]
if (grupo !== 'planos') for (const [nome, de, para, motivo] of contrasTela) {
  await assert.rejects(() => tela(caso, 45, 'animated3d', [nome, 'app/(dashboard)/generate/GenerateClient.tsx', de, para]), motivo)
  console.log('CAIU', nome)
}
console.log('OBRA 34 OK · 40 pedidos · 13 idiomas · casos de duração, direção e estilo ·', grupo === 'planos' ? contras.length : grupo === 'telas' ? contrasTela.length : contras.length + contrasTela.length, 'contraprovas')
process.exit(0) // a simulação do navegador instala intervalos
