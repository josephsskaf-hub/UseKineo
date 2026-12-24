// O que aconteceu com os e-mails de filme pronto: entregue, aberto, clicado, devolvido ou spam, por versão do e-mail.
// Só lê: o id de cada envio (events.metadata.resend_id) e o último estado dele no Resend. Devolve contagens, nunca endereço nem filme.
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { isAdminEmail, serviceClient } from '@/app/api/admin/_shared/db'
import { contarEstados, normalizarEstado, type VoltaEstado } from '@/lib/growth/volta1211Status'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const maxDuration = 60

const LIMITE = 300
/** O Resend aceita 10 pedidos por segundo. */
const LOTE = 8

function reply(data: unknown, status: number) {
  return NextResponse.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } })
}

export async function GET() {
  try {
    const { data: { user } } = await createClient().auth.getUser()
    if (!user || !isAdminEmail(user.email)) return reply(null, 403)
    const db = serviceClient()
    const chave = process.env.RESEND_API_KEY
    if (!db || !chave) return reply(null, 503)
    const { data, error } = await db.from('events').select('metadata')
      .in('name', ['video_ready_email_sent', 'stranded_ready_sent', 'stranded_fast_ready_sent'])
      .not('metadata->>resend_id', 'is', null)
      .order('created_at', { ascending: false }).limit(LIMITE)
    if (error) return reply(null, 503)
    const estados: Record<string, VoltaEstado[]> = {}
    const linhas = (data ?? []) as Array<{ metadata: { resend_id?: string; email_version?: string | null } }>
    for (let i = 0; i < linhas.length; i += LOTE) {
      const comeco = Date.now()
      await Promise.all(linhas.slice(i, i + LOTE).map(async ({ metadata }) => {
        let estado: VoltaEstado = 'sem_estado'
        try {
          const r = await fetch(`https://api.resend.com/emails/${encodeURIComponent(metadata.resend_id ?? '')}`, {
            headers: { Authorization: `Bearer ${chave}`, 'User-Agent': 'email-status/1.0' }, cache: 'no-store',
          })
          if (r.ok) estado = normalizarEstado((await r.json() as { last_event?: unknown }).last_event)
        } catch { /* sem resposta conta como sem estado, nunca como entregue */ }
        const versao = metadata.email_version || 'atual'
        ;(estados[versao] ??= []).push(estado)
      }))
      if (i + LOTE < linhas.length) await new Promise((r) => setTimeout(r, Math.max(0, 1000 - (Date.now() - comeco))))
    }
    return reply({ total: linhas.length, versoes: Object.fromEntries(Object.entries(estados).map(([v, e]) => [v, contarEstados(e)])) }, 200)
  } catch {
    return reply(null, 503)
  }
}
