import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { recreateSession } from '@/lib/recreate/server'
import { formatosParaOCliente, recreateFormatServidor as recreateFormat } from '@/lib/recreate/catalogoServidor' // KINEO-RECEITA-FORA-DO-JS-1411 — era: recreateFormat de '@/lib/recreate/formats'
import { publicRecreatePath, recreateEntryHref, retiredRecreateDestination } from '@/lib/recreate/entry'
import RecreateClient from '../RecreateClient'
// Aqui recreate.css já chega pelo RecreateClient. Inverter muda a fonte dos botões de /your-video.
import '@/app/recreate-preview/seu-video.css'
import '@/app/recreate-preview/seu-video-current-flow.css'
import '@/components/create/clip-workspace.css'
import { createShellVisible } from '@/lib/create/access' // KINEO-TELA-NOVA-1011 — as abas Film · Cartoon · Ads só para quem vê o /create
import { recreateFormatVisible, releaseVisible } from '@/lib/recreate/access'
import { RECREATE_FLOW_ENABLED } from '@/lib/recreate/flowRelease'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: { absolute: 'Recreate | Kineo' }, robots: { index: false, follow: false } }
export default async function Page({ params, searchParams = {} }: { params: { id: string }; searchParams?: Record<string, string | string[] | undefined> }) {
  const destination = retiredRecreateDestination(params.id)
  if (destination) redirect(destination)
  if (RECREATE_FLOW_ENABLED) {
    const { default: RecreateFlowPage } = await import('../RecreateFlowPage')
    return RecreateFlowPage({ id: params.id, searchParams, basePath: '/recreate', showcase: true })
  }
  const { user } = await recreateSession()
  const format = recreateFormat(params.id)
  if (!format) notFound()
  if (!user) {
    if (publicRecreatePath(params.id)) redirect(recreateEntryHref(params.id, false)!) // KINEO-RECREATE-TRAVA-1011 — unapproved swaps never invite a signup
    notFound()
  }
  if (!recreateFormatVisible(format, user.email)) notFound() // KINEO-RECREATE-TRAVA-1011
  return <RecreateClient initialId={params.id} internalTools={releaseVisible(user.email, 'internal')} formatos={formatosParaOCliente(user.email)} formatIds={formatosParaOCliente(user.email).map(f => f.id)} createTabs={createShellVisible(user.email)} />
}
