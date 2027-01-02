// KINEO-ADMIN-NOVO-2312 — /admin é a tela nova (desenho aprovado em 23/12/2026). O painel anterior continua inteiro em
// /admin/completo, e todas as páginas antigas estão no menu "Mais".
// A porta é a mesma de toda página do admin: sessão + lista de e-mails, conferida no servidor antes de qualquer leitura.
// A página não lê número nenhum: cada bloco se lê sozinho em /api/admin/painel/[bloco], para a tela abrir na hora.
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { isAdminEmail } from '@/app/api/admin/_shared/db'
import CeoClient from '@/app/(dashboard)/admin/ceo/CeoClient'
import { Suspense } from 'react'
import EstadoOmni from '@/components/admin/painel/EstadoOmni'
import ClienteFantasma from '@/components/admin/painel/ClienteFantasma'
import PerguntasIA from '@/components/admin/painel/PerguntasIA0201'
import Painel from '@/components/admin/painel/Painel'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export default async function AdminPage({ searchParams }: { searchParams?: Record<string, string | string[] | undefined> }) {
  const { data: { user } } = await createClient().auth.getUser()
  if (!user || !isAdminEmail(user.email)) return <CeoClient denied home />

  // /admin?aba=clientes continua valendo como endereço da aba Clientes.
  const primeiro = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)
  if (primeiro(searchParams?.aba) === 'clientes') {
    const resto = new URLSearchParams()
    for (const k of ['p', 'f', 'internas']) {
      const v = primeiro(searchParams?.[k])
      if (v) resto.set(k, v)
    }
    redirect(`/admin/clientes${resto.size ? `?${resto}` : ''}`)
  }
  return <Painel><Suspense fallback={null}><EstadoOmni /></Suspense><Suspense fallback={null}><ClienteFantasma /></Suspense><PerguntasIA /></Painel>
}
