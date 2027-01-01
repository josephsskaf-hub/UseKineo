import { createHmac, timingSafeEqual } from 'node:crypto'
import { paymentEventId } from '@/lib/payments/alternative'
import type { AdminClient } from '@/lib/payments/grant'

export type DB = AdminClient
export type Row = Record<string, any>
export class Notice extends Error {}
export const eid = (key: string) => paymentEventId('perrengue0101', key)
export function sign(purpose: string, value: string) {
  const secret = process.env.CRON_SECRET
  if (!secret) throw Error('signing unavailable')
  return createHmac('sha256', secret).update('perrengue:0101:' + purpose + ':' + value).digest('hex')
}
export const token = (purpose: string, value: string) => value + '.' + sign(purpose, value)
export function verify(purpose: string, raw: string) {
  const [value, mac, extra] = raw.split('.')
  return extra === undefined && value && /^[a-f0-9]{64}$/.test(mac) &&
    timingSafeEqual(Buffer.from(mac), Buffer.from(sign(purpose, value))) ? value : ''
}
export async function event(db: DB, name: string, id: string, metadata: Row, actor?: string, user?: string) {
  const { error } = await db.from('events').insert({ id, name: 'prg_' + name, path: '/perrengue', metadata, session_id: actor, user_id: user })
  if (error && error.code !== '23505') throw Error('event unavailable')
  return !error
}
export const rows = (db: DB, name: string) => db.from('events').select('id,created_at,metadata,user_id,session_id').eq('name', 'prg_' + name)
export async function read(query: PromiseLike<{data: any; error: unknown}>) {
  const { data, error } = await query
  if (error) throw Error('read unavailable')
  return data
}
export const since = (ms: number) => new Date(Date.now() - ms).toISOString()
export const count = (db: DB, name: string) => db.from('events').select('id', { count: 'exact', head: true }).eq('name','prg_' + name)
export async function total(query: PromiseLike<{count: number | null; error: unknown}>) {
  const { count, error } = await query
  if (error || count == null) throw Error('count unavailable')
  return count
}
