// OFICINA-OMNI-0101 — sem rede, banco ou modelo de verdade.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const R = 'app/api/admin/oficina-omni/route.ts'
const CASA = 'https://p.supabase.co/storage/v1/object/public/renders/u/f.mp4', FAL = 'https://v3b.fal.media/files/b/x.mp4', ID = '01a2d004-5f93-7e43-92bf-09e011914942'
const mundo = (troca = (s) => s, chave = 'fixture') => {
  const w = { user: { id: 'u1', email: 'admin' }, linhas: [], gravadas: [], envios: [], semReserva: false, leitura: null, filtros: [], erro: null, estado: { status: 'COMPLETED', metrics: { inference_time: 41.5 } } }
  const q = { select: () => q, eq: (k, v) => { w.filtros.push([k, v]); return q }, gte: () => q,
    limit: async () => w.leitura ?? { data: [...w.linhas, ...w.gravadas], error: null },
    insert: (l) => ({ select: () => ({ single: async () => { if (w.semReserva) return { error: {} }; w.gravadas.push(l); return { data: { id: w.gravadas.length }, error: null } } }) }),
    update: (l) => ({ eq: async (k, id) => { w.gravadas[id - 1] = { ...w.gravadas[id - 1], ...l }; return { error: null } } }) }
  const env = { NEXT_PUBLIC_SUPABASE_URL: 'https://p.supabase.co', FAL_KEY: chave }
  const load = createOfflineLoader({ source: (p, t) => (p === R ? troca(t) : t), env, globals: { setTimeout, clearTimeout, URL, Response }, mocks: {
    'next/server': { NextResponse: { json: (body, o) => ({ body, status: o?.status ?? 200 }) } },
    '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: w.user }, error: null }) } }) },
    '../_shared/db': { isAdminEmail: (e) => e === 'admin', serviceClient: () => ({ from: () => q }) },
    '@fal-ai/client': { fal: { config() {}, queue: {
      submit: async (modelo, { input }) => { w.envios.push([modelo, JSON.parse(JSON.stringify(input))]); if (w.erro) throw w.erro; return { request_id: ID } },
      status: async () => w.estado, result: async () => { if (w.erro) throw w.erro; return { data: { video: { url: FAL } } } } } } },
  } })
  const post = (body, h = {}) => load(R).POST({ url: 'https://www.example.test/api', headers: new Headers({ 'content-type': 'application/json', origin: 'https://www.example.test', ...h }), json: async () => body })
  const get = (s) => load(R).GET({ url: 'https://www.example.test/api?' + s })
  return { w, post, get }
}
const foto = { acao: 'foto', prompt: 'A robot walks.', image_url: CASA, duration: 15, resolution: '360p' }
const M = 'google/gemini-omni-flash/v1.2/'

async function provar(troca) {
  for (const [corpo, modelo, input, usd] of [
    [foto, 'image-to-video', { prompt: 'A robot walks.', image_url: CASA, duration: 15, resolution: '360p', aspect_ratio: '9:16' }, 0.4095],
    [{ ...foto, end_image_url: FAL, duration: 10 }, 'image-to-video', { prompt: 'A robot walks.', image_url: CASA, end_image_url: FAL, duration: 10, resolution: '360p', aspect_ratio: '9:16' }, 0.273],
    [{ acao: 'referencia', prompt: 'x', image_urls: [CASA, FAL], duration: 15, resolution: '720p' }, 'reference-to-video', { prompt: 'x', image_urls: [CASA, FAL], duration: 15, resolution: '720p', aspect_ratio: '9:16' }, 1.2285],
    [{ acao: 'cortar', video_url: FAL, end_time: 14.95 }, 'fal-ai/workflow-utilities/trim-video', { video_url: FAL, start_time: 0, end_time: 14.95 }, 0.01],
    [{ acao: 'ampliar', video_url: FAL, resolution: '720p' }, 'upscale', { video_url: FAL, resolution: '720p' }, 0.615],
    [{ acao: 'ampliar', video_url: FAL, resolution: '1080p' }, 'upscale', { video_url: FAL, resolution: '1080p' }, 1.2285],
    [{ acao: 'editar', prompt: 'Remove the second bag.', video_url: CASA, resolution: '720p' }, 'edit', { prompt: 'Remove the second bag.', video_url: CASA, resolution: '720p' }, 1.2285],
    [{ acao: 'continuar', prompt: 'It goes on.', video_url: CASA, duration: 10, resolution: '360p' }, 'extend', { prompt: 'It goes on.', video_url: CASA, duration: 10, resolution: '360p' }, 0.273],
  ]) {
    const { w, post } = mundo(troca), r = await post(corpo)
    assert.equal(r.status, 200, JSON.stringify(r.body))
    assert.deepEqual(w.envios, [[modelo.includes('/') ? modelo : M + modelo, input]])
    assert.deepEqual([r.body.request_id, r.body.est_usd, r.body.gasto_24h_usd], [ID, usd, usd])
    assert.deepEqual(JSON.parse(JSON.stringify(w.gravadas[0].metadata)), { acao: corpo.acao, custo_usd: usd, request_id: ID })
    assert.ok(w.filtros.some(([k, v]) => k === 'user_id' && v === 'u1'), 'a soma só conta o que o administrador anotou')
  }
  let { w, post, get } = mundo(troca)
  for (const ruim of [{ acao: 'apagar' }, { acao: '__proto__' }, { resolution: '1080p' }, { resolution: '4k' }, { duration: 16 }, { duration: 2 }, { duration: 7.5 }, { end_image_url: FAL }, { prompt: ' ' }, { prompt: 'a'.repeat(6001) },
    { image_url: 'https://evil.example/x.png' }, { image_url: 'https://v3.fal.media.evil.example/x.png' }, { image_url: 'https://p.supabase.co.evil.example/storage/v1/object/public/x' }, { image_url: 'https://p.supabase.co/storage/v1/object/public/../../../auth/v1/x' }, { image_url: 'http://v3.fal.media/x' }, { video_url: CASA }, { seed: 1 }]) {
    assert.equal((await post({ ...foto, ...ruim })).status, 400, JSON.stringify(ruim))
  }
  assert.equal((await post({ acao: 'continuar', prompt: 'x', video_url: CASA, duration: 11, resolution: '360p' })).status, 400)
  assert.equal((await post({ acao: 'referencia', prompt: 'x', image_urls: [CASA, CASA, CASA, CASA], duration: 5, resolution: '360p' })).status, 400)
  for (const ruim of [{ end_time: 0 }, { end_time: 61 }, { end_time: '9' }, { end_time: NaN }, { video_url: 'https://evil.example/v.mp4' }, { resolution: '720p' }]) assert.equal((await post({ acao: 'cortar', video_url: FAL, end_time: 14.95, ...ruim })).status, 400, JSON.stringify(ruim))
  assert.equal((await post(null)).status, 400)
  assert.deepEqual([w.envios.length, w.gravadas.length], [0, 0])
  // Quem não é da casa não gasta, não grava e não lê.
  for (const [user, status] of [[null, 401], [{ id: 'c', email: 'cliente@example.test' }, 403]]) {
    ({ w, post, get } = mundo(troca)); w.user = user
    assert.equal((await post(foto)).status, status)
    assert.equal((await get('acao=foto&request_id=' + ID)).status, status)
    assert.deepEqual([w.envios.length, w.gravadas.length], [0, 0])
  }
  ({ w, post } = mundo(troca))
  assert.equal((await post(foto, { origin: 'https://outro.test' })).status, 403)
  // Dinheiro: no teto passa, um milésimo acima não; sem ler ou sem anotar, fecha.
  w.linhas = [{ metadata: { custo_usd: 14.5905 } }]
  assert.equal((await post(foto)).status, 200)
  ;({ w, post } = mundo(troca)); w.linhas = [{ metadata: { custo_usd: 14.5915 } }]
  let r = await post(foto)
  assert.equal(r.status, 429); assert.equal(r.body.gasto_24h_usd, 14.5915); assert.equal(w.gravadas[0].metadata.custo_usd, 0)
  for (const torta of [{ metadata: {} }, { metadata: { custo_usd: -50 } }]) { ({ w, post } = mundo(troca)); w.linhas = [torta]; assert.equal((await post(foto)).status, 429) }
  ;({ w, post } = mundo(troca)); w.leitura = { data: null, error: {} }; assert.equal((await post(foto)).status, 503); assert.equal(w.envios.length, 0)
  ;({ w, post } = mundo(troca)); w.semReserva = true; assert.equal((await post(foto)).status, 503); assert.equal(w.envios.length, 0)
  ;({ w, post } = mundo(troca, '')); assert.equal((await post(foto)).status, 503); assert.equal(w.gravadas.length, 0)
  // Recusa do fornecedor não custa; silêncio fica anotado.
  ;({ w, post } = mundo(troca)); w.erro = Object.assign(new Error('Unprocessable'), { status: 422, body: { detail: 'bad' } })
  r = await post(foto); assert.equal(r.status, 502); assert.equal(w.gravadas[0].metadata.custo_usd, 0)
  ;({ w, post } = mundo(troca)); w.erro = new Error('fetch failed')
  r = await post(foto); assert.equal(r.status, 502); assert.equal(w.gravadas[0].metadata.custo_usd, 0.4095)
  // Leitura do resultado.
  ;({ w, get } = mundo(troca))
  assert.deepEqual({ ...(await get('acao=ampliar&request_id=' + ID)).body }, { status: 'COMPLETED', video_url: FAL, motor_s: 41.5 })
  w.estado = { status: 'IN_PROGRESS' }; assert.equal((await get('acao=foto&request_id=' + ID)).body.video_url, null)
  w.estado = { status: 'COMPLETED' }; w.erro = new Error('content_policy'); assert.equal((await get('acao=foto&request_id=' + ID)).body.status, 'failed')
  // Ampliadores candidatos: conta e teto próprios, e o resultado é lido no modelo certo.
  const B = 'fal-ai/bytedance-upscaler/upscale/video', F = 'fal-ai/flashvsr/upscale/video'
  for (const [ampliador, modelo, extra, usd] of [
    ['bytedance_fast', B, { target_resolution: '1080p', target_fps: 24, enhancement_preset: 'aigc', enhancement_tier: 'fast' }, 0.11],
    ['bytedance_pro', B, { target_resolution: '1080p', target_fps: 24, enhancement_preset: 'aigc', enhancement_tier: 'pro' }, 1.09],
    ['flashvsr_3x', F, { upscale_factor: 3, acceleration: 'full', preserve_audio: true }, 0.38]]) {
    ({ w, post } = mundo(troca)); r = await post({ acao: 'nitidez', video_url: FAL, ampliador })
    assert.equal(r.status, 200)
    assert.deepEqual(w.envios, [[modelo, { ...extra, video_url: FAL }]])
    assert.deepEqual([w.gravadas[0].name, w.gravadas[0].metadata.custo_usd, w.gravadas[0].metadata.ampliador], ['oficina_nitidez_0101', usd, ampliador])
    assert.ok(w.filtros.some(([k, v]) => k === 'name' && v === 'oficina_nitidez_0101'))
  }
  ({ w, post, get } = mundo(troca)); w.linhas = [{ metadata: { custo_usd: 2.9 } }]
  assert.equal((await post({ acao: 'nitidez', video_url: FAL, ampliador: 'bytedance' })).status, 429)
  for (const ruim of [{ ampliador: 'outro' }, { ampliador: '__proto__' }, { video_url: 'https://evil.example/v.mp4' }, { resolution: '720p' }])
    assert.equal((await post({ acao: 'nitidez', video_url: FAL, ampliador: 'bytedance', ...ruim })).status, 400)
  assert.equal((await get('acao=nitidez&ampliador=flashvsr_2x&request_id=' + ID)).body.status, 'COMPLETED')
  for (const s of ['acao=nitidez&request_id=' + ID, 'acao=nitidez&ampliador=x&request_id=' + ID, 'acao=x&request_id=' + ID, 'acao=foto&request_id=../../x', 'acao=foto']) assert.equal((await get(s)).status, 400)
}
await provar()
const fonte = readFileSync(new URL('../' + R, import.meta.url), 'utf8').replace(/\r\n/g, '\n')
const mutantes = [
  ["isAdminEmail(user.email) ? { id: user.id } : nao('forbidden', 403)", '({ id: user.id })'],
  ["|| !midias.every(daCasa)", ''],
  ["u.hostname.endsWith('.fal.media')", "u.hostname.includes('fal.media')"],
  ["if (gasto > teto)", 'if (false)'],
  ["const TETO_NITIDEZ_USD = 3", 'const TETO_NITIDEZ_USD = 4'],
  ['const TETO_24H_USD = 15', 'const TETO_24H_USD = 16'],
  ["&& x.metadata.custo_usd >= 0", ''],
  [".eq('user_id', quem.id)", ''],
  ["if (linha === null) return nao('gasto_ilegivel', 503)", ''],
  ["if (!lido) { await fechar(0); return nao('gasto_ilegivel', 503) }", 'if (!lido) return nao("x", 500)'],
  ["if (Object.keys(b).some((k) => !campos.includes(k))) return 'campo_a_mais'", ''],
  ["b.acao === 'continuar' || b.end_image_url !== undefined ? 10 : 15", '15'],
  ["'360p': 0.0273", "'360p': 0.0173"],
  ["'720p': 0.041", "'720p': 0.0273"],
  ["!(b.end_time >= 1 && b.end_time <= 60)", 'false'],
  ["return daCasa(b.video_url) ? {", 'return true ? {'],
  ["=== 'number') await fechar(0)", "=== 'number') await 0"],
  ["if (typeof (e as { status?: unknown } | null)?.status === 'number')", 'if (true)'],
  ["(origin && origin !== new URL(req.url).origin)", 'false'],
]
for (const [a, b] of mutantes) {
  assert.equal(fonte.split(a).length, 2, 'âncora única: ' + a)
  await assert.rejects(provar((t) => t.replace(/\r\n/g, '\n').replace(a, () => b)), undefined, 'sobreviveu: ' + a)
}
console.log('OK OFICINA-OMNI-0101 ·', mutantes.length, 'contraprovas')
