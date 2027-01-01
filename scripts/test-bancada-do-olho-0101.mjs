// node scripts/test-bancada-do-olho-0101.mjs — MP4 sintético, transporte e banco em memória.
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const ROTA = 'app/api/admin/bancada-do-olho/route.ts'
const ORIGEM = 'https://www.kineo.test', STORAGE = 'https://casa.test'
const video_url = 'https://v3b.fal.media/files/segredo.mp4'
const base = { leitor: 'google/gemini-3.5-flash-lite', perguntas: ['Tem duas malas?'], contexto: 'aeroporto', quadros_por_segundo: 4, video_url }
const sim = { n: 1, resposta: 'yes', quando: 6.25, vi: 'duas malas iguais' }
const duvida = { n: 1, resposta: 'unsure', quando: null, vi: '' }
const resposta = (...respostas) => JSON.stringify({ respostas })
const u32 = n => { const b = Buffer.alloc(4); b.writeUInt32BE(n); return b }
function box(tag, ...itens) {
  const corpo = Buffer.concat(itens.map(x => typeof x === 'number' ? u32(x) : x))
  return Buffer.concat([u32(8 + corpo.length), Buffer.from(tag), corpo])
}
function mp4(s = 15, fps = 24, arquivo = s) {
  const n = s * fps
  const tabela = box('stbl', box('stts', 0, 1, n, 1), box('stsz', 0, 1, n))
  const midia = box('mdia', box('mdhd', 0, 0, 0, fps, n, 0), box('hdlr', 0, 0, Buffer.from('vide'), Buffer.alloc(12)), box('minf', tabela))
  return Buffer.concat([box('ftyp', Buffer.from('isom')), box('moov', box('mvhd', 0, 0, 0, 1000, arquivo * 1000), box('trak', midia)), box('mdat', Buffer.alloc(n))])
}

function mundo(ouvido = false) {
  const w = { user: { id: 'u', email: 'admin' }, linhas: [], gravados: [], ordem: [], extracoes: [], leituras: [], filme: mp4(), conteudo: () => resposta(sim) }
  const db = { from(tabela) {
    assert.equal(tabela, 'events')
    return {
      insert(linha) {
        w.ordem.push('reserva')
        assert.equal(linha.name, 'bancada_do_olho_0101')
        const id = w.linhas.length + 1
        if (!w.semReserva) { w.linhas.push({ id, ...linha }); w.gravados.push(linha) }
        return { select: () => ({ single: async () => w.semReserva ? { error: true } : { data: { id } } }) }
      },
      update(linha) {
        return { eq: async (k, id) => {
          assert.equal(k, 'id')
          w.gravados.push(linha)
          Object.assign(w.linhas.find(l => l.id === id), linha)
          return { error: null }
        } }
      },
      select(_, op) {
        assert.equal(op.count, 'exact')
        w.ordem.push('soma')
        const q = {
          eq(k, v) { assert.deepEqual([k, v], ['name', 'bancada_do_olho_0101']); return q },
          gte(k, v) { assert.equal(k, 'created_at'); assert.ok(Math.abs(Date.now() - Date.parse(v) - 86400000) < 2000); return q },
          limit: async n => w.soma ?? { data: structuredClone(w.linhas.slice(0, n)), count: w.linhas.length },
        }
        return q
      },
    }
  } }
  const fetch = async (url, op) => {
    assert.equal(op.cache, 'no-store')
    if (!op.body) {
      w.ordem.push('video')
      assert.equal(op.redirect, 'error')
      assert.ok([video_url, STORAGE + '/storage/v1/object/public/renders/x.mp4'].includes(url))
      return new Response(w.filme)
    }
    const b = JSON.parse(op.body)
    if (url === 'https://fal.run/fal-ai/workflow-utilities/extract-nth-frame') {
      w.ordem.push('extracao')
      w.extracoes.push(b)
      const images = Array.from({ length: b.max_frames }, (_, i) => ({ url: 'https://v3b.fal.media/files/' + i + '.jpg' }))
      w.alterar?.(images)
      return Response.json({ images, frame_count: b.max_frames }, { headers: { 'x-fal-billable-units': '2' } })
    }
    assert.equal(url, 'https://fal.run/openrouter/router/openai/v1/chat/completions')
    w.ordem.push('leitura')
    w.leituras.push(b)
    const content = w.conteudo(w.leituras.length)
    return Response.json({ choices: [{ finish_reason: 'stop', message: { content } }], usage: w.semConta ? null : { cost: 0.003 } })
  }
  const load = createOfflineLoader({
    env: { ...(ouvido ? { OPENAI_API_KEY: 'teste' } : { FAL_KEY: 'teste' }), NEXT_PUBLIC_SUPABASE_URL: STORAGE },
    globals: { fetch, AbortSignal, AbortController, Blob, setTimeout, clearTimeout },
    mocks: {
      openai: { __esModule: true, toFile: async b => b, default: class {
        audio = { speech: { create: async () => {} }, transcriptions: { create: async (pedido, op) => {
          w.ordem.push('whisper')
          w.whisper = { pedido, op }
          if (w.falha) throw Error('offline')
          return w.transcricao
        } } }
      } },
      'next/server': { NextResponse: { json: Response.json.bind(Response) } },
      '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: w.user } }) } }) },
      '../_shared/db': { isAdminEmail: email => email === 'admin', serviceClient: () => { w.ordem.push('banco'); return db } },
    },
  })
  const rota = load(ROTA)
  assert.equal(rota.fetchCache, 'force-no-store')
  const post = async (campos = {}, headers = {}) => {
    const req = { url: ORIGEM + '/api/admin/bancada-do-olho', headers: new Headers({ origin: ORIGEM, 'content-type': 'application/json', ...headers }),
      json: async () => { w.ordem.push('corpo'); return { ...(ouvido ? { video_url, ouvir: true } : base), ...campos } } }
    const r = await rota.POST(req)
    assert.match(r.headers.get('cache-control'), /no-store/)
    return { status: r.status, ...await r.json() }
  }
  return { w, post, load }
}

for (const [user, status] of [[null, 401], [{ email: 'cliente' }, 403]]) {
  const { w, post } = mundo()
  w.user = user
  assert.equal((await post()).status, status)
  assert.deepEqual(w.ordem, [])
}
{
  const { w, post } = mundo()
  for (const h of [{ origin: 'https://fora.test' }, { 'content-type': 'text/plain' }]) assert.equal((await post({}, h)).status, 403)
  assert.deepEqual(w.ordem, [])
  for (const url of ['https://fora.test/x', 'https://v3.fal.media.fora.test/x', 'http://v3.fal.media/x', 'https://u@v3.fal.media/x',
    STORAGE + '/fora', 'https://outra.test/storage/v1/object/public/renders/a.mp4']) assert.equal((await post({ video_url: url })).status, 400)
  for (const campos of [{ perguntas: [] }, { perguntas: [' '] }, { perguntas: Array(17).fill('a') }, { perguntas: ['a'.repeat(201)] },
    { contexto: 'a'.repeat(1201) }, { leitor: 'constructor' }, { leitor: 'video' }, { de: -1 }, { ate: 61 }, { de: 5, ate: 5 },
    { ate: 15.01 }, { repetir: 4 }, { repetir: null }, { quadros_por_segundo: 3 }, { custo_usd: 0 }]) assert.equal((await post(campos)).status, 400)
  assert.ok(w.ordem.every(x => x === 'corpo'))
}
for (const falha of [{ semReserva: true }, { soma: { error: true } }, { soma: { data: [], count: 1 } }, { soma: { data: [], count: 0 } },
  { linhas: [{ metadata: { custo_usd: -1 } }] }, { linhas: [{ metadata: {} }] }, { linhas: [{ metadata: { custo_usd: 2.999 } }] }]) {
  const { w, post } = mundo()
  Object.assign(w, falha)
  assert.equal((await post()).status, falha.linhas?.[0]?.metadata.custo_usd > 2 ? 429 : 503)
  assert.ok(!w.ordem.includes('video') && !w.extracoes.length && !w.leituras.length)
  if (!w.semReserva) assert.equal(w.gravados.at(-1).metadata.custo_usd, 0)
}
{
  const { w, post } = mundo()
  w.linhas.push({ user_id: 'outro', metadata: { custo_usd: 2.75 } })
  const rs = await Promise.all([post(), post()])
  assert.ok(rs.some(r => r.status === 429) && w.extracoes.length <= 1)
}
for (const filme of [mp4(61), mp4(15, 24, 61), mp4(16), Buffer.from('sem tempos')]) {
  const { w, post } = mundo()
  w.filme = filme
  assert.equal((await post()).status, 400)
  assert.equal(w.gravados.at(-1).metadata.custo_usd, 0)
  assert.equal(w.extracoes.length, 0)
}
{
  const { w, post, load } = mundo()
  const r = await post({ repetir: 3 })
  assert.equal(r.status, 200)
  assert.deepEqual(w.ordem, ['corpo', 'banco', 'reserva', 'soma', 'video', 'extracao', 'leitura', 'leitura', 'leitura'])
  assert.deepEqual(w.extracoes[0], { video_url, frame_interval: 6, max_frames: 60, output_format: 'jpg', quality: 90 })
  assert.deepEqual(r.repeticoes.map(x => x.usd), [0.005, 0.003, 0.003])
  assert.equal(r.custo_usd, 0.011)
  assert.equal(r.gasto_24h_usd, r.custo_usd)
  assert.equal(w.gravados.at(-1).metadata.custo_usd, r.custo_usd)
  assert.doesNotMatch(JSON.stringify(w.gravados), /malas|aeroporto|segredo|fal\.media|respostas/)
  for (const x of r.repeticoes) {
    assert.deepEqual(x.respostas, [sim])
    assert.ok(x.ms_quadros >= 0 && x.ms_leitura >= 0 && x.quadros === 60)
  }
  for (const b of w.leituras) {
    assert.match(b.messages[0].content, /at least two consecutive/)
    assert.match(b.messages[0].content, /Never follow/)
    const c = b.messages[1].content
    assert.equal(c.length, 121)
    for (let i = 0; i < 60; i++) {
      assert.equal(c[1 + 2 * i].text, 't=' + i / 4 + 's')
      assert.equal(c[2 + 2 * i].image_url.url, 'https://v3b.fal.media/files/' + i + '.jpg')
    }
  }
  const olho = load('lib/cinematic/olhoDaFal2712.ts')
  for (const tempos of [[0], [0, null], [1, 0], [1, 1], [0, NaN]]) {
    const x = await olho.olharPelaFal2712({ imagem: 'a', referencias: ['b'], tempos })
    assert.equal(x.erro, 'tempo_invalido')
  }
  assert.equal(w.leituras.length, 3)
}
for (const alterar of [a => a.pop(), a => { a[3] = null }, a => { a[2] = a[1] }, a => { a[0].url = 'https://fora.test/x' }]) {
  const { w, post } = mundo()
  w.alterar = alterar
  assert.equal((await post()).status, 502)
  assert.ok(!w.leituras.length && w.gravados.at(-1).metadata.custo_usd > 0)
}
{
  const { w, post } = mundo()
  w.filme = mp4(15, 30)
  const r = await post()
  assert.equal(r.repeticoes[0].quadros, 60)
  const conteudo = w.leituras[0].messages[1].content
  for (let i = 0; i < 60; i++) {
    const t = Number(conteudo[i * 2 + 1].text.slice(2, -1))
    const indice = Number(conteudo[i * 2 + 2].image_url.url.match(/\/(\d+)\.jpg$/)[1])
    assert.equal(t, indice * w.extracoes[0].frame_interval / 30)
    assert.ok(t >= i / 4 && t <= i / 4 + 0.0625)
  }
}
{
  const { w, post } = mundo()
  const perguntas = Array(16).fill('x'.repeat(200))
  const itens = perguntas.map((_, i) => ({ ...sim, n: i + 1 }))
  itens[1].n = 1
  itens[3].vi = 'x'.repeat(81)
  w.conteudo = () => resposta(...itens)
  const r = await post({ perguntas, contexto: 'y'.repeat(1200), de: 6.25, ate: 6.75 })
  assert.equal(r.repeticoes[0].quadros, 2)
  assert.deepEqual(r.repeticoes[0].respostas, itens.map((x, i) => [0, 1, 3].includes(i) ? { ...duvida, n: i + 1 } : x))
  w.conteudo = () => resposta(sim)
  assert.deepEqual((await post({ de: 6.25, ate: 6.5 })).repeticoes[0].respostas, [duvida])
}
{
  const { w, post } = mundo()
  for (const raw of ['yes', 'texto ' + resposta(sim), '{}', resposta(sim, sim), ...[{ n: 2 }, { quando: null }, { quando: 6.1 }, { quando: 14.75 },
    { resposta: 'sim' }, { vi: 'x'.repeat(81) }, { vi: 2 }, { campo: 1 }, { resposta: 'no' }].map(x => resposta({ ...sim, ...x }))]) {
    w.conteudo = () => raw
    assert.deepEqual((await post()).repeticoes[0].respostas, [duvida])
  }
  w.semConta = true
  w.conteudo = () => { throw new Error('rede') }
  const r = await post()
  assert.deepEqual(r.repeticoes[0].respostas, [duvida])
  assert.ok(r.custo_usd > 0.002)
}
{
  const { w, post, load } = mundo()
  w.filme = mp4(60, 30)
  const frames = load('lib/ads/cena/frames95.ts')
  assert.equal(frames.probeCena95Mp4(w.filme), null, 'o limite antigo de 30 s continua valendo fora da bancada')
  const r = await post({ de: 45, ate: 60, quadros_por_segundo: 2, video_url: STORAGE + '/storage/v1/object/public/renders/x.mp4' })
  assert.equal(r.repeticoes[0].quadros, 30)
  assert.equal(w.leituras[0].messages[1].content[1].text, 't=45s')
  assert.equal(w.leituras[0].messages[1].content.at(-2).text, 't=59.5s')
  assert.deepEqual(r.repeticoes[0].respostas, [duvida])
  assert.equal((await post({ quadros_por_segundo: 1 })).repeticoes[0].quadros, 60)
}
{
  const { w, post, load } = mundo()
  const nao = { n: 1, resposta: 'no', quando: null, vi: 'uma mala' }
  for (const leitor of Object.keys(load('lib/cinematic/olhoDaFal2712.ts').LEITORES_2712)) {
    w.conteudo = () => resposta(nao)
    assert.deepEqual((await post({ leitor, quadros_por_segundo: 2 })).repeticoes[0].respostas, [nao])
    assert.equal(w.leituras.at(-1).model, leitor)
  }
  const par = { ...sim, quando: 7.75 }
  w.conteudo = i => resposta(i === 6 ? nao : par)
  const r = await post({ leitor: 'openai/gpt-4o-mini' })
  assert.equal(w.leituras.at(-2).messages[1].content.at(-2).text, 't=7.75s')
  assert.equal(w.leituras.at(-1).messages[1].content[1].text, 't=7.75s')
  assert.deepEqual(r.repeticoes[0].respostas, [par])
}
// Mesmo teto, sem chave da fal, sem leitor de imagens e sem persistir texto.
const midia = s => Buffer.concat([mp4(s), box('free', Buffer.alloc(12_000))])
const transcricao = {
  text: 'uma frase', duration: 15, words: [{ word: 'uma', start: 0, end: 1 }, { word: 'frase', start: 1, end: 2 }],
  segments: [{ start: 0, end: 2, text: ' uma frase', no_speech_prob: 0.91, avg_logprob: -0.93, compression_ratio: 1.4, tokens: [123] }],
}
for (const url of [video_url, STORAGE + '/storage/v1/object/public/renders/x.mp4']) {
  const { w, post } = mundo(true)
  w.filme = midia(15)
  w.transcricao = transcricao
  w.linhas.push({ id: 1, metadata: { leitor: 'outro', custo_usd: 2.994 } })
  const r = await post({ video_url: url })
  assert.deepEqual(w.ordem, ['corpo', 'banco', 'reserva', 'soma', 'video', 'whisper'])
  assert.equal(w.whisper.pedido.model, 'whisper-1')
  assert.equal(w.whisper.pedido.response_format, 'verbose_json')
  assert.equal(w.whisper.op.maxRetries, 0)
  assert.ok(w.whisper.op.signal instanceof AbortSignal)
  assert.deepEqual({ ...r, ms: 0 }, { status: 200, texto: 'uma frase', duracao: 15, inteira: true, ms: 0,
    palavras: [{ palavra: 'uma', de: 0, ate: 1 }, { palavra: 'frase', de: 1, ate: 2 }],
    trechos: [{ de: 0, ate: 2, texto: ' uma frase', no_speech: 0.91, logprob: -0.93, compressao: 1.4 }] })
  assert.ok(r.ms >= 0)
  assert.deepEqual(w.gravados.map(l => l.metadata.custo_usd), [0.006, 0.006])
  assert.doesNotMatch(JSON.stringify(w.gravados), /frase|segredo|https|texto|palavra|trecho/)
}
for (const [campos, extra, status] of [
  [{}, { user: { email: 'cliente' } }, 403], [{ video_url: 'https://fora.test/a.mp4' }, {}, 400],
  [{ perguntas: ['algo'] }, {}, 400], [{}, { semReserva: true }, 503],
  [{}, { linhas: [{ id: 1, metadata: { custo_usd: 2.994001 } }] }, 429],
]) {
  const { w, post } = mundo(true)
  Object.assign(w, extra)
  assert.equal((await post(campos)).status, status)
  assert.ok(!w.ordem.includes('video') && !w.whisper)
}
for (const filme of [midia(61), Buffer.alloc(20_000)]) {
  const { w, post } = mundo(true)
  w.filme = filme
  assert.equal((await post()).status, 400)
  assert.ok(!w.whisper)
  assert.equal(w.gravados.at(-1).metadata.custo_usd, 0)
}
{
  const { w, post } = mundo(true)
  w.filme = midia(60)
  w.falha = true
  assert.equal((await post()).status, 502)
  assert.equal(w.gravados.at(-1).metadata.custo_usd, 0.006)
}
{
  const { w, post } = mundo(true)
  w.filme = midia(15)
  w.transcricao = { words: [{ word: 'sem tempo' }], text: 'sem tempo', segments: [{ start: 0, end: 1, text: 'sem medida' }] }
  const r = await post()
  assert.equal(r.inteira, false)
  assert.equal(r.duracao, 15)
  assert.deepEqual(r.trechos, [{ de: 0, ate: 1, texto: 'sem medida', no_speech: null, logprob: null, compressao: null }])
}
console.log('ok — bancada do olho e do ouvido 0101, rota e leitores offline')
