// Extensão dos ensaios da obra 41. Para o PC em uso, passe um grupo por vez.
import assert from 'node:assert/strict'
import { amostra } from './test-support/ensaio-narracao-2912.mjs'
import { filme, lf, fonte, carrega, CASA } from './test-support/filme-de-prova-2812.mjs'
import { gerador, pessoa, ESCRITOR, ANALISE, FILMES } from './test-support/pessoa-na-tela-2712.mjs'
import { mundoDaRota } from './test-support/rota-do-filme-2412.mjs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const grupos = ['public1','public2','internal1','internal2','fala','visual','avisos','formato','tomada',
  'ataque','direcao','devolver','escolha','folha','simbolo','idiomas']
const grupo = process.argv[2]
assert.ok(!grupo || grupos.includes(grupo))
const roda = nome => !grupo || grupo === nome
const chave = 'lib/create/ritmoNarracao2912.ts', cliente = 'pagante@example.invalid'
const publico = { [chave]: lf(chave).replace("ModoNarracao = 'internal'", "ModoNarracao = 'public'") }
const comum = carrega(), ligado = carrega(publico)
const { parseUserScript } = comum('@/lib/scriptParser')
const { vozIngles2912, ritmo2912 } = comum(chave)
assert.equal(comum(chave).NARRACAO_PRONTA_2812, 'internal')
assert.equal(ligado(chave).NARRACAO_PRONTA_2812, 'public')
const assunto = fala => 'Narration: “' + fala + '” Show a boat.'
const escritor = (arquivos, email) => {
  const tabelas = { events: [], profiles: [] }, chamadas = []
  const { load, NextRequest } = mundoDaRota({
    usuario: { id: '11111111-1111-4111-8111-111111111111', email }, source: fonte(arquivos), tabelas, rpc: {},
    rede: async () => null, ia: async c => { chamadas.push(c); return '{}' },
  })
  const post = load('@/app/api/generate-script/route.ts').POST
  return async (topic, extra = {}) => {
    chamadas.length = 0
    const response = await post(new NextRequest('https://example.invalid/api/generate-script', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ topic, engine: 'cinematic_ai', language: 'en', language_chosen: true, targetSeconds: 60, duration_options: [15,30,35,45,60], ...extra }),
    }))
    const bytes = await response.text()
    return { bytes, json: JSON.parse(bytes), status: response.status, chamadas: JSON.stringify(chamadas) }
  }
}
// Mesmo predicado do trecho de compose. Só o registro do servidor habilita a montagem.
const regra = lf('app/api/compose/route.ts').match(/const pronta2912 = (.*)/)[1]
const montagem = new Function('narracaoAtiva2912','casa2612','cinematicBirthClaim','return ' + regra)
for (const [m, abre] of [[comum,false],[ligado,true]]) {
  for (const casa of [false,true]) for (const sinal of [false,true]) {
    assert.equal(montagem(m(chave).narracaoAtiva2912, casa, { response: { narracao_pronta_2912: sinal } }), sinal && (abre || casa))
  }
}
// p5. Fora da casa, só a chave muda. Sem ela o POST marcado deve ser idêntico ao sem sinal.
for (const [i, lote] of [[1,[44,50,60]],[2,[99,140,188]]]) {
  if (!roda('public' + i) && !roda('internal' + i)) continue
  const plano = escritor(publico, cliente)
  for (const n of lote) {
    const fala = amostra(n), { json, status } = await plano(assunto(fala))
    assert.equal(status, 200)
    assert.equal(json.script, fala)
    const pedido = { email: cliente, texto: json.narracaoPronta.plano, pedido: 'Show a boat.', corpo: { duration: json.targetSeconds, aspect: '9:16' } }
    const marcado = { ...pedido, corpo: { ...pedido.corpo, narracao_pronta_2912: true } }
    if (roda('public' + i)) {
      const r = await filme(publico, marcado)
      assert.equal(r.status, 200, n + ' palavras, ' + r.json?.error)
      assert.equal(r.narracao, fala)
      assert.equal(r.json.narracao_pronta_2912, true)
      assert.equal(montagem(ligado(chave).narracaoAtiva2912, false, { response: r.json }), true)
      console.log('public', n, json.targetSeconds, 's, fala inteira, montagem ativa')
    }
    if (roda('internal' + i)) {
      const a = await filme({}, pedido), b = await filme({}, marcado)
      assert.equal(a.status, 422)
      assert.equal(b.status, a.status)
      assert.equal(JSON.stringify(b.json), JSON.stringify(a.json))
      assert.equal(b.saldo, 150)
      console.log('internal', n, 'resposta idêntica, sem débito')
    }
  }
}
async function tela(fala, testar, pagante = false) {
  const topic = assunto(fala), post = pagante ? escritor(publico, cliente) : escritor({}, CASA)
  const troca = pagante ? ['abrir para pagante', chave, "ModoNarracao = 'internal'", "ModoNarracao = 'public'"] : undefined
  const t = await gerador(pessoa(150), { texto: topic, segundos: 60, mais: {}, troca, casa: (c, corpo) =>
    c === ESCRITOR ? post(topic, corpo).then(r => [r.json, r.status]) : null })
  try { await testar(t, topic) } finally { t.fala() }
}
// p13/p15. Preço e duração são os do plano confirmado. Uma edição que muda a régua altera também o Speed.
for (const [nome, n, campo] of [['fala',140,'speech'], ['visual',50,'visual'], ['fala',108,'speech']]) if (roda(nome)) {
  const fala = amostra(n), segundos = n === 50 ? 30 : 45
  await tela(fala, async t => {
    if (n === 50) {
      await t.ate(() => t.botao(/Make it 30 seconds/i), 'escolha')
      await t.clica(t.botao(/Make it 30 seconds/i))
    }
    await t.ate(() => t.botao(/Create my film/i), 'plano')
    const custo = () => t.texto(t.acha(p => p['data-fluxo-filme-sem-cobranca'] === '')[0])
    const preco = custo()
    await t.clica(t.acha(p => p['data-film-scene-open'] === 1)[0])
    const input = t.acha(p => p['data-film-scene-' + campo] === 1)[0]
    const mudar = texto => n === 140 ? texto.replace('dawn','sunrise') : texto.replace('sunrise','daybreak in late November')
    const visual = 'a small red boat at dawn'
    input.props.onChange({ target: { value: campo === 'speech' ? mudar(input.props.value) : visual } })
    await t.assenta()
    assert.equal(custo(), preco)
    await t.clica(t.botao(/Create my film/i))
    await t.ate(() => t.de(FILMES).length || t.acha(p => p.role === 'alert' || p['data-roteiro-longo']).length, 'confirmação')
    assert.ok(t.de(FILMES).length, t.acha(p => p.role === 'alert' || p['data-roteiro-longo']).map(t.texto).join(' '))
    const [f] = t.de(FILMES)
    assert.equal(f.duration, segundos)
    assert.equal(f.narracao_pronta_2912, true)
    assert.equal(f.original_idea, 'Show a boat.')
    const lido = parseUserScript(f.prompt)
    assert.equal(lido.narration, campo === 'speech' ? mudar(fala) : fala)
    if (campo === 'visual') assert.equal(lido.segments[0].pexelsQuery, visual)
    assert.equal(lido.speed ?? 1, ritmo2912(vozIngles2912(lido.narration), segundos)?.speed ?? .88)
    if (n === 108) assert.notEqual(lido.speed, .96)
    // Uma leitura do texto que a Kineo escreveu e, se a pessoa editou, uma do texto dela. O filme usa a última.
    assert.ok(t.de(ANALISE).length >= 1 && t.de(ANALISE).length <= 2)
    assert.equal(parseUserScript(t.de(ANALISE).at(-1).prompt).narration, lido.narration)
    assert.equal(t.de(FILMES).length, 1)
    if (n !== 108) {
      const r = await filme(n === 50 ? publico : {}, { email: n === 50 ? cliente : CASA, texto: f.prompt, pedido: f.original_idea,
        corpo: { duration: f.duration, narracao_pronta_2912: f.narracao_pronta_2912, aspect: '9:16' } })
      assert.equal(r.status, 200, r.json?.error)
      assert.equal(r.narracao, lido.narration)
      assert.equal(r.json.narracao_pronta_2912, true)
      console.log('POST após editar', n, r.status)
    }
    console.log('Edição', n, campo, segundos, 's', lido.speed ?? 1, '×')
  }, n === 50)
}
if (roda('avisos')) {
  const curta = 'A boy finds an old key under the door.'
  await tela(curta, async t => {
    await t.ate(() => t.botao(/Finish it for me/i), 'oferece completar')
    const painel = t.acha(p => p['data-legacy-block'] === 'completar')[0]
    assert.match(t.texto(painel), /21 words for 15 s/)
    assert.ok(!t.botao(/Make it 30 seconds/i))
    assert.equal(t.de(ESCRITOR).length, 1)
    assert.equal(t.de('/api/expand-script').length, 0)
    await t.clica(t.botao(/Finish it for me/i))
    const [e] = t.de('/api/expand-script')
    assert.equal(e.baseScript, curta)
    assert.equal(e.script, curta)
    assert.equal(e.targetSeconds, 15)
    assert.equal(t.de(FILMES).length, 0)
  })
  const longa = Array(15).fill(amostra(100)).join(' ')
  await tela(longa, async (t, topic) => {
    await t.ate(() => t.idas.length, 'devolve o excesso sem prometer guardar')
    const p = JSON.parse(t.sessao.getItem('kineo:parada-editor:2812'))
    assert.match(p.aviso, /Part 2 has \d+ characters.*5000/)
    assert.equal(p.rascunho.text, topic)
    assert.equal(t.de(FILMES).length + t.de(ANALISE).length, 0)
  })
  console.log('9 e 1500 palavras, aviso e texto preservados.')
}
if (roda('formato')) {
  const pedir = escritor({}, CASA), externo = escritor({}, cliente)
  const f = amostra(108)
  for (const topic of [assunto('**' + f + '**'), assunto(f + ' [pause]'), assunto(f + ' #rider'), assunto('- ' + f), 'Script:\n## HOOK\n' + f + '\n## BODY\n' + f]) {
    const a = await pedir(topic), b = await externo(topic)
    assert.ok(!a.json.narracaoPronta)
    assert.equal(a.status, b.status)
    assert.equal(a.bytes, b.bytes)
  }
  const tempo = await pedir('Narration:\n0:00 ' + f + '\n0:15 ' + f)
  assert.doesNotMatch(tempo.chamadas, /0:00|0:15/)
  assert.doesNotMatch(tempo.bytes, /0:00|0:15/)
  assert.ok((await pedir(assunto(f))).json.narracaoPronta.plano)
  console.log('Marcações seguem a rota comum. Tempos fora do texto do escritor.')
}
if (roda('tomada')) {
  // As duas velocidades passam pelo cache real de tomadas. Provedor, PCM, arquivo e relógio da fala são simulados.
  let gravacoes = 0
  const velocidades = [], texto = amostra(140)
  const som = { amostras: { length: 49100 }, taxa: 1000, passo: 1 }
  const load = createOfflineLoader({
    env: { FAL_KEY: 'offline' },
    globals: { setTimeout, clearTimeout, AbortSignal, fetch: async () => ({ ok: true, arrayBuffer: async () => Buffer.alloc(1) }) },
    mocks: {
      '@fal-ai/client': { fal: { config() {}, subscribe: async () => { gravacoes++; return { data: { audio: { url: 'offline' } } } } } },
      '@/lib/audioPcm2212': { lerWav2212: () => som, caberNoTempo2612: x => x, enxugarPausas2212: x => x,
        mudarRitmo2212: (x, v) => { velocidades.push(v); return x }, gravarMp32212: async () => Buffer.alloc(1) },
      '@/lib/audioVolume2412': { volumeDaVozLigado2412: () => false },
      '@/lib/falAlert': { looksExhausted: () => false }, '@/lib/serverEvents': { writeServerEvent: async () => true },
    },
  })
  const { narrarComGemini2212 } = load('@/lib/vozGeminiServidor2212')
  const gravar = (texto, velocidade) => narrarComGemini2212({ texto, velocidade, vozDaCasa: 'onyx', lingua: 'en' })
  const v = load('@/lib/vozDoFilmeLongo2612').abrirVozDoLongo2612({
    ligada: true, verbatim: true, velocidadeDoRoteiro: 1, lingua: 'en', alvoSegundos: 45, qualidade: 'cinematic_ai', pronta2912: true,
  }, {
    persona: () => 1, aquecivel: a => ({ chave: String(a.speed), produzir: () => gravar(a.script, a.speed) }),
    lookup: async k => ({ audioDuration: 49.1 / Number(k), words: texto.split(' ').map((word, i) => ({ word, start: i * 49.1 / Number(k) / 140, end: (i + .9) * 49.1 / Number(k) / 140 })) }),
  })
  const medida = await v.esperar(texto)
  assert.equal(v.assinada()?.speed, 1.092)
  assert.equal(medida.segundos, 49.1 / 1.092)
  assert.deepEqual(velocidades, [1, 1.092])
  assert.equal(gravacoes, 1)
  await gravar(texto + ' A new ending.', 1)
  assert.equal(gravacoes, 2, 'outro texto exige outra tomada')
}
// 41-C · p20, p21, p22 e p38. Cada relato tem um número falado e uma direção que pode confundir o veto.
const historia = 'He lost his shop, his house and his car in one single winter. Nobody called him for eight long months. He started again with a folding table and forty dollars. Today he owns three shops on the same street. He still keeps the folding table by the front door. Every new worker has to eat lunch on it at least once.'
const chamada = "Don't forget to follow for more true stories."
const semAspas = fim => 'Narration: ' + historia + '\n' + fim
const { narracaoPronta2812: ler, semTempos2812: limpar } = comum('@/lib/narracaoPronta2812')
const { vetoVisual2912: veto, pistas, casarPistas2812: casar, planoNarracao2812: planejar } = comum('@/lib/create/planoNarracao2812')
const junta = x => x.replace(/\s+/g, ' ').trim()
if (roda('ataque')) {
  const casos = [
    ['At 5:30 a.m. on June 4 Maria left her house on Pine Road.', 'No text on screen.', 'a phone screen in the dark'],
    ['By 6:15 her phone had stopped sending a signal to her sister.', 'A man who never came home.', 'the rider walking home'],
    ['I saw the same man on the bus at 5:42 last night.', "Do not show the rider's face.", 'a rider on a dirt bike'],
    ['At the station he read the note again.\nJohn 3:16 was written at the bottom.', 'No music.', 'a musician tuning a violin'],
    ['She ran the marathon in 3:05 despite her broken toe.', 'A runner with no shoes.', 'a pair of shoes on the sidewalk'],
    ['The fire broke out at 14:27 near the old warehouse.', 'Do not show blood.', 'a bloodhound following a trail'],
    ['The council met at 9:45 and voted to reopen the library.', 'Do not add facts.', 'workers leaving a factory'],
    ['Our train leaves at 11:08 and gets in at 13:44.', 'Avoid cars.', 'a boy with a carpet'],
    ['My alarm is set for 6:01 every single weekday.', 'No text.', 'the texture of old leather'],
    ['The courier came back from lunch.\nAt 2:15 he found the door wide open.', 'The house had no door.', 'a door opening slowly'],
    ['The score was 1:10 before the home team scored again.', 'A game without fans.', 'fans outside a stadium'],
    ['We were down 2:12 at halftime and still won the game.', 'Without logos.', 'a plain football shirt'],
    ['Our best relay time this year was 1:09:43 on Sunday.', 'Never show the finish line.', 'the team running around the track'],
    ['The goalkeeper saved a penalty with just 0:15 left to play.', 'He never missed a game.', 'a game in progress'],
    ['We were tied at 10:10 when the rain started falling.', 'Do not show the scoreboard.', 'raindrops on the grass'],
    ['My mother told me to look up Romans 8:28 that evening.', 'A woman who never stopped reading.', 'a woman reading at night'],
    ['She opened her old Bible to Psalm 23:04 before bed.', 'No captions.', 'a candle on a table'],
    ['My favorite line in the letter comes from Luke 2:14.', 'Avoid weapons.', 'a folded letter'],
    ['The teacher read Matthew 6:33 and asked us to sit quietly.', 'A class without a teacher.', 'a teacher writing at a desk'],
    ['Our neighbors chose Proverbs 3:05 for the wedding on Saturday.', 'No visible text.', 'a bride walking down the aisle'],
    ['The bread went into the oven at 7:20 this morning.', 'A recipe without sugar.', 'a bowl of sugar'],
    ['For this sauce the ratio of salt to flour is 1:12.', 'No labels.', 'a pan of sauce'],
    ['Let the eggs boil for exactly 6:30 before cooling them.', 'We never had eggs for breakfast.', 'eggs in a saucepan'],
    ['I took the cake out at 4:15 and let it cool.', 'No smoke.', 'a cake beside a window'],
    ['The last batch took 0:45 to crisp up in hot oil.', 'The cook had no oil left.', 'a bottle of oil'],
    ['5:30 a.m. was the only quiet moment in our house.', 'No people.', 'an empty hallway'],
    ['7:10 PM was the time printed on the little ticket.', "Don't show the driver's face.", 'the driver boarding the bus'],
    ['She called at 12:00 sharp, right on her lunch break.', 'A call with no sound.', 'a sound engineer at work'],
    ['Their flight landed at 23:59 and the airport was empty.', 'Without subtitles.', 'planes on a runway'],
    ['The lifeguard reached the other shore in 2:07 this afternoon.', 'A swimmer who never saw the shore.', 'a shore at sunset'],
  ]
  assert.equal(casos.length, 30)
  const nunca = ['No blood.', 'Do not show blood.', "Don't show blood.", 'Avoid blood.', 'Without blood.', 'Never show blood.']
  for (const [i,[fala, dir, imagem]] of casos.entries()) {
    const extra = '\nFormat: vertical 9:16'
    for (const frase of [fala, '“' + fala + '”']) {
      const pedido = 'Narration: ' + frase + extra
      assert.equal(limpar(pedido), pedido)
      assert.equal(ler(pedido)?.fala, fala)
      assert.equal(ler(pedido).direcao, extra.trim())
    }
    const marcador = ['0:00 ', '[0:15] ', '(0:15) ', '0:00-0:05: ', '[0:02–0:09] ', '01:02:03 | '][i % 6]
    const limpo = limpar('Narration: “' + marcador + fala + '”' + extra)
    assert.equal(ler(limpo)?.fala, fala, marcador + fala)
    const ordem = dir + ' Show ' + imagem + '. ' + nunca[i % 6]
    assert.equal(veto(dir)(imagem), false, dir + ' / ' + imagem)
    assert.ok(pistas(ordem).includes(imagem), imagem)
    assert.equal(veto(ordem)(imagem), false)
    assert.equal(veto(ordem)(imagem + ' with bloody footprints'), true)
  }
  // no começo da linha, só sai o tempo que cabe num filme; a hora de 24 h é a história
  for (const hora of ['05:30', '14:27', '23:59']) { const pedido = 'Narration:\n' + hora + ' and the street is empty again.\nFormat: vertical 9:16'; assert.equal(limpar(pedido), pedido, hora) }
  for (const tempo of ['0:05 – 0:12 ', '00:05 ', '1:20 | ', '01:02:03 | ']) assert.equal(junta(limpar('Narration:\n' + tempo + 'The cat wakes up again.')), 'Narration: The cat wakes up again.', tempo)
  assert.equal(veto("Do not show the rider's face.")('a close view of the rider’s face'), true)
  assert.equal(veto('No text on screen.')('white text on a phone screen'), true)
  assert.equal(veto('Never trust a stranger.')('a stranger waiting'), false)
  assert.equal(veto('No red bikes. Show a red bike.')('a red bike'), false)
  for (const token of ['[0:15]', '(0:15)', '[0:00-0:05]', '[ 0:00 – 0:05 ]:']) {
    const limpo = limpar('Narration: “At 5:30 Maria left. ' + token + ' She got back by 6:15.”')
    assert.equal(junta(ler(limpo).fala), 'At 5:30 Maria left. She got back by 6:15.')
  }
  const duas = 'Narration: 0:00 ' + casos[0][0] + '\nVoiceover: 0:15 ' + casos[3][0]
  assert.equal(ler(limpar(duas)).fala, casos[0][0] + ' ' + casos[3][0])
  const post = escritor({}, CASA)
  const fala = casos[0][0] + ' ' + casos[3][0] + ' ' + casos[4][0] + ' ' + historia
  for (const prefixo of ['', '0:00-0:05: ']) {
    const { json } = await post('Narration:\n' + prefixo + fala + '\nFormat: vertical 9:16')
    assert.equal(json.script, fala)
    assert.equal(junta(parseUserScript(json.narracaoPronta.plano).narration), junta(fala))
  }
  console.log('1 e 4 · trinta relatos e contraprovas de tempo e veto. POST sem perda de números.')
}
if (roda('direcao')) {
  // 2 e 3. A linha de direção extensa não transforma a chamada curta em sobra longa.
  assert.equal(historia.split(' ').length, 61)
  const longa = 'a cold morning with snow on a park bench, '.repeat(10)
  for (const titulo of ['Visuals', 'Style', 'Music', 'Captions', 'Format', 'Aspect ratio', 'Shot list']) {
    const r = ler(semAspas(titulo + ': ' + longa))
    assert.equal(r?.fala, historia)
    assert.equal(r.fora, undefined)
    assert.equal(r.direcao, titulo + ': ' + longa.trim())
  }
  assert.equal(ler(semAspas('Use ' + longa)), null)
  assert.equal(ler(semAspas(chamada + '\nVoiceover: ' + historia)), null, 'uma sobra no meio não pode desaparecer')
  for (const fim of [chamada, 'Use this story when you want to quit.', 'The lesson: never depend on one customer.\nStart small.']) {
    const r = ler(semAspas(fim + '\nVisuals: ' + longa))
    assert.equal(r.fala, historia)
    assert.equal(r.fora, fim)
    assert.equal(planejar(r, 60, 'seedance', 'en').resposta.narracaoPronta.fora, fim)
    assert.equal(ler(assunto(historia + ' ' + chamada)).fala, historia + ' ' + chamada)
    assert.equal(ler(assunto(historia + ' ' + chamada)).fora, undefined)
  }
  // 5. A ordem se mantém tanto com frases sobrando quanto com pedidos sobrando.
  const pedidos = ['the rider leaving town','the rider at a gas station','the rider alone in the desert','the rider at sunset',"the rider's helmet","the rider's sister"]
  const frases = amostra(108).split(/(?<=\.) /)
  for (const n of [3,6,9]) {
    const lista = casar(pedidos, frases.slice(0, n))
    assert.equal(lista.flat().join('|'), pedidos.join('|'))
    assert.equal(lista.filter(x => x.length).length, Math.min(n, pedidos.length))
    assert.equal(Math.max(...lista.map(x => x.length)), Math.ceil(pedidos.length / n))
  }
  const img = ['a rider on a dirt bike', 'a phone screen in the dark', 'the rider walking home']
  const ordem = "A man who never came home. No text on screen. Do not show the rider's face. Show " + img.join(', ') + '.'
  const post = escritor({}, CASA)
  for (const imagens of [ordem, 'Show ' + pedidos.join(', ') + '.']) {
    const { json, chamadas } = await post('Narration: “' + amostra(108) + '” ' + imagens)
    const dados = JSON.parse(JSON.parse(chamadas).find(c => c.response_format?.json_schema?.name === 'imagens2912').messages[1].content)
    const esperadas = imagens === ordem ? img : pedidos
    assert.deepEqual(dados.frases.flatMap(f => f.required), esperadas)
    assert.ok(dados.frases.every(f => f.required.length <= 1))
    for (const v of esperadas) assert.ok(json.narracaoPronta.plano.includes(v), v)
  }
  console.log('2, 3, 4 e 5 · títulos, sobra informada, pedido intacto e distribuição ordenada.')
}
// p23, p34, p36. A resposta do escritor chega à tela. Só a pessoa confirma o filme.
async function naRevisao(topic, prova, troca) {
  const post = escritor({}, CASA)
  let plano
  const t = await gerador(pessoa(150), { texto: topic, segundos: 60, mais: {}, troca, casa: (c, corpo) =>
    c === ESCRITOR ? post(topic, corpo).then(r => { plano = r.json; return [r.json, r.status] }) : null })
  try {
    await t.ate(() => t.botao(/create my film|add to narration/i), 'revisão do filme')
    await prova(t, plano)
  } finally { t.fala() }
}
const alertas = t => t.acha(p => p.role === 'status' || p.role === 'alert').map(t.texto).join(' ')
const editar = async (t, n, fn) => {
  const campo = () => t.acha(p => p['data-film-scene-speech'] === n)[0]
  if (!campo()) await t.clica(t.acha(p => p['data-film-scene-open'] === n)[0])
  campo().props.onChange({ target: { value: fn(campo().props.value) } })
  await t.assenta()
}
if (roda('devolver')) {
  for (const fim of [chamada, 'The lesson: never build your life on one customer.']) await naRevisao(semAspas(fim + '\nMusic: piano.'), async (t, plano) => {
    assert.equal(plano.script, historia)
    assert.ok(alertas(t).includes('Not spoken: ' + fim), alertas(t))
    const incluir = () => t.botao(/add to narration/i)
    await t.clica(incluir())
    assert.equal(incluir(), undefined)
    const ultima = t.acha(p => p['data-film-scene-speech'])[0]
    assert.ok(ultima.props.value.endsWith(fim))
    assert.equal(t.de(FILMES).length + t.de(ANALISE).length, 0)
    await t.clica(t.botao(/discard edits/i))
    assert.ok(alertas(t).includes(fim))
    await t.clica(incluir())
    await t.clica(t.botao(/create my film/i))
    await t.ate(() => t.de(FILMES).length, 'filme com a frase recolocada')
    const [f] = t.de(FILMES)
    assert.equal(f.original_idea, 'Music: piano.')
    assert.equal(parseUserScript(f.prompt).narration, historia + ' ' + fim)
    assert.equal(f.narracao_pronta_2912, true)
    assert.equal(t.de(FILMES).length, 1)
  })
  console.log('3 · aviso, devolver, descartar, devolver de novo e confirmar sem duplicar.')
}
if (roda('escolha')) {
  const f = amostra(50), topic = 'Narration: ' + f + ' ' + chamada
  await naRevisao(topic, async t => {
    const incluir = () => t.botao(/add to narration/i)
    assert.ok(t.botao(/make it 30 seconds/i))
    await t.clica(incluir())
    assert.ok(!t.botao(/make it 30 seconds/i), 'escolha antiga não pode descartar a frase')
    await t.clica(t.botao(/discard edits/i))
    assert.ok(t.botao(/make it 30 seconds/i))
    await t.clica(t.botao(/make it 30 seconds/i))
    await editar(t, 1, x => x.replace('dawn', 'sunrise'))
    await t.clica(incluir())
    await t.clica(t.botao(/create my film/i))
    await t.ate(() => t.de(FILMES).length, 'filme inteiro com a outra edição')
    const [p] = t.de(FILMES)
    assert.equal(parseUserScript(p.prompt).narration, f.replace('dawn', 'sunrise') + ' ' + chamada)
    assert.equal(p.duration, 30)
    assert.equal(p.narracao_pronta_2912, true)
  })
  console.log('3 · a escolha do tempo e a edição anterior sobrevivem à reposição.')
}
if (roda('folha')) {
  const extra = ' Nobody on the shore understood what the quiet captain was doing. He had kept the same secret for almost thirty long years. Tonight he was finally ready to tell it to everyone.'
  const dir = 'Show a ferry, a wooden pier.'
  await naRevisao('Narration: “' + amostra(96) + '” ' + dir, async (t, plano) => {
    const antes = parseUserScript(plano.narracaoPronta.plano)
    assert.equal(plano.targetSeconds, 35)
    await editar(t, 2, x => x + extra)
    await t.clica(t.botao(/create my film/i))
    const seguir = () => t.acha(p => p['data-roteiro-longo-seguir'] === '')[0]
    await t.ate(seguir, 'a fala cresceu')
    assert.match(t.texto(seguir()), /Make it 45 s/)
    assert.equal(t.de(FILMES).length, 0)
    await t.clica(seguir())
    await t.ate(() => t.de(FILMES).length, 'filmar no tempo escolhido')
    const [f] = t.de(FILMES), depois = parseUserScript(f.prompt)
    assert.equal(f.duration, 45)
    assert.equal(f.narracao_pronta_2912, true)
    assert.equal(f.original_idea, dir)
    assert.equal(depois.narration, antes.segments.map((s, i) => s.voiceover + (i === 1 ? extra : '')).join(' '))
    assert.equal(depois.speed ?? 1, ritmo2912(vozIngles2912(depois.narration), 45).speed)
    assert.deepEqual(depois.segments.map(s => s.pexelsQuery), antes.segments.map(s => s.pexelsQuery))
    const post = sinal => filme({}, { texto: f.prompt, pedido: f.original_idea, corpo: { duration: f.duration, narracao_pronta_2912: sinal, aspect: '9:16' } })
    const r = await post(true)
    assert.equal(r.status, 200, r.json.error)
    assert.equal(r.narracao, depois.narration)
    assert.equal((await post(false)).status, 422)
    assert.equal(t.de(FILMES).length, 1)
  })
  console.log('6 · 35 → 45 s, mesmas imagens e direção. Com sinal 200, sem sinal 422.')
}
if (roda('simbolo')) {
  await naRevisao(assunto(amostra(108)), async t => {
    assert.ok(!t.botao(/add to narration/i))
    await editar(t, 1, x => 'The #1 rule: never ride alone. ' + x)
    assert.match(alertas(t), /Remove # from the spoken text/)
    assert.doesNotMatch(alertas(t), /visual changes/)
    assert.ok(t.botao(/create my film/i).props.disabled)
    assert.equal(t.de(FILMES).length, 0)
    await editar(t, 1, x => x.replace('#1', 'number one'))
    assert.doesNotMatch(alertas(t), /Remove #/)
    assert.ok(!t.botao(/create my film/i).props.disabled)
    await t.clica(t.botao(/create my film/i))
    await t.ate(() => t.de(FILMES).length, 'correção aceita')
    assert.ok(parseUserScript(t.de(FILMES)[0].prompt).narration.startsWith('The number one rule:'))
  })
  console.log('7 · #1 bloqueado com motivo, correção liberada.')
}
if (roda('idiomas')) {
  const es = 'Al amanecer un joven salió de la vieja estación en su moto. El panadero de la puerta vio su chaqueta roja. Tomó el camino detrás de la última fila de casas.'
  const de = 'Am See lag ein rotes Boot im Sand. Ein Kind lief ans Ufer und sah ein Licht auf dem See. Es war sein Vater mit der Lampe auf dem Weg nach Hause.'
  const casa = escritor({}, CASA), normal = escritor({}, cliente)
  const comumAntes = async (fala, language, livre = false) => {
    const extra = { language, ...(livre && { duration_options: [15], targetSeconds: 15 }) }
    assert.equal(planejar(ler(assunto(fala)), extra.targetSeconds ?? 60, 'seedance', language, extra.duration_options), null, fala.slice(0, 35))
    const a = await casa(assunto(fala), extra), b = await normal(assunto(fala), extra)
    assert.equal(a.json.narracaoPronta, undefined)
    assert.equal(a.status, b.status)
    assert.equal(a.bytes, b.bytes)
  }
  for (const f of [amostra(108), amostra(38) + ' [pause]', amostra(38) + ' #tag']) await comumAntes(f, 'en', true)
  for (const n of [96, 165, 230]) {
    const frases = amostra(n).split(/(?<=\.) /)
    for (let j = 2; j <= frases.length; j++) {
      const r = planejar({ fala: frases.slice(0,j).join(' '), direcao: '', como: 1 }, 15, 'seedance', 'en', [15], 15)
      assert.ok(r === null || r.resposta.narracaoPronta.plano)
    }
  }
  for (const [language, f] of [['es',es], ['de',de]]) {
    const ok = await casa(assunto(f), { language, targetSeconds: 15, duration_options: [15] })
    assert.equal(ok.json.script, f)
    assert.ok(ok.json.narracaoPronta.plano)
    for (const ruim of ['**' + f + '**', f + ' [Pause]', f + ' #tag', '## HOOK\n' + f, '- ' + f, f.split(' ').slice(0,10).join(' '), (f + ' ').repeat(45)]) {
      await comumAntes(ruim, language)
    }
  }
  const textos = JSON.parse(lf('lib/ui/roteiroLongoCopy.json'))
  for (const { code } of comum('@/lib/ui/interfaceLanguage').menuLanguages()) {
    for (const k of ['fora', 'incluir', 'removerHash', 'curta', 'parteGrande']) {
      assert.ok(textos[code][k])
      if (code !== 'en') assert.notEqual(textos[code][k], textos.en[k])
    }
    assert.match(textos[code].removerHash, /#/)
    assert.match(textos[code].curta, /\{n\}/)
    assert.match(textos[code].parteGrande, /\{n\}.*\{max\}/)
  }
  console.log('8 e 9 · 15 s sem plano vazio, ES e DE seguem a rota comum nos casos ruins. Dicionários do menu conferidos.')
}
console.log('OK 41-B/C', grupo ?? grupos.join(', '))
process.exit(0)
