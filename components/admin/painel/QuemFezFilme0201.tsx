'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { DIA_MS, variacao } from '@/lib/admin/painel/contas'
import type { CartaoFilme, QuemFez } from '@/lib/admin/painel/quemFez0201'
import { useBloco } from './useBloco'
import { Selos } from './Ultimas'
import './quemFez0201.css'

const numeros = [
  ['espera', 'Espera no meio'], ['viram', 'Viram o filme'], ['baixaram', 'Baixaram'],
  ['fizeram', 'Fizeram o próximo'], ['abriram', 'Abriram o pagamento'], ['pagaram', 'Pagaram'],
] as const
const hora = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
function tempo(valor: number) {
  const s = Math.round(valor), min = Math.floor(s / 60)
  if (s >= 86400) return Math.floor(s / 86400) + ' d ' + Math.floor(s % 86400 / 3600) + ' h'
  if (min >= 60) return Math.floor(min / 60) + ' h ' + min % 60 + ' min'
  return min ? min + ' min ' + String(s % 60).padStart(2, '0') : s + ' s'
}

function Numeros({ q }: { q: QuemFez }) {
  return <div className="qf-numeros">{numeros.map(([chave, nome]) => {
    const a = q.atual[chave], b = q.anterior[chave], espera = chave === 'espera'
    const mostrar = (n: number) => espera ? tempo(n) : n.toLocaleString('pt-BR')
    const { novo, sobe, valor } = variacao(a ?? 0, b ?? 0)
    const mudou = novo || valor > 0
    return <div key={chave}>
      <span>{nome}</span>
      <strong>{a === null ? '—' : mostrar(a)}</strong>
      <small>{a === null || b === null ? 'Sem comparação' : <>
        <b data-tom={mudou ? (sobe !== espera ? 'bom' : 'ruim') : undefined}>
          {novo ? 'novo' : !valor ? 'igual' : (sobe ? '▲ ' : '▼ ') + valor + '%'}
        </b> · eram {mostrar(b)}
      </>}</small>
    </div>
  })}</div>
}

function Motores({ q }: { q: QuemFez }) {
  return <div className="qf-motores">{q.motores.map(m => <div key={m.motor}>
    <b>{m.motor}</b>
    <span>{m.filmes} {m.filmes === 1 ? 'filme' : 'filmes'}</span>
    {m.filmes < 10 ? <span>ainda pouco para comparar</span> : <>
      <span>{m.espera === null ? 'Sem tempo medido' : tempo(m.espera) + ' de espera'}</span>
      <span>{m.viram} viram</span><span>{m.baixaram} baixaram</span>
      <span>{m.fizeram} fizeram o próximo</span><span>{m.pagaram} pagaram</span>
    </>}
  </div>)}</div>
}

function Depois({ f }: { f: CartaoFilme }) {
  const [primeiro, segundo] = f.depois
  const abriu = f.depois.some(p => ['abriu', 'viu', 'baixou', 'compartilhou'].includes(p.acao))
  if (f.depois.length === 2 && primeiro.acao === 'viu' && segundo.acao === 'saiu') {
    return <p>Viu e saiu em {tempo((segundo.em - f.em) / 1000)}</p>
  }
  return <>
    {!abriu && <p>Não abriu o filme</p>}
    {!!primeiro && <ol>{f.depois.map(p => <li key={p.acao} data-acao={p.acao}>
      <time>+{tempo((p.em - f.em) / 1000)}</time> {p.frase}
    </li>)}</ol>}
  </>
}

function Pessoa({ filmes }: { filmes: CartaoFilme[] }) {
  const c = filmes[0].pessoa
  return <article className="qf-pessoa">
    <div>
      <Link className="pn-pessoa" href={`/admin/people/${c.id}`} prefetch={false}>{c.email}</Link>
      <Selos c={c} />
      <span>{c.pais}</span>
    </div>
    <div>{filmes.map(f => <div className="qf-filme" key={f.id}>
      <div className="qf-capa">
        <span className="pn-capa">{f.capa && <Image src={f.capa} alt="" fill sizes="58px" />}</span>
        <div><time>{hora.format(f.em)}</time><b>{f.titulo}</b>
          <span>{[f.segundos ? tempo(f.segundos) : null, f.motor, f.nota != null ? 'nota ' + Number(f.nota).toLocaleString('pt-BR', { minimumFractionDigits: 1 }) : null].filter(Boolean).join(' · ')}</span>
          <p>{f.espera === null ? 'Espera sem registro' : 'Ficou pronto em ' + tempo(f.espera)}</p>
          {f.saiuAntes && <p className="qf-saiu">Saiu antes de ficar pronto</p>}
        </div>
      </div>
      <div className="qf-depois"><b>Depois</b><Depois f={f} /></div>
    </div>)}</div>
  </article>
}

function Lista({ q }: { q: QuemFez }) {
  const [semana, trocar] = useState(false), [limite, mostrar] = useState(8)
  const grupos = new Map<string, CartaoFilme[]>()
  for (const f of q.lista) {
    if (!semana && f.em < q.em - DIA_MS) break
    if (!grupos.has(f.pessoa.id)) grupos.set(f.pessoa.id, [])
    grupos.get(f.pessoa.id)!.push(f)
  }
  return <>
    <div className="qf-titulo"><h3>Filmes prontos</h3>
      <div>{['24 horas', '7 dias'].map((nome, i) => <button key={nome} type="button" aria-pressed={semana === !!i}
        onClick={() => { trocar(!!i); mostrar(8) }}>{nome}</button>)}</div>
    </div>
    {!grupos.size && <p className="pn-nota">Nenhum filme pronto nesse período.</p>}
    {[...grupos].slice(0, limite).map(([id, filmes]) => <Pessoa key={id} filmes={filmes} />)}
    {grupos.size > limite && <button className="pn-mais" type="button" onClick={() => mostrar(limite + 8)}>Ver mais pessoas</button>}
  </>
}

export default function QuemFezFilme() {
  const { dados, falhou, tentar } = useBloco('quemfez')
  return <section className="pn-bl pn-agora qf" id="quemfez" aria-busy={!dados && !falhou}>
    <h2>Quem fez filme</h2>
    {falhou ? <p role="status">sem leitura agora · <button type="button" className="pn-mais" onClick={tentar}>Tentar de novo</button></p>
      : !dados ? <p className="pn-nota">Lendo os filmes…</p> : <>
        <p className="pn-nota">Últimos 7 dias em comparação com os 7 anteriores. Cada pessoa conta uma vez por ação.</p>
        <Numeros q={dados} />
        <Motores q={dados} />
        <Lista q={dados} />
      </>}
  </section>
}
