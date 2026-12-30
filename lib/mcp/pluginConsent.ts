import { inPluginFilm, inPluginReview, pluginPath } from '@/lib/mcp/pluginFilma'
import { createHash, createHmac, timingSafeEqual } from 'node:crypto'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { CreateVideoInput } from '@/lib/mcp/studioMcp'

const TTL = 15 * 60 * 1000
const APPROVAL = 'chatgpt_plugin_web_approval'

function mac(...fields: unknown[]) {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!secret) throw new Error('Confirmation unavailable')
  return createHmac('sha256', secret).update(JSON.stringify([inPluginFilm() ? 'kineo:film:v1' : inPluginReview() ? 'kineo:review:v1' : 'kineo:chatgpt:v1', ...fields])).digest('base64url')
}

function equal(a: string, b: string) {
  const left = Buffer.from(a), right = Buffer.from(b)
  return left.length === right.length && timingSafeEqual(left, right)
}

/** No client-supplied key. Even two separately requested quotes for this same film share a reservation. */
export function pluginRequestKey(user: string, input: CreateVideoInput & { retryOf?: string }) {
  const { prompt, title, language, aspect, duration, engine, scriptMode, format } = input
  const canonical = [user, prompt.normalize('NFC'), title, language, aspect, duration, engine, scriptMode, format, input.retryOf ?? null]
  return 'chatgpt/' + createHash('sha256').update(JSON.stringify(canonical)).digest('hex')
}

// A quote can appear in the conversation. Approval cannot be derived from it.
// The link contains no prompt, account ID, bearer, session cookie or approval.
export function pluginQuote(user: string, input: CreateVideoInput, credits: number) {
  const key = pluginRequestKey(user, input)
  const request = mac('request', user, key)
  const fields = [Date.now() + TTL, input.duration, credits, input.engine, request].join('.')
  const quote = fields + '.' + mac('quote', user, fields)
  return { quote, confirmation: quote + '.' + mac('click', user, quote) }
}

export function readPluginQuote(user: string, quote: string) {
  if (!/^[0-9]{13}\.\d{1,3}\.\d{1,7}\.[a-z]+\.[A-Za-z0-9_-]{43}\.[A-Za-z0-9_-]{43}$/.test(quote)) return null
  const [expires, duration, credits, engine, request, signature] = quote.split('.')
  if (Number(expires) <= Date.now() || !equal(signature, mac('quote', user, quote.slice(0, -44)))) return null
  return { duration: Number(duration), credits: Number(credits), engine, request, reference: request.slice(0, 8) }
}

// An authenticated POST can approve on clients without MCP Apps. Store only a
// server-authenticated receipt, never the URL or script. A browser event forged
// through a public analytics endpoint cannot authorize a render.
export async function saveWebApproval(db: SupabaseClient, user: string, quote: string) {
  if (!readPluginQuote(user, quote)) return false
  const { error } = await db.from('events').insert({
    name: APPROVAL, user_id: user, session_id: mac('web', user, quote),
    metadata: { channel: 'chatgpt_plugin' }, path: pluginPath() + '/confirm',
  })
  return !error
}

export async function pluginApproved(db: SupabaseClient, user: string, input: CreateVideoInput, credits: number, confirmation: string) {
  const parts = confirmation.split('.')
  if (parts.length !== 6 && parts.length !== 7) return false
  const quote = parts.slice(0, 6).join('.')
  const value = readPluginQuote(user, quote)
  if (!value || value.credits !== credits || value.duration !== input.duration || value.engine !== input.engine ||
      !equal(value.request, mac('request', user, pluginRequestKey(user, input)))) return false
  // The host keeps this click receipt in tool-result _meta, away from the model.
  if (parts.length === 7) return equal(parts[6], mac('click', user, quote))
  const { data, error } = await db.from('events').select('id').eq('user_id', user)
    .eq('name', APPROVAL).eq('session_id', mac('web', user, quote)).limit(1).maybeSingle()
  return !error && Boolean(data)
}

export function playbackReceipt(user: string, job: string) {
  const until = Date.now() + TTL
  return until + '.' + mac('playing', user, job, until)
}

export function isPlaybackReceipt(user: string, job: string, receipt: unknown) {
  if (typeof receipt !== 'string' || !/^\d{13}\.[A-Za-z0-9_-]{43}$/.test(receipt)) return false
  const [until, signature] = receipt.split('.')
  return Number(until) > Date.now() && equal(signature, mac('playing', user, job, Number(until)))
}
