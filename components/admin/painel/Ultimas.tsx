'use client'
// ULTIMAS-CONTAS-2512 — "Últimas contas no site": quem é a pessoa, o último filme dela, os últimos passos e quem está online. Logo abaixo de "Agora no site".
// QUEM-E-2612 — plano e créditos em selo, capa e nota do último filme, e os passos com a hora.
import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import { haQuanto, veioDe } from '@/lib/admin/painel/agora'
import type { ResumoDasUltimas, UltimaConta, Ultimas as Lista } from '@/lib/admin/painel/ultimas'

export const ULTIMAS_CADA_MS = 20_000
const LINHAS = 12, LINHAS_NO_CELULAR = 6
const NOTA_BOA = 8

const n = (v: number, casas = 0) => v.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas })
const hora = (em: number) => new Date(em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' })
const quantos = (v: number, um: string, varios: string) => `${n(v)} ${v === 1 ? um : varios}`
const idade = (c: UltimaConta, em: number) => (c.nova ? `criou a conta ${haQuanto(c.criada, em)}` : `conta de ${quantos(Math.floor((em - c.criada) / 86_400_000), 'dia', 'dias')}`)
const ehDaApple = (c: Pick<UltimaConta, 'email'>) => c.email.toLowerCase().startsWith('support+apple@')

/** "veio de ChatGPT pela página ai-kids-cartoon-videos": qual página trouxe a pessoa. */
const porOnde = (c: UltimaConta) => [veioDe(c.origem), c.chegou === null ? null : c.chegou === '' ? 'pelo início' : `pela página ${c.chegou}`].filter(Boolean).join(' ')

export function Selos({ c }: { c: Pick<UltimaConta, 'email' | 'nossa' | 'assinante' | 'plano' | 'jaPagou' | 'creditos'> }) {
  return <p className="pn-selos">
    {c.nossa ? <span>{ehDaApple(c) ? 'Teste da Apple' : 'Conta nossa'}</span>
      : c.assinante ? <span data-tom="assina">Assinante{c.plano ? ` ${c.plano}` : ''}</span> : c.jaPagou ? <span data-tom="pagou">Já pagou, hoje no grátis</span> : <span>Grátis</span>}
    {c.creditos !== null && <span>{quantos(c.creditos, 'crédito', 'créditos')}</span>}
  </p>
}

function Filme({ c, em }: { c: UltimaConta; em: number }) {
  const total = c.filmes ? quantos(c.filmes, 'filme', 'filmes') : null
  if (c.gravando) return <div className="pn-filme"><span className="pn-capa pn-grava" aria-hidden="true" /><div><b title={c.gravando.titulo}>{c.gravando.titulo}</b><small>{[`Gravando agora, começou ${haQuanto(c.gravando.desde, em)}`, total].filter(Boolean).join(' · ')}</small></div></div>
  if (!c.filme) return <div className="pn-filme pn-semfilme"><small>{c.filmes === null ? 'Filmes sem leitura agora' : total ?? 'Nenhum filme ainda'}</small></div>
  const { titulo, segundos, nota, capa } = c.filme
  return <div className="pn-filme">
    <span className="pn-capa">{capa && <Image src={capa} alt="" fill sizes="44px" />}</span>
    <div><b title={titulo}>{titulo}</b><small>{[haQuanto(c.filme.em, em), segundos && `${segundos} s`, total].filter(Boolean).join(' · ')}{nota !== null && <> · <em data-tom={nota >= NOTA_BOA ? 'bom' : 'baixa'}>nota {n(nota, 1)}</em></>}</small></div>
  </div>
}

function Passos({ c }: { c: UltimaConta }) {
  return <div className="pn-passos" role="list" aria-label="Últimos passos" title={c.telas.join(' → ')}>
    {c.passosAntes > 0 && <span role="listitem" className="pn-antes">mais {c.passosAntes} antes</span>}
    {c.passos.map((p, i) => <span role="listitem" key={i} data-tom={p.tom ?? undefined} data-ultimo={i === c.passos.length - 1 || undefined}><time>{hora(p.em)}</time> {p.frase}{p.vezes > 1 ? `, ${p.vezes} vezes` : ''}</span>)}
  </div>
}

function Resumo({ r }: { r: ResumoDasUltimas }) {
  if (!r.contas) return null
  return <p className="pn-resumo"><b>{quantos(r.contas, 'cliente', 'clientes')}</b> em 24 horas: <b>{n(r.assinantes)}</b> {r.assinantes === 1 ? 'assinante' : 'assinantes'}, <b>{n(r.compra)}</b> de país que compra{r.comFilme !== null && <>, <b>{n(r.comFilme)}</b> com filme pronto</>}, <b>{n(r.pagamento)}</b> {r.pagamento === 1 ? 'abriu' : 'abriram'} o pagamento.</p>
}

export default function Ultimas({ q, estreito }: { q: Lista; estreito?: boolean }) {
  const [todas, setTodas] = useState(false), primeiras = estreito ? LINHAS_NO_CELULAR : LINHAS
  if (!q.contas.length) return <p className="pn-nota">Nenhuma conta entrou nas últimas 24 horas.</p>
  const linhas = todas ? q.contas : q.contas.slice(0, primeiras)
  return <>
    {q.resumo && <Resumo r={q.resumo} />}
    <ul className="pn-gente pn-ultimas">{linhas.map(c => <li key={c.id} className={[c.pagamento?.estado === 'pagou' && 'pn-pagou', !c.online && 'pn-saiu'].filter(Boolean).join(' ')} data-nossa={c.nossa || undefined}>
      <i aria-hidden="true" />
      <div>
        <Link className="pn-pessoa" href={`/admin/people/${c.id}`} prefetch={false}>{c.email}</Link>
        <Selos c={c} />
        <small><span className={c.compra ? 'pn-compra' : undefined}>{c.pais}</span>{[c.nossa ? null : porOnde(c), c.aparelho && `no ${c.aparelho}`, idade(c, q.em)].filter(Boolean).map(t => ` · ${t}`).join('')}</small>
      </div>
      <Filme c={c} em={q.em} />
      <Passos c={c} />
      <time>{c.online ? 'online' : haQuanto(c.sinal, q.em)}</time>
    </li>)}</ul>
    {q.contas.length > primeiras && <p className="pn-nota"><button type="button" className="pn-mais" onClick={() => setTodas(v => !v)}>{todas ? `Mostrar só as ${primeiras} primeiras` : `Ver mais ${q.contas.length - primeiras}`}</button></p>}
  </>
}
