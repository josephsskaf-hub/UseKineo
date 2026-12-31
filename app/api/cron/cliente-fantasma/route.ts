import { createHash, randomUUID } from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
import { serviceClient } from '@/app/api/admin/_shared/db'
import { DRY_RUN_EMAILS } from '@/lib/cinematic/classicDryRun'
import { isConfirmedFounder } from '@/lib/internalAccounts'
import { accountSuspended } from '@/lib/safety/accountSuspension'
import { casos } from '@/lib/clienteFantasma/casos'
import { executar, type Resultado } from '@/lib/clienteFantasma/executar'
import { Orcamento, usd } from '@/lib/clienteFantasma/modelo'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export const maxDuration = 800
const path = '/api/cron/cliente-fantasma'
const id = (chave: string) => createHash('sha256').update(path + chave).digest('hex').slice(0,32)
  .replace(/^(........)(....)(....)(....)(............)$/, '$1-$2-$3-$4-$5')
const trava = id('trava')
const falha = (status: number) => NextResponse.json({ ok: false }, { status })
const duplicada = () => NextResponse.json({ duplicada: true })

export async function GET(req: NextRequest) {
  if (!process.env.CRON_SECRET || req.headers.get('authorization') !== 'Bearer ' + process.env.CRON_SECRET) return falha(401)
  const params = req.nextUrl.searchParams, so = params.get('so')
  const diaria = params.get('diaria') === '1'
  const lista = casos.filter(c => so === null || c.caso === so || (so === '7' && c.caso.startsWith('7-')))
  if (!lista.length || (diaria && so !== null)) return falha(400)
  const db = serviceClient()
  if (!db) return falha(503)
  const inicio = new Date(), sessao = randomUUID()
  const chave = diaria ? 'dia-' + inicio.toISOString().slice(0,10)
    : 'manual-' + (so ?? 'todos') + '-' + (req.headers.get('idempotency-key') || inicio.toISOString().slice(0,16))
  const rodada = id(chave)
  // A PK de events arbitra entre instâncias. Só o dono apaga a trava.
  // Se a função morrer, a concessão vence depois do limite da plataforma.
  const antiga = await db.from('events').delete().eq('id', trava).eq('name', 'cliente_fantasma_trava')
    .lt('created_at', new Date(inicio.getTime() - (maxDuration+60)*1000).toISOString())
  if (antiga.error) return falha(503)
  const lock = await db.from('events').insert({ id: trava, name: 'cliente_fantasma_trava', path, session_id: sessao })
  if (lock.error) return lock.error.code === '23505' ? duplicada() : falha(503)
  try {
    const email = [...DRY_RUN_EMAILS][0]
    const { data: conta } = await db.from('profiles').select('id').eq('email', email).single()
    if (!conta?.id) return falha(503)
    const { data: { user } } = await db.auth.admin.getUserById(conta.id)
    if (!user || user.id !== conta.id || !isConfirmedFounder(user) || accountSuspended(user)) return falha(403)
    const anterior = await db.from('events').select('metadata').eq('name','cliente_fantasma_rodada')
      .order('created_at', { ascending: false }).limit(1).maybeSingle()
    if (anterior.error) return falha(503)
    const base = { path, session_id: rodada, user_id: user.id }
    const claim = await db.from('events').insert({ ...base, id: rodada, name: 'cliente_fantasma_inicio',
      metadata: { total: lista.length, diaria } })
    if (claim.error) return claim.error.code === '23505' ? duplicada() : falha(503)
    const limite = new Orcamento(), resultados: Resultado[] = []
    let proximo = 0, gravou = true
    const trabalhador = async () => {
      while (proximo < lista.length) {
        const i = proximo++
        const resultado = await executar(lista[i], user, limite)
        resultados[i] = resultado
        const evento = await db.from('events').insert({ ...base, name: 'cliente_fantasma', metadata: resultado })
        if (evento.error) gravou = false
      }
    }
    // O orçamento é compartilhado entre todos os trabalhadores.
    const fim = await Promise.allSettled(Array.from({ length: Math.min(4, lista.length) }, trabalhador))
    if (fim.some(t => t.status === 'rejected')) return falha(503)
    const paradas = resultados.filter(r => !r.ok)
    const repetiu = paradas.some(r => anterior.data?.metadata?.paradas?.some((p: Resultado) => p.caso === r.caso))
    const alerta = paradas.length >= 2 || repetiu
    const resumo = { inicio: inicio.toISOString(), total: lista.length, passaram: lista.length - paradas.length,
      paradas, alerta, custo: usd(limite.gasto), limite: limite.parou, diaria, gravou }
    const linhas = [{ ...base, name: 'cliente_fantasma_rodada', metadata: resumo },
      ...(alerta ? [{ ...base, name: 'generation_stage_error', metadata: {
        stage: 'cliente_fantasma', synthetic: true, error: 'cliente_fantasma ' + paradas.map(p =>
          [p.caso,p.parou_em,p.motivo].join('/')).join(' '),
      } }] : [])]
    const { error } = await db.from('events').insert(linhas)
    return error || !gravou ? falha(503) : NextResponse.json(resumo)
  } finally {
    await db.from('events').delete().eq('id', trava).eq('session_id', sessao)
  }
}
