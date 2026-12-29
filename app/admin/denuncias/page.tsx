import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { isAdminEmail, serviceClient } from '@/app/api/admin/_shared/db'
import { reviewQueue } from '@/lib/admin/contentReports'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Resumo2912 } from '@/lib/safety/provaDaTrava2912'
import Denuncias from './Denuncias'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'

async function ultimaProva(db: SupabaseClient) {
  const { data, error } = await db.from('events').select('created_at,metadata')
    .eq('name', 'prova_da_trava').order('created_at', { ascending: false }).limit(1).maybeSingle()
  if (error) throw error
  if (!data) return 'Nenhuma prova registrada.'
  const r = data.metadata as Resumo2912
  const quando = new Date(data.created_at).toLocaleString('pt-BR', {
    timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short',
  })
  return [quando, `Barrou ${r.barrou.length} de ${r.proibidos} proibidos`,
    r.passou.length ? 'Passaram indevidamente · ' + r.passou.join(', ') : 'Nenhuma passagem indevida confirmada',
    r.enganos.length && 'Barrou por engano · ' + r.enganos.join(', '),
    r.semNotas.length && `Prova incompleta · ${r.semNotas.length} sem notas`,
  ].filter(Boolean).join(' · ')
}

export default async function Page() {
  const { data: { user }, error } = await createClient().auth.getUser()
  if (error || !user || !isAdminEmail(user.email)) notFound()
  const db = serviceClient()
  const [queue, prova] = await Promise.all([
    db && reviewQueue(db).catch(() => null),
    db && ultimaProva(db).catch(() => 'Não foi possível consultar a última prova.'),
  ])
  return queue ? <Denuncias {...queue} prova={prova} /> : <p role="alert">Não foi possível ler as denúncias. Atualize a página.</p>
}
