// Extensão dos ensaios da obra 41. Para o PC em uso, passe um grupo por vez.
import assert from 'node:assert/strict'
import { amostra } from './test-support/ensaio-narracao-2912.mjs'
import { filme, lf, fonte, carrega, CASA } from './test-support/filme-de-prova-2812.mjs'
import { gerador, pessoa, ESCRITOR, ANALISE, FILMES } from './test-support/pessoa-na-tela-2712.mjs'
import { mundoDaRota } from './test-support/rota-do-filme-2412.mjs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const grupos = ['public1','public2','internal1','internal2','fala','visual','avisos','formato','tomada']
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
    assert.equal(t.de(ANALISE).length, 1)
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
console.log('OK 41-B', grupo ?? grupos.join(', '))
process.exit(0)
