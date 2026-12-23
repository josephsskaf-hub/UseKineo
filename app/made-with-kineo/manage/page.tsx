import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import ShowcaseConsent from '@/components/ShowcaseConsent'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const metadata: Metadata = { title: 'Film privacy | Kineo', robots: { index: false, follow: false } }

export default async function ManagePage({ searchParams }: { searchParams: { videoId?: string } }) {
  const videoId = typeof searchParams.videoId === 'string' ? searchParams.videoId : ''
  const { data: { user } } = await createClient().auth.getUser()
  if (!user) redirect(`/login?redirect=${encodeURIComponent(`/made-with-kineo/manage?videoId=${videoId}`)}`)
  return <main style={{ minHeight: '100vh', background: '#050607', color: '#eef1f3', padding: '40px 24px' }}>
    <div style={{ maxWidth: 520, margin: '0 auto' }}>
      <Link href="/library" style={{ color: '#f3b66a', display: 'inline-flex', alignItems: 'center', minHeight: 44 }}>← My library</Link>
      <h1 style={{ fontSize: 'clamp(32px, 5vw, 56px)', lineHeight: 1.05, letterSpacing: '-.045em', fontWeight: 600, margin: '28px 0 22px' }}>Your film’s public visibility</h1>
      {videoId ? <ShowcaseConsent key={videoId} videoId={videoId} /> : <p>Open this page from the privacy link on one of your films.</p>}
    </div>
  </main>
}
