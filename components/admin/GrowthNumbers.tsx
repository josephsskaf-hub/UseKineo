'use client'

import { useEffect, useState } from 'react'
import { useLiveNow } from './LiveNowData'
import { precedingAverage, type GrowthDay } from '@/lib/admin/growthDays0612'
import { startVisiblePolling } from '@/lib/admin/visiblePolling'

const format = (n:number | null | undefined) => n == null ? '—' : n.toLocaleString('pt-BR',{maximumFractionDigits:2})

function History({values}:{values:(number|null)[]}) {
  const measured = values.filter((n):n is number => n !== null)
  if (!measured.length) return null
  const min = Math.min(...measured), range = Math.max(...measured)-min || 1
  const points = values.slice().reverse().map((v,i) => v === null ? null : [i*8,22-20*(v-min)/range])
  const label = values.slice().reverse().map(format).join(' · ')
  return <svg width="108" height="25" viewBox="-2 -1 108 26" role="img" aria-label={'Últimos 14 dias: '+label}>
    <title>{label}</title>
    {points.map((p,i) => p && <g key={i}>
      {points[i-1] && <line x1={points[i-1]![0]} y1={points[i-1]![1]} x2={p[0]} y2={p[1]} stroke="currentColor" strokeWidth="1.5" />}
      <circle cx={p[0]} cy={p[1]} r="1.5" fill="currentColor" />
    </g>)}
  </svg>
}

export function GrowthStrip({days,active,online}:{days:GrowthDay[];active:number|null;online:number|null}) {
  const today = days[0]
  const series = (key:'starts'|'first'|'score'|'buyers'|'traffic') => days.map(d => d[key])
  const list = (items:Record<string,number>) => Object.entries(items).sort((a,b)=>b[1]-a[1]).map(([k,n])=>k+' '+format(n)).join(' · ')
  const metrics = [
    {name:'Pagantes',v:active,detail:today && format(today.newPayers)+' novos · '+format(today.ends)+' saíram hoje',href:'/admin/paying',history:[]},
    {name:'Começaram a comprar',v:today?.starts,detail:today && format(today.paid)+' pagamentos confirmados hoje',href:'#admin-live',history:series('starts')},
    {name:'Fizeram o 1º filme',v:today?.first,detail:today && (today.accounts ? format(100*today.firstFromNew/today.accounts)+'% das contas novas' : 'Sem cadastros hoje'),href:'/admin/clientes',history:series('first')},
    {name:'Nota do filme',v:today?.score,detail:today && format(today.good)+' de '+format(today.scored)+' com nota ≥8',more:today && Object.entries(today.engines).map(([e,s]) => e+' '+format(s.sum/s.n)+' (n='+s.n+')').join(' · '),href:'#fm-detail',history:series('score')},
    {name:'Contas novas de país que compra',v:today?.buyers,detail:today && format(today.accounts)+' cadastros no total',href:'/admin/clientes',history:series('buyers')},
    {name:'Gente de país que compra',v:today?.traffic,detail:'Sessões de pessoas',more:today && list(today.sources),href:'#admin-country-flow',history:series('traffic')},
    {name:'Online agora',v:online,detail:'Contas logadas · 5 min · mesmo horário',href:'#admin-live',history:days.map((d,i)=>i===0 ? online : d.online)}
  ]
  return <section aria-label="Crescimento de hoje">
    <p className="fm-range">Hoje em Brasília · comparação com os 7 dias completos anteriores</p>
    <div className="fm-kpis fm-growth">{metrics.map(m => {
      const avg = precedingAverage(m.history)
      return <a key={m.name} href={m.href}><span>{m.name}</span><b>{format(m.v)}</b><small>{m.detail}</small>
        {m.more && <small>{m.more}</small>}
        {m.history.length ? <><small>Ontem {format(m.history[1])} · Média 7d {format(avg)} {avg!=null && m.v!=null ? (m.v>avg?'↑':m.v<avg?'↓':'=') : ''}</small><History values={m.history}/></> :
          <small>{m.name==='Pagantes' ? 'Ontem e média 7d indisponíveis · sem histórico de saldos ativos' : 'Aguardando histórico'}</small>}
      </a>
    })}</div>
    {today && <p className="fm-range">Visitas totais {format(today.visits)} · Robôs {format(today.bots)}{today.bots > 0 && today.botFamilies && ' · '+list(today.botFamilies)}</p>}
  </section>
}

export default function GrowthNumbers({active}:{active:number|null}) {
  const {data} = useLiveNow()
  const [days,setDays] = useState<GrowthDay[]>([])
  const [failed,setFailed] = useState(false)
  useEffect(() => {
    let mounted = true
    const controller = new AbortController()
    const stop = startVisiblePolling(async () => {
      try {
        const r = await fetch('/api/admin/fluxo-pais?view=growth',{cache:'no-store',signal:controller.signal})
        if (!r.ok) throw Error('Dados indisponíveis')
        const result = await r.json()
        if (!Array.isArray(result.days) || result.days.length !== 14) throw Error('Histórico incompleto')
        if (mounted) {setDays(result.days);setFailed(false)}
      } catch { if (mounted) setFailed(true) }
    },300_000)
    return () => {mounted=false;controller.abort();stop()}
  },[])
  return <><GrowthStrip days={days} active={active} online={data?.online_now ?? null}/>
    {failed && <p role="status" className="fm-status">Leitura de crescimento indisponível{days.length ? ' · exibindo a última leitura' : ''}.</p>}</>
}
