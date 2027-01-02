'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { DIA_MS, variacao } from '@/lib/admin/painel/contas'
import type { CartaoFilme, QuemFez } from '@/lib/admin/painel/quemFez0201'
import type { DetalhesFilme } from '@/lib/admin/painel/verFilme0201'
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

function Pedido({ id, texto }: { id: string; texto: string }) {
  const [aberto, abrir] = useState(false)
  const inteiro = texto.replace(/\r\n?/g, '\n').replace(/\n(?:[ \t]*\n){2,}/g, '\n\n')
  const letras = Array.from(inteiro)
  if (letras.length <= 700) return <p dir="auto">{inteiro}</p>

  const inicio = letras.slice(0, 500).join('')
  const trecho = /\s/.test(letras[500]) ? inicio : inicio.replace(/\S+$/, '') || inicio
  return <>
    <p dir="auto" id={'pedido-' + id} aria-live="polite">{aberto ? inteiro : trecho.trimEnd() + '…'}</p>
    <button type="button" className="pn-mais" aria-controls={'pedido-' + id} aria-expanded={aberto}
      onClick={() => abrir(!aberto)}>{aberto ? 'Mostrar menos' : 'Mostrar tudo'}</button>
  </>
}

function VerFilme({ f, fechar }: { f: CartaoFilme; fechar: () => void }) {
  const [dados, receber] = useState<DetalhesFilme | 'retido' | 'erro' | null>(null)
  const [tentativa, tentar] = useState(0)
  useEffect(() => {
    const controle = new AbortController(), { signal } = controle
    receber(null)
    async function ler() {
      try {
        const res = await fetch('/api/admin/ver-filme/' + encodeURIComponent(f.id), { cache: 'no-store', signal })
        const detalhe = res.status === 423 ? 'retido' : res.ok ? await res.json() : 'erro'
        if (!signal.aborted) receber(detalhe)
      } catch {
        if (!signal.aborted) receber('erro')
      }
    }
    void ler()
    return () => controle.abort()
  }, [f.id, tentativa])
  return <section className="qf-aberto" id={'ver-' + f.id} aria-label={'Filme ' + f.titulo}>
    <button className="qf-fechar" type="button" aria-label="Fechar filme" onClick={fechar}>×</button>
    {!dados || typeof dados === 'string' ? <p role="status">
      {!dados ? 'Abrindo filme…' : dados === 'retido' ? 'Filme retido' : <>
        Não foi possível abrir. <button type="button" className="pn-mais" onClick={() => tentar(n => n + 1)}>Tentar de novo</button>
      </>}
    </p> : <>
      <video src={dados.url} aria-label={f.titulo} autoPlay playsInline controls
        onLoadedMetadata={e => e.currentTarget.scrollIntoView({ block: 'nearest' })}
        onError={() => receber('erro')} />
      <div className="qf-textos">
        <h4>O que a pessoa escreveu</h4>
        <Pedido id={f.id} texto={dados.pedido ?? (dados.sugestao ? 'A pessoa começou por uma sugestão nossa' : 'Texto não guardado')} />
        <h4>O que o filme conta</h4>
        <p dir="auto">{dados.fala ?? 'Texto não guardado'}</p>
        <p className="qf-ficha">{[dados.estilo, dados.idioma, dados.duracao && tempo(dados.duracao)].filter(Boolean).join(' · ')}</p>
        {(dados.nota != null || dados.resumo || dados.defeitos.length > 0) && <div className="qf-gemini">
          <h4>Gemini{dados.nota != null && ' · ' + dados.nota.toLocaleString('pt-BR', { minimumFractionDigits: 1 })}</h4>
          {dados.resumo && <p>{dados.resumo}</p>}
          {!!dados.defeitos.length && <p>Defeitos: {dados.defeitos.map(d => d.replace(/_/g, ' ')).join(' · ')}</p>}
        </div>}
      </div>
    </>}
  </section>
}

function Pessoa({ filmes, aberto, alternar }: { filmes: CartaoFilme[]; aberto?: string; alternar: (f: CartaoFilme) => void }) {
  const c = filmes[0].pessoa
  function fechar(f: CartaoFilme) {
    document.getElementById('capa-' + f.id)?.focus()
    alternar(f)
  }
  return <article className="qf-pessoa">
    <div>
      <Link className="pn-pessoa" href={`/admin/people/${c.id}`} prefetch={false}>{c.email}</Link>
      <Selos c={c} />
      <span>{c.pais}</span>
    </div>
    <div>{filmes.map(f => <div className="qf-filme" key={f.id} onKeyDown={e => {
      if (e.key === 'Escape' && aberto === f.id && !document.fullscreenElement) fechar(f)
    }}>
      <button type="button" className="qf-capa" id={'capa-' + f.id} onClick={() => alternar(f)}
        aria-expanded={aberto === f.id} aria-controls={aberto === f.id ? 'ver-' + f.id : undefined}
        aria-label={(aberto === f.id ? 'Fechar ' : 'Assistir ') + f.titulo}
        aria-describedby={'hora-' + f.id + ' ficha-' + f.id}>
        <span className="pn-capa">{f.capa && <Image src={f.capa} alt="" fill sizes="58px" />}</span>
        <span>
          <time id={'hora-' + f.id}>{hora.format(f.em)}</time><b>{f.titulo}</b>
          <span id={'ficha-' + f.id}>
            <span>{[f.segundos ? tempo(f.segundos) : null, f.motor, f.nota != null ? 'nota ' + Number(f.nota).toLocaleString('pt-BR', { minimumFractionDigits: 1 }) : null].filter(Boolean).join(' · ')}</span>
            <span className="qf-espera">{f.espera === null ? 'Espera sem registro' : 'Ficou pronto em ' + tempo(f.espera)}</span>
            {f.saiuAntes && <span className="qf-saiu">Saiu antes de ficar pronto</span>}
          </span>
        </span>
      </button>
      {aberto === f.id && <VerFilme f={f} fechar={() => fechar(f)} />}
      <div className="qf-depois"><b>Depois</b><Depois f={f} /></div>
    </div>)}</div>
  </article>
}

function Lista({ q }: { q: QuemFez | null }) {
  const [semana, trocar] = useState(false), [limite, mostrar] = useState(8)
  const [aberto, abrir] = useState<{ filme: CartaoFilme; ordem: string[] } | null>(null)
  if (!q && !aberto) return null
  const grupos = new Map<string, CartaoFilme[]>()
  for (const f of q?.lista ?? []) {
    if (q && !semana && f.em < q.em - DIA_MS) break
    if (!grupos.has(f.pessoa.id)) grupos.set(f.pessoa.id, [])
    grupos.get(f.pessoa.id)!.push(f)
  }
  // Manter o player no mesmo nó mesmo se a pessoa sair da janela durante a exibição.
  if (aberto) {
    const f = aberto.filme, filmes = grupos.get(f.pessoa.id) ?? []
    if (!filmes.some(item => item.id === f.id)) grupos.set(f.pessoa.id, [...filmes, f])
  }
  const ordem = [...grupos.keys()]
  const visiveis = aberto
    ? [...aberto.ordem.filter(id => grupos.has(id)), ...ordem.filter(id => !aberto.ordem.includes(id))]
    : ordem
  const alternar = (f: CartaoFilme) => abrir(aberto?.filme.id === f.id ? null : { filme: f, ordem: visiveis.slice(0, limite) })
  return <>
    <div className="qf-titulo"><h3>Filmes prontos</h3>
      <div>{['24 horas', '7 dias'].map((nome, i) => <button key={nome} type="button" aria-pressed={semana === !!i}
        onClick={() => { abrir(null); trocar(!!i); mostrar(8) }}>{nome}</button>)}</div>
    </div>
    {!grupos.size && <p className="pn-nota">Nenhum filme pronto nesse período.</p>}
    {visiveis.slice(0, limite).map(id => <Pessoa key={id} filmes={grupos.get(id)!} aberto={aberto?.filme.id} alternar={alternar} />)}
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
      </>}
    <Lista q={falhou ? null : dados ?? null} />
  </section>
}
