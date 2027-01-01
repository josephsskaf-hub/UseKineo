'use client'

import Link from 'next/link'
import { useEffect, useRef, useState, type RefObject } from 'react'
import { useVozNota } from './useVozNota0101'
import { decimal, diferencas, precisaTraduzir, type Dia, type Filme, type Revisao } from '@/lib/admin/notas0101'
import './notas0101.css'

const api = '/api/admin/notas'
const arquivo = (f: Filme) => api + '?filme=' + encodeURIComponent(f.id)
const voltar = <Link href="/admin" prefetch={false} className="nt-voltar"><span aria-hidden="true">‹</span> Painel</Link>

const idiomas = new Intl.DisplayNames(['pt-BR'], { type: 'language' })
const etiqueta = (f: Filme) => [f.origem, f.tipo, f.idioma && idiomas.of(f.idioma)].filter(Boolean).join(' · ')

function Player({ filme, player, bloqueado }: { filme: Filme; player: RefObject<HTMLVideoElement>; bloqueado: boolean }) {
  const [rodando, tocar] = useState(false)
  const [falhou, falhar] = useState(false)
  return <div className="nt-tela">
    <video ref={player} aria-label="Filme para avaliar" playsInline loop preload="metadata" src={arquivo(filme)}
      onPlaying={() => tocar(true)} onPause={() => tocar(false)} onError={() => falhar(true)} />
    <span className="nt-origem">{etiqueta(filme)}</span>
    <button disabled={bloqueado} className="nt-play" aria-label={rodando ? 'Pausar filme' : 'Reproduzir com som'} onClick={() => {
      const v = player.current
      if (!v) return
      if (!v.paused) { v.pause(); return }
      if (falhou) { falhar(false); v.load() }
      v.muted = false
      v.play().catch(() => falhar(true))
    }}>
      {falhou ? <span>Toque para tentar de novo</span> : !rodando && <svg viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r="31" fill="#03090a99" stroke="#ffffff80" />
        <path fill="white" d="M26 21q0-2 2-1l17 11q2 1 0 2L28 44q-2 1-2-1Z" />
      </svg>}
    </button>
  </div>
}

export function Rodada({ dia, filme, avancar, recarregar }: {
  dia: Dia; filme: Filme; avancar: (pulou: boolean) => void; recarregar: () => void
}) {
  const [baixas, abrir] = useState(false)
  const [nota, marcar] = useState<number | null>(null)
  const [texto, escrever] = useState('')
  const player = useRef<HTMLVideoElement>(null)
  const campo = useRef<HTMLTextAreaElement>(null)
  const voz = useVozNota(player, frase => escrever(antes => (antes + (antes && !/\s$/.test(antes) ? ' ' : '') + frase).slice(0, 400)))
  useEffect(() => {
    const el = campo.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = (el.scrollHeight + 2) + 'px'
  }, [texto])
  const [salvo, guardar] = useState<(Revisao & { nota: number; texto: string }) | null>(null)
  const [salvando, aguardar] = useState(false)
  const [erro, avisar] = useState('')
  const { total, meta } = dia.resumo
  const feitas = total + (salvo ? 1 : 0)

  async function votar(valor: number | null, passar = false) {
    if (salvando || voz.ocupado) return
    if (valor && salvo?.nota === valor && salvo.texto === texto) {
      if (passar) avancar(false)
      return
    }
    avisar('')
    aguardar(true)
    marcar(valor)
    try {
      const resposta = await fetch(api, { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lista: dia.lista, id: filme.id, nota: valor, pulou: valor === null, comentario: texto }) })
      if (resposta.status === 409) { avisar('Lista alterada.'); return }
      if (!resposta.ok) throw Error()
      const dados = await resposta.json()
      if (valor === null || passar) avancar(valor === null)
      else guardar({ ...dados, nota: valor, texto })
    } catch { avisar('Não foi salvo. Toque de novo.') }
    finally { aguardar(false) }
  }

  const botoes = (valores: number[]) => <div className="nt-grades">{valores.map(v =>
    <button key={v} disabled={salvando || voz.ocupado} aria-pressed={nota === v} onClick={() => votar(v)}>{v}</button>)}</div>
  return <main className="pn nt" lang="pt-BR">
    <div className="nt-rodada">
      <header>
        {voltar}
        <strong>{feitas} de {meta} hoje</strong>
        <button disabled={salvando || voz.ocupado} onClick={() => votar(null)}>pular este</button>
        <div className="nt-barra"><div style={{ width: (100 * feitas / meta) + '%' }} /></div>
      </header>
      <Player filme={filme} player={player} bloqueado={voz.bloquearFilme} />
      <section className="nt-controles" aria-label="Sua nota">
        {botoes([6, 7, 8, 9, 10])}
        <div className="nt-alternativas">
          <button className="nt-menos" aria-expanded={baixas} onClick={() => abrir(!baixas)}>
            menos de 6 <span aria-hidden="true">{baixas ? '−' : '+'}</span>
          </button>
          {precisaTraduzir(filme) && <button className="nt-pular" disabled={salvando || voz.ocupado}
            onClick={() => votar(null)}>Não entendi a língua</button>}
        </div>
        {baixas && botoes([1, 2, 3, 4, 5])}
        <div className={voz.visivel ? 'nt-campo nt-com-voz' : 'nt-campo'}>
          <textarea ref={campo} placeholder="o que você mudaria?" aria-label="Comentário opcional" maxLength={400} rows={1}
            value={texto} onChange={e => escrever(e.currentTarget.value)} />
          {voz.visivel && <button className="nt-mic" type="button" aria-pressed={voz.gravando}
            aria-label={voz.gravando ? 'Parar gravação' : 'Gravar comentário'} onClick={voz.toque}
            disabled={voz.esperando || salvando || (!voz.gravando && texto.length >= 400)}>
            {voz.gravando ? <><i />{voz.segundos}s</> :
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
                <rect x="9" y="2" width="6" height="13" rx="3" />
                <path d="M5 11a7 7 0 0 0 14 0M12 18v4m-3 0h6" />
              </svg>}
          </button>}
        </div>
        {voz.mensagem && <p role="status" className="nt-aviso">{voz.mensagem}</p>}
        <div className="nt-retorno" role="status">
          {erro ? <span className="nt-erro">{erro} {erro === 'Lista alterada.' && <button onClick={recarregar}>Atualizar</button>}</span>
            : salvando ? 'Salvando…' : salvo && <>
              <strong>Conferente {salvo.conferente === null ? 'sem nota' : decimal(salvo.conferente)}</strong>
              {salvo.defeitos.length > 0 && ' · ' + salvo.defeitos.join(' · ')}
            </>}
        </div>
        <button className="nt-proximo" disabled={salvando || voz.ocupado || !nota || erro === 'Lista alterada.'}
          onClick={() => nota && votar(nota, !!salvo && salvo.nota === nota)}>Próximo <span aria-hidden="true">→</span></button>
        <details open={!!filme.traducao}>
          <summary><span>o que a pessoa pediu<small>{etiqueta(filme)}</small></span><span>{filme.duracao ? filme.duracao + ' s' : 'duração indisponível'}</span></summary>
          <div className="nt-pedido">
            <p dir="auto">{filme.pedido}</p>
            {filme.traducao && <p><strong>Em português:</strong> {filme.traducao}</p>}
          </div>
        </details>
      </section>
    </div>
  </main>
}

export function Fim({ dia, mais }: { dia: Dia; mais: () => void }) {
  const r = dia.resumo
  const destaques = diferencas(dia.avaliados)
  const comentarios = dia.avaliados.filter(f => f.comentario)
  return <main className="pn nt" lang="pt-BR"><div className="nt-fim">
    {voltar}
    <h1>{r.total ? r.total + (r.total === 1 ? ' nota hoje' : ' notas hoje') : 'Sem filmes para avaliar'}</h1>
    {r.total > 0 && <>
      <div className="nt-medias">
        <div>Sua média<strong>{decimal(r.sua)}</strong></div>
        <div>Conferente<strong>{decimal(r.conferente)}</strong></div>
      </div>
      {r.pares !== r.total && <p>{r.pares
        ? 'Nos mesmos ' + r.pares + (r.pares === 1 ? ' filme' : ' filmes') + ', sua média foi ' + decimal(r.suaNosPares) + '.'
        : 'Nenhum desses filmes tem nota automática.'}</p>}
      {!!r.tipos?.length && <section className="nt-tipos"><h2>Sua média por tipo</h2>
        {r.tipos.map(t => <div key={t.tipo}><span>{t.tipo} · {t.total} votos</span><strong>{decimal(t.media)}</strong></div>)}
      </section>}
      {destaques.length > 0 && <><h2>Maiores diferenças</h2>
        {destaques.map(f => <div className="nt-par" key={f.id}>
          <video playsInline controls preload="none" src={arquivo(f)} aria-label="Rever filme" />
          <div><strong>Você {f.nota} · conferente {decimal(f.conferente)}</strong><p>{f.pedido}</p></div>
        </div>)}</>}
      {comentarios.length > 0 && <><h2>Seus comentários</h2>
        {comentarios.map(f => <div className="nt-comentario" key={f.id}><p>{f.nota} · {f.pedido}</p>{f.comentario}</div>)}</>}
    </>}
    {dia.temMais ? <button className="nt-proximo" onClick={mais}>ver mais 5</button>
      : <p>Não há mais filmes disponíveis hoje.</p>}
  </div></main>
}

export default function NotasDoDia() {
  const [dia, definir] = useState<Dia>()
  const [erro, avisar] = useState(false)
  const [rodada, mudar] = useState({ mais: false })
  useEffect(() => {
    const controle = new AbortController()
    definir(undefined)
    avisar(false)
    fetch(api + (rodada.mais ? '?mais=1' : ''), { cache: 'no-store', signal: controle.signal })
      .then(async res => {
        if (!res.ok) throw Error()
        const dados = await res.json()
        if (!controle.signal.aborted) definir(dados)
      }).catch(() => { if (!controle.signal.aborted) avisar(true) })
    return () => controle.abort()
  }, [rodada])
  const carregar = (mais = false) => { definir(undefined); mudar({ mais }) }
  if (!dia) return <main className="pn nt"><div className="nt-fim">{voltar}
    {erro ? <><p>Não foi possível ler a lista.</p><button className="nt-proximo" onClick={() => carregar(rodada.mais)}>Tentar de novo</button></>
      : <p role="status">Carregando filmes…</p>}</div></main>
  const [filme, ...resto] = dia.filmes
  if (!filme) return <Fim dia={dia} mais={() => carregar(true)} />
  return <Rodada key={filme.id} dia={dia} filme={filme} recarregar={() => carregar()} avancar={pulou => {
    if (!resto.length) carregar(rodada.mais && pulou && dia.resumo.total === dia.resumo.meta - 5)
    else definir({ ...dia, filmes: resto, resumo: { ...dia.resumo, total: dia.resumo.total + (pulou ? 0 : 1) } })
  }} />
}
