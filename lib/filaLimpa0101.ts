import type { SupabaseClient } from '@supabase/supabase-js'
import { submitCreatomateRender } from '@/lib/compose'
import { depoisDaResposta } from '@/lib/posResposta'
import { writeServerEvent } from '@/lib/serverEvents'
import { COPIA_LIMPA_NO_RENDER_0712, EVENTO_RENDER_LIMPO_0712,
  EVENTO_ENTREGUE_0712, EVENTO_RECIBO_0712, lerRecibo0712, lerCheckout0712, idDaTrava0712, metadadosDoRenderLimpo, renderIdValido } from '@/lib/copiaLimpa0712'
import { fonteReexportavel0712, guardarCopiaLimpa0712, vinculoDoFilme, type GuardaDaCopia0712 } from '@/lib/copiaLimpa0712Server'
import { reportCopy, retryArchives } from '@/lib/fonteLimpa0101'

const JOB = 'copia_limpa_fila_0101'
const path = '/api/compose/clean-copy'
const secret = () => process.env.SUPABASE_SERVICE_ROLE_KEY
const jobId = (user: string, film: string) => idDaTrava0712(secret(), user, 'clean:' + film)
const HOUR = 3600000
const MAX_SENDS = 8
type State = {
  phase: 'queued' | 'sending' | 'sent' | 'stored' | 'review' | 'waiting' | 'mail' | 'stopped'
  rev: number; attempts: number; at: number; render?: string; discarded?: string; uncertain?: number
  sends?: number; acceptedAt?: number; mailAt?: number; mailAttempts?: number
  video?: string; safety?: boolean; delayed?: number; due?: number
}
type Result = GuardaDaCopia0712 | { status: 'atrasada' }
export async function canDownload(db: SupabaseClient, user: string, film: string) {
  const { data } = await db.from('events').select('metadata').eq('id', jobId(user, film)!).eq('name', JOB).eq('user_id', user).maybeSingle()
  return !!data && !data.metadata.safety && ['mail','stored'].includes(data.metadata.phase)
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
export async function prepareCopy(db: SupabaseClient, user: string, film: string, background = false, wait = 0, video?: string, safety = false, paidAt = Date.now()): Promise<Result> {
  const id = jobId(user, film)
  if (!id || !renderIdValido(film)) return { status: 'sem_vinculo' }
  const metadata: State = { phase: 'queued', attempts: 0, rev: 0, at: Date.now(), video, safety, sends: 0, mailAt: safety ? undefined : paidAt + 120000 }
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
  state.sends ??= state.attempts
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
    const schedule = video && state.phase === 'stored' ? { phase: 'mail' as const, due: Date.now() + 180000 } : {}
    if (!await move({ safety: false, video: video ?? state.video, at: state.at, mailAt: state.mailAt ?? Date.now() + 120000, ...schedule })) return pending
  }
  const notReady = () => !state.safety && (state.delayed || (state.mailAt && Date.now() >= state.mailAt)) ? { status: 'atrasada' } as const : pending
  async function failed(reason: string, keepRender = false) {
    const now = Date.now()
    // A send or a poll already owns its attempt until it resolves.
    const active = state.phase === 'sending' || state.phase === 'sent' || state.phase === 'review'
    const attempts = active ? Math.max(1, state.attempts) : state.attempts + 1
    const stopped = !keepRender && (state.sends ?? 0) >= MAX_SENDS
    const exhausted = stopped || attempts >= 3
    const firstAlert = exhausted && !state.delayed
    const delayed = exhausted ? state.delayed || now : undefined
    const due = delayed && now - delayed >= 24 * HOUR ? now + 24 * HOUR : now + HOUR
    if (await move({
      attempts, phase: stopped ? 'stopped' : exhausted ? 'waiting' : 'queued',
      delayed, due: exhausted ? due : undefined, render: keepRender ? state.render : undefined,
      discarded: keepRender ? state.discarded : state.render ?? state.discarded,
    })) {
      await reportCopy(db, user, film, reason).catch(() => {})
      if (firstAlert || stopped) {
        await import('@/lib/founderAlert').then(m => m.alertFounderOnce({
          kind: stopped ? 'clean_copy_limit' : 'clean_copy_delayed', stripeSessionId: id!, path,
          subject: stopped ? 'Kineo · Limite de montagens da cópia limpa' : 'Kineo · Cópia limpa em espera',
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
  if (state.phase === 'stopped') return notReady()
  if (state.phase === 'mail') {
    if (entitled) return guardarCopiaLimpa0712(db, user, film, 0, state.render)
    if (Date.now() < (state.due ?? 0) || !state.video || state.safety) return pending
    const delivery = await row().select('id').eq('name', EVENTO_ENTREGUE_0712).eq('user_id', user)
      .in('session_id', [state.video, film]).limit(1)
    if (delivery.error) return pending
    if (delivery.data?.length) {
      await move({ phase: 'stored', due: undefined })
      return pending
    }
    const mailAttempts = (state.mailAttempts ?? 0) + 1
    if (!await move({ mailAttempts, due: Date.now() + 600000 })) return pending
    const sent = await import('@/lib/avisoCopia0101').then(m => m.readyCopy(db, user, film, state.video)).catch(() => false)
    if (sent || mailAttempts >= 6) {
      if (await move({ phase: 'stored', due: undefined }) && !sent) {
        await import('@/lib/founderAlert').then(m => m.alertFounderOnce({
          kind: 'clean_copy_mail_failed', stripeSessionId: id, path, subject: 'Kineo · Falha no aviso da cópia limpa',
          text: 'Conta ' + user + '\nFilme ' + state.video,
        }))
      }
    }
    return pending
  }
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
      if (!await move({ phase: 'sent', render, acceptedAt: linked?.acceptedAt ?? state.at })) return notReady()
    } else {
      if (state.phase === 'sending') state.uncertain = (state.uncertain ?? Math.max(0, state.attempts - 1)) + 1
      if (state.attempts >= 3) return failed('unconfirmed')
      if (!await move({ phase: 'queued' })) return notReady()
    }
  }
  if (state.phase === 'queued') {
    const old = state.render ? { renderLimpo: state.render, acceptedAt: state.acceptedAt } : await vinculoDoFilme(db, user, film).catch(() => undefined)
    if (old === undefined) return failed('lookup')
    if (old && old.renderLimpo !== state.discarded) {
      if (!await move({ phase: 'sent', attempts: state.attempts + 1, render: old.renderLimpo,
        acceptedAt: old.acceptedAt ?? Date.now(), sends: Math.max(1, state.sends ?? 0), uncertain: 0 })) return notReady()
    }
  }
  if (state.phase === 'queued') {
    if ((state.sends ?? 0) >= MAX_SENDS) return failed('limit')
    if ((state.uncertain ?? 0) >= 3) return failed('unconfirmed')
    const source = await fonteReexportavel0712(db, user, film, true).catch(() => null)
    if (!source) return failed('source')
    if (!await move({ phase: 'sending', attempts: state.attempts + 1, uncertain: state.uncertain ?? 0, sends: (state.sends ?? 0) + 1 })) return notReady()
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
    if (!await move({ phase: 'sent', render, acceptedAt: Date.now(), uncertain: 0 })) return pending
    if (!linked) await reportCopy(db, user, film, 'link')
  }
  const saved = await guardarCopiaLimpa0712(db, user, film, wait, state.render)
  if (saved.status === 'guardada') {
    if (state.phase !== 'stored') {
      await move(state.video && !state.safety
        ? { phase: 'mail', due: Date.now() + 180000 }
        : { phase: 'stored' })
    }
  } else if (saved.status === 'falhou') return failed('render')
  else if (saved.retry || saved.status === 'sem_vinculo') return failed('storage', true)
  else if (state.phase === 'sent') {
    const acceptedAt = state.acceptedAt ?? state.at
    if (Date.now() - acceptedAt > 600000) return failed('render_timeout')
    await move({ phase: 'sent', acceptedAt, attempts: Math.max(1, state.attempts) })
  }
  return saved.status === 'guardada' ? saved : notReady()
}

export async function resumeCopies(db: SupabaseClient) {
  await Promise.allSettled([retryArchives(db), reconcilePaid(db), drainJobs(db)])
}

async function drainJobs(db: SupabaseClient) {
  const jobs = (phases: string[]) => db.from('events').select('id,user_id,session_id').eq('name', JOB)
    .in('metadata->>phase', phases)
  const [active, due] = await Promise.all([
    jobs(['queued','sending','sent','review']).order('metadata->>at').limit(12),
    jobs(['waiting','mail']).lte('metadata->>due', String(Date.now())).order('metadata->>due').limit(8),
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

// Keep the last completed page across cron leases.
async function recover(db: SupabaseClient, sessions: AsyncIterable<Settlement> | undefined, deadline: number) {
  if (sessions) {
    const batch = []
    for await (const s of sessions) batch.push(s)
    return processPage(db, batch, deadline)
  }
  const name = 'copia_limpa_sweep_0101'
  const id = idDaTrava0712(secret(), name, 'stripe')
  if (!id) return
  const sweep = () => db.from('events')
  const { data, error } = await sweep().select('metadata').eq('name', name).eq('id', id).maybeSingle()
  const at = Date.now()
  if (error || (data && at - data.metadata.at < 300000)) return
  const metadata = { ...data?.metadata, at }
  if (data) {
    const claim = await sweep().update({ metadata }).eq('id', id).eq('metadata->>at', String(data.metadata.at)).select('id').maybeSingle()
    if (!claim.data) return
  } else if ((await sweep().insert({ name, id, user_id: null, path, metadata })).error) return

  const { stripe } = await import('@/lib/stripe')
  const since = metadata.since ?? Math.floor((at - 72 * HOUR) / 1000)
  let cursor: string | undefined = metadata.cursor
  while (Date.now() < deadline) {
    const page = await stripe.events.list({
      created: { gte: since }, types: ['checkout.session.completed','checkout.session.async_payment_succeeded'],
      limit: 50, starting_after: cursor,
    }, { timeout: Math.max(1, deadline - Date.now()), maxNetworkRetries: 0 })
    const batch = page.data.map(e => ({ ...(e.data.object as Settlement), created: e.created }))
    if (!await processPage(db, batch, deadline)) return
    const next = page.has_more && page.data.length ? page.data[page.data.length - 1].id : undefined
    if (!cursor && !next) return
    const saved = await sweep().update({ metadata: next ? { at, since, cursor: next } : { at } })
      .eq('id', id).eq('metadata->>at', String(at)).select('id').maybeSingle()
    if (!saved.data || !next) return
    cursor = next
  }
}

async function processPage(db: SupabaseClient, page: Settlement[], deadline: number) {
  if (Date.now() >= deadline) return false
  const orders = new Map<string, Settlement & { userId: string; renderId: string; videoId: string; job: string }>()
  for (const s of page) {
    const pair = s.payment_status === 'paid' && lerCheckout0712(secret(), s.metadata)
    if (pair) orders.set(s.id, { ...s, ...pair, job: jobId(pair.userId, pair.renderId)! })
  }
  if (!orders.size) return true
  const batch = [...orders.values()].sort((a,b) => (a.created ?? 0) - (b.created ?? 0))
  const receipts = await db.from('events').select('user_id,metadata').eq('name', EVENTO_RECIBO_0712)
    .in('metadata->>stripe_session_id', batch.map(s => s.id))
  if (receipts.error) return false
  const jobs = await db.from('events').select('id,metadata').eq('name', JOB).in('id', batch.map(s => s.job))
  if (jobs.error) return false
  const queued = new Set(jobs.data?.filter(j => !j.metadata.safety && j.metadata.video).map(j => j.id))
  const { registrarReciboPago0712 } = await import('@/lib/copiaLimpa0712Server')
  for (const s of batch) {
    if (Date.now() >= deadline) return false
    const { userId, renderId, videoId, job } = s
    try {
      const receipt = receipts.data?.some(r => r.user_id === userId && lerRecibo0712(secret(), userId, s.id, r.metadata))
      if (!receipt && !await registrarReciboPago0712(s, COPIA_LIMPA_NO_RENDER_0712, false)) throw Error('receipt')
      if (!queued.has(job)) {
        await prepareCopy(db, userId, renderId, true, 0, videoId, false, s.created ? s.created * 1000 : Date.now())
        queued.add(job)
      }
    } catch { await reportCopy(db, userId, renderId, 'settlement') }
  }
  return true
}
