// TEMPORADA-2612 (T1) — uma ideia vira a temporada escrita. Só a conta da casa (lib/temporada2612/release); para os outros a página não existe.
import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { isSiteNovoExposedForEmail } from '@/lib/siteNovoServer'
import { SiteNovoProvider } from '@/lib/siteNovoContext'
import { bancoDaTemporada2612 } from '@/lib/temporada2612/banco'
import { carrinhoDaSessao, meusPedidos } from '@/lib/temporada2612/meus'
import { precosDeAgora } from '@/lib/temporada2612/precos'
import { temporadaVisivel2612 } from '@/lib/temporada2612/release'
import Andamento from '@/components/temporada/Andamento'
import TemporadaCriar from '@/components/temporada/TemporadaCriar'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: { absolute: 'Series | Kineo' }, robots: { index: false, follow: false } }

const um = (v: string | string[] | undefined, re: RegExp): string | null => typeof v === 'string' && re.test(v) ? v : null

export default async function Page({ searchParams = {} }: { searchParams?: Record<string, string | string[] | undefined> }) {
  const { data: { user }, error } = await createClient().auth.getUser()
  const conta = user && !error ? user : null
  const pedido = um(searchParams.season, /^[0-9a-f-]{36}$/i), sessao = um(searchParams.comprou, /^cs_\w{8,200}$/)
  // O endereço da temporada comprada, aberto sem entrar: entra e volta para ela.
  if (!conta && (pedido || sessao)) redirect('/login?redirect=' + encodeURIComponent('/create/series?' + (pedido ? 'season=' + pedido : 'comprou=' + sessao)))
  if (!temporadaVisivel2612(conta?.email)) {
    // A venda está fechada: escrever e comprar não existem, mas quem pagou vê o que é seu.
    const db = conta && bancoDaTemporada2612(), pagos = db ? await meusPedidos(db, conta!.id, { pagos: true }) : []
    // Sem conseguir ler, quem veio pelo endereço da sua temporada espera na tela, que tenta de novo; ela não afirma nada.
    const espera = sessao && db && !(pagos !== 'erro' && pagos.length) ? await carrinhoDaSessao(db, conta!.id, sessao) : false, naoLeu = (pagos === 'erro' && Boolean(pedido || sessao)) || espera === 'erro'
    if (!conta || (!naoLeu && !espera && (pagos === 'erro' || !pagos.length))) notFound()
    const l = pagos === 'erro' ? [] : pagos, qual = pedido ?? (sessao ? null : l[0]?.id ?? null)
    return <SiteNovoProvider active={isSiteNovoExposedForEmail(conta.email)}><Andamento key={conta.id + (qual ?? sessao)} pedido={qual} sessao={qual ? null : sessao} fechada outras={l.map(p => ({ id: p.id, nome: p.nome, prontos: p.prontos, total: p.total }))} /></SiteNovoProvider>
  }
  return <SiteNovoProvider active={isSiteNovoExposedForEmail(conta?.email)}>{conta && (pedido || sessao) ? <Andamento key={conta.id + (pedido ?? sessao)} pedido={pedido} sessao={pedido ? null : sessao} />
    : <TemporadaCriar key={conta?.id ?? 'visitante'} conta={conta?.id ?? null} precos={precosDeAgora()} volta={um(searchParams.compra, /^[a-z_]{4,20}$/)} />}</SiteNovoProvider>
}
