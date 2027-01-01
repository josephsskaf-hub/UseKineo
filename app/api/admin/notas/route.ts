import type { SupabaseClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { readAll } from '@/lib/supabase/readAll'
import { isAdminEmail, serviceClient } from '../_shared/db'
import { deterministicEventId } from '@/lib/seo/aiFetchLog'
import { uuid } from '@/lib/safety/report'
import { diaDe } from '@/lib/admin/painel/contas'
import { elegiveis, indice, route, videos } from '@/lib/admin/filmesNotas0101'
import { ordenar, resumo, ultimos, type Avaliado, type Candidato, type Dia, type Evento, type Filme, type Voto } from '@/lib/admin/notas0101'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const runtime = 'nodejs'
export const maxDuration = 60

const VOTO = 'nota_do_dono_0101', LISTA = 'lista_de_notas_0101'
const headers = { 'Cache-Control': 'private, no-store' }
const json = (data: unknown, status = 200) => Response.json(data, { status, headers })
const falha = (status: number) => json({ ok: false }, status)

async function acesso() {
  const { data: { user }, error } = await createClient().auth.getUser()
  if (error || !user) return falha(401)
  if (!isAdminEmail(user.email)) return falha(403)
  const db = serviceClient()
  if (!db) return falha(503)
  const agora = Date.now(), lista = diaDe(agora)
  return { db, user: user.id, agora, lista, chave: await deterministicEventId([LISTA, user.id, lista].join('/')) }
}
type Contexto = Exclude<Awaited<ReturnType<typeof acesso>>, Response>

async function votos({ db, user, lista }: Contexto, historico = false) {
  const { data } = await readAll<Evento>(() => {
    const q = db.from('events').select('id,session_id,metadata').eq('user_id', user).eq('name', VOTO)
      .order('created_at', { ascending: true })
    return (historico ? q : q.eq('metadata->>lista', lista)) as never
  }, { route, table: 'events' })
  return ultimos(data!)
}

async function lerLista({ db, chave, user }: Contexto): Promise<string[] | null> {
  const { data, error } = await db.from('events').select('metadata').eq('id', chave).eq('name', LISTA).eq('user_id', user).maybeSingle()
  if (error) throw error
  return data?.metadata.ids ?? null
}

// A primeira abertura fixa só a ordem. Recarregar não refaz a amostra nem libera um filme retirado.
async function preparar(ctx: Contexto, anteriores: Map<string, Voto>) {
  const { db, agora, chave, user, lista } = ctx
  const hora = 3600000
  const todos = (await indice(db, agora - 14 * 24 * hora, agora))
    .filter(f => !anteriores.has(f.id) || anteriores.get(f.id)?.pulou)
  const corte = agora - 72 * hora
  const novos = todos.filter(f => Date.parse(f.created_at) >= corte).map(f => f.id)
  const recentes = await elegiveis(db, await videos(db, novos), true)
  const reserva = todos.filter(f => Date.parse(f.created_at) < corte).map(f => f.id)
  const ids = [...ordenar(recentes), ...reserva]
  const { error } = await db.from('events').insert({ id: chave, name: LISTA, user_id: user, path: route, session_id: lista, metadata: { lista, ids } })
  if (error && error.code !== '23505') throw error
  if (error) {
    const ganha = await lerLista(ctx)
    if (!ganha) throw error
    return { ids: ganha, lidos: new Map<string, Candidato>() }
  }
  return { ids, lidos: new Map(recentes.map(f => [f.id, f])) }
}

const publico = ({ id, origem, tipo, pedido, duracao }: Filme): Filme => ({ id, origem, tipo, pedido, duracao })

async function buscar(db: SupabaseClient, ids: string[], lidos: Map<string, Candidato>) {
  const faltam = ids.filter(id => !lidos.has(id))
  if (faltam.length) for (const f of await elegiveis(db, await videos(db, faltam), false, false)) lidos.set(f.id, f)
  return ids.flatMap(id => {
    const f = lidos.get(id)
    return f ? [publico(f)] : []
  })
}

async function tela(ctx: Contexto, gravada: string[] | null, mais: boolean): Promise<Dia> {
  const anteriores = await votos(ctx, !gravada)
  const hoje = new Map([...anteriores].filter(([, v]) => v.lista === ctx.lista))
  const { ids, lidos } = gravada ? { ids: gravada, lidos: new Map<string, Candidato>() } : await preparar(ctx, anteriores)
  const placar = resumo(hoje)
  if (mais && placar.total === placar.meta) placar.meta += 5
  const faltam = placar.meta - placar.total
  const pendentes = ids.filter(id => !hoje.has(id))
  const fila: Filme[] = []
  const lote = faltam || 5
  for (let i = 0; i < pendentes.length && fila.length < (faltam || 1); i += lote) {
    fila.push(...await buscar(ctx.db, pendentes.slice(i, i + lote), lidos))
  }
  const avaliados: Avaliado[] = []
  if (!faltam || !fila.length) {
    const vistos = [...hoje].filter(([, v]) => !v.pulou).map(([id]) => id)
    for (const filme of await buscar(ctx.db, vistos, lidos)) {
      const v = hoje.get(filme.id)!
      if (v.nota !== null) avaliados.push({ ...filme, nota: v.nota, comentario: v.comentario, conferente: v.conferente })
    }
  }
  return { lista: ctx.lista, filmes: fila.slice(0, faltam), resumo: placar, avaliados, temMais: !faltam && fila.length > 0 }
}

// O endereço de armazenamento contém a conta. O player recebe apenas bytes e cabeçalhos de mídia.
async function reproduzir(req: Request, ctx: Contexto, id: string, ids: string[] | null) {
  if (!uuid.test(id) || !ids?.includes(id)) return falha(404)
  const [f] = await elegiveis(ctx.db, await videos(ctx.db, [id]), false, false)
  if (!f) return falha(404)
  const range = req.headers.get('range')
  const res = await fetch(f.url, { cache: 'no-store', redirect: 'error', signal: req.signal, headers: range ? { Range: range } : {} })
  if (!res.ok) return falha(res.status === 416 ? 416 : 404)
  const h = new Headers({ ...headers, 'Content-Type': 'video/mp4', 'X-Content-Type-Options': 'nosniff' })
  for (const k of ['accept-ranges', 'content-range', 'content-length']) {
    const valor = res.headers.get(k)
    if (valor) h.set(k, valor)
  }
  return new Response(res.body, { headers: h, status: res.status })
}

export async function GET(req: Request) {
  try {
    const ctx = await acesso()
    if (ctx instanceof Response) return ctx
    const params = new URL(req.url).searchParams
    if (params.has('resumo')) return json(resumo(await votos(ctx)))
    const ids = await lerLista(ctx)
    if (params.has('filme')) return await reproduzir(req, ctx, params.get('filme')!, ids)
    return json(await tela(ctx, ids, params.get('mais') === '1'))
  } catch { return falha(503) }
}

export async function POST(req: Request) {
  try {
    const ctx = await acesso()
    if (ctx instanceof Response) return ctx
    const origin = req.headers.get('origin')
    if ((origin && origin !== new URL(req.url).origin) || !req.headers.get('content-type')?.startsWith('application/json')) return falha(403)
    const b = await req.json().catch(() => null)
    if (!b || typeof b.id !== 'string' || !uuid.test(b.id) || typeof b.pulou !== 'boolean' ||
      (b.comentario != null && typeof b.comentario !== 'string') ||
      (b.pulou ? b.nota != null : !Number.isInteger(b.nota) || b.nota < 1 || b.nota > 10)) return falha(400)
    if (b.lista !== ctx.lista || !(await lerLista(ctx))?.includes(b.id)) return falha(409)
    const [f] = await elegiveis(ctx.db, await videos(ctx.db, [b.id]), false, !b.pulou)
    if (!f) return falha(409)
    const metadata: Voto = { tipo: f.tipo, nota: b.pulou ? null : b.nota, comentario: b.pulou ? '' : (b.comentario ?? '').trim().slice(0, 400),
      pulou: b.pulou, conferente: b.pulou ? null : f.conferente, lista: ctx.lista }
    const { error } = await ctx.db.from('events').insert({ name: VOTO, user_id: ctx.user, session_id: f.id, path: route, metadata })
    if (error) return falha(503)
    return json(b.pulou ? { pulou: true } : { conferente: f.conferente, defeitos: f.defeitos })
  } catch { return falha(503) }
}
