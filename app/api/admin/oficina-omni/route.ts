// OFICINA-OMNI-0101 — rascunho, ampliação, conserto e continuação de um vídeo, medidos com material nosso ANTES de ir ao ar.
// Só administrador; mídia só do nosso storage ou da fal. Não toca em crédito de ninguém e não é chamada por nenhuma tela.
//   POST { acao, prompt?, image_url?, end_image_url?, image_urls?, video_url?, duration?, end_time?, resolution } → { acao, request_id, est_usd, gasto_24h_usd }
//   GET  ?acao=…&request_id=…  → { status, video_url, motor_s } | { status: 'failed', error }
// Campos e preços lidos em 01/01/2027 na ficha pública de cada função do modelo.
import { NextResponse } from 'next/server'
import { fal } from '@fal-ai/client'
import { createClient } from '@/lib/supabase/server'
import { isAdminEmail, serviceClient } from '../_shared/db'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const maxDuration = 30

const EVENTO = 'oficina_omni_0101'
const TETO_24H_USD = 15
const MOTOR = 'google/gemini-omni-flash/v1.2/'
const SEGUNDO_USD = { '360p': 0.0273, '720p': 0.0819 }
// A ampliação custa pelo salto. Sem saber o tamanho de entrada, vale o salto mais caro até 1080p.
const AMPLIAR_USD = { '720p': 0.041, '1080p': 0.0819 }
// O motor devolve 15,04 s e as outras funções só aceitam até 15,0: o corte é no servidor, cobrado por segundo de máquina.
const MODELOS: Record<string, string> = { foto: MOTOR + 'image-to-video', referencia: MOTOR + 'reference-to-video', ampliar: MOTOR + 'upscale', editar: MOTOR + 'edit', continuar: MOTOR + 'extend',
  cortar: 'fal-ai/workflow-utilities/trim-video' }
const CORTE_USD = 0.01
// Ampliadores candidatos: recebem o rascunho de 15,04 s inteiro. Conta e teto próprios, para não disputar com a gravação.
const EVENTO_NITIDEZ = 'oficina_nitidez_0101'
const TETO_NITIDEZ_USD = 3
const BYTEDANCE = 'fal-ai/bytedance-upscaler/upscale/video', FLASH = 'fal-ai/flashvsr/upscale/video'
const daByteDance = (enhancement_tier: string, usd: number) => ({ modelo: BYTEDANCE, usd,
  input: { target_resolution: '1080p', target_fps: 24, enhancement_preset: 'aigc', enhancement_tier } })
const NITIDEZ: Record<string, { modelo: string; input: Record<string, unknown>; usd: number }> = {
  bytedance_fast: daByteDance('fast', 0.11), bytedance: daByteDance('standard', 0.11), bytedance_pro: daByteDance('pro', 1.09),
  flashvsr_2x: { modelo: FLASH, input: { upscale_factor: 2, acceleration: 'high', preserve_audio: true }, usd: 0.17 },
  flashvsr_3x: { modelo: FLASH, input: { upscale_factor: 3, acceleration: 'full', preserve_audio: true }, usd: 0.38 },
}
const tem = (o: object, k: unknown): k is string => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k)

const headers = { 'Cache-Control': 'private, no-store' }
const nao = (error: string, status: number, extra: object = {}) => NextResponse.json({ error, ...extra }, { status, headers })

function daCasa(raw: unknown): raw is string {
  if (typeof raw !== 'string' || raw.length > 1_000) return false
  const base = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '') + '/storage/v1/object/public/'
  try {
    const u = new URL(raw)
    if (u.protocol !== 'https:' || u.username || u.password || u.port) return false
    return (base.startsWith('https://') && u.href.startsWith(base)) || u.hostname === 'fal.media' || u.hostname.endsWith('.fal.media')
  } catch {
    return false
  }
}

type Pedido = { modelo: string; input: Record<string, unknown>; usd: number; nitidez?: string }
/** Monta a entrada exata da função pedida. Campo que não é dela é recusado, para nada ir diferente do que se leu. */
function montar(b: Record<string, unknown>): Pedido | string {
  if (b.acao === 'nitidez') {
    if (Object.keys(b).some((k) => !['acao', 'video_url', 'ampliador'].includes(k))) return 'campo_a_mais'
    if (!tem(NITIDEZ, b.ampliador)) return 'ampliador'
    const n = NITIDEZ[b.ampliador]
    return !daCasa(b.video_url) ? 'midia' : { ...n, input: { ...n.input, video_url: b.video_url }, nitidez: b.ampliador }
  }
  if (!tem(MODELOS, b.acao)) return 'acao'
  if (b.acao === 'cortar') {
    if (Object.keys(b).some((k) => !['acao', 'video_url', 'end_time'].includes(k))) return 'campo_a_mais'
    if (typeof b.end_time !== 'number' || !(b.end_time >= 1 && b.end_time <= 60)) return 'end_time'
    return daCasa(b.video_url) ? { modelo: MODELOS.cortar, input: { video_url: b.video_url, start_time: 0, end_time: b.end_time }, usd: CORTE_USD } : 'midia'
  }
  const grava = b.acao === 'foto' || b.acao === 'referencia', amplia = b.acao === 'ampliar'
  const campos = ['acao', 'resolution', ...(amplia ? [] : ['prompt']), ...(grava || b.acao === 'continuar' ? ['duration'] : []),
    ...(b.acao === 'foto' ? ['image_url', 'end_image_url'] : b.acao === 'referencia' ? ['image_urls'] : ['video_url'])]
  if (Object.keys(b).some((k) => !campos.includes(k))) return 'campo_a_mais'
  const precos: Record<string, number> = amplia ? AMPLIAR_USD : SEGUNDO_USD
  if (!tem(precos, b.resolution)) return 'resolution'
  if (!amplia && !(typeof b.prompt === 'string' && b.prompt.trim() && b.prompt.length <= 6_000)) return 'prompt'
  let segundos = 15 // editar e ampliar cobram o vídeo inteiro, de até 15 s
  if (campos.includes('duration')) {
    const teto = b.acao === 'continuar' || b.end_image_url !== undefined ? 10 : 15
    if (typeof b.duration !== 'number' || !Number.isInteger(b.duration) || b.duration < 3 || b.duration > teto) return 'duration'
    segundos = b.duration
  }
  const midias = b.acao === 'referencia' ? b.image_urls : [b.acao === 'foto' ? b.image_url : b.video_url, ...(b.end_image_url === undefined ? [] : [b.end_image_url])]
  if (!Array.isArray(midias) || !midias.length || midias.length > 3 || !midias.every(daCasa)) return 'midia'
  const { acao: _acao, ...resto } = b
  return { modelo: MODELOS[b.acao], input: { ...resto, ...(grava ? { aspect_ratio: '9:16' } : {}) }, usd: Math.round(segundos * precos[b.resolution] * 1e4) / 1e4 }
}

async function admin(): Promise<{ id: string } | Response> {
  const { data: { user }, error } = await createClient().auth.getUser()
  if (error || !user) return nao('unauthorized', 401)
  return isAdminEmail(user.email) ? { id: user.id } : nao('forbidden', 403)
}

function falPronta(): boolean {
  const credentials = process.env.FAL_KEY
  if (credentials) fal.config({ credentials })
  return !!credentials
}

const motivo = (e: unknown) => {
  const body = (e as { body?: unknown } | null)?.body
  return ((e instanceof Error ? e.message : String(e)) + (body ? ' ' + JSON.stringify(body) : '')).slice(0, 600)
}

export async function POST(req: Request) {
  const origin = req.headers.get('origin')
  if ((origin && origin !== new URL(req.url).origin) || req.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') return nao('forbidden', 403)
  const quem = await admin()
  if (quem instanceof Response || !('id' in quem)) return quem as Response
  const b = await req.json().catch(() => null)
  const p = b && typeof b === 'object' && !Array.isArray(b) ? montar(b as Record<string, unknown>) : 'corpo'
  if (typeof p === 'string') return nao(p, 400, { acoes: Object.keys(MODELOS) })
  const db = serviceClient()
  if (!db || !falPronta()) return nao('indisponivel', 503)

  // O custo é anotado antes de ler a soma: dois pedidos juntos não passam do teto. Sem anotar ou sem ler, não gasta.
  const evento = p.nitidez ? EVENTO_NITIDEZ : EVENTO, teto = p.nitidez ? TETO_NITIDEZ_USD : TETO_24H_USD
  const anotar = (custo_usd: number, extra: object = {}) => ({ acao: (b as { acao: string }).acao, custo_usd, ...(p.nitidez && { ampliador: p.nitidez }), ...extra })
  const linha = await Promise.resolve(db.from('events').insert({ user_id: quem.id, name: evento, path: '/api/admin/oficina-omni', metadata: anotar(p.usd) }).select('id').single())
    .then((r) => (r.error ? null : (r.data as { id?: unknown } | null)?.id ?? null), () => null)
  if (linha === null) return nao('gasto_ilegivel', 503)
  const fechar = (custo_usd: number, extra?: object) => Promise.resolve(db.from('events').update({ metadata: anotar(custo_usd, extra) }).eq('id', linha)).catch(() => undefined)
  const lido = await Promise.resolve(db.from('events').select('metadata').eq('name', evento).eq('user_id', quem.id).gte('created_at', new Date(Date.now() - 86_400_000).toISOString()).limit(1000))
    .then((r) => (r.error || !Array.isArray(r.data) || r.data.length >= 1000 ? null : (r.data as { metadata?: { custo_usd?: unknown } | null }[])), () => null)
  if (!lido) { await fechar(0); return nao('gasto_ilegivel', 503) }
  const gasto = Math.round(lido.reduce((s, x) => s + (typeof x.metadata?.custo_usd === 'number' && x.metadata.custo_usd >= 0 ? x.metadata.custo_usd : teto), 0) * 1e4) / 1e4
  if (gasto > teto) { await fechar(0); return nao('teto_do_dia', 429, { teto_usd: teto, este_pedido_usd: p.usd, gasto_24h_usd: Math.round((gasto - p.usd) * 1e4) / 1e4 }) }

  let request_id: string
  try {
    request_id = (await fal.queue.submit(p.modelo, { input: p.input as never })).request_id
  } catch (e) {
    // Resposta de recusa do fornecedor não custa. Sem resposta, o pedido pode ter entrado: o custo fica anotado.
    if (typeof (e as { status?: unknown } | null)?.status === 'number') await fechar(0)
    return nao('envio', 502, { detalhe: motivo(e) })
  }
  await fechar(p.usd, { request_id })
  return NextResponse.json({ acao: (b as { acao: string }).acao, request_id, est_usd: p.usd, gasto_24h_usd: gasto }, { headers })
}

export async function GET(req: Request) {
  const quem = await admin()
  if (quem instanceof Response || !('id' in quem)) return quem as Response
  const q = new URL(req.url).searchParams, acao = q.get('acao'), requestId = q.get('request_id') ?? ''
  const ampliador = q.get('ampliador')
  const modelo = acao === 'nitidez' ? (tem(NITIDEZ, ampliador) ? NITIDEZ[ampliador].modelo : null) : tem(MODELOS, acao) ? MODELOS[acao] : null
  if (!modelo || !/^[0-9a-f-]{20,64}$/i.test(requestId)) return nao('pedido', 400)
  if (!falPronta()) return nao('indisponivel', 503)
  try {
    const st = (await fal.queue.status(modelo, { requestId })) as { status?: string; metrics?: { inference_time?: number } }
    if (st.status !== 'COMPLETED') return NextResponse.json({ status: st.status ?? 'UNKNOWN', video_url: null }, { headers })
    const r = (await fal.queue.result(modelo, { requestId })) as { data?: { video?: { url?: string } } }
    return NextResponse.json({ status: 'COMPLETED', video_url: r.data?.video?.url ?? null, motor_s: st.metrics?.inference_time ?? null }, { headers })
  } catch (e) {
    return NextResponse.json({ status: 'failed', error: motivo(e) }, { headers })
  }
}
