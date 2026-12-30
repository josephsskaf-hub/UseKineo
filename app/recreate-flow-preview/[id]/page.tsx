import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { RECREATE_FLOW_PREVIEW_ENABLED } from '@/lib/recreate/flowRelease'
import RecreateFlowPage from '../../recreate/RecreateFlowPage'
import '@/app/recreate/studio-media.css'
import '@/components/create/create.css'
import '@/components/create/studio-panel.css'
import '@/app/recreate-preview/seu-video.css'
import '@/app/recreate/recreate.css'
import '@/app/recreate/currentFlow.css'
import '@/app/recreate-preview/seu-video-current-flow.css'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: { absolute: 'Recreate flow preview | Kineo' }, robots: { index: false, follow: false } }
export default async function Page({ params, searchParams = {} }: {
  params: { id: string }; searchParams?: Record<string, string | string[] | undefined>
}) {
  if (!RECREATE_FLOW_PREVIEW_ENABLED) notFound()
  return RecreateFlowPage({ id: params.id, searchParams, basePath: '/recreate-flow-preview' })
}
