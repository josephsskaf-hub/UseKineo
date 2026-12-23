'use client'

import { useEffect, useState } from 'react'
import { useLiveNow } from './LiveNowData'
import { CountHistory, ScoreHistory } from './GrowthCharts'
import { goalWeek, weekProgress, completedWeek, weeklyFilmScore, precedingAverage, type GrowthDay } from '@/lib/admin/growthDays0612'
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
    {today && <p className="fm-range">Visitas filtradas {format(today.filteredVisits)} · Visitas totais (brutas) {format(today.visits)} · Robôs {format(today.bots)}{today.bots > 0 && today.botFamilies && ' · '+list(today.botFamilies)}</p>}
  </section>
}

export function WeeklyChange({value,prior,score}:{value:number|null;prior:number|null;score:boolean}) {
  if (value === null || prior === null) return null
  const delta = Math.round((value-prior)*100)/100
  const direction = delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat'
  const amount = score ? format(Math.abs(delta))+' pt'
    : prior===0 ? format(Math.abs(delta)) : format(100*Math.abs(delta)/prior)+'%'
  return <strong className="fm-trend" data-direction={direction}>
    {delta===0 ? '→ Igual' : (delta>0 ? '↑ ' : '↓ ')+amount}
  </strong>
}

function WeekLine({values, score}:{values:(number|null)[];score:boolean}) {
  const top=score ? 10 : Math.max(1,...values.map(v=>v??0))
  const points=values.map((v,i)=>v===null ? null : {x:133-10*(values.length-1-i),y:33-29*v/top})
  // A missing day breaks the line. The reference week stays muted.
  const line=(from:number,to:number)=>points.map((p,i)=>p && i>=from && i<=to
    ? (i>from && points[i-1]?'L':'M')+p.x+' '+p.y : '').join(' ')
  const boundary=values.length-7
  return <svg className="fm-week-line" viewBox="0 0 136 37" preserveAspectRatio="none" role="img"
    aria-label={'Por dia, até ontem: '+values.map(v=>v===null?'sem dado':format(v)).join(' · ')}>
    <path d="M68 0V37 M0 34H136" stroke="var(--stroke)" strokeDasharray="3 3"/>
    <path d={line(0,boundary-1)} stroke="var(--mut)" opacity=".7" fill="none" strokeWidth="1.6" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
    <path d={line(boundary-1,points.length-1)} stroke="currentColor" fill="none" strokeWidth="2.2" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
    {points.map((p,i)=>p && <circle key={i} cx={p.x} cy={p.y} r={i===points.length-1?2.4:1.2} fill={i<boundary?'var(--mut)':'currentColor'}/>)}
  </svg>
}

const weeklyMetrics = [
  {key:'newPayers',name:'Novos assinantes',href:'/admin/paying'},
  {key:'starts',name:'Iniciaram a compra',href:'#admin-live'},
  {key:'first',name:'Primeiros filmes',href:'/admin/clientes'},
  {key:'score',name:'Nota dos filmes',href:'#fm-detail'},
  {key:'filteredVisits',name:'Visitas filtradas',href:'#admin-country-flow'},
  {key:'accounts',name:'Cadastros externos',href:'/admin/clientes'},
  {key:'buyers',name:'Cadastros · países compradores',href:'#admin-country-flow'},
  {key:'traffic',name:'Visitas · países compradores',href:'#admin-country-flow'}
] as const

export function WeekStrip({days}:{days:GrowthDay[]}) {
  const recent=weeklyFilmScore(days), earlier=weeklyFilmScore(days.slice(7))
  const date=(i:number)=>days[i]?.day.slice(5).split('-').reverse().join('/')
  const range=(i:number)=>days[i+6] ? date(i+6)+' a '+date(i) : 'período incompleto'
  return <>
    <p className="fm-week-period"><span>Anterior · {range(8)}</span><span>Atual · {range(1)}</span></p>
    <div className="fm-weeks">{weeklyMetrics.map(({key,name,href})=>{
      const score=key==='score', values=days.map(d=>d[key] ?? null)
      const unique = key==='starts' ? 'weekStarts' : null
      const value=unique ? (days.length >= 8 ? days[1]?.[unique] ?? null : null) : score?recent.mean:completedWeek(values,1)
      const prior=unique ? (days.length >= 15 ? days[8]?.[unique] ?? null : null) : score?earlier.mean:completedWeek(values,8)
      return <a key={key} href={href} data-week-metric={key}>
        <span className="fm-week-name">{name}</span>
        <div className="fm-week-figure"><b>{format(value)}</b><WeeklyChange value={value} prior={prior} score={score}/></div>
        <small>{value===null ? 'Semana sem base' : prior===null ? 'Sem base anterior' : 'Antes '+format(prior)}{score && value!==null && ' · '+recent.n+' notas'}</small>
        {values.slice(1,15).some(v=>v!==null) && <WeekLine values={values.slice(1,15).reverse()} score={score}/>}
      </a>
    })}</div>
    <details className="fm-week-help"><summary>Como ler as tendências</summary>
      <p>Comparamos os últimos 7 dias completos com os 7 anteriores. Cada ponto é um dia. Hoje fica separado. As setas mostram a variação percentual, ou a diferença em unidades quando a base é zero.</p>
      <p>Contamos uma vez por semana quem iniciou a compra e usamos o primeiro pagamento de assinatura confirmado por conta no histórico. Excluímos renovações e reativações identificadas. Os pontos do gráfico mostram cada dia.</p>
      <p>Primeiros filmes contam a primeira entrega de cada conta externa, mesmo depois de 24 h. A ativação nas metas do funil exige entrega em até 24 h do cadastro. A nota aqui considera todos os filmes avaliados.</p>
      <p>Visitas contam sessões de entrada filtradas, inclusive anônimas. Excluímos sessões internas identificadas, robôs detectados e acessos sem classificação. Cadastros incluem todas as contas externas, mesmo sem origem identificada.</p>
      <p>Sem período de comparação, a seta fica oculta. MRR e pagantes ativos são saldos atuais, sem série histórica nesta leitura.</p>
    </details>
  </>
}

function Target({title,value,goal}: {
  title:string; value:number|null; goal:number
}) {
  const pct = value===null ? null : Math.round(100*value/goal)
  return <article data-met={value!==null && value>=goal}>
    <div className="kg-title">{title}</div>
    <div className="kg-result"><b>{format(value)}</b> <span>de {format(goal)}</span></div>
    <div className="kg-meter" aria-hidden="true"><i style={{width: Math.min(pct ?? 0,100)+'%'}} /></div>
    <div className="kg-gap">{pct===null ? 'Sem leitura' : <><b>{pct}%</b> · {value! >= goal ? 'Meta atingida' : (goal - value! === 1?'Falta 1':'Faltam '+format(goal-value!))}</>}</div>
  </article>
}

export function Goals({days,active}:{days:GrowthDay[];active:number|null}) {
  const week = weekProgress(days)
  if (!week) return null
  const metric = (key:'newPayers'|'filteredVisits'|'accounts'|'first', title:string) => {
    return <Target title={title} value={week[key]} goal={goalWeek[key]}/>
  }
  return <section className="kg" aria-label="Metas da semana">
    <header><h2>Metas da semana</h2><span>14 a 20/12 · {week.before?'Começa amanhã':week.closed?'Encerrada':'Em andamento'}</span></header>
    <div className="kg-grid">
      {metric('newPayers','Novos assinantes')}
      <Target title="Pagantes ativos" value={active} goal={goalWeek.active}/>
      {metric('first','Primeiros filmes')}
      {metric('accounts','Cadastros')}
      {metric('filteredVisits','Visitas filtradas')}
    </div>
  </section>
}

export default function GrowthNumbers({active,summary,children}:{
  active:number|null
  summary?:(days:GrowthDay[],cutoff:number|null)=>React.ReactNode
  children?:React.ReactNode
}) {
  const {data, pulse} = useLiveNow()
  const [days,setDays] = useState<GrowthDay[]>([])
  const [state,setState] = useState<ReadState>('loading')
  const [cutoff,setCutoff] = useState<number|null>(null)
  const [previous,setPrevious] = useState(false)
  useEffect(() => {
    let mounted = true
    let currentRequest: AbortController | undefined
    let initial = true
    const stop = startVisiblePolling(async (changed = false) => {
      const controller = new AbortController()
      currentRequest = controller
      let deadline: number | undefined
      try {
        const read = async (preferPrevious: boolean) => {
          window.clearTimeout(deadline)
          // A leitura completa pode levar perto de 30 s com o banco ocupado; a rota tem 60 s.
          deadline = window.setTimeout(() => controller.abort(), 45_000)
          const r = await fetch('/api/admin/fluxo-pais?view=growth',{cache:'no-store',signal:controller.signal,
            headers:{'X-Growth-Read':changed?'changed':preferPrevious?'previous-or-fresh':'fresh'}})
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
    },60_000,{firstFailureRetryMs:2_000})
    window.addEventListener?.('kineo:growth',stop.refresh)
    return () => {
      mounted=false
      window.removeEventListener?.('kineo:growth',stop.refresh)
      stop()
      currentRequest?.abort()
    }
  },[])
  return <>
    {summary?.(days,cutoff)}
    <GrowthView days={days} state={state} active={active} online={pulse?.online ?? data?.online_now ?? null}
      cutoff={cutoff} previous={previous}/>
    {children}
    <Goals days={days} active={active}/>
  </>
}

function GrowthView({days,state,active,online,cutoff,previous}: {
  days:GrowthDay[]
  state:ReadState
  active:number|null
  online:number|null
  cutoff:number|null
  previous:boolean
}) {
  const [daily,setDaily] = useState(true)
  const [selected,select] = useState<FocusKey>('filteredVisits')
  const stamp = cutoff===null ? null : new Date(cutoff).toLocaleTimeString('pt-BR',{timeZone:'America/Sao_Paulo',hour:'2-digit',minute:'2-digit'})
  const day = (i:number)=>days[i]?.day.slice(5).split('-').reverse().join('/') ?? '—'
  const rows = focusRows(days,daily)
  const current = rows.find(d=>d.key===selected)!
  const comparison = daily ? 'Ontem' : '7 dias anteriores'
  return <section className="fm-history" aria-label="Histórico de crescimento">
    <div className="fm-week-heading">
      <h2>Desempenho</h2>
      <div role="group" aria-label="Período dos indicadores">
        <button type="button" aria-pressed={daily} onClick={()=>setDaily(true)}>Hoje</button>
        <button type="button" aria-pressed={!daily} onClick={()=>setDaily(false)}>7 dias</button>
      </div>
    </div>
    {state==='failed' && <p role="status" className="fm-status fm-error">Leitura indisponível{days.length ? ' · exibindo a última leitura' : ''}. <button type="button" onClick={()=>window.dispatchEvent(new Event('kineo:growth'))}>Tentar de novo</button></p>}
    {!days.length ? <p className="fm-range" role="status">{state==='loading' ? 'Carregando…' : 'Aguardando histórico'}</p> : <>
      <p className="fx-window" role="status">
        {daily ? day(0)+' × '+day(1)+' · até '+(stamp ?? '—')+' em Brasília' : day(7)+' – '+day(1)+' × '+day(14)+' – '+day(8)+' · dias completos'}
        {(previous || state==='failed') && ' · última leitura confirmada'}
      </p>
      <div className="fx-body">
        <div className="fx-metrics" role="group" aria-label="Escolher indicador da curva">
          <div className="fx-line fx-labels"><span>Indicador</span><span>{daily?'Hoje':'Atual'}</span><span>{daily?'Ontem':'Antes'}</span><span>Variação</span></div>
          {rows.map(r=><button key={r.key} className="fx-line" type="button" aria-controls="fx-chart" aria-pressed={r.key===selected}
            onClick={()=>select(r.key)}>
            <span>{r.name}</span><b>{format(r.value)}</b><span>{format(r.prior)}</span>
            <span>{r.value===null || r.prior===null ? '—' : <WeeklyChange value={r.value} prior={r.prior} score={r.key==='score'}/>}</span>
          </button>)}
        </div>
        <div className="fx-chart" id="fx-chart">
          <div className="fx-head" aria-live="polite">
            <div><h3>{current.name}</h3><strong>{format(current.value)}</strong>
              <WeeklyChange value={current.value} prior={current.prior} score={selected==='score'}/></div>
            <div>{comparison}<b>{format(current.prior)}</b></div>
          </div>
          <FocusPlot key={selected+String(daily)+day(0)} row={current} daily={daily} date={day} stamp={stamp}/>
          <p className="fx-caption">{selected==='score' ? format(current.n)+' avaliações · média de 0 a 10' : current.hint}</p>
        </div>
      </div>
      <details className="fm-inspect fx-all">
        <summary>Detalhar indicadores <span>Origens, países e histórico</span></summary>
        <p className="fm-range">Visitas nas últimas 24 h · {format(days[0].visits24h)} sessões filtradas</p>
        <WeekStrip days={days}/>
        <GrowthStrip days={days} active={active} online={online} state={state}/>
      </details>
    </>}
  </section>
}

const focusMetrics = [
  {key:'filteredVisits',name:'Visitas filtradas',hint:'Sessões de entrada sem robôs detectados ou acessos internos identificados.'},
  {key:'accounts',name:'Cadastros',hint:'Novas contas externas, de todos os países.'},
  {key:'first',name:'Primeiros filmes',hint:'Contas externas com o primeiro filme concluído.'},
  {key:'starts',name:'Inícios de compra',hint:'Contas distintas no período. Cada ponto da curva conta um dia.'},
  {key:'newPayers',name:'Novos assinantes',hint:'Primeiro pagamento de assinatura por conta, sem renovações.'},
  {key:'score',name:'Nota dos filmes',hint:''},
] as const
type FocusKey = typeof focusMetrics[number]['key']
export function focusRows(days:GrowthDay[],daily:boolean) {
  return focusMetrics.map(metric=>{
    const k=metric.key
    const values=days.map(d=>daily ? d.toTime?.[k] ?? null : d[k] ?? null)
    const aggregate=(i:number) => k==='starts' ? (days.length>=i+7 ? days[i]?.weekStarts ?? null : null)
      : k==='score' ? weeklyFilmScore(days.slice(i-1)).mean : completedWeek(values,i)
    return {...metric,
      value:daily ? values[0] ?? null : aggregate(1),
      prior:daily ? values[1] ?? null : aggregate(8),
      n:daily ? days[0]?.toTime?.scored : weeklyFilmScore(days).n,
      series:Array.from({length:7},(_,i)=>values[(daily?6:7)-i] ?? null),
      reference:daily ? [] : Array.from({length:7},(_,i)=>values[14-i] ?? null)}
  })
}

function FocusPlot({row,daily,date,stamp}:{row:ReturnType<typeof focusRows>[number];daily:boolean;date:(i:number)=>string;stamp:string|null}) {
  const [index,setIndex]=useState<number|null>(null)
  const {series,reference}=row
  const peak=Math.max(1,...series.concat(reference).map(v=>v??0))
  const step=Math.pow(10,Math.floor(Math.log10(peak/4)))
  const top=row.key==='score' ? 10 : Math.max(4,Math.ceil(peak/(4*step))*4*step)
  const y=(v:number)=>100-100*v/top
  const points=(values:(number|null)[])=>values.map((v,i)=>v===null?'':(i && values[i-1]!==null?'L':'M')+(i*100)+' '+y(v)).join(' ')
  const active=index ?? 6
  const offset=daily ? 6 : 7
  const description=(i:number)=>date(offset-i)+' · '+format(series[i])+(daily?'':'  /  '+date(14-i)+' · '+format(reference[i]))
  return <>
    <div className="fx-key">
      {index===null ? <><span>{daily?'Cada dia até '+(stamp??'—'):'Últimos 7 dias completos'}</span>{!daily && <span>Semana anterior</span>}</> :
        <output>{description(index)}</output>}
    </div>
    <div className="fx-plot" onPointerLeave={()=>setIndex(null)}>
      {[0,1,2,3,4].map(i=><span className="fx-grid" key={i} style={{top:i*25+'%'}}><span>{format(top*(4-i)/4)}</span></span>)}
      <svg viewBox="0 0 600 100" preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id="fx-shade" x2="0" y2="1">
          <stop stopColor="currentColor" stopOpacity=".26"/><stop offset="1" stopColor="currentColor" stopOpacity=".015"/>
        </linearGradient></defs>
        {series.every(v=>v!==null) && <path d={points(series)+' L600 100 L0 100 Z'} fill="url(#fx-shade)"/>}
        {reference.length>0 && <path d={points(reference)} fill="none" stroke="var(--mut)" strokeWidth="1.6" strokeDasharray="5 5" vectorEffect="non-scaling-stroke"/>}
        <path d={points(series)} fill="none" stroke="currentColor" strokeLinejoin="round" strokeWidth="2.6" vectorEffect="non-scaling-stroke"/>
      </svg>
      {series.every(v=>v===null) && <span className="fx-empty">Sem dados no período</span>}
      {series.map((v,i)=><button type="button" key={i} aria-label={description(i)}
        onPointerEnter={()=>setIndex(i)} onClick={()=>setIndex(i)} onFocus={()=>setIndex(i)} onBlur={()=>setIndex(null)}
        style={{left:i*100/6+'%'}} data-active={i===active}>
        {reference[i]!=null && <i className="fx-ref" style={{top:y(reference[i]!)+'%'}}/>}
        {v!==null && <i style={{top:y(v)+'%'}}/>}
        <span>{date(offset-i)}</span>
      </button>)}
    </div>
  </>
}
