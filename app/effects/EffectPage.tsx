import { retiredClipEffectDestination } from '@/lib/clips/clipEffects'
import { notFound, redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { effectLanguage, effectPage, effectPageCard, effectPageJsonLd, publicEffectPages } from '@/lib/clips/clipEffectPages'
import EffectPageClient from './EffectPageClient'
import { recreateVisible } from '@/lib/recreate/access'

export default async function EffectPage({ slug, lang = 'en' }: { slug: string; lang?: string }) {
  const destination = retiredClipEffectDestination(slug)
  if (destination) redirect(destination)
  const effect = effectPage(slug)
  const language = effectLanguage(lang)
  if (!effect || !language) notFound()
  const { data: { user } } = await createClient().auth.getUser()
  const jsonLd = effectPageJsonLd(effect, language)
  return (
    <>
      {jsonLd ? (
        <>
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd.breadcrumb).replace(/</g, '\\u003c') }}
          />
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd.video).replace(/</g, '\\u003c') }}
          />
        </>
      ) : null}
      <EffectPageClient effect={effectPageCard(effect)} language={language} signedIn={!!user} measurementActor={user?.id ?? null} recreateEnabled={recreateVisible(user?.email)} related={publicEffectPages().filter(item => item.key !== effect.key).map(effectPageCard)} />
    </>
  )
}
