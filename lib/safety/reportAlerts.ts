import { createHash, randomUUID } from 'node:crypto'
import type { SupabaseClient } from '@supabase/supabase-js'
import { readAll } from '@/lib/supabase/readAll'
import { notifyFounder } from '@/lib/supplier/notify'

const route = '/api/cron/quality-radar'
const alarm = 'content_report_alert'
const threshold = 18 * 60 * 60 * 1000
type Reason = 'deadline' | 'mail_failed'
type Report = { id: string; code: string }
type Mark = { id: string; session_id: string; metadata: { report_id: string; reason: Reason; retry?: boolean } }

function alertId(id: string, reason: Reason) {
  return createHash('sha256').update([alarm, reason, id].join(':')).digest('hex').slice(0, 32)
    .replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/, '$1-$2-$3-$4-$5')
}

// Claim before sending, including across simultaneous cron invocations. Only a
// confirmed failure of both channels permits another attempt with the same key.
export async function alertReport(db: SupabaseClient, report: Report, reason: Reason, prior?: Mark) {
  const id = alertId(report.id, reason)
  const attempt = randomUUID()
  const metadata = { report_id: report.id, reason }
  const claim = prior
    ? await db.from('events').update({ session_id: attempt, metadata }).eq('id', id)
        .eq('name', alarm).eq('session_id', prior.session_id).select('id').maybeSingle()
    : await db.from('events').insert({ id, name: alarm, path: reason === 'deadline' ? route : '/api/report',
        session_id: attempt, metadata }).select('id').single()
  if (claim.error?.code === '23505') return
  if (claim.error) throw new Error('Report alert reservation failed')
  if (!claim.data) return

  const subject = reason === 'deadline'
    ? 'Kineo · Denúncia aberta há mais de 18 horas'
    : 'Kineo · Falha no aviso de nova denúncia'
  const code = /^K-[A-F0-9]{6}$/.test(report.code) ? report.code : ''
  const result = await notifyFounder(subject + ' ' + code,
    'Verifique a denúncia ' + code + ' em https://www.usekineo.com/admin/denuncias. Prazo de análise de 24 horas.',
    { idempotencyKey: 'report-alert-' + id }).catch(() => ({ delivered: false }))
  const saved = await db.from('events').update({
    metadata: { ...metadata, delivered: result.delivered, retry: !result.delivered },
  }).eq('id', id).eq('session_id', attempt)
  if (saved.error) throw new Error('Report alert outcome not recorded')
}

export async function checkReportDeadlines(db: SupabaseClient, now = Date.now()) {
  const context = { route, table: 'events' }
  const { data: reports } = await readAll<{ id: string; created_at: string; code: string }>(
    () => db.from('events').select('id,created_at,code:metadata->>code').eq('name', 'content_report')
      .order('created_at', { ascending: true }), context)
  if (!reports?.length) return
  const { data: marks } = await readAll<Mark>(
    () => db.from('events').select('id,session_id,metadata').eq('name', alarm), context)
  const { data: resolved } = await readAll<{ metadata: { report_id: string } }>(
    () => db.from('events').select('metadata').eq('name', 'content_report_resolved'), context)
  const closed = new Set(resolved!.map(row => row.metadata.report_id))
  const existing = new Map(marks!.map(row => [row.id, row]))
  for (const row of reports) {
    if (closed.has(row.id)) continue
    const report = { id: row.id, code: row.code }
    const reason = now - Date.parse(row.created_at) > threshold ? 'deadline' : 'mail_failed'
    const prior = existing.get(alertId(row.id, reason))
    if (prior && !prior.metadata.retry) continue
    if (!prior && reason === 'mail_failed') continue
    await alertReport(db, report, reason, prior).catch(() => console.error('[report-alert] dispatch failed'))
  }
}
