import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { isAdminEmail } from '@/app/api/admin/_shared/db'
import LivePeople from '@/components/admin/LivePeople'
import './people.css'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Pessoas ao vivo · Kineo', robots: { index: false, follow: false } }

export default async function LivePeoplePage() {
  const { data: { user } } = await createClient().auth.getUser()
  if (!user || !isAdminEmail(user.email)) notFound()
  return <LivePeople />
}
