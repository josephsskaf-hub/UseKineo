// node scripts/test-bancada-de-foto-0101.mjs — fal e Supabase em memória.
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const origem = 'https://kineo.test', storage = 'https://projeto.supabase.co'
const foto = storage + '/storage/v1/object/public/renders/privada.jpg'
const url = 'https://v3b.fal.media/files/foto.png'
const prompt = 'Keep the same table and change only the napkin.'
const evento = 'bancada_de_foto_0101'
const editar = { modelo: 'qwen-edit', prompt, image_urls: [foto] }
function bancada() {
  const w = { email: 'casa', eventos: [], chamadas: [], ordem: [], agora: 1800000000000 }
  const db = { from(t) {
    assert.equal(t, 'events')
    return {
      insert(row) {
        assert.equal(row.name, evento)
        w.ordem.push('reservou')
        const id = w.eventos.length + 1
        if (!w.falha) w.eventos.push({ ...row, id, quando: w.agora })
        return { select: () => ({ single: async () => w.falha ? { error: true } : { data: { id } } }) }
      },
      select(cols, opts) {
        assert.equal(opts.count, 'exact')
        w.ordem.push('somou')
        return { eq(k, v) {
          assert.deepEqual([k, v], ['name', evento])
          return { gte(campo, data) {
            assert.equal(campo, 'created_at')
            assert.equal(Date.parse(data), w.agora - 86400000)
            const linhas = w.eventos.filter(e => e.quando >= Date.parse(data))
            return { limit: async n => w.soma ?? { count: linhas.length, data: structuredClone(linhas.slice(0, n)) } }
          } }
        } }
      },
      update(row) {
        return { eq: async (k, id) => {
          assert.equal(k, 'id')
          Object.assign(w.eventos.find(r => r.id === id), row)
        } }
      },
    }
  } }
  const load = createOfflineLoader({
    env: { FAL_KEY: 'teste', NEXT_PUBLIC_SUPABASE_URL: storage },
    globals: { AbortSignal, Date: class extends Date { static now() { return w.agora } },
      fetch: async (endpoint, op) => {
        w.ordem.push('enviou')
        w.chamadas.push({ endpoint, corpo: JSON.parse(op.body) })
        assert.equal(op.method, 'POST')
        assert.equal(op.redirect, 'error')
        assert.equal(op.headers.Authorization, 'Key teste')
        w.agora += 425
        return w.responder ? w.responder() : Response.json({ images: [{ url }] })
      } },
    mocks: {
      'next/server': { NextResponse: Response },
      '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: { id: 'u', email: w.email } } }) } }) },
      '../_shared/db': { isAdminEmail: e => e === 'casa', serviceClient: () => db },
    },
  })
  const rota = load('app/api/admin/bancada-de-foto/route.ts')
  assert.equal(rota.GET, undefined)
  w.post = async (body, status = 200, origin = origem) => {
    const r = await rota.POST(new Request(origem + '/api/admin/bancada-de-foto', {
      method: 'POST', headers: { origin, 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    }))
    const json = await r.json()
    assert.equal(r.status, status, JSON.stringify(json))
    assert.equal(r.headers.get('cache-control'), 'private, no-store')
    return json
  }
  return w
}

const bloqueio = bancada()
bloqueio.email = 'cliente'
await bloqueio.post(editar, 404)
bloqueio.email = 'casa'
await bloqueio.post(editar, 403, 'https://fora.test')
for (const x of ['http://fal.media/files/x', 'https://fora.test/x', 'https://fal.media.fora.test/x',
  'https://fora.test@fal.media/x', 'https://outro.supabase.co/storage/v1/object/public/f/x', storage + '/auth/v1/x']) {
  await bloqueio.post({ ...editar, image_urls: [foto, x] }, 400)
}
for (const extra of [{ image_urls: [] }, { image_urls: Array(5).fill(url) }, { modelo: 'flux-dev' }, { modelo: 'qwen-texto' },
  { modelo: 'kontext', image_urls: [foto, url] }, { modelo: 'constructor' }, { seed: 2147483648 }, { size: '4K' },
  { expand: 1 }, { consistent_edit: 'true' }, { prompt: ' ' }, { enable_safety_checker: false }, { num_images: 2 }]) {
  await bloqueio.post({ ...editar, ...extra }, 400)
}
assert.deepEqual(bloqueio.ordem, [])
console.log('PASS cliente 404, origem, endereços, quantidade e campos')

// Corpos fechados, inclusive chaves ausentes, dos Input Schemas em
// https://fal.ai/models/<endpoint>/llms.txt (01/01/2027). Não importar os construtores da rota.
const comum = { prompt, num_images: 1 }
const qwen = { ...comum, enable_safety_checker: true, enable_prompt_expansion: false, image_size: { width: 864, height: 1536 } }
const nano = { ...comum, resolution: '1K', enable_web_search: false, limit_generations: true, safety_tolerance: '2', aspect_ratio: '9:16' }
const quatro = [foto, url, 'https://fal.media/files/b.jpg', storage + '/storage/v1/object/sign/privado/a.png?token=teste']
for (const [pedido, caminho, custo, esperado] of [
  [editar, 'alibaba/qwen-image-3.5/edit', 0.020, { ...qwen, image_urls: [foto], consistent_edit: false }],
  [{ ...editar, consistent_edit: true, seed: 0, image_urls: quatro, expand: true }, 'alibaba/qwen-image-3.5/edit', 0.044,
    { ...qwen, seed: 0, image_urls: quatro, enable_prompt_expansion: true, consistent_edit: true }],
  [{ modelo: 'qwen-texto', prompt, size: 'quadrado' }, 'alibaba/qwen-image-3.5/text-to-image', 0.012,
    { ...qwen, image_size: { width: 1024, height: 1024 } }],
  [{ modelo: 'flux-dev', prompt, size: 'deitado' }, 'fal-ai/flux/dev', 0.025,
    { ...comum, image_size: { width: 1280, height: 720 }, enable_safety_checker: true }],
  [{ ...editar, modelo: 'kontext', seed: 47 }, 'fal-ai/flux-pro/kontext', 0.040,
    { ...comum, seed: 47, image_url: foto, aspect_ratio: '9:16', safety_tolerance: '2', enhance_prompt: false }],
  [{ modelo: 'nano-banana-pro', prompt }, 'fal-ai/nano-banana-pro', 0.150, nano],
  [{ ...editar, modelo: 'nano-banana-pro', size: 'deitado' }, 'fal-ai/nano-banana-pro/edit', 0.150,
    { ...nano, aspect_ratio: '16:9', image_urls: [foto] }],
]) {
  const w = bancada(), r = await w.post(pedido)
  assert.deepEqual(w.ordem, ['reservou', 'somou', 'enviou'])
  assert.deepEqual(w.chamadas, [{ endpoint: 'https://fal.run/' + caminho, corpo: esperado }])
  assert.deepEqual(r, { url, ms: 425, entrada: esperado, custo_usd: custo, gasto_24h_usd: custo })
  assert.deepEqual(structuredClone(w.eventos[0].metadata), { modelo: pedido.modelo, ms: 425, custo_usd: custo })
  assert.ok(!JSON.stringify(w.eventos).includes(prompt) && !JSON.stringify(w.eventos).includes(foto))
}
console.log('PASS seis endpoints, schemas, preço, uma foto, segurança e evento sem texto ou endereço')

for (const erro of [{ falha: true }, { soma: { data: [], count: 0 } }, { soma: { count: 2, data: [{ id: 1, metadata: { custo_usd: 0.02 } }] } }]) {
  const w = Object.assign(bancada(), erro)
  await w.post(editar, 503)
  assert.equal(w.chamadas.length, 0)
}
const w = bancada()
w.eventos.push({ id: 1, quando: w.agora, metadata: { custo_usd: 2.48 } })
w.responder = () => new Response(prompt, { status: 503 })
const falhou = await w.post(editar, 502)
assert.equal(falhou.error, 'fornecedor_http_503')
assert.equal(falhou.gasto_24h_usd, 2.5)
assert.equal(w.eventos[1].metadata.custo_usd, 0.02)
assert.equal((await w.post(editar, 429)).gasto_24h_usd, 2.5)
assert.equal(w.chamadas.length, 1)
w.agora += 86400001
w.responder = null
assert.equal((await w.post(editar)).gasto_24h_usd, 0.02)
const corrida = bancada()
corrida.eventos.push({ id: 1, quando: corrida.agora, metadata: { custo_usd: 2.48 } })
let terminar, iniciou
const aguardando = new Promise(resolve => { iniciou = resolve })
corrida.responder = () => new Promise(resolve => { terminar = resolve; iniciou() })
const emCurso = corrida.post(editar)
await aguardando
await corrida.post(editar, 429)
terminar(Response.json({ images: [{ url }] }))
await emCurso
assert.equal(corrida.chamadas.length, 1)
const filtro = bancada()
filtro.responder = () => Response.json({ images: [{ url }], has_nsfw_concepts: [true] })
assert.equal((await filtro.post(editar, 422)).error, 'foto_bloqueada')
console.log('PASS reserva antes do envio, falha cobrada, janela de 24 h, teto compartilhado e filtro')
