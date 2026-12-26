// TEMPORADA-2612 (T1) — uma ideia vira a temporada escrita. Só a conta da casa (lib/temporada2612/release); para os outros a página não existe.
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { isSiteNovoExposedForEmail } from '@/lib/siteNovoServer'
import { SiteNovoProvider } from '@/lib/siteNovoContext'
import { temporadaVisivel2612 } from '@/lib/temporada2612/release'
import TemporadaCriar from '@/components/temporada/TemporadaCriar'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: { absolute: 'Series | Kineo' }, robots: { index: false, follow: false } }

export default async function Page() {
  const { data: { user }, error } = await createClient().auth.getUser()
  const conta = user && !error ? user : null
  if (!temporadaVisivel2612(conta?.email)) notFound()
  return <SiteNovoProvider active={isSiteNovoExposedForEmail(conta?.email)}><TemporadaCriar key={conta?.id ?? 'visitante'} conta={conta?.id ?? null} /></SiteNovoProvider>
}
