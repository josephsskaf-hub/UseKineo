import { createHmac, timingSafeEqual } from 'node:crypto'
import type { SupabaseClient } from '@supabase/supabase-js'
import { paisDoRequest } from '@/lib/freeFilmPolicy'

const EVENT = 'chatgpt_plugin_region'
const HEADER = 'x-kineo-film-country'
const countryCode = (v: unknown): string => typeof v === 'string' && /^[A-Z]{2}$/.test(v) ? v : 'XX'

function sign(...parts: string[]) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!key) throw Error('Region verification unavailable')
  return createHmac('sha256', key).update(JSON.stringify(['kineo/film/region/v1', ...parts])).digest('hex')
}

function matches(value: unknown, expected: string) {
  return typeof value === 'string' && /^[a-f0-9]{64}$/.test(value) &&
    timingSafeEqual(Buffer.from(value, 'hex'), Buffer.from(expected, 'hex'))
}

// Only the browser consent POST sees the person's country. The code hash is
// preserved across refreshes. Store neither the code, its hash nor the IP.
// A missing observation is unknown, never the country of a server or proxy.
export async function saveFilmCountry(db: SupabaseClient, user: string, grant: string, headers: Headers) {
  try {
    const country = paisDoRequest(headers) ?? 'XX'
    await db.from('events').insert({
      name: EVENT, user_id: user, session_id: sign('grant', user, grant),
      path: '/api/mcp/chatgpt/film/oauth/authorize',
      metadata: { country, receipt: sign('browser', user, grant, country) },
    })
  } catch { /* fail closed for country-restricted grants */ }
}

export async function filmGrantCountry(db: SupabaseClient, user: string, grant?: string | null) {
  if (!grant) return 'XX'
  try {
    const { data, error } = await db.from('events').select('metadata').eq('name', EVENT)
      .eq('user_id', user).eq('session_id', sign('grant', user, grant)).maybeSingle()
    const country = countryCode(data?.metadata?.country)
    if (!error && matches(data?.metadata?.receipt, sign('browser', user, grant, country))) return country
  } catch { /* unknown */ }
  return 'XX'
}

export function filmCountryHeaders(user: string, job: string, country?: string): Record<string, string> {
  if (country === undefined) return {}
  const code = countryCode(country)
  return { [HEADER]: code + '.' + sign('dispatch', user, job, code) }
}

export function filmRequestHeaders(headers: Headers, user: string, job?: string): Headers | null {
  const parts = headers.get(HEADER)?.split('.')
  if (!job || parts?.length !== 2 || !/^[A-Z]{2}$/.test(parts[0]) ||
      !matches(parts[1], sign('dispatch', user, job, parts[0]))) return null
  const verified = new Headers(headers)
  verified.set('x-vercel-ip-country', parts[0])
  return verified
}
