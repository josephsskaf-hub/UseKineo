'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { MONITOR_DEFAULT_RECENT_LIMIT, filmNoteRevision, type FilmMonitorSnapshot, type MonitorFilm } from '@/lib/admin/filmMonitor'
import countryNames from '@/lib/admin/countryNames.pt-BR.json'
import './film-monitor.css'
import { useLiveNow } from './LiveNowData'
import FilmNoteCards, { FilmNoteStats, FilmOrdinalDurationStats } from './FilmNoteCards'
import { PessoaLink } from './PessoaLink'
import TresFiltros from './TresFiltros' // KINEO-ADMIN-3-FILTROS-0112
import GrowthNumbers, { WeeklyChange } from './GrowthNumbers'
import { ADMIN_NUMEROS_0612, completedWeek } from '@/lib/admin/growthDays0612'
import type { TresFiltros as TresFiltrosData } from '@/lib/admin/tresFiltros0112'

type Mode = 'recent' | 'reviews' | 'pending'
export interface BusinessSummary { overdue?:number; generatedAt?:string; fromTable?:number; mrr: number; paying: number; newUsers: number }
const formatScore = (n: number) => n.toLocaleString('pt-BR',{ maximumFractionDigits: 1 })
const usd = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'USD', maximumFractionDigits: 4 })
const time = (raw: string) => new Date(raw).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit',timeZone:'America/Sao_Paulo'})
const day = (raw: string) => new Date(raw).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit',timeZone:'America/Sao_Paulo'})
const namesByCode = countryNames as Record<string, string>

function countryLabel(code: string | null | undefined): string {
  const iso = (code ?? '').trim().toUpperCase()
  if (!/^[A-Z]{2}$/.test(iso)) return 'País não identificado'
  return `${namesByCode[iso] ?? iso} (${iso})`
}

function durationText(requested: number | null | undefined, delivered: number | null | undefined): string {
  const req = typeof requested === 'number' && requested > 0 ? `${requested} s` : '—'
  const del = typeof delivered === 'number' && delivered > 0 ? `${delivered} s` : '—'
  return `Pedida ${req} · Entregue ${del}`
}

function CountryTag({ country }: { country: string | null | undefined }) {
  const iso = (country ?? '').trim().toUpperCase()
  if (!/^[A-Z]{2}$/.test(iso)) return <span className="fm-badge">País —</span>
  return (
    <span className="fm-badge fm-country" title={countryLabel(iso)}>
      <img src={`/admin-flags/${iso.toLowerCase()}.svg`} alt="" width={16} height={12} />
      <span>{namesByCode[iso] ?? iso}</span>
      <small>{iso}</small>
    </span>
  )
}

export default function FilmMonitor({ business: initialBusiness, filtros: initialFilters = null }: { business: BusinessSummary | null; filtros?: TresFiltrosData | null }) {
  const { data: live, err: liveError, summary, summaryError, pulse, pulseFailed } = useLiveNow()
  const business = summary === undefined ? initialBusiness : summary
    ? {mrr:summary.mrr, fromTable:summary.mrrFromTable, overdue:summary.stripeCheck?.overdue, generatedAt:summary.generatedAt, paying:summary.payingActive, newUsers:summary.newUsersThisWeek} : null
  const filtros = summary === undefined ? initialFilters : summary?.tresFiltros ?? null
  const lastFilm = useRef<string | null>(null)
  const [snap,setSnap] = useState<FilmMonitorSnapshot | null>(null)
  const [mode,setMode] = useState<Mode>('recent')
  const [showAllRecent,setShowAllRecent] = useState(false)
  const [query,setQuery] = useState('')
  const [selected,setSelected] = useState<string | null>(null)
  const [paused,setPaused] = useState(false)
  const [loading,setLoading] = useState(false)
  const [error,setError] = useState('')
  const active = useRef<AbortController | null>(null)
  const refresh = useCallback(async () => {
    if (active.current) return
    const request = new AbortController()
    active.current = request
    setLoading(true)
    const timeout = window.setTimeout(() => request.abort(),12_000)
    try {
      const res = await fetch('/api/admin/film-monitor',{cache:'no-store',signal:request.signal})
      if (res.status === 403 || res.status === 401) { setSnap(null); setSelected(null); throw Error('Sua sessão perdeu o acesso. Entre novamente.') }
      if (!res.ok) throw Error('Falha na atualização.')
      const json = await res.json() as FilmMonitorSnapshot
      if (!Array.isArray(json.recent) || !Array.isArray(json.reviews) || !Number.isFinite(Date.parse(json.checked))) throw Error('Resposta indisponível.')
      if (active.current === request) {
        const signature = filmNoteRevision(json, true)
        if (lastFilm.current !== null && lastFilm.current !== signature) {
          window.dispatchEvent(new Event('kineo:business'))
          window.dispatchEvent(new Event('kineo:growth'))
          window.dispatchEvent(new Event('kineo:film-notes'))
        }
        lastFilm.current=signature
        setSnap(json)
        setError('')
      }
    } catch (e) {
      if (active.current === request) setError(request.signal.aborted ? 'Tempo de resposta excedido.' : e instanceof Error ? e.message : 'Falha na leitura.')
    } finally {
      clearTimeout(timeout)
      if (active.current === request) { active.current = null; setLoading(false) }
    }
  },[])
  useEffect(() => () => { const old=active.current; active.current=null; old?.abort() },[])
  useEffect(() => {
    if (paused) return
    const tick = () => { if (document.visibilityState==='visible') void refresh() }
    tick()
    const timer = window.setInterval(tick,15_000)
    document.addEventListener('visibilitychange',tick)
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange',tick) }
  },[paused,refresh])

  const recent = snap?.recent ?? []
  const needsReviewer = (f: MonitorFilm) => f.notes ? !f.notes.gemini : f.score === null
  const pending = recent.filter(needsReviewer).length
  const ungraded = recent.filter(f => needsReviewer(f) && !f.notes?.claude).length
  const now = snap ? Date.parse(snap.checked) : Date.now()
  const search = query.trim().toLocaleLowerCase()
  const list = (mode==='reviews' ? snap?.reviews ?? [] : recent).filter(f =>
    (mode!=='pending' || needsReviewer(f)) &&
    (f.title+' '+(f.engine||'')+' '+(f.secondary||'')+' '+(f.userEmail||'')+' '+(f.country||'')).toLocaleLowerCase().includes(search))
  const canToggleRecent = mode === 'recent' && !search && list.length > MONITOR_DEFAULT_RECENT_LIMIT
  const visibleList = canToggleRecent && !showAllRecent ? list.slice(0, MONITOR_DEFAULT_RECENT_LIMIT) : list
  const film = visibleList.find(f => f.id===selected) ?? list.find(f => f.id===selected) ?? visibleList[0]
  function tab(m: Mode) {setMode(m); setSelected(null)}
  useEffect(() => {
    // Make in-page links reach their content even inside a folded report.
    function reveal() {
      const id = window.location.hash.slice(1)
      if (!['fm-detail','admin-country-flow','admin-live','admin-full-report','fm-films'].includes(id)) return
      const dest = document.getElementById(id)
      const parent = dest?.closest('details')
      if (parent && !parent.open) {
        parent.open=true
        dest?.scrollIntoView({block:'start'})
      }
    }
    function reopen(e:MouseEvent) {
      if (!(e.target instanceof Element) || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const href=e.target.closest('a')?.getAttribute('href')
      if (href && href===window.location.hash) reveal()
    }
    reveal()
    document.addEventListener('click',reopen)
    window.addEventListener('hashchange',reveal)
    return () => { window.removeEventListener('hashchange',reveal); document.removeEventListener('click',reopen) }
  },[])
  const report = <>
    <details className="fm-inspect" id="fm-films">
      <summary>Filmes e avaliações <span>{snap ? ungraded ? ungraded+' sem avaliação' : 'Últimos filmes' : 'Ver detalhes'}</span></summary>
    <div className="fm-monitor">
      <header className="fm-heading"><div><h2>Qualidade dos filmes</h2><p>Nota do Gemini · escala de 0 a 10</p></div>
        <div className="fm-actions"><button type="button" aria-pressed={!paused} onClick={()=>setPaused(!paused)}>{paused?'Retomar':'Pausar'}</button><button type="button" disabled={loading} onClick={()=>void refresh()}>{loading?'Atualizando…':'Atualizar'}</button></div>
      </header>
      <p className={'fm-status'+(error?' fm-error':'')} role="status">{error ? error+' ' : paused ? 'Atualização pausada · ' : 'Atualiza a cada 15 s · '}{snap?'Última leitura '+day(snap.checked)+' às '+time(snap.checked)+' BRT':loading?'Carregando notas…':'Sem leitura confirmada'}</p>
      <div className="fm-controls"><div role="group" aria-label="Filtrar filmes">{([['recent','Filmes recentes'],['reviews','Últimas avaliações'],['pending','Sem Gemini'+(snap?' · '+pending:'')]] as const).map(([key,label])=><button type="button" key={key} aria-pressed={mode===key} onClick={()=>tab(key)}>{label}</button>)}</div><input type="search" aria-label="Buscar no recorte" placeholder="Buscar filme, pessoa ou motor" value={query} onChange={e=>setQuery(e.target.value)} /></div>
      <div className="fm-grid"><div>
        <div className="fm-range-bar">
          <p className="fm-range">{mode==='reviews'?'Até 30 filmes com avaliações recentes':mode==='pending'?'Sem nota do Gemini · inclui filmes já avaliados por outro revisor':showAllRecent?`Mostrando ${visibleList.length} de até 30 filmes concluídos mais recentes`:`Mostrando os ${visibleList.length} últimos de ${list.length} filmes concluídos`}</p>
          {canToggleRecent && <button type="button" className="fm-more-btn" onClick={()=>setShowAllRecent(v=>!v)}>{showAllRecent ? 'Mostrar só os 5 últimos' : `Ver mais (${list.length})`}</button>}
        </div>
        <div className="fm-list" data-expanded={showAllRecent || mode !== 'recent' || Boolean(search) || undefined} aria-label="Lista de filmes">{visibleList.map(f=>(
          <article className="fm-item" key={f.id} data-film-id={f.id} data-selected={film?.id===f.id || undefined} data-h3-reserve={f.reserveAlert || undefined}>
            <div className="fm-item-meta">
              <span className="fm-creator"><PessoaLink id={f.userId} email={f.userEmail}>{f.userEmail || (f.userId ? f.userId.slice(0, 8) : 'Sem conta')}</PessoaLink></span>
              <CountryTag country={f.country} />
              <span className="fm-badge" data-plan={f.paying ? 'paying' : 'free'}>{f.paying === null ? 'Plano —' : f.paying ? 'Assinante' : 'Grátis'}</span>
              {f.filmNumber ? <span className="fm-badge">{f.filmNumber}º filme</span> : null}
              <span className="fm-badge">{durationText(f.requestedDuration, f.deliveredDuration)}</span>
              {f.reserveAlert && <span className="fm-alert-badge" data-h3-reserve-alert="">Caiu no motor de reserva</span>}
            </div>
            <button type="button" className="fm-item-select" aria-pressed={film?.id===f.id} aria-controls="fm-detail" onClick={()=>{setSelected(f.id);if(window.matchMedia("(max-width: 850px)").matches)document.getElementById("fm-detail")?.focus()}}>
              <span className="fm-rating-main">
                <b>{f.title}</b>
                <small>{f.engine || (f.reviewEngine ? 'Nota · ' + f.reviewEngine : 'Motor não registrado')}{f.created?' · '+day(f.created)+' '+time(f.created)+' BRT':''}</small>
                {f.notes?.claude && !f.notes.gemini && <small>Já avaliado pelo revisor · fora da média Gemini</small>}
                {f.notes && <FilmNoteCards notes={f.notes} deliveredAt={f.created} now={now} />}
              </span>
              {!f.notes && <strong className={f.score===null?'fm-pending':'fm-score'}>{f.score===null?'Pendente':formatScore(f.score)}</strong>}
            </button>
          </article>
        ))}
        {!visibleList.length && <p>{error && !snap?'Não foi possível carregar os filmes.':!snap?'Aguardando leitura.':query?'Nenhum filme corresponde à busca.':mode==='pending'?'Todos os filmes deste recorte têm nota do Gemini.':'Nenhum registro neste recorte.'}</p>}</div>
      </div><FilmDetail film={film} now={now} /></div>
      <FilmNoteStats windows={snap?.engineWindows} />
      <FilmOrdinalDurationStats segments={snap?.ordinalDurationStats} />
    </div>
    </details>
    <TresFiltros dados={filtros} />
  </>
  return <section className="fm-desk" aria-labelledby="fm-title">
    <header className="fm-title"><h1 id="fm-title">Visão geral</h1>
      <a href="#admin-full-report" onClick={()=>{const el=document.getElementById("admin-full-report");if(el instanceof HTMLDetailsElement)el.open=true}}>Relatório ↓</a></header>
    <details className="fm-pulse" data-on={Boolean(pulse && !pulseFailed)}>
      <summary>
        <span>{pulseFailed ? 'Presença em atraso' : pulse ? 'Presença ao vivo' : 'Conectando…'}</span>
        <span>{pulse ? new Date(pulse.at).toLocaleTimeString('pt-BR',{timeZone:'America/Sao_Paulo'})+' · Brasília' : 'Como atualiza'}</span>
      </summary>
      <p>Com a aba visível, verificamos a presença a cada 5 s e o monitor de filmes a cada 15 s. A lista de contas atualiza a cada minuto. Visitas filtradas e cadastros usam o horário da leitura de tendências em Brasília.</p>
      <p>Cadastros, pagamentos, filmes e notas sinalizam uma nova leitura do resumo. O histórico também responde a inícios de compra. Resumo e tendências são consultados a cada minuto e na volta à aba. O provedor pode demorar a confirmar um pagamento.</p>
      {business?.generatedAt && <p>Resumo financeiro de {day(business.generatedAt)} às {time(business.generatedAt)} em Brasília. O MRR usa a última fatura ou checkout de assinatura e, se faltar o valor, o preço de tabela. Veja contratos e atrasos no relatório completo.</p>}
    </details>
    {summaryError && <p role="status" className="fm-live-error">Resumo em atraso · mostrando a última leitura de receita, cadastros e metas.</p>}
    {liveError && <p role="status" className="fm-live-error">Leitura de presença indisponível{live ? ' · exibindo a última leitura' : ''}.</p>}
    {ADMIN_NUMEROS_0612 ? <GrowthNumbers active={business?.paying ?? null} summary={(days) => {

    const series = days.map(d => d.newPayers ?? null)
    const recent = completedWeek(series, 1)
    const prior = completedWeek(series, 8)
    return (
    <div className="fm-kpis" aria-label="Indicadores principais" data-business-summary="">
      <a href="/admin/ao-vivo" data-admin-metric="online" data-fresh={Boolean(pulse && !pulseFailed)}>
        <span>Online agora <span aria-hidden="true">↗</span></span>
        <b>{pulse?.online ?? (liveError ? null : live?.online_now) ?? '—'}</b>
        <small>{pulse ? 'Contas nos últimos 5 min' : pulseFailed || liveError ? 'Leitura em atraso' : live ? 'Última leitura · 5 min' : 'Conectando…'}</small>
      </a>
      <a href="/admin/paying" data-admin-metric="mrr"><span>{business?.fromTable ? "MRR estimado" : "MRR"}</span><b>{business ? business.mrr.toLocaleString('pt-BR', {minimumFractionDigits: 2, maximumFractionDigits: 2}) : '—'}</b><small>USD/mês{business?.fromTable ? ` · ${business.fromTable} por tabela` : ""}</small></a>
      <a href="/admin/paying" data-admin-metric="paying"><span>Assinantes ativos</span><b>{business?.paying.toLocaleString('pt-BR') ?? '—'}</b><small>{business?.overdue ? `${business.overdue} em atraso` : 'Planos ativos'}{business?.generatedAt && ' · '+time(business.generatedAt)}</small></a>
      <a href="/admin/paying" data-admin-metric="new" aria-label={`Novos assinantes nos últimos sete dias completos: ${recent ?? 'sem dados'}. Sete dias anteriores: ${prior ?? 'sem dados'}.`}>
        <span>Novos assinantes</span>
        <div className="fm-week-figure"><b>{recent?.toLocaleString('pt-BR') ?? '—'}</b><WeeklyChange value={recent} prior={prior} score={false}/></div>
        <small>7 dias até ontem{prior!==null && ` · antes ${prior}`}</small>
      </a>
    </div>
    )
  }}>{report}</GrowthNumbers> : report}
  </section>


}
function FilmDetail({film, now}:{film?:MonitorFilm; now: number}) {
  return <aside id="fm-detail" tabIndex={-1} aria-label="Detalhes do filme" className="fm-detail">{film ? <>
    <p>Filme selecionado</p><h3>{film.title}</h3>
    {film.reserveAlert && <p className="fm-alert-badge" data-h3-reserve-alert="">Caiu no motor de reserva (MiniMax H3 Turbo)</p>}
    {film.notes ? <FilmNoteCards notes={film.notes} deliveredAt={film.created} now={now} /> : <div className="fm-grade"><b>{film.score===null?'—':formatScore(film.score)}</b><span>/ 10 · Gemini</span></div>}
    <dl>
      <dt>Quem fez</dt><dd><PessoaLink id={film.userId} email={film.userEmail}>{film.userEmail || (film.userId ? film.userId.slice(0, 8) : 'Sem registro')}</PessoaLink></dd>
      <dt>País · plano</dt><dd>{countryLabel(film.country)} · {film.paying === null ? 'Plano —' : film.paying ? 'Assinante' : 'Grátis'}</dd>
      <dt>Ordem na conta</dt><dd>{film.filmNumber ? `${film.filmNumber}º filme` : 'Não apurado'}</dd>
      <dt>Duração</dt><dd>{durationText(film.requestedDuration, film.deliveredDuration)}</dd>
      <dt>Motor de render</dt><dd>{film.engine||'Sem registro'}</dd>
      <dt>{film.engineNote?.startsWith('Render conjunto')?'Outro motor do render':'Motor secundário'}</dt><dd>{film.secondary || 'Sem registro'}</dd>
      <dt>Avaliação</dt><dd>{film.reviewed?day(film.reviewed)+' · '+time(film.reviewed)+' BRT':film.score===null?'Pendente':'Data não disponível'}</dd>
    </dl>
    {!film.engine && film.reviewEngine && <p>Motor registrado na nota · {film.reviewEngine}</p>}
    {film.engineNote && <p>{film.engineNote}</p>}
    {film.film15CostUsd !== undefined && <p data-film15-receipt="">Custo estimado do fornecedor · {film.film15CostUsd === null ? 'sem valor no recibo' : usd.format(film.film15CostUsd)}{film.film15Reserve ? ' · reserva H3' : ''}</p>}
    <h4>Defeitos registrados</h4>{film.defects?.length?<ul>{film.defects.map((d,i)=><li key={i}>{d}</li>)}</ul>:<p>{film.score===null?'Aguardando a avaliação.':film.defects===null?'Detalhes indisponíveis nesta leitura.':'Nenhum defeito registrado nesta avaliação.'}</p>}
    {film.url && <a href={film.url} target="_blank" rel="noreferrer">Abrir filme ↗</a>}
  </>:<p>Os detalhes aparecem quando há um filme no recorte.</p>}</aside>
}
