import { createClient } from '@/lib/supabase/server'
import { isAdminEmail } from '@/app/api/admin/_shared/db'
import CeoClient from '@/app/(dashboard)/admin/ceo/CeoClient'
import NotasDoDia from '@/components/admin/NotasDoDia0101'
import '@/components/admin/painel/painel.css'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'

export default async function NotasPage() {
  const { data: { user }, error } = await createClient().auth.getUser()
  if (error || !user || !isAdminEmail(user.email)) return <CeoClient denied home />
  return <NotasDoDia />
}
