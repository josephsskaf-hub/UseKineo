import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { RECREATE_FLOW_PREVIEW_ENABLED } from '@/lib/recreate/flowRelease'
import RecreateFlowPage from '../recreate/RecreateFlowPage'
// A prévia usa o RecreateClient sem a vitrine e sem a caixa de Clip.
import '@/app/recreate/studio-media.css'
import '@/components/create/create.css'
import '@/components/create/studio-panel.css'
import '@/app/recreate/recreate.css'
import '@/app/recreate/currentFlow.css'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: { absolute: 'Recreate flow preview | Kineo' }, robots: { index: false, follow: false } }
export default async function Page() {
  if (!RECREATE_FLOW_PREVIEW_ENABLED) notFound()
  return RecreateFlowPage({ basePath: '/recreate-flow-preview' })
}
