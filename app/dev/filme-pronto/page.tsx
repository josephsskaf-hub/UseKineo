// KINEO-FILME-PRONTO-0912 — prévia SÓ DE DESENVOLVIMENTO da espera do filme (palco + convite de aviso + outros filmes em voo)
// e da revelação aberta pelo e-mail. A tela real exige conta logada e um render em andamento; aqui as peças de verdade
// recebem dados de exemplo. Em produção: 404 (notFound). Nunca indexada. Não gera, não cobra, não lê banco.
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import PreviaFilmePronto from './PreviaFilmePronto'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: { absolute: 'Filme pronto (dev) | Kineo' }, robots: { index: false, follow: false } }

export default function Page({ searchParams = {} }: { searchParams?: Record<string, string | string[] | undefined> }) {
  if (process.env.NODE_ENV === 'production') notFound()
  const tela = searchParams.tela === 'revelacao' ? 'revelacao' : 'espera'
  return <PreviaFilmePronto tela={tela} />
}
