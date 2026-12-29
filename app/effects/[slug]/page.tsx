import type { Metadata } from 'next'
import { retiredClipEffectSlug } from '@/lib/clips/clipEffects'
import { redirect, notFound } from 'next/navigation'
import { effectMetadata, effectPage } from '@/lib/clips/clipEffectPages'
import EffectPage from '../EffectPage'

export const dynamic = 'force-dynamic'
export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  if (retiredClipEffectSlug(params.slug)) redirect('/recreate')
  const effect = effectPage(params.slug)
  if (!effect) notFound()
  return effectMetadata(effect, 'en')
}
export default function Page({ params }: { params: { slug: string } }) { return <EffectPage slug={params.slug} /> }

