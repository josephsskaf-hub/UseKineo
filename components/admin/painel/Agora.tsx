'use client'
// KINEO-ADMIN-AGORA-2512 — "Agora no site", logo abaixo das vendas: quem está em cada tela, fazendo o quê, e quem abriu o pagamento.
import Link from 'next/link'
import { haQuanto, type Agora as Quadro, type PagamentoAgora, type PessoaAgora } from '@/lib/admin/painel/agora'

export const AGORA_CADA_MS = 10_000
const LINHAS = 12

const pagamento = (p: PagamentoAgora, em: number) =>
  `${p.estado === 'pagou' ? 'Pagou' : p.estado === 'voltou' ? 'Voltou do pagamento sem pagar' : 'Abriu o pagamento'}${p.plano ? `, ${p.plano}` : ''}, ${haQuanto(p.em, em)}`

function fazendo(p: PessoaAgora, em: number): string {
  if (p.pagamento && p.pagamento.estado !== 'voltou') return pagamento(p.pagamento, em)
  if (p.filme) return `${p.filme.etapa === 'cenas' ? 'Gravando' : 'Montando'} “${p.filme.titulo}”${p.filme.segundos ? `, ${p.filme.segundos} s` : ''}, começou ${haQuanto(p.filme.desde, em)}`
  if (p.pagamento && (!p.fez || p.pagamento.em >= p.fez.em)) return pagamento(p.pagamento, em)
  return p.fez ? `${p.fez.frase}, ${haQuanto(p.fez.em, em)}` : p.online ? 'Olhando a tela' : ''
}

const cor = (p: PagamentoAgora | null) => (p?.estado === 'pagou' ? 'pn-pagou' : p?.estado === 'aberto' ? 'pn-pagando' : '')

function Pessoa({ p, em }: { p: PessoaAgora; em: number }) {
  // A página do cartão é da Stripe: quem abriu e não está com a aba do site à vista foi para lá.
  const noCartao = p.pagamento?.estado === 'aberto' && !p.online
  return <li className={cor(p.pagamento) || (p.online ? '' : 'pn-saiu')}>
    <i aria-hidden="true" />
    <div><Link className="pn-pessoa" href={`/admin/people/${p.id}`} prefetch={false}>{p.email}</Link><small>{p.pais}{p.assinante ? ', assinante' : p.nova ? ', conta nova' : ''}</small></div>
    <div><b>{noCartao ? 'Pagamento' : p.tela ?? 'Fora do site'}</b><small>{fazendo(p, em)}</small></div>
    <time>{p.sinal === null || noCartao ? '' : p.online ? haQuanto(p.sinal, em) : `saiu ${haQuanto(p.sinal, em)}`}</time>
  </li>
}

export default function Agora({ q }: { q: Quadro }) {
  const total = q.contas + q.visitantes, linhas = q.pessoas.slice(0, LINHAS), resto = q.pessoas.length - linhas.length
  // Quem está no pagamento, gravando ou com a aba à vista vem primeiro; quem já saiu fica embaixo.
  const aqui = linhas.filter(p => p.online || p.filme || cor(p.pagamento)), passaram = linhas.filter(p => !aqui.includes(p))
  return <div className="pn-ag">
    <div>
      <div className="pn-nums">
        <div><b>{total}</b><span>{total === 1 ? 'pessoa no site' : 'pessoas no site'}</span></div>
        <div className={q.pagando ? 'pn-quente' : undefined}><b>{q.pagando}</b><span>no pagamento</span></div>
        <div><b>{q.filmes ?? '—'}</b><span>{q.filmes === 1 ? 'filme gravando' : 'filmes gravando'}</span></div>
      </div>
      {total > 0 && <>
        <p className="pn-nota">{q.contas} com conta, {q.visitantes} sem conta</p>
        <ul className="pn-telas" aria-label="Pessoas em cada tela">{q.telas.map(t => <li key={t.nome}>{t.nome}<b>{t.n}</b></li>)}</ul>
      </>}
    </div>
    <div>
      {(aqui.length > 0 || q.semConta.length > 0) && <ul className="pn-gente">
        {q.semConta.map((p, i) => <li key={i} className={p.estado === 'voltou' ? 'pn-saiu' : cor(p)}><i aria-hidden="true" /><div>Visitante sem conta<small>{p.pais}</small></div><div><b>Pagamento</b><small>{pagamento(p, q.em)}</small></div><time /></li>)}
        {aqui.map(p => <Pessoa key={p.id} p={p} em={q.em} />)}
      </ul>}
      {!aqui.length && !q.semConta.length && <p className="pn-nota">Ninguém com conta agora.</p>}
      {passaram.length > 0 && <><h3>Passaram na última meia hora</h3><ul className="pn-gente">{passaram.map(p => <Pessoa key={p.id} p={p} em={q.em} />)}</ul></>}
      <p className="pn-nota"><Link href="/admin/ao-vivo" prefetch={false}>{resto > 0 ? `Mais ${resto}. Ver todos com os filmes` : 'Ver com os filmes de cada um'}</Link></p>
    </div>
  </div>
}
