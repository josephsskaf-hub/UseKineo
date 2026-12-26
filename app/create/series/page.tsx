// TEMPORADA-2612 (T1) — uma ideia vira a temporada escrita. Só a conta da casa (lib/temporada2612/release); para os outros a página não existe.
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { isSiteNovoExposedForEmail } from '@/lib/siteNovoServer'
import { SiteNovoProvider } from '@/lib/siteNovoContext'
import { precoDaTemporada2612 } from '@/lib/temporada2612/compra'
import { TAMANHOS } from '@/lib/temporada2612/regras'
import { temporadaVisivel2612 } from '@/lib/temporada2612/release'
import Andamento from '@/components/temporada/Andamento'
import TemporadaCriar, { type Precos } from '@/components/temporada/TemporadaCriar'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: { absolute: 'Series | Kineo' }, robots: { index: false, follow: false } }

// O preço sai da tabela única (lib/checkoutPricing), pela compra. Tamanho sem preço não tem botão.
const PRECOS: Precos = Object.fromEntries(TAMANHOS.flatMap(n => { const p = precoDaTemporada2612(n); return p ? [[n, p.texto]] : [] }))
const um = (v: string | string[] | undefined, re: RegExp): string | null => typeof v === 'string' && re.test(v) ? v : null

export default async function Page({ searchParams = {} }: { searchParams?: Record<string, string | string[] | undefined> }) {
  const { data: { user }, error } = await createClient().auth.getUser()
  const conta = user && !error ? user : null
  if (!temporadaVisivel2612(conta?.email)) notFound()
  const pedido = um(searchParams.season, /^[0-9a-f-]{36}$/i), sessao = um(searchParams.comprou, /^cs_\w{8,200}$/)
  return <SiteNovoProvider active={isSiteNovoExposedForEmail(conta?.email)}>{conta && (pedido || sessao) ? <Andamento key={conta.id + (pedido ?? sessao)} pedido={pedido} sessao={pedido ? null : sessao} />
    : <TemporadaCriar key={conta?.id ?? 'visitante'} conta={conta?.id ?? null} precos={PRECOS} volta={um(searchParams.compra, /^[a-z_]{4,20}$/)} />}</SiteNovoProvider>
}
