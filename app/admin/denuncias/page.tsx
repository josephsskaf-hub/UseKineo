import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { isAdminEmail, serviceClient } from '@/app/api/admin/_shared/db'
import { reviewQueue } from '@/lib/admin/contentReports'
import Denuncias from './Denuncias'

export const dynamic = 'force-dynamic'

export default async function Page() {
  const { data: { user }, error } = await createClient().auth.getUser()
  if (error || !user || !isAdminEmail(user.email)) notFound()
  const db = serviceClient()
  const queue = db && await reviewQueue(db).catch(() => null)
  return queue ? <Denuncias {...queue} /> : <p role="alert">Não foi possível ler as denúncias. Atualize a página.</p>
}
