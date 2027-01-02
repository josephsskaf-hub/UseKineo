import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { isAdminEmail, serviceClient } from '../_shared/db'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const maxDuration = 120

const EVENTO = 'bancada_de_foto_0101'
const TETO = 2500 // milésimos de dólar, em 24 h (era 2000; CEO 02/01: dez fotos para a troca de motor)
const headers = { 'Cache-Control': 'private, no-store' }
const nao = (error: string, status: number, extra: object = {}) => NextResponse.json({ error, ...extra }, { status, headers })
const campos = new Set(['modelo', 'prompt', 'image_urls', 'consistent_edit', 'size', 'expand', 'seed'])

function endereco(valor: unknown): valor is string {
  if (typeof valor !== 'string' || valor.length > 4096 || /[\s\\]/.test(valor)) return false
  try {
    const u = new URL(valor)
    if (u.protocol !== 'https:' || u.username || u.password || u.port || u.hash) return false
    return /(^|\.)fal\.media$/.test(u.hostname) || (u.origin === process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, '') &&
      /^\/storage\/v1\/object\/(?:public|sign)\/[^/]+\/.+/.test(u.pathname))
  } catch { return false }
}

function preparar(b: Record<string, unknown>) {
  const { modelo, prompt, image_urls: fotos = [], consistent_edit = false, size = 'vertical', expand = false, seed } = b
  if (Object.keys(b).some(k => !campos.has(k))) return 'campo_a_mais'
  if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > 10000 || Array.from(prompt).length > 5000) return 'prompt'
  if (!Array.isArray(fotos) || fotos.length > 4 || !fotos.every(endereco)) return 'image_urls'
  if (typeof consistent_edit !== 'boolean' || (consistent_edit && modelo !== 'qwen-edit')) return 'consistent_edit'
  if (typeof expand !== 'boolean' || (expand && (modelo === 'flux-dev' || modelo === 'nano-banana-pro'))) return 'expand'
  if (seed !== undefined && (typeof seed !== 'number' || !Number.isInteger(seed) || seed < 0 || seed > 2147483647)) return 'seed'
  if (size !== 'vertical' && size !== 'quadrado' && size !== 'deitado') return 'size'
  const aspect_ratio = size === 'vertical' ? '9:16' : size === 'quadrado' ? '1:1' : '16:9'
  const base = { prompt, num_images: 1, ...(seed !== undefined && { seed }) }
  const image_urls = fotos.map(f => new URL(f).href)
  switch (modelo) {
    case 'qwen-edit':
    case 'qwen-texto': {
      if ((modelo === 'qwen-edit') !== (fotos.length > 0)) return 'image_urls'
      // Dimensões explícitas, inclusive na edição. Automático poderia passar de 2.250.000 pixels.
      const image_size = size === 'vertical' ? { width: 864, height: 1536 } : size === 'quadrado'
        ? { width: 1024, height: 1024 } : { width: 1536, height: 864 }
      const entrada = { ...base, image_size, enable_safety_checker: true, enable_prompt_expansion: expand,
        ...(modelo === 'qwen-edit' && { image_urls, consistent_edit }) }
      return { modelo, endpoint: 'alibaba/qwen-image-3.5/' + (fotos.length ? 'edit' : 'text-to-image'), entrada, custo: 12 + 8 * fotos.length }
    }
    case 'flux-dev': {
      if (fotos.length) return 'image_urls'
      // FLUX arredonda o custo para cima por MP. Cada formato fica dentro do primeiro MP.
      const image_size = size === 'vertical' ? { width: 720, height: 1280 } : size === 'quadrado'
        ? { width: 960, height: 960 } : { width: 1280, height: 720 }
      return { modelo, endpoint: 'fal-ai/flux/dev', entrada: { ...base, image_size, enable_safety_checker: true }, custo: 25 }
    }
    case 'kontext':
      if (fotos.length !== 1) return 'image_urls'
      return { modelo, endpoint: 'fal-ai/flux-pro/kontext', custo: 40,
        entrada: { ...base, image_url: image_urls[0], aspect_ratio, safety_tolerance: '2', enhance_prompt: expand } }
    case 'nano-banana-pro':
      if (Array.from(prompt.trim()).length < 3) return 'prompt'
      return { modelo, endpoint: 'fal-ai/nano-banana-pro' + (fotos.length ? '/edit' : ''), custo: 150,
        entrada: { ...base, aspect_ratio, resolution: '1K', safety_tolerance: '2', limit_generations: true,
          enable_web_search: false, ...(fotos.length > 0 && { image_urls }) } }
    default: return 'modelo'
  }
}

export async function POST(req: Request) {
  const origin = req.headers.get('origin')
  if ((origin !== null && origin !== new URL(req.url).origin) || req.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') return nao('forbidden', 403)
  const { data: { user }, error } = await createClient().auth.getUser()
  if (error || !user || !isAdminEmail(user.email)) return nao('not_found', 404)
  const b = await req.json().catch(() => null)
  if (!b || typeof b !== 'object' || Array.isArray(b)) return nao('corpo', 400)
  const pedido = preparar(b)
  if (typeof pedido === 'string') return nao(pedido, 400)
  const { modelo, endpoint, entrada, custo } = pedido
  const db = serviceClient(), chave = process.env.FAL_KEY
  if (!db || !chave) return nao('indisponivel', 503)

  // A soma global precisa enxergar a própria reserva e todas as outras, inclusive as em andamento.
  const metadata = (mil: number, ms = 0) => ({ modelo, ms, custo_usd: mil / 1000 })
  const id = await Promise.resolve(db.from('events').insert({ name: EVENTO, path: '/api/admin/bancada-de-foto',
    user_id: user.id, metadata: metadata(custo) }).select('id').single()).then(r => r.error ? null : r.data?.id, () => null)
  if (id == null) return nao('gasto_ilegivel', 503)
  const fechar = (mil: number, ms = 0) => Promise.resolve(db.from('events').update({ metadata: metadata(mil, ms) }).eq('id', id)).catch(() => undefined)
  const linhas = await Promise.resolve(db.from('events').select('id,metadata', { count: 'exact' }).eq('name', EVENTO)
    .gte('created_at', new Date(Date.now() - 86_400_000).toISOString()).limit(1000))
    .then(r => r.error || !Array.isArray(r.data) || r.count !== r.data.length ? null : r.data, () => null)
  if (!linhas?.some(l => l.id === id && l.metadata?.custo_usd === custo / 1000)) {
    await fechar(0)
    return nao('gasto_ilegivel', 503)
  }
  let gasto = 0
  for (const linha of linhas) {
    const valor = linha.metadata?.custo_usd
    if (typeof valor !== 'number' || !Number.isFinite(valor) || valor < 0) {
      await fechar(0)
      return nao('gasto_ilegivel', 503)
    }
    gasto += Math.round(valor * 1000)
  }
  if (gasto > TETO) {
    await fechar(0)
    return nao('teto_do_dia', 429, { teto_usd: TETO / 1000, gasto_24h_usd: (gasto - custo) / 1000, este_pedido_usd: custo / 1000 })
  }

  // Um único envio. Timeout, filtro ou retorno ilegível não liberam uma possível cobrança.
  const inicio = Date.now(), prazo = AbortSignal.timeout(100_000)
  const conta = { custo_usd: custo / 1000, gasto_24h_usd: gasto / 1000 }
  try {
    const r = await fetch('https://fal.run/' + endpoint, {
      method: 'POST', headers: { Authorization: 'Key ' + chave, 'Content-Type': 'application/json' },
      body: JSON.stringify(entrada), cache: 'no-store', redirect: 'error', signal: prazo,
    })
    if (!r.ok) return nao('fornecedor_http_' + r.status, 502, conta)
    const saida = await r.json()
    if (saida?.has_nsfw_concepts?.includes(true)) return nao('foto_bloqueada', 422, conta)
    const url = saida?.images?.[0]?.url
    if (!endereco(url)) return nao('fornecedor_sem_foto', 502, conta)
    return NextResponse.json({ url, ms: Date.now() - inicio, ...conta, entrada }, { headers })
  } catch {
    return prazo.aborted ? nao('fornecedor_timeout', 504, conta) : nao('fornecedor_falhou', 502, conta)
  } finally {
    await fechar(custo, Date.now() - inicio)
  }
}
