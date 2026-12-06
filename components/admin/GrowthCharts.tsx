import { completedWeek, type GrowthDay } from '@/lib/admin/growthDays0612'

const x = (i:number) => 3 + i*9
const tick = (day:string) => day.slice(8)+'/'+day.slice(5,7)
const format = (value:number|null) => value===null?'—':value.toLocaleString('pt-BR',{maximumFractionDigits:2})
const line = (values:(number|null)[],y:(v:number)=>number) => values.map((v,i)=>
  v===null?'':(i && values[i-1]!==null?'L':'M')+x(i)+' '+y(v)).join(' ')

export function CountHistory({values,days}:{values:(number|null)[];days:GrowthDay[]}) {
  const points = days.slice(0,14).map((day,i)=>{
    const sum=completedWeek(values,i+1),mean=sum===null?null:sum/7
    const spread=mean===null?0:2*Math.sqrt(mean)
    return {date:tick(day.day),value:values[i],mean,low:mean===null?null:Math.max(0,mean-spread),high:mean===null?null:mean+spread}
  }).reverse()
  if (!points.some(p=>p.value!=null)) return null
  const ceiling=Math.ceil(Math.max(1,...points.map(p=>Math.max(p.value??0,p.high??0))))
  const y=(n:number)=>37-33*n/ceiling
  const describe=(p:typeof points[number])=>p.date+' · '+format(p.value)+' · média dos 7 dias anteriores '+format(p.mean)
  return <div><svg className="fm-growth-chart" viewBox="0 0 124 40" role="img" aria-label={'14 dias, eixo de zero a '+ceiling+'. '+points.map(describe).join('; ')}>
    <line x1="2" x2="122" y1="37" y2="37" className="fm-growth-axis"/>
    {points.map((p,i)=>{
      const prev=points[i-1]
      if(p.high===null || p.low===null || !prev || prev.high===null || prev.low===null) return null
      const band=[[x(i-1),y(prev.low)],[x(i),y(p.low)],[x(i),y(p.high)],[x(i-1),y(prev.high)]]
      return <polygon key={p.date} className="fm-growth-band" points={band.map(pair=>pair.join(',')).join(' ')}/>
    })}
    <path d={line(points.map(p=>p.mean),y)} className="fm-growth-line"/>
    {points.map((p,i)=>p.value!=null && <circle key={p.date} cx={x(i)} cy={y(p.value)} r="2" className={p.low!==null && p.high!==null && (p.value<p.low || p.value>p.high)?'fm-growth-outlier':'fm-growth-dot'}><title>{describe(p)}</title></circle>)}
  </svg><small>Escala 0–{format(ceiling)}</small></div>
}

export function ScoreHistory({days}:{days:GrowthDay[]}) {
  const rows=days.slice(0,14).reverse()
  return <div><svg className="fm-growth-chart" viewBox="0 0 124 40" role="img" aria-label="Nota por motor em 14 dias, escala de zero a dez">
    {['Omni','H3'].map((motor,k)=>{
      const samples=rows.map(day=>Object.entries(day.engines).reduce((total,[name,stats])=>{
        const include=k===0?/^Gemini Omni(?: |$)/.test(name):/^MiniMax H3(?: |$)/.test(name)
        return include?{sum:total.sum+stats.sum,n:total.n+stats.n}:total
      },{sum:0,n:0}))
      const scores=samples.map(v=>v.n?v.sum/v.n:null), y=(n:number)=>37-3.3*n
      return <g key={motor} className={k===0?'fm-score-omni':'fm-score-h3'}><path className="fm-growth-line" d={line(scores,y)} strokeDasharray={k?'4 2':undefined}/>
        {scores.map((v,i)=>v!==null && <circle key={rows[i].day} cx={x(i)} cy={y(v)} r="2"><title>{tick(rows[i].day)+' · '+motor+' '+format(v)+' (n='+samples[i].n+')'}</title></circle>)}</g>
    })}
  </svg><small>Omni ━ · H3 ┄ · escala 0–10</small></div>
}
