import type { SupabaseClient } from '@supabase/supabase-js'
import { submitCreatomateRender } from '@/lib/compose'
import { depoisDaResposta } from '@/lib/posResposta'
import { writeServerEvent } from '@/lib/serverEvents'
import { COPIA_LIMPA_NA_HORA_0101, COPIA_LIMPA_NO_RENDER_0712, EVENTO_RENDER_LIMPO_0712,
  idDaTrava0712, metadadosDoRenderLimpo, renderIdValido } from '@/lib/copiaLimpa0712'
import { fonteReexportavel0712, guardarCopiaLimpa0712, vinculoDoFilme, type GuardaDaCopia0712 } from '@/lib/copiaLimpa0712Server'
import { reportCopy, retryArchives } from '@/lib/fonteLimpa0101'

const JOB = 'copia_limpa_fila_0101'
const path = '/api/compose/clean-copy'
const secret = () => process.env.SUPABASE_SERVICE_ROLE_KEY
const jobId = (user: string, film: string) => idDaTrava0712(secret(), user, 'clean:' + film)
type State = { phase: 'queued' | 'sending' | 'sent' | 'stored' | 'review'; rev: number; attempts: number; at: number; render?: string }
const pending = { status: 'pendente' } as const

// Only a verified receipt, a paid owner or a confirmed gift can enqueue.
export async function prepareCopy(db: SupabaseClient, user: string, film: string, background = false, wait = 0): Promise<GuardaDaCopia0712> {
  const id = jobId(user, film)
  if (!id || !renderIdValido(film)) return { status: 'sem_vinculo' }
  const metadata: State = { phase: 'queued', attempts: 0, rev: 0, at: Date.now() }
  const { error } = await db.from('events').insert({ id, name: JOB, user_id: user, session_id: film, path, metadata })
  if (error && error.code !== '23505') throw Error('clean queue')
  const task = () => advance(db, user, film, background ? 44000 : wait)
  if (background && depoisDaResposta('clean-copy', task)) return pending
  return task()
}

async function advance(db: SupabaseClient, user: string, film: string, wait: number): Promise<GuardaDaCopia0712> {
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
  async function failed(reason: string, uncertain = false) {
    const retry = !uncertain && state.attempts < 3
    if (await move({ phase: retry ? 'queued' : 'review', render: undefined })) {
      await reportCopy(db, user, film, reason)
    }
    return pending
  }
  if (state.phase === 'review') return { status: 'falhou' }
  if (state.phase === 'sending') {
    if (Date.now() - state.at < 120000) return pending
    const linked = await vinculoDoFilme(db, user, film)
    if (!linked || linked.renderLimpo === state.render) return failed('unconfirmed', true)
    if (!await move({ phase: 'sent', render: linked.renderLimpo })) return pending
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
    const source = await fonteReexportavel0712(db, user, film)
    if (!source) {
      await failed('source', true)
      return { status: 'sem_vinculo' }
    }
    if (!await move({ phase: 'sending', attempts: state.attempts + 1, render: old?.renderLimpo })) return pending
    let render: string
    try {
      render = await submitCreatomateRender(source.source)
    } catch (e) {
      // A lost acknowledgement is not proof that a second POST is safe.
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
    if (state.phase !== 'stored') await move({ phase: 'stored' })
  } else if (saved.status === 'falhou') return failed('render')
  else if (Date.now() - state.at > 180000 && await move({ phase: 'sent' })) await reportCopy(db, user, film, 'storage')
  return saved
}

export async function resumeCopies(db: SupabaseClient) {
  if (COPIA_LIMPA_NA_HORA_0101 !== 'on' || COPIA_LIMPA_NO_RENDER_0712 === 'off') return
  const { data } = await db.from('events').select('id,user_id,session_id').eq('name', JOB)
    .in('metadata->>phase', ['queued','sending','sent']).order('metadata->>at').limit(8)
  for (const row of data ?? []) {
    const user = row.user_id, film = row.session_id
    if (!user || !renderIdValido(film) || jobId(user, film) !== row.id) continue
    await advance(db, user, film, 0).catch(() => reportCopy(db, user, film, 'resume'))
  }
  await retryArchives(db)
}
