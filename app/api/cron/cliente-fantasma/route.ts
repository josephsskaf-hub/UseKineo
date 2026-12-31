import { createHash, randomUUID } from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
import { serviceClient } from '@/app/api/admin/_shared/db'
import { DRY_RUN_EMAILS } from '@/lib/cinematic/classicDryRun'
import { isConfirmedFounder } from '@/lib/internalAccounts'
import { accountSuspended } from '@/lib/safety/accountSuspension'
import { casos } from '@/lib/clienteFantasma/casos'
import { mintUserSession } from '@/lib/autopilot/session'
import { regraGravada } from '@/lib/credits/regraDaConta2701'
import { chamadasDaRodada, executar, type Resultado } from '@/lib/clienteFantasma/executar'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store' // sem isto o Next devolve para sempre a primeira resposta do banco a uma leitura de endereço igual
export const runtime = 'nodejs'
export const maxDuration = 800
const MAX_CASOS = 18
const path = '/api/cron/cliente-fantasma'
const id = (chave: string) => createHash('sha256').update(path + chave).digest('hex').slice(0,32)
  .replace(/^(........)(....)(....)(....)(............)$/, '$1-$2-$3-$4-$5')
const trava = id('trava')
const falha = (status: number) => NextResponse.json({ ok: false }, { status })
const duplicada = () => NextResponse.json({ duplicada: true })

export async function GET(req: NextRequest) {
  if (!process.env.CRON_SECRET || req.headers.get('authorization') !== 'Bearer ' + process.env.CRON_SECRET) return falha(401)
  const params = req.nextUrl.searchParams, so = params.get('so')
  if ([...params.keys()].some(k => k !== 'so' && k !== 'diaria') ||
      params.getAll('so').length > 1 || params.getAll('diaria').length > 1 ||
      (params.has('diaria') && (params.get('diaria') !== '1' || so !== null))) return falha(400)
  const diaria = so === null
  const selecionados = casos.filter(c => so === null || c.caso === so || (so === '7' && c.caso.startsWith('7-')))
  if (!selecionados.length) return falha(400)
  const lista = selecionados.slice(0, MAX_CASOS)
  const db = serviceClient()
  if (!db) return falha(503)
  const email = [...DRY_RUN_EMAILS][0]
  if (!email) return falha(503)
  const { data: conta, error } = await db.from('profiles').select('id, credit_rule, video_credits').eq('email', email).single()
  if (error || !conta?.id) return falha(503)
  const auth = await db.auth.admin.getUserById(conta.id)
  const user = auth.data?.user
  if (auth.error || !user || user.id !== conta.id || user.email?.toLowerCase() !== email ||
      !isConfirmedFounder(user) || accountSuspended(user)) return falha(403)
  const regra = regraGravada(conta.credit_rule), saldo = conta.video_credits
  if (!regra || !Number.isFinite(saldo)) return falha(503)
  const inicio = new Date(), sessao = randomUUID()
  const chave = diaria ? 'dia-' + inicio.toISOString().slice(0,10)
    : 'manual-' + (so ?? 'todos') + '-' + (req.headers.get('idempotency-key') || inicio.toISOString().slice(0,16))
  const rodada = id(chave)
  const base = { path, session_id: rodada, user_id: user.id }
  // A PK de events arbitra entre instâncias. Só o dono apaga a trava.
  // Se a função morrer, a concessão vence depois do limite da plataforma.
  const antiga = await db.from('events').delete().eq('id', trava).eq('name', 'cliente_fantasma_trava')
    .lt('created_at', new Date(inicio.getTime() - (maxDuration+60)*1000).toISOString())
  if (antiga.error) return falha(503)
  const lock = await db.from('events').insert({ ...base, id: trava, name: 'cliente_fantasma_trava', session_id: sessao })
  if (lock.error) return lock.error.code === '23505' ? duplicada() : falha(503)
  try {
    const anterior = await db.from('events').select('metadata').eq('name','cliente_fantasma_rodada')
      .order('created_at', { ascending: false }).limit(1).maybeSingle()
    if (anterior.error) return falha(503)
    const claim = await db.from('events').insert({ ...base, id: rodada, name: 'cliente_fantasma_inicio',
      metadata: { total: lista.length, diaria } })
    if (claim.error) return claim.error.code === '23505' ? duplicada() : falha(503)
    const session = await mintUserSession(user.id).catch(() => null)
    const limite = chamadasDaRodada(), resultados: Resultado[] = []
    let proximo = 0, gravou = true
    if (session) {
      const trabalhador = async () => {
        while (proximo < lista.length) {
          const i = proximo++
          const resultado = await executar(lista[i], { session, regra, saldo }, limite)
          resultados[i] = resultado
          const evento = await db.from('events').insert({ ...base, name: 'cliente_fantasma', metadata: resultado })
          if (evento.error) gravou = false
        }
      }
      const fim = await Promise.allSettled(Array.from({ length: Math.min(4, lista.length) }, trabalhador))
      if (fim.some(t => t.status === 'rejected')) return falha(503)
    }
    const paradas = resultados.filter(r => !r.ok)
    const lentos = resultados.flatMap(r => r.ok && r.filme_ms != null && r.filme_ms > 90_000
      ? [{ caso: r.caso, ms: r.filme_ms }] : [])
    const repetiu = paradas.some(r => anterior.data?.metadata?.paradas?.some((p: Resultado) => p.caso === r.caso))
    const motivo = !session ? 'sem_sessao' :
      selecionados.length > MAX_CASOS || paradas.some(r => r.motivo === 'teto') ? 'teto' : null
    const alerta = !!motivo || paradas.length >= 2 || repetiu
    const resumo = { inicio: inicio.toISOString(), total: selecionados.length, passaram: resultados.length - paradas.length,
      paradas, lentos, alerta, custo: limite.total(), motivo, diaria, gravou }
    const linhas = [{ ...base, name: 'cliente_fantasma_rodada', metadata: resumo },
      ...(alerta ? [{ ...base, name: 'generation_stage_error', metadata: {
        stage: 'cliente_fantasma', synthetic: true, error: 'cliente_fantasma ' + (motivo ?? paradas.map(p =>
          [p.caso,p.parou_em,p.motivo].join('/')).join(' ')),
      } }] : [])]
    const final = await db.from('events').insert(linhas)
    return final.error || !gravou ? falha(503) : NextResponse.json(resumo)
  } finally {
    await db.from('events').delete().eq('id', trava).eq('session_id', sessao)
  }
}
