'use client'
// ULTIMAS-CONTAS-2512 — "Últimas contas no site": e-mail, por onde passou, o que fez e quem está online. Logo abaixo de "Agora no site".
import Link from 'next/link'
import { useState } from 'react'
import { haQuanto } from '@/lib/admin/painel/agora'
import type { UltimaConta, Ultimas as Lista } from '@/lib/admin/painel/ultimas'

export const ULTIMAS_CADA_MS = 20_000
const LINHAS = 12

function sobre(c: UltimaConta, em: number): string {
  const conta = c.email.toLowerCase().startsWith('support+apple@') ? 'conta de teste da Apple' : c.nossa ? 'conta nossa' : c.assinante ? 'assinante' : c.nova ? `criou a conta ${haQuanto(c.criada, em)}` : null
  return [c.pais, conta, c.origem && !c.nossa ? `veio de ${c.origem}` : null].filter(Boolean).join(', ')
}
function feito(c: UltimaConta, em: number): string {
  const pag = c.pagamento && `${c.pagamento.estado === 'pagou' ? 'Pagou' : c.pagamento.estado === 'voltou' ? 'Voltou do pagamento sem pagar' : 'Abriu o pagamento'}${c.pagamento.plano ? `, ${c.pagamento.plano}` : ''}, ${haQuanto(c.pagamento.em, em)}`
  const fez = c.fez && `${c.fez.frase}, ${haQuanto(c.fez.em, em)}`
  const filmes = c.filmes === null ? null : c.filmes === 0 ? 'nenhum filme' : `${c.filmes} ${c.filmes === 1 ? 'filme' : 'filmes'}`
  return [pag && (!c.fez || c.pagamento!.em >= c.fez.em || c.pagamento!.estado === 'pagou') ? pag : fez, filmes].filter(Boolean).join(' · ')
}

export default function Ultimas({ q }: { q: Lista }) {
  const [todas, setTodas] = useState(false)
  if (!q.contas.length) return <p className="pn-nota">Nenhuma conta entrou nas últimas 24 horas.</p>
  const linhas = todas ? q.contas : q.contas.slice(0, LINHAS)
  return <>
    <ul className="pn-gente pn-ultimas">{linhas.map(c => <li key={c.id} className={c.pagamento?.estado === 'pagou' ? 'pn-pagou' : c.online ? '' : 'pn-saiu'} data-nossa={c.nossa || undefined}>
      <i aria-hidden="true" />
      <div><Link className="pn-pessoa" href={`/admin/people/${c.id}`} prefetch={false}>{c.email}</Link><small>{sobre(c, q.em)}</small></div>
      <div><b title={c.telas.join(' → ')}>{c.antes > 0 ? '… → ' : ''}{c.telas.join(' → ')}</b><small>{feito(c, q.em)}</small></div>
      <time>{c.online ? 'online' : haQuanto(c.sinal, q.em)}</time>
    </li>)}</ul>
    {q.contas.length > LINHAS && <p className="pn-nota"><button type="button" className="pn-mais" onClick={() => setTodas(v => !v)}>{todas ? 'Mostrar só as 12 primeiras' : `Ver mais ${q.contas.length - LINHAS}`}</button></p>}
  </>
}
