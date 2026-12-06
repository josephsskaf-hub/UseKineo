// KINEO-ADMIN-CEO-2026-08-03 — /admin is the CEO screen again.
//
// HISTORY, so nobody repeats it: commit 30cd789 turned /admin into a single
// long "Admin HQ" page (scoreboard → hot leads → funnel → the full 900-row
// users table) and moved the CEO view out of the way. The founder rejected it
// — the CEO screen is the one he actually uses, because it consolidates MRR
// and paying customers in one glance, and an infinite-scroll page buries that.
//
// So: /admin now renders the SAME CeoClient as /admin/ceo (one component, one
// computeCeoData(), zero duplicated logic) with `home` on, which adds the
// navigation cards. Everything long lives on its own screen:
//   · /admin/paying   — paying customers + MRR per plan   (new)
//   · /admin/leads    — hot leads (moved out of the HQ page) (new)
//   · /admin/users    — the full users table               (unchanged)
//   · /admin/overview — the Push #482 server overview      (unchanged)
//   · /admin/funnel · /admin/metrics · /admin/affiliates   (unchanged)
//
// Access gate: identical to every /api/admin/* route — cookie session +
// ADMIN_EMAILS allowlist, checked server-side before any data is fetched.

import { createClient } from '@/lib/supabase/server'
import { isAdminEmail } from '@/app/api/admin/_shared/db'
import { computeCeoData } from '@/app/api/admin/ceo/compute'
import CeoClient from '@/app/(dashboard)/admin/ceo/CeoClient'
// KINEO-ADMIN-JORNADA-1510 — abas no topo: Visão geral (esta tela, conteúdo intocado) | Clientes (/admin/clientes, só carrega quando aberta).
import { redirect } from 'next/navigation'
import FilmMonitor from '@/components/admin/FilmMonitor'
import GrowthNumbers from '@/components/admin/GrowthNumbers'
import { ADMIN_NUMEROS_0612 } from '@/lib/admin/growthDays0612'
import LiveNowProvider from '@/components/admin/LiveNowData'
import LiveNowPanel from '@/components/LiveNowPanel'
import AdminAbas from '@/components/admin/AdminAbas'
import FluxoPaisComprador from '@/components/admin/FluxoPaisComprador'
import FunilDoDia3110 from '@/components/admin/FunilDoDia3110' // KINEO-EP2-PAINEL-3110 — cartão compacto das mudanças de 31/10, só depois do portão

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export default async function AdminHomePage({ searchParams }: { searchParams?: Record<string, string | string[] | undefined> }) {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const email = user?.email?.toLowerCase() ?? ''
  if (!user || !isAdminEmail(email)) {
    return <CeoClient denied home />
  }

  // KINEO-ADMIN-JORNADA-1510 — /admin?aba=clientes é endereço da aba Clientes: vai para ela ANTES de calcular a Visão geral.
  const aba = Array.isArray(searchParams?.aba) ? searchParams?.aba[0] : searchParams?.aba
  if (aba === 'clientes') {
    const resto = new URLSearchParams()
    for (const k of ['p', 'f', 'internas']) {
      const v = searchParams?.[k]
      const um = Array.isArray(v) ? v[0] : v
      if (um) resto.set(k, um)
    }
    redirect(`/admin/clientes${resto.toString() ? `?${resto.toString()}` : ''}`)
  }

  const data = await computeCeoData()
  return (
    <>
      <AdminAbas atual="visao" />
      <LiveNowProvider>
        <FilmMonitor business={data ? { mrr: data.mrr, paying: data.payingActive, newUsers: data.newUsersThisWeek } : null} filtros={data?.tresFiltros ?? null}>
          {ADMIN_NUMEROS_0612 && <GrowthNumbers active={data?.payingActive ?? null} />}
        </FilmMonitor>
        <div className="fm-live-wrap" id="admin-live"><LiveNowPanel summaryAlreadyShown /></div>
      </LiveNowProvider>
      <FluxoPaisComprador />
      <details id="admin-full-report" className="fm-report"><summary>Relatório completo e atividade</summary>
      <CeoClient data={data ?? undefined} viewerEmail={email} home />
      <FunilDoDia3110 /> {/* KINEO-EP2-PAINEL-3110 */}
      </details>
    </>
  )
}
