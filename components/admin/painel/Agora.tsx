'use client'
// KINEO-ADMIN-AGORA-2512 — "Agora no site", logo abaixo das vendas: quem está em cada tela, fazendo o quê, e quem abriu o pagamento.
import Link from 'next/link'
import { haQuanto, veioDe, type Agora as Quadro, type PagamentoAgora, type PessoaAgora, type VisitanteAgora } from '@/lib/admin/painel/agora'
import { taxaDeCadastro, type Publico } from '@/lib/admin/painel/publico'
import { GraficoPublico } from './Graficos'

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

const deQuem = (v: Omit<VisitanteAgora, 'sinal'>) => [v.pais, veioDe(v.origem), v.aparelho && `no ${v.aparelho}`].filter(Boolean).join(' · ')
/** QUEM-E-2612 — quem olha sem ter cadastro: sem nome, só de onde é, de onde veio e a tela. */
function Visitante({ v, em }: { v: VisitanteAgora; em: number }) {
  return <li className="pn-semcad">
    <i aria-hidden="true" />
    <div>Visitante sem cadastro<small>{deQuem(v)}</small></div>
    <div><b>{v.tela ?? 'Outra página'}</b></div>
    <time>{haQuanto(v.sinal, em)}</time>
  </li>
}

const POUCOS = 20
/** De cada 100 que chegam sem cadastro, quantos criam a conta: hoje contra os 7 dias antes. */
function fraseDoCadastro(dias: Publico['dias']) {
  const hoje = dias.slice(-1), antes = taxaDeCadastro(dias.slice(-8, -1)), agora = taxaDeCadastro(hoje)
  if (agora === null || hoje[0].sem + hoje[0].criaram < POUCOS) return antes === null ? null : <>Nos últimos 7 dias, <b>{antes} de cada 100</b> pessoas que chegaram sem cadastro criaram a conta. Hoje ainda chegou pouca gente para comparar.</>
  return <>Hoje, <b className={antes !== null && agora - antes >= 3 ? 'pn-sobe' : antes !== null && antes - agora >= 3 ? 'pn-desce' : undefined}>{agora} de cada 100</b> pessoas que chegaram sem cadastro criaram a conta{antes === null ? '.' : <>. Nos 7 dias antes foram {antes}.</>}</>
}

function PorDia({ p, altura }: { p: Publico; altura: number }) {
  if (!p.dias.length) return null
  return <div className="pn-publico">
    <h3>Pessoas por dia</h3>
    <GraficoPublico dias={p.dias} altura={altura} />
    <p className="pn-nota">{fraseDoCadastro(p.dias)}</p>
  </div>
}

export default function Agora({ q, publico, altura = 150 }: { q: Quadro; publico?: Publico | null; altura?: number }) {
  const total = q.contas + q.visitantes, linhas = q.pessoas.slice(0, LINHAS), resto = q.pessoas.length - linhas.length
  // Quem está no pagamento, gravando ou com a aba à vista vem primeiro; quem já saiu fica embaixo.
  const aqui = linhas.filter(p => p.online || p.filme || cor(p.pagamento)), passaram = linhas.filter(p => !aqui.includes(p)), semCadastro = q.semCadastro ?? []
  return <div className="pn-ag">
    <div>
      <div className="pn-nums pn-quatro">
        <div><b>{q.contas}</b><span>com cadastro</span></div>
        <div><b>{q.visitantes}</b><span>sem cadastro</span></div>
        <div className={q.pagando ? 'pn-quente' : undefined}><b>{q.pagando}</b><span>no pagamento</span></div>
        <div><b>{q.filmes ?? '—'}</b><span>{q.filmes === 1 ? 'filme gravando' : 'filmes gravando'}</span></div>
      </div>
      {total > 0 && <ul className="pn-telas" aria-label="Pessoas em cada tela">{q.telas.map(t => <li key={t.nome}>{t.nome}<b>{t.n}</b></li>)}</ul>}
    </div>
    <div>
      {(aqui.length > 0 || q.semConta.length > 0 || semCadastro.length > 0) && <ul className="pn-gente">
        {q.semConta.map((p, i) => <li key={i} className={p.estado === 'voltou' ? 'pn-semcad' : cor(p)}><i aria-hidden="true" /><div>Visitante sem cadastro<small>{deQuem(p)}</small></div><div><b>{p.estado === 'voltou' ? p.tela ?? 'Fora do site' : 'Pagamento'}</b><small>{pagamento(p, q.em)}</small></div><time /></li>)}
        {aqui.map(p => <Pessoa key={p.id} p={p} em={q.em} />)}
        {semCadastro.map((v, i) => <Visitante key={'v' + i} v={v} em={q.em} />)}
      </ul>}
      {!aqui.length && !q.semConta.length && !semCadastro.length && <p className="pn-nota">Ninguém no site agora.</p>}
      {passaram.length > 0 && <><h3>Passaram na última meia hora</h3><ul className="pn-gente">{passaram.map(p => <Pessoa key={p.id} p={p} em={q.em} />)}</ul></>}
      <p className="pn-nota"><Link href="/admin/ao-vivo" prefetch={false}>{resto > 0 ? `Mais ${resto}. Ver todos com os filmes` : 'Ver com os filmes de cada um'}</Link></p>
    </div>
    {publico && <PorDia p={publico} altura={altura} />}
  </div>
}
