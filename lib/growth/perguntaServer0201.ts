import { createCipheriv, createDecipheriv, createHmac, randomBytes } from 'node:crypto'
import type { SupabaseClient } from '@supabase/supabase-js'
import { uuidFrom } from '@/lib/freeRedo/core'
import { cleanQuestion, fontes0201, type Landing, type Step } from './pergunta0201'

const SOURCE = 'entry_survey_answered'
export const PRIVATE = 'entry_ai_private_0201'
const path = '/create/film'
type State = { since?: string; step: Step; page: string | null; landing: Landing }

// Generic event readers must never receive the person's words.
function key() {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!secret) throw Error('unavailable')
  return createHmac('sha256', secret).update('kineo/private-entry/v1').digest()
}
function seal(actor: string, text: string) {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key(), iv)
  cipher.setAAD(Buffer.from(actor))
  const data = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()])
  return Buffer.concat([iv, cipher.getAuthTag(), data]).toString('base64')
}
export function openQuestion(actor: string, packet: string) {
  const bytes = Buffer.from(packet, 'base64')
  const cipher = createDecipheriv('aes-256-gcm', key(), bytes.subarray(0,12))
  cipher.setAAD(Buffer.from(actor))
  cipher.setAuthTag(bytes.subarray(12,28))
  return cleanQuestion(Buffer.concat([cipher.update(bytes.subarray(28)), cipher.final()]).toString('utf8'))
}

export async function surveyState(db: SupabaseClient, actor: string): Promise<State> {
  const closed: State = { step: 'done', landing: 'home', page: null }
  const prior = await db.from('events').select('name,created_at,metadata->>answer')
    .eq('user_id', actor).in('name', [SOURCE, PRIVATE]).eq('metadata->>question', 'source')
    .order('created_at', { ascending: false }).limit(1).maybeSingle()
  if (prior.error) throw Error('unavailable')
  if (prior.data && (prior.data.name === PRIVATE || prior.data.answer !== fontes0201[0])) return closed
  const origin = await db.from('events').select('metadata->>signup_landing_path')
    .eq('user_id', actor).in('name', ['auth_callback_completed','email_signup_completed'])
    .not('metadata->>signup_landing_path','is',null).order('created_at',{ascending:true}).limit(1).maybeSingle()
  if (origin.error) throw Error('unavailable')
  let url = origin.data?.signup_landing_path
  if (!url) {
    const first = await db.from('events').select('path').eq('user_id',actor).eq('name','landing_session_started')
      .order('created_at',{ascending:true}).limit(1).maybeSingle()
    if (first.error) throw Error('unavailable')
    url = first.data?.path
  }
  const raw = typeof url === 'string' ? url.split(/[?#]/,1)[0] : ''
  const page = /^\/(?:[a-z0-9-]+\/)*[a-z0-9-]*$/i.test(raw) && raw.length <= 120 && !/\d{7}/.test(raw) ? raw : null
  const landing = page?.includes('cartoon') ? 'cartoon' : page?.includes('text-to-video') ? 'text' : 'home'
  return { since: prior.data?.created_at, step: prior.data ? 'ask' : 'source', landing, page }
}

export async function saveSurvey(db: SupabaseClient, actor: string, state: State, body: Record<string, unknown>, country: string | null, internal: boolean) {
  if (state.step === 'done' || state.step !== body.step) return state.step
  const skip = body.skip === true
  const source = state.step === 'source'
  const answer = skip ? 'skipped' : source ? fontes0201.find(f => f === body.answer) : cleanQuestion(body.answer)
  if (!answer) throw Error('invalid')
  const metadata = source ? { question: 'source', answer } :
    { question: 'source', answered: !skip, internal, since: state.since, page: state.page, country, packet: skip ? null : seal(actor, answer) }
  const write = await db.from('events').insert({
    id: uuidFrom('entry:0201:' + state.step + ':' + actor),
    name: source ? SOURCE : PRIVATE, user_id: actor, path, metadata,
  })
  if (write.error?.code === '23505') return 'done'
  if (write.error) throw Error('unavailable')
  return source && answer === fontes0201[0] ? 'ask' : 'done'
}
