'use client'
// PRIMEIRO-PAGO-2612 — "Primeiro filme de quem pagou": para cada cliente novo, o filme, a espera, a nota e o que a pessoa fez depois.
import Image from 'next/image'
import Link from 'next/link'
import { haQuanto } from '@/lib/admin/painel/agora'
import type { DeSaida } from '@/lib/admin/painel/contas'
import type { PrimeiroPago as Cliente } from '@/lib/admin/painel/primeiroPago'

const NOTA_BOA = 8
const n = (v: number, casas = 0) => v.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas })
const quandoPagou = (em: number) => new Date(em).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' }).replace(',', ' às')
const DEPOIS = { 'fez outro': ['Fez outro filme', 'bom'], 'faltou crédito': ['Quis outro e faltou crédito', 'ruim'], 'pediu outro': ['Pediu outro', 'luz'] } as const

const Nota = ({ v }: { v: number | null }) => (v === null ? <>ainda sem nota</> : <em data-tom={v >= NOTA_BOA ? 'bom' : 'baixa'}>nota {n(v, 1)}</em>)

/** O que aconteceu, na ordem: a falha antes, a espera, se viu, se baixou e o passo seguinte. */
function historia(c: Cliente): [string, string | undefined][] {
  if (!c.filme) return [[c.falhou ? 'O filme falhou e nenhum saiu' : 'Ainda não fez filme depois de pagar', c.falhou ? 'ruim' : 'tela']]
  return [
    ...(c.falhou ? [['Falhou antes de sair', 'ruim'] as [string, string]] : []),
    [c.esperou === null ? 'Ficou pronto' : `Ficou pronto em ${n(c.esperou)} min`, undefined],
    c.viu ? ['Viu', undefined] : ['Ainda não viu', 'ruim'],
    c.baixou ? ['Baixou', 'bom'] : ['Não baixou', undefined],
    ...(c.depois ? [[...DEPOIS[c.depois]] as [string, string]] : []),
  ]
}

/** QUEM-COMPROU-2812 [28/12, dono: "eu não enxerguei esse assinante novo"] — a venda aparecia como um número, e quem marcou a saída como um código. */
export function UltimasVendas({ lista, saindo, em }: { lista: Cliente[]; saindo?: readonly DeSaida[]; em: number }) {
  if (!lista.length) return null
  return <ul className="pn-compras" aria-label="Quem comprou por último">{lista.slice(0, 3).map(c => {
    const sai = saindo?.find(s => s.quem === c.id)
    return <li key={c.id}>
      <Link className="pn-pessoa" href={`/admin/people/${c.id}`} prefetch={false}>{c.nome ?? c.email}</Link> <time>{haQuanto(c.pagou, em)}</time>
      {c.nome && <small>{c.email}</small>}
      <small>{[c.plano, c.valor, c.pais].filter(Boolean).join(' · ')}{sai && <em> · já marcou a saída{sai.fim ? ` para ${new Date(sai.fim).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', timeZone: 'America/Sao_Paulo' })}` : ''}</em>}</small>
    </li>
  })}</ul>
}

export default function PrimeiroPago({ lista, em }: { lista: Cliente[]; em: number }) {
  if (!lista.length) return <p className="pn-nota" style={{ marginTop: 16 }}>Nenhum cliente novo ainda.</p>
  return <ul className="pn-gente pn-ultimas pn-primeiros">{lista.map(c => {
    const passos = historia(c)
    return <li key={c.id} className="pn-saiu">
      <i aria-hidden="true" />
      <div>
        <Link className="pn-pessoa" href={`/admin/people/${c.id}`} prefetch={false}>{c.nome ?? c.email}</Link>
        {c.nome && <small>{c.email}</small>}
        <p className="pn-selos">{c.plano ? <span data-tom="assina">Assinante {c.plano}</span> : <span data-tom="pagou">Já pagou, hoje no grátis</span>}</p>
        <small><span className={c.compra ? 'pn-compra' : undefined}>{c.pais}</span> · pagou {c.valor ? `${c.valor} ` : ''}em {quandoPagou(c.pagou)}</small>
        <small className="pn-filme-antes" title={c.antes?.titulo}>{c.antes ? <>Filme de antes: {c.antes.segundos ? `${n(c.antes.segundos)} s, ` : ''}<Nota v={c.antes.nota} /></> : 'Pagou sem ter feito filme'}</small>
      </div>
      {c.filme ? <div className="pn-filme">
        <span className="pn-capa">{c.filme.capa && <Image src={c.filme.capa} alt="" fill sizes="44px" />}</span>
        <div><b title={c.filme.titulo}>{c.filme.titulo}</b><small>{c.filme.segundos ? `${n(c.filme.segundos)} s · ` : ''}<Nota v={c.filme.nota} /></small></div>
      </div> : <div className="pn-filme pn-semfilme"><small>Sem filme</small></div>}
      <div className="pn-passos" role="list" aria-label="O que aconteceu com o filme">{passos.map(([frase, tom], i) => <span role="listitem" key={frase} data-tom={tom} data-ultimo={i === passos.length - 1 || undefined}>{frase}</span>)}</div>
      <time>{haQuanto(c.pagou, em)}</time>
    </li>
  })}</ul>
}
