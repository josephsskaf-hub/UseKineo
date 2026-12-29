// KINEO-CLIPES-2026-09-29 — /clips: um clipe de 5–15 s, uma cena, sem narração, em qualquer motor que a conta pode usar.
// Interruptor de lançamento (lib/clips/clipLaunch.ts): antes do "vai" do fundador sobre o preço, só a casa abre a página.
import { notFound, redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { clipsVisible } from '@/lib/clips/clipLaunchAccess'
import ClipsClient from './ClipsClient'
import { recreateVisible } from '@/lib/recreate/access'
import { retiredClipEffectDestination } from '@/lib/clips/clipEffects'
import { recreateFormat } from '@/lib/recreate/formats'
import { effectTemplateHref, queryDaChegada } from '@/lib/create/entry'
import { clipEntryHref } from '@/lib/create/clipEntryServer' // KINEO-CLIP-NA-MOLDURA-1011

export const metadata = { title: 'Clips — Kineo' }
export const dynamic = 'force-dynamic'

export default async function ClipsPage({ searchParams }: { searchParams?: Record<string, string | string[] | undefined> }) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!clipsVisible(user?.email ?? null)) notFound()
  if (recreateVisible(user?.email) && typeof searchParams?.effect === 'string') {
    const id = `effect-${searchParams.effect.replaceAll('_', '-')}`
    const destination = retiredClipEffectDestination(id.slice(7))
    if (destination) redirect(destination)
    if (recreateFormat(id)) redirect(effectTemplateHref(`/recreate/${id}`, searchParams))
  }
  // KINEO-CLIP-NA-MOLDURA-1011 [fundador 10/11: "quero a tela nova"] — logado com a aba Clip aberta (CREATE_CLIP_INPLACE): a MESMA tela
  // dentro da moldura nova, com a query intacta. Visitante e conta sem a aba: esta página, como sempre.
  const query = queryDaChegada(searchParams ?? {})
  const destino = clipEntryHref('/clips' + (query ? '?' + query : ''), user?.email)
  if (destino.startsWith('/create/clip')) redirect(destino)
  return <ClipsClient publicEditorGuest={!user} measurementActor={user?.id ?? null} />
}
