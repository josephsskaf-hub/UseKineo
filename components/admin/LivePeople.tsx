'use client'

import { useEffect, useState } from 'react'
import type { LivePerson, LiveSnapshot } from '@/lib/admin/livePeople'
import PessoaLink from './PessoaLink'

function icon(d: string) {
  return function Icon({ size }: { size: number }) {
    return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>
  }
}
const Radio = icon('M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14M8 8a6 6 0 0 0 0 8M16 8a6 6 0 0 1 0 8M13 12a1 1 0 1 1-2 0 1 1 0 1 1 2 0')
const Clapperboard = icon('M3 10h18v10H3zM3 10 2 6l18-4 1 4zM7 5l3 3M13 4l3 3')
const EyeOff = icon('M3 3l18 18M9 6c6-2 10 1 13 6l-3 4M6 6c-2 2-3 4-4 6 4 6 9 8 15 6M9 9a4 4 0 0 0 6 6')
const ArrowUpRight = icon('M5 19 19 5M6 5h13v13')
const Film = icon('M3 4h18v16H3zM7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4')
const Clock3 = icon('M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2')
const Play = icon('M7 4v16l13-8z')
const Pause = icon('M8 5v14M16 5v14')

const pollMs = 3000
const clock = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', timeStyle: 'medium' })
const date = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit' })
const decimal = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 })
const pages: Record<string, string> = {
  '/': 'Início', '/create/film': 'Criar filme', '/create/cartoon': 'Cartoon', '/create/image': 'Criar imagem',
  '/history': 'Biblioteca', '/library': 'Biblioteca', '/my-videos': 'Meus vídeos', '/pricing': 'Planos',
  '/account': 'Conta', '/checkout': 'Pagamento', '/studio': 'Studio', '/create': 'Criar', '/…': 'Outra página',
}

type Status = 'loading' | 'ok' | 'offline' | 'forbidden' | 'hidden'
function usePeople(paused: boolean) {
  const [snapshot, setSnapshot] = useState<LiveSnapshot | null>(null)
  const [status, setStatus] = useState<Status>('loading')
  useEffect(() => {
    if (paused) {
      const clear = () => { if (document.hidden) setSnapshot(null) }
      document.addEventListener('visibilitychange', clear)
      return () => document.removeEventListener('visibilitychange', clear)
    }
    setStatus('loading')
    setSnapshot(null)
    let timer: ReturnType<typeof setTimeout>
    let request: AbortController | undefined
    let denied = false
    function stop() {
      clearTimeout(timer)
      request?.abort()
      request = undefined
    }
    async function refresh() {
      stop()
      if (denied) return
      if (document.hidden) { setSnapshot(null); setStatus('hidden'); return }
      if (!navigator.onLine) { setSnapshot(null); setStatus('offline'); return }
      const current = new AbortController()
      request = current
      const start = Date.now()
      const timeout = setTimeout(() => current.abort(), 8000)
      try {
        const response = await fetch('/api/admin/ao-vivo', { cache: 'no-store', signal: current.signal })
        if (request !== current) return
        if (response.status === 401 || response.status === 403) {
          denied = true
          setSnapshot(null)
          setStatus('forbidden')
          return
        }
        if (!response.ok) throw new Error()
        const data: LiveSnapshot = await response.json()
        if (!Number.isFinite(data?.at) || !Array.isArray(data?.people)) throw new Error()
        if (request === current) { setSnapshot(data); setStatus('ok') }
      } catch {
        if (request === current) { setSnapshot(null); setStatus('offline') }
      } finally {
        clearTimeout(timeout)
        if (request === current && !denied) {
          request = undefined
          timer = setTimeout(refresh, Math.max(500, pollMs - (Date.now() - start)))
        }
      }
    }
    void refresh()
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('online', refresh)
    window.addEventListener('offline', refresh)
    return () => {
      stop()
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener('online', refresh)
      window.removeEventListener('offline', refresh)
    }
  }, [paused])
  return { snapshot, status }
}

function ago(ms: number) {
  const seconds = Math.max(0, Math.floor(ms / 1000))
  return seconds < 3 ? 'agora' : seconds < 60 ? 'há ' + seconds + ' s' : 'há ' + Math.floor(seconds / 60) + ' min'
}

function Person({ person: p, at, unavailable }: { person: LivePerson; at: number; unavailable: LiveSnapshot['unavailable'] }) {
  const { last } = p
  const grade = last?.grade
  return <article className={p.hidden ? 'lp-person lp-hidden' : 'lp-person'}>
    <div className="lp-who">
      <div className="lp-avatar" aria-hidden>{p.email[0].toUpperCase()}<i /></div>
      <div>
        <PessoaLink id={p.id} style={{ textDecoration: 'none' }}>{p.email}<ArrowUpRight size={14} /></PessoaLink>
        <small>{p.country && <b>{p.country} · </b>}{p.hidden ? 'Aba oculta' : 'Sinal'} {ago(at - p.signal)}</small>
      </div>
    </div>
    <div className="lp-page">
      <span className="lp-label">{p.hidden ? 'Última página' : 'Página'}</span>
      <strong>{pages[p.page] || p.page}</strong>
      {pages[p.page] && <small>{p.page}</small>}
    </div>
    <div className="lp-work">
      <span className="lp-label">Em produção</span>
      {!p.work.length && <span className="lp-none">{unavailable.work ? 'Leitura indisponível' : 'Sem geração detectada'}</span>}
      {p.work.map((job, i) => <div className="lp-item" key={i}>
        <span className="lp-stage"><Clapperboard size={14} />{job.stage}{job.seconds && ' · ' + job.seconds + ' s'}</span>
        <strong>{job.title}</strong>
        <small>Início da etapa às {clock.format(job.at)}</small>
      </div>)}
    </div>
    <div className="lp-last">
      <div>
        <span className="lp-label"><Film size={13} />Último vídeo pronto</span>
        {last ? <>
          <strong>{last.title}</strong>
          <small>{last.seconds && last.seconds + ' s · '}{date.format(last.at)} às {clock.format(last.at).slice(0, 5)}</small>
        </> : <span className="lp-none">{unavailable.videos ? 'Leitura indisponível' : 'Nenhum vídeo entregue'}</span>}
      </div>
      {last && (grade ? <div className={'lp-score ' + (grade.score >= 8 ? 'lp-good' : grade.score < 6 ? 'lp-low' : '')}>
        <b>{decimal.format(grade.score)}<span>/10</span></b><small>{grade.source}</small>
      </div> : <span className="lp-wait"><Clock3 size={14} />{unavailable.grades ? 'Nota indisponível' : last.ambiguous ? 'Vínculo incerto' : 'Aguardando nota'}</span>)}
    </div>
  </article>
}

export default function LivePeople() {
  const [filter, setFilter] = useState(0)
  const [paused, setPaused] = useState(false)
  const { snapshot, status } = usePeople(paused)
  const people = snapshot?.people ?? []
  const groups = [
    { name: 'Online', icon: Radio, rows: people.filter(p => !p.hidden), empty: 'Nenhuma conta com sinal de aba visível.' },
    { name: 'Gerando', icon: Clapperboard, rows: people.filter(p => p.work.length), empty: 'Nenhuma geração detectada nas contas recentes.' },
    { name: 'Aba oculta', icon: EyeOff, rows: people.filter(p => p.hidden), empty: 'Nenhuma conta com todas as abas ocultas.' },
  ]
  const live = !paused && status === 'ok'
  return <main className="lp-screen">
    <header className="lp-head">
      <div>
        <h1>Pessoas ao vivo</h1>
        <div className="lp-sync" role="status">
          <span className={live ? 'lp-on' : ''}>{paused ? 'Pausado' : live ? 'Ao vivo' : status === 'forbidden' ? 'Sem acesso' : status === 'offline' ? 'Sem conexão' : 'Atualizando'}</span>
          {snapshot && <small>{clock.format(snapshot.at)} · Brasília</small>}
        </div>
      </div>
      {status !== 'forbidden' && <button type="button" className="lp-pause" onClick={() => setPaused(!paused)}>
        {paused ? <Play size={14} /> : <Pause size={14} />}{paused ? 'Retomar' : 'Pausar'}
      </button>}
    </header>
    <div className="lp-tabs" role="group" aria-label="Filtrar contas">
      {groups.map(({ name, icon: Icon, rows }, i) => <button type="button" key={name} aria-pressed={i === filter} onClick={() => setFilter(i)}>
        <span><Icon size={16} />{name}</span><b>{snapshot && !(i === 1 && snapshot.unavailable.work) ? rows.length : '—'}</b>
      </button>)}
    </div>
    <p className="lp-hint">{filter === 0 ? 'Sinal de aba visível nos últimos 5 min' : filter === 1 ? 'Contas recentes, inclusive com aba oculta' : 'Último sinal com a aba oculta há até 5 min'}{!paused && status === 'ok' && ' · Atualiza a cada 3 s'}</p>
    {snapshot ? <section aria-label={groups[filter].name}>
      {groups[filter].rows.length ? groups[filter].rows.map(person => <Person key={person.id} person={person} at={snapshot.at} unavailable={snapshot.unavailable} />)
        : <p className="lp-empty">{filter === 1 && snapshot.unavailable.work ? 'Não foi possível consultar as gerações.' : groups[filter].empty}</p>}
    </section> : <p className="lp-empty">{status === 'forbidden' ? 'Sessão encerrada ou sem acesso ao admin.' : paused ? 'Leitura pausada.' :
      status === 'offline' ? 'Sem dados atuais. Tentando reconectar…' : 'Consultando as contas…'}</p>}
    <details className="lp-info">
      <summary>Como ler os sinais e as notas</summary>
      <p>Somente contas externas conectadas. Cada pessoa aparece uma vez por filtro. A tela mostra a última página informada por uma aba visível. Se o navegador fechar sem avisar, o sinal pode durar até 5 minutos.</p>
      <p>A produção reflete os registros recentes de cenas e montagem. A nota pertence ao último vídeo entregue, com preferência para Gemini e, na ausência dele, Claude. Alguns vídeos podem ficar sem avaliação.</p>
    </details>
  </main>
}
