import type { SupabaseClient } from '@supabase/supabase-js'
import { submitCreatomateRender } from '@/lib/compose'
import { depoisDaResposta } from '@/lib/posResposta'
import { writeServerEvent } from '@/lib/serverEvents'
import { COPIA_LIMPA_NA_HORA_0101, COPIA_LIMPA_NO_RENDER_0712, EVENTO_RENDER_LIMPO_0712,
  EVENTO_RECIBO_0712, lerRecibo0712, lerCheckout0712, idDaTrava0712, metadadosDoRenderLimpo, renderIdValido } from '@/lib/copiaLimpa0712'
import { fonteReexportavel0712, guardarCopiaLimpa0712, vinculoDoFilme, type GuardaDaCopia0712 } from '@/lib/copiaLimpa0712Server'
import { reportCopy, retryArchives } from '@/lib/fonteLimpa0101'

const JOB = 'copia_limpa_fila_0101'
const path = '/api/compose/clean-copy'
const secret = () => process.env.SUPABASE_SERVICE_ROLE_KEY
const jobId = (user: string, film: string) => idDaTrava0712(secret(), user, 'clean:' + film)
const HOUR = 3600000
type State = {
  phase: 'queued' | 'sending' | 'sent' | 'stored' | 'review' | 'waiting' | 'mail'
  rev: number; attempts: number; at: number; render?: string; discarded?: string; uncertain?: number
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

// waitUntil starts immediately. Only the grant transaction confirms fulfillment.
export async function afterGrant(db: SupabaseClient, session: string, order: { userId: string; renderId: string; videoId: string }) {
  for (const ms of [0, 1000, 3000, 6000]) {
    if (ms) await new Promise(resolve => setTimeout(resolve, ms))
    const { data } = await db.from('stripe_events').select('id').eq('id', 'checkout_fulfilled:' + session).maybeSingle()
    if (!data) continue
    await prepareCopy(db, order.userId, order.renderId, false, 44000, order.videoId)
    return
  }
}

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
    const metadata = { ...state, at: Date.now(), ...changes, rev: state.rev + 1 }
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
  async function failed(reason: string, keepRender = false) {
    const now = Date.now()
    // A send or a poll already owns its attempt until it resolves.
    const active = state.phase === 'sending' || state.phase === 'sent' || state.phase === 'review'
    const attempts = active ? Math.max(1, state.attempts) : state.attempts + 1
    const exhausted = attempts >= 3
    const firstAlert = exhausted && !state.delayed
    const delayed = exhausted ? state.delayed || now : undefined
    const due = delayed && now - delayed >= 24 * HOUR ? now + 24 * HOUR : now + HOUR
    if (await move({
      attempts, phase: exhausted ? 'waiting' : 'queued',
      delayed, due: exhausted ? due : undefined, render: keepRender ? state.render : undefined,
      discarded: keepRender ? state.discarded : state.render ?? state.discarded,
    })) {
      await reportCopy(db, user, film, reason).catch(() => {})
      if (firstAlert) {
        await import('@/lib/founderAlert').then(m => m.alertFounderOnce({
          kind: 'clean_copy_delayed', stripeSessionId: id!, path, subject: 'Kineo · Cópia limpa em espera',
          text: 'Conta ' + user + '\nFilme ' + (state.video || film) + '\nMontagem ' + film,
        })).catch(() => {})
      }
    }
    return notReady()
  }
  async function lostResponse() {
    state.uncertain = (state.uncertain ?? 0) + 1
    if (state.attempts >= 3) return failed('unconfirmed')
    if (await move({ phase: 'review' })) {
      await reportCopy(db, user, film, 'submit').catch(() => {})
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
    const linked = await vinculoDoFilme(db, user, film).catch(() => undefined)
    if (linked === undefined) return failed('lookup', true)
    const render = linked?.renderLimpo ?? state.render
    if (render && render !== state.discarded) {
      if (!await move({ phase: 'sent', render })) return notReady()
    } else {
      if (state.phase === 'sending') state.uncertain = (state.uncertain ?? Math.max(0, state.attempts - 1)) + 1
      if (state.attempts >= 3) return failed('unconfirmed')
      if (!await move({ phase: 'queued' })) return notReady()
    }
  }
  if (state.phase === 'queued') {
    const old = state.render ? { renderLimpo: state.render } : await vinculoDoFilme(db, user, film).catch(() => undefined)
    if (old === undefined) return failed('lookup')
    if (old && old.renderLimpo !== state.discarded) {
      if (!await move({ phase: 'sent', attempts: state.attempts + 1, render: old.renderLimpo, uncertain: 0 })) return notReady()
    }
  }
  if (state.phase === 'queued') {
    if ((state.uncertain ?? 0) >= 3) return failed('unconfirmed')
    if (!await move({ phase: 'sending', attempts: state.attempts + 1, uncertain: state.uncertain ?? 0 })) return notReady()
    const source = await fonteReexportavel0712(db, user, film, true).catch(() => null)
    if (!source) return failed('source')
    let render: string
    try {
      render = await submitCreatomateRender(source.source, undefined, { userId: user })
    } catch (e) {
      // Give the first submission time to surface before retrying.
      if (!(e as { ambiguous?: boolean })?.ambiguous) return failed('submit')
      return lostResponse()
    }
    const metadata = metadadosDoRenderLimpo({ secret: secret(), userId: user, renderMarcado: film,
      renderLimpo: render, modo: COPIA_LIMPA_NO_RENDER_0712, removidos: source.removidos })
    if (!metadata) return lostResponse()
    const linked = await writeServerEvent({ name: EVENTO_RENDER_LIMPO_0712, userId: user, sessionId: film, path, metadata }).catch(() => false)
    if (!await move({ phase: 'sent', render, uncertain: 0 })) return pending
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
  else if (saved.retry || saved.status === 'sem_vinculo') return failed('storage', true)
  else if (state.phase === 'sent') await move({ phase: 'sent', attempts: Math.max(1, state.attempts) })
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

type Settlement = { id: string; created?: number; payment_status?: string; metadata?: unknown }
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
        yield { ...(event.data.object as Settlement), created: event.created }
      }
      if (!page.has_more || !page.data.length) return
      starting_after = page.data[page.data.length - 1].id
    }
  }
  const orders = new Map<string, Settlement>()
  for await (const s of sessions ?? payments()) {
    if (Date.now() >= deadline) return
    if (s.payment_status === 'paid' && lerCheckout0712(secret(), s.metadata)) orders.set(s.id, s)
  }
  const sorted = [...orders.values()].sort((a,b) => (a.created ?? 0) - (b.created ?? 0))
  const { registrarReciboPago0712 } = await import('@/lib/copiaLimpa0712Server')
  for (let i = 0; i < sorted.length && Date.now() < deadline; i += 50) {
    const batch = sorted.slice(i, i + 50)
    const receipts = await db.from('events').select('user_id,metadata').eq('name', EVENTO_RECIBO_0712)
      .in('metadata->>stripe_session_id', batch.map(s => s.id))
    if (receipts.error) return
    for (const s of batch) {
      if (Date.now() >= deadline) return
      const { userId, renderId, videoId } = lerCheckout0712(secret(), s.metadata)!
      try {
        const receipt = receipts.data?.some(r => r.user_id === userId && lerRecibo0712(secret(), userId, s.id, r.metadata))
        if (!receipt && !await registrarReciboPago0712(s, COPIA_LIMPA_NO_RENDER_0712, false)) throw Error('receipt')
        if (Date.now() < deadline && COPIA_LIMPA_NA_HORA_0101 === 'on' && !await hasJob(db, userId, renderId)) {
          await prepareCopy(db, userId, renderId, true, 0, videoId)
        }
      } catch { await reportCopy(db, userId, renderId, 'settlement') }
    }
  }
}
