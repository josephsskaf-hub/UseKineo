'use client'

import { useEffect, useState } from 'react'
import { useLiveNow } from './LiveNowData'
import { CountHistory, ScoreHistory } from './GrowthCharts'
import { completedWeek, weeklyFilmScore, precedingAverage, type GrowthDay } from '@/lib/admin/growthDays0612'
import { startVisiblePolling } from '@/lib/admin/visiblePolling'

const format = (n:number | null | undefined) => n == null ? '—' : n.toLocaleString('pt-BR',{maximumFractionDigits:2})

type ReadState = 'loading'|'loaded'|'failed'
function DailyChange({value, prior, score, online}: {value?: number | null; prior?: number | null; score: boolean; online: boolean}) {
  if (value == null || prior == null) return <small className="fm-change-reference">Sem comparação disponível</small>
  const delta = Math.round((value - prior) * 100) / 100
  const sign = delta > 0 ? '+' : '−'
  const percent = !score && prior > 0 && delta !== 0 ? ' (' + format(100 * Math.abs(delta) / prior) + '%)' : ''
  const text = delta === 0 ? '→ Igual' : (delta > 0 ? '↑ ' : '↓ ') + sign + format(Math.abs(delta)) + (score ? ' pt' : '') + percent
  return <div className="fm-change">
    <strong data-direction={delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat'}>{text}</strong>
    <small>{online ? 'vs. ontem no mesmo horário' : score ? 'vs. nota de ontem' : 'vs. ontem inteiro'}</small>
  </div>
}
export function GrowthStrip({days,active,online,state='loaded'}:{days:GrowthDay[];active:number|null;online:number|null;state?:ReadState}) {
  const today = days[0]
  const series = (key:'starts'|'first'|'score'|'buyers'|'traffic') => days.map(d => d[key])
  const list = (items:Record<string,number>) => Object.entries(items).sort((a,b)=>b[1]-a[1]).map(([k,n])=>k+' '+format(n)).join(' · ')
  const scoreWeek=weeklyFilmScore(days)
  const yesterday=days[1]
  const metrics = [
    {name:'Pagantes',v:active,detail:today && format(today.newPayers)+' novos · '+format(today.ends)+' saíram hoje',href:'/admin/paying',history:[]},
    {name:'Começaram a comprar',v:today?.starts,detail:today && format(today.paid)+' pagamentos confirmados hoje',href:'#admin-live',history:series('starts')},
    {name:'Fizeram o 1º filme',v:today?.first,detail:today && (today.accounts ? format(100*today.firstFromNew/today.accounts)+'% das contas novas' : 'Sem cadastros hoje'),href:'/admin/clientes',history:series('first')},
    {name:'Nota do filme',v:today?.score,detail:today && (today.scored ? 'Hoje: '+format(today.good)+' de '+format(today.scored)+' com nota ≥8' : 'Hoje ainda sem nota de revisor'),more:today && Object.entries(today.engines).map(([e,s]) => e+' '+format(s.sum/s.n)+' (n='+s.n+')').join(' · '),href:'#fm-detail',history:series('score')},
    {name:'Contas novas de país que compra',v:today?.buyers,detail:today && format(today.accounts)+' cadastros no total',href:'/admin/clientes',history:series('buyers')},
    {name:'Gente de país que compra',v:today?.traffic,detail:'Sessões de pessoas',more:today && list(today.sources),href:'#admin-country-flow',history:series('traffic')},
    {name:'Online agora',v:online,detail:'Contas logadas · 5 min · mesmo horário',href:'#admin-live',history:days.map((d,i)=>i===0 ? online : d.online)}
  ]
  return <section aria-label="Crescimento de hoje">
    <p className="fm-range">Hoje em Brasília · dia em andamento. Nos gráficos de contagem, a linha mostra a média dos 7 dias anteriores, os pontos mostram cada dia e a faixa cinza indica a variação esperada.</p>
    <div className="fm-kpis fm-growth">{metrics.map(m => {
      const scoreCard=m.name==='Nota do filme'
      const avg = scoreCard ? scoreWeek.mean : precedingAverage(m.history)
      return <a key={m.name} href={m.href}><span>{m.name}</span><b>{format(m.v)}</b>
        {m.name !== 'Pagantes' && today && <DailyChange value={m.v} prior={m.history[1]} score={scoreCard} online={m.name==='Online agora'}/>}
        <small>{m.detail}</small>
        {m.more && <small>{m.more}</small>}
        {m.history.length ? <>
          <small>Ontem {format(m.history[1])}{scoreCard && yesterday?.scored ? ' ('+yesterday.good+' de '+yesterday.scored+' ≥8)' : ''} · Média 7d {format(avg)}{scoreCard && scoreWeek.n ? ' (n='+scoreWeek.n+')' : ''}</small>
          {scoreCard ? <>
            <ScoreHistory days={days}/>
            {!!yesterday?.unverifiedReviews && <small>Sem vínculo externo confirmado ontem: {yesterday.unverifiedReviews}</small>}
          </> : <>
            <CountHistory values={m.history} days={days}/>
            <small>Semana: {format(completedWeek(m.history,1))} · semana anterior: {format(completedWeek(m.history,8))}{m.name==='Online agora' && ' · soma das amostras'}</small>
          </>}
        </> :
          <small>{state==='loading' ? 'Carregando…' : state==='failed' ? 'Leitura indisponível' : m.name==='Pagantes' ? 'Ontem e média 7d indisponíveis · sem histórico de saldos ativos' : 'Aguardando histórico'}</small>}
      </a>
    })}</div>
    {today && <p className="fm-range">Visitas totais {format(today.visits)} · Robôs {format(today.bots)}{today.bots > 0 && today.botFamilies && ' · '+list(today.botFamilies)}</p>}
  </section>
}

export default function GrowthNumbers({active}:{active:number|null}) {
  const {data} = useLiveNow()
  const [days,setDays] = useState<GrowthDay[]>([])
  const [state,setState] = useState<ReadState>('loading')
  const [cutoff,setCutoff] = useState<number|null>(null)
  const [previous,setPrevious] = useState(false)
  useEffect(() => {
    let mounted = true
    let currentRequest: AbortController | undefined
    let initial = true
    const stop = startVisiblePolling(async () => {
      const controller = new AbortController()
      currentRequest = controller
      const deadline = window.setTimeout(() => controller.abort(), 12_000)
      try {
        const read = async (preferPrevious: boolean) => {
          const r = await fetch('/api/admin/fluxo-pais?view=growth',{cache:'no-store',signal:controller.signal,
            headers:{'X-Growth-Read':preferPrevious?'previous-or-fresh':'fresh'}})
          if (mounted && (r.status===401 || r.status===403)) {
            setDays([]);setCutoff(null);setPrevious(false)
          }
          if (!r.ok) throw Error('Dados indisponíveis')
          const result = await r.json()
          // During a rolling deployment a response may still contain the previous 14-day window.
          if (!Array.isArray(result.days) || ![0,14,21].includes(result.days.length)) throw Error('Histórico incompleto')
          if (result.previous && (!preferPrevious || !Number.isFinite(result.cutoff))) throw Error('Leitura anterior inválida')
          if (mounted) {
            setDays(result.days);setCutoff(Number.isFinite(result.cutoff)?result.cutoff:null)
            setPrevious(result.previous===true);setState('loaded')
          }
          return result.previous===true
        }
        const preferPrevious = initial
        initial = false
        if (await read(preferPrevious) && mounted) await read(false)
      } catch (error) {
        if (mounted) setState('failed')
        throw error
      } finally {
        window.clearTimeout(deadline)
        currentRequest = undefined
      }
    },300_000,{firstFailureRetryMs:2_000})
    return () => {mounted=false;stop();currentRequest?.abort()}
  },[])
  return <>{cutoff!==null && <p role="status" className="fm-range">{previous || state==='failed' ? 'Última leitura confirmada' : 'Dados da faixa até'} {' '}
    {new Date(cutoff).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})} (Brasília){previous && state!=='failed' && ' · atualizando…'}</p>}
    <GrowthStrip days={days} active={active} online={data?.online_now ?? null} state={state}/>
    {state==='failed' && <p role="status" className="fm-status">Leitura de crescimento indisponível{days.length ? ' · exibindo a última leitura' : ''}.</p>}</>
}
