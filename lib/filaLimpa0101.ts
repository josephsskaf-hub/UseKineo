import type { SupabaseClient } from '@supabase/supabase-js'
import { submitCreatomateRender } from '@/lib/compose'
import { depoisDaResposta } from '@/lib/posResposta'
import { writeServerEvent } from '@/lib/serverEvents'
import { COPIA_LIMPA_NA_HORA_0101, COPIA_LIMPA_NO_RENDER_0712, EVENTO_RENDER_LIMPO_0712,
  lerCheckout0712, idDaTrava0712, metadadosDoRenderLimpo, renderIdValido } from '@/lib/copiaLimpa0712'
import { fonteReexportavel0712, guardarCopiaLimpa0712, vinculoDoFilme, type GuardaDaCopia0712 } from '@/lib/copiaLimpa0712Server'
import { reportCopy, retryArchives } from '@/lib/fonteLimpa0101'

const JOB = 'copia_limpa_fila_0101'
const path = '/api/compose/clean-copy'
const secret = () => process.env.SUPABASE_SERVICE_ROLE_KEY
const jobId = (user: string, film: string) => idDaTrava0712(secret(), user, 'clean:' + film)
const HOUR = 3600000
type State = {
  phase: 'queued' | 'sending' | 'sent' | 'stored' | 'review' | 'waiting' | 'mail'
  rev: number; attempts: number; at: number; render?: string
  video?: string; safety?: boolean; delayed?: number; due?: number
}
type Result = GuardaDaCopia0712 | { status: 'atrasada' }
export async function canDownload(db: SupabaseClient, user: string, film: string) {
  const { data } = await db.from('events').select('metadata').eq('id', jobId(user, film)!).eq('name', JOB).eq('user_id', user).maybeSingle()
  return !!data && !data.metadata.safety && ['mail','stored'].includes(data.metadata.phase)
}

export async function hasJob(db: SupabaseClient, user: string, film: string) {
  const { data, error } = await db.from('events').select('id').eq('id', jobId(user, film)!).eq('name', JOB).maybeSingle()
  if (error) throw Error('job lookup')
  return !!data
}
const pending = { status: 'pendente' } as const

// A safety copy remains private until an entitled owner asks for it.
export async function prepareCopy(db: SupabaseClient, user: string, film: string, background = false, wait = 0, video?: string, safety = false): Promise<Result> {
  const id = jobId(user, film)
  if (!id || !renderIdValido(film)) return { status: 'sem_vinculo' }
  const metadata: State = { phase: 'queued', attempts: 0, rev: 0, at: Date.now(), video, safety }
  const { error } = await db.from('events').insert({ id, name: JOB, user_id: user, session_id: film, path, metadata })
  if (error && error.code !== '23505') throw Error('clean queue')
  const task = () => advance(db, user, film, background ? 44000 : wait, video, !safety)
  if (background && depoisDaResposta('clean-copy', task)) return pending
  return task()
}

async function advance(db: SupabaseClient, user: string, film: string, wait: number, video?: string, entitled = false): Promise<Result> {
  const id = jobId(user, film)
  if (!id) return pending
  const row = () => db.from('events')
  const { data, error } = await row().select('metadata').eq('id', id).eq('user_id', user).eq('name', JOB).maybeSingle()
  if (error || !data) return pending
  let state = data.metadata as State
  async function move(changes: Partial<State>) {
    const metadata = { ...state, ...changes, rev: state.rev + 1, at: Date.now() }
    const saved = await row().update({ metadata }).eq('id', id).eq('name', JOB)
      .eq('metadata->>rev', String(state.rev)).select('id').maybeSingle()
    if (saved.error) throw Error('clean update')
    if (!saved.data) return false
    state = metadata
    return true
  }
  if (entitled && (state.safety || (video && !state.video))) {
    if (!await move({ safety: false, video: video ?? state.video, at: state.at })) return pending
  }
  const notReady = () => state.delayed && !state.safety ? { status: 'atrasada' } as const : pending
  async function failed(reason: string, uncertain = false) {
    const now = Date.now()
    const exhausted = state.attempts >= 3 && !uncertain
    const delayed = exhausted ? state.delayed || now : state.delayed
    const due = delayed && now - delayed >= 24 * HOUR ? now + 24 * HOUR : now + HOUR
    if (await move(uncertain ? { phase: 'sending' } : {
      phase: exhausted ? 'waiting' : 'queued', delayed, due: exhausted ? due : undefined, render: undefined,
    })) {
      await reportCopy(db, user, film, reason).catch(() => {})
      if (exhausted && delayed === now) {
        await import('@/lib/founderAlert').then(m => m.alertFounderOnce({
          kind: 'clean_copy_delayed', stripeSessionId: id!, path, subject: 'Kineo · Cópia limpa em espera',
          text: 'Conta ' + user + '\nFilme ' + (state.video || film) + '\nMontagem ' + film,
        })).catch(() => {})
      }
    }
    return notReady()
  }
  if (state.phase === 'mail' && Date.now() - state.at < 60000) return notReady()
  if (state.phase === 'waiting') {
    if (Date.now() < (state.due ?? 0)) return notReady()
    if (!await move({ phase: 'queued' })) return notReady()
  }
  if (state.phase === 'review' || state.phase === 'sending') {
    if (Date.now() - state.at < 180000) return notReady()
    const linked = await vinculoDoFilme(db, user, film)
    if (linked && linked.renderLimpo !== state.render && state.phase === 'sending') {
      if (!await move({ phase: 'sent', render: linked.renderLimpo })) return notReady()
    } else {
      if (state.attempts >= 3) return failed('unconfirmed')
      if (!await move({ phase: 'queued' })) return notReady()
    }
  }
  if (state.phase === 'queued') {
    const old = await vinculoDoFilme(db, user, film)
    if (old && !state.attempts) {
      const saved = await guardarCopiaLimpa0712(db, user, film, wait)
      if (saved.status !== 'falhou') {
        await move({ phase: saved.status === 'guardada' ? 'stored' : 'sent', render: old.renderLimpo })
        return saved
      }
    }
    if (!await move({ phase: 'sending', attempts: state.attempts + 1, render: old?.renderLimpo })) return notReady()
    const source = await fonteReexportavel0712(db, user, film, true).catch(() => null)
    if (!source) return failed('source')
    let render: string
    try {
      render = await submitCreatomateRender(source.source)
    } catch (e) {
      // Give the first submission time to surface before retrying.
      return failed('submit', (e as { ambiguous?: boolean })?.ambiguous === true)
    }
    const metadata = metadadosDoRenderLimpo({ secret: secret(), userId: user, renderMarcado: film,
      renderLimpo: render, modo: COPIA_LIMPA_NO_RENDER_0712, removidos: source.removidos })
    if (!metadata) return failed('render_id', true)
    const linked = await writeServerEvent({ name: EVENTO_RENDER_LIMPO_0712, userId: user, sessionId: film, path, metadata }).catch(() => false)
    if (!await move({ phase: 'sent', render })) return pending
    if (!linked) await reportCopy(db, user, film, 'link')
  }
  const saved = await guardarCopiaLimpa0712(db, user, film, wait, state.render)
  if (saved.status === 'guardada') {
    if (state.delayed && !state.safety && state.phase !== 'stored') {
      if (await move({ phase: 'mail' })) {
        const delivered = await import('@/lib/avisoCopia0101').then(m => m.readyCopy(db, user, film, state.video)).catch(() => false)
        if (delivered) await move({ phase: 'stored' })
      }
    } else if (state.phase !== 'stored') await move({ phase: 'stored' })
  } else if (saved.status === 'falhou') return failed('render')
  else if (Date.now() - state.at > 180000) return failed('storage')
  return saved.status === 'guardada' ? saved : notReady()
}

export async function resumeCopies(db: SupabaseClient) {
  await Promise.allSettled([retryArchives(db), reconcilePaid(db), drainJobs(db)])
}

async function drainJobs(db: SupabaseClient) {
  const jobs = (phases: string[]) => db.from('events').select('id,user_id,session_id').eq('name', JOB)
    .in('metadata->>phase', phases)
  const [active, due] = await Promise.all([
    jobs(['queued','sending','sent','review','mail']).order('metadata->>at').limit(12),
    jobs(['waiting']).lte('metadata->>due', String(Date.now())).order('metadata->>due').limit(8),
  ])
  await Promise.all([...(active.data ?? []), ...(due.data ?? [])].map(async row => {
    const user = row.user_id, film = row.session_id
    if (!user || !renderIdValido(film) || jobId(user, film) !== row.id) return
    await advance(db, user, film, 0).catch(() => reportCopy(db, user, film, 'resume'))
  }))
}

type Settlement = { id: string; payment_status?: string; metadata?: unknown }
export async function reconcilePaid(db: SupabaseClient, sessions?: AsyncIterable<Settlement>) {
  if (!sessions && !process.env.STRIPE_SECRET_KEY) return
  const deadline = Date.now() + 20000
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    await Promise.race([
      recover(db, sessions, deadline),
      new Promise<void>(resolve => { timer = setTimeout(resolve, 20000) }),
    ])
  } finally { clearTimeout(timer) }
}

// One lease shared by concurrent cron invocations. A failed sweep expires on the same schedule.
async function claimSweep(db: SupabaseClient) {
  const name = 'copia_limpa_sweep_0101'
  const id = idDaTrava0712(secret(), name, 'stripe')
  if (!id) return false
  const metadata = { at: Date.now() }
  const { data, error } = await db.from('events').update({ metadata }).eq('name', name).eq('id', id)
    .lte('metadata->>at', String(metadata.at - 300000)).select('id').maybeSingle()
  if (error) return false
  if (data) return true
  const inserted = await db.from('events').insert({ name, id, user_id: null, path, metadata })
  return !inserted.error
}

async function recover(db: SupabaseClient, sessions: AsyncIterable<Settlement> | undefined, deadline: number) {
  if (!sessions && !await claimSweep(db)) return
  async function* payments() {
    const { stripe } = await import('@/lib/stripe')
    const created = { gte: Math.floor((Date.now() - 72 * HOUR) / 1000) }
    let starting_after: string | undefined
    while (Date.now() < deadline) {
      const page = await stripe.events.list({
        created, types: ['checkout.session.completed','checkout.session.async_payment_succeeded'], limit: 100, starting_after,
      }, { timeout: Math.max(1, deadline - Date.now()), maxNetworkRetries: 0 })
      for (const event of page.data) {
        if (Date.now() >= deadline) return
        yield event.data.object as Settlement
      }
      if (!page.has_more || !page.data.length) return
      starting_after = page.data[page.data.length - 1].id
    }
  }
  const { reciboDaSessao0712, registrarReciboPago0712 } = await import('@/lib/copiaLimpa0712Server')
  for await (const s of sessions ?? payments()) {
    if (Date.now() >= deadline) return
    const par = s.payment_status === 'paid' && lerCheckout0712(secret(), s.metadata)
    if (!par) continue
    try {
      const { userId, renderId, videoId } = par
      const receipt = await reciboDaSessao0712(db, userId, s.id)
      if (Date.now() >= deadline) return
      if (!receipt && !await registrarReciboPago0712(s)) throw Error('receipt')
      if (Date.now() < deadline && COPIA_LIMPA_NA_HORA_0101 === 'on' && !await hasJob(db, userId, renderId)) await prepareCopy(db, userId, renderId, true, 0, videoId)
    } catch { await reportCopy(db, par.userId, par.renderId, 'settlement') }
  }
}
