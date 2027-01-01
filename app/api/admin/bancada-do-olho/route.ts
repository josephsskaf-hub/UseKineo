// BANCADA-DO-OLHO-0101 — somente material de teste. Sem chamadas no fluxo de clientes.
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { conferirClipe0101, pedidoConferente0101 } from '@/lib/cinematic/conferente0101'
import { ehLeitor2712 } from '@/lib/cinematic/olhoDaFal2712'
import { isAdminEmail, serviceClient } from '../_shared/db'
import { daCasa, extrair, ler, planoDoClipe, reservaTotal, RESERVA_EXTRACAO, type Pedido } from '@/lib/cinematic/leituraDoOlho0101'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const maxDuration = 120

const EVENTO = 'bancada_do_olho_0101'
const TETO_24H_USD = 3
const WHISPER_MINUTO_MICROS = 6_000
const MAX_SEGUNDOS = 60
const custoOuvido = (segundos: number) => Math.ceil(segundos / 60) * WHISPER_MINUTO_MICROS
const headers = { 'Cache-Control': 'private, no-store' }
const nao = (error: string, status: number, extra: object = {}) => NextResponse.json({ error, ...extra }, { status, headers })
const segundo = (x: unknown): x is number => typeof x === 'number' && x >= 0 && x <= 60
const cabe = (s: unknown, max: number): s is string => typeof s === 'string' && s.length <= 2 * max && Array.from(s).length <= max

function validar(b: Record<string, unknown>): Pedido | { ouvir: true; video_url: string } | string {
  if (b.ouvir === true) {
    if (Object.keys(b).some(k => k !== 'ouvir' && k !== 'video_url')) return 'campo_a_mais'
    if (!daCasa(b.video_url)) return 'video_url'
    return { ouvir: true, video_url: new URL(b.video_url).href }
  }
  if (b.conferente === true) {
    if (Object.keys(b).some(k => !['video_url', 'conferente', 'roteiro'].includes(k))) return 'campo_a_mais'
    return pedidoConferente0101(b.video_url, b.roteiro) ?? 'video_ou_roteiro'
  }
  const { video_url, leitor, contexto = '', perguntas, repetir = 1, de = 0, ate, quadros_por_segundo: fps } = b
  if (Object.keys(b).some(k => !['video_url', 'leitor', 'contexto', 'perguntas', 'repetir', 'de', 'ate', 'quadros_por_segundo'].includes(k))) return 'campo_a_mais'
  if (!daCasa(video_url)) return 'video_url'
  if (!ehLeitor2712(leitor)) return 'leitor'
  if (!Array.isArray(perguntas) || !perguntas.length || perguntas.length > 16 || !perguntas.every(q => cabe(q, 200) && q.trim())) return 'perguntas'
  if (!cabe(contexto, 1200)) return 'contexto'
  if (fps !== 1 && fps !== 2 && fps !== 4) return 'quadros_por_segundo'
  if (repetir !== 1 && repetir !== 2 && repetir !== 3) return 'repetir'
  if (!segundo(de) || de >= 60 || (ate !== undefined && (!segundo(ate) || ate <= de))) return 'intervalo'
  if (ate !== undefined && (ate - de) * fps > 60) return 'quadros_demais'
  return { video_url: new URL(video_url).href, leitor, contexto, perguntas, repetir, de, ate, quadros_por_segundo: fps }
}

export async function POST(req: Request) {
  const origin = req.headers.get('origin')
  if ((origin !== null && origin !== new URL(req.url).origin) || req.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') return nao('forbidden', 403)
  const { data: { user }, error } = await createClient().auth.getUser()
  if (error || !user) return nao('unauthorized', 401)
  if (!isAdminEmail(user.email)) return nao('forbidden', 403)

  const b = await req.json().catch(() => null)
  const p = b && typeof b === 'object' && !Array.isArray(b) ? validar(b) : 'corpo'
  if (typeof p === 'string') return nao(p, 400)
  const db = serviceClient(), chave = process.env.FAL_KEY ?? ''
  if (!db || !('ouvir' in p ? process.env.OPENAI_API_KEY : chave)) return nao('indisponivel', 503)

  // Um teto compartilhado por todos os administradores. A soma precisa conter a própria reserva.
  const reserva = 'ouvir' in p ? custoOuvido(MAX_SEGUNDOS) : reservaTotal(p)
  const usd = (micros: number) => micros / 1e6
  const metadata = (micros: number) => 'ouvir' in p ? { leitor: 'whisper-1', custo_usd: usd(micros) }
    : { leitor: p.leitor, perguntas: p.perguntas.length, repetir: p.repetir, fps: p.quadros_por_segundo, custo_usd: usd(micros) }
  const id = await Promise.resolve(db.from('events').insert({
    name: EVENTO, user_id: user.id, path: '/api/admin/bancada-do-olho', metadata: metadata(reserva),
  }).select('id').single()).then(r => r.error ? null : r.data?.id, () => null)
  if (id == null) return nao('gasto_ilegivel', 503)
  const fechar = (micros: number) => Promise.resolve(db.from('events').update({ metadata: metadata(micros) }).eq('id', id)).catch(() => undefined)
  const linhas = await Promise.resolve(db.from('events').select('id,metadata', { count: 'exact' }).eq('name', EVENTO)
    .gte('created_at', new Date(Date.now() - 86_400_000).toISOString()).limit(1000))
    .then(r => r.error || !Array.isArray(r.data) || r.count !== r.data.length ? null : r.data, () => null)
  if (!linhas || !linhas.some(l => l.id === id && l.metadata?.custo_usd === usd(reserva))) {
    await fechar(0)
    return nao('gasto_ilegivel', 503)
  }
  let gasto = 0
  for (const linha of linhas) {
    const custo = linha.metadata?.custo_usd
    if (typeof custo !== 'number' || !Number.isFinite(custo) || custo < 0) {
      await fechar(0)
      return nao('gasto_ilegivel', 503)
    }
    gasto += Math.round(custo * 1e6)
  }
  if (gasto > TETO_24H_USD * 1e6) {
    await fechar(0)
    return nao('teto_do_dia', 429, { teto_usd: TETO_24H_USD, este_pedido_usd: usd(reserva), gasto_24h_usd: usd(gasto - reserva) })
  }

  if ('ouvir' in p) {
    const inicio = Date.now(), prazo = AbortSignal.timeout(80_000)
    const sinal = req.signal ? AbortSignal.any([req.signal, prazo]) : prazo
    const { ouvirClipe0101 } = await import('@/lib/compose')
    let custo = 0
    const resultado = await ouvirClipe0101(p.video_url, sinal, segundos => {
      if (segundos === null || segundos <= 0 || segundos > MAX_SEGUNDOS) return false
      custo = custoOuvido(segundos)
      return true
    })
    // Após o envio, inclusive em timeout, a cobrança pode ter ocorrido.
    const ms = Date.now() - inicio
    await fechar(custo)
    if (!resultado) return custo ? nao('transcricao', 502) : nao('video_invalido', 400)
    return NextResponse.json({ ...resultado, ms }, { headers })
  }
  if (p.comMust) {
    const resultado = await conferirClipe0101({ clipe: p.video_url, roteiro: p.contexto, chave, sinal: req.signal })
    await fechar(Math.round(resultado.usd * 1e6))
    return NextResponse.json(resultado, { headers })
  }
  const plano = await planoDoClipe(p, AbortSignal.timeout(15_000))
  if (typeof plano === 'string') {
    await fechar(0)
    return nao(plano, 400)
  }
  const ex = await extrair(p.video_url, plano, chave).catch(() => null)
  if (!ex || gasto - reserva + ex.micros + (reserva - RESERVA_EXTRACAO) > TETO_24H_USD * 1e6) {
    await fechar(ex?.micros ?? RESERVA_EXTRACAO)
    return nao('extracao', 502)
  }
  // Mesmos JPEGs em todas as leituras. Só a primeira inclui o tempo e o custo de extrair.
  const leituras = await Promise.all(Array.from({ length: p.repetir }, () => ler(p, ex.quadros)))
  const custo = ex.micros + leituras.reduce((s, r) => s + r.micros, 0)
  await fechar(custo)
  const repeticoes = leituras.map(({ micros, respostas, ms_leitura }, i) => ({
    respostas, ms_leitura, quadros: ex.quadros.length, ms_quadros: i ? 0 : ex.ms, usd: usd(micros + (i ? 0 : ex.micros)),
  }))
  return NextResponse.json({ repeticoes, custo_usd: usd(custo), gasto_24h_usd: usd(gasto - reserva + custo) }, { headers })
}
