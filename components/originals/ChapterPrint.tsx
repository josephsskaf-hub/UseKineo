import { useId } from 'react'

// Tiny editorial illustrations, not stills of an episode that doesn't exist.
export default function ChapterPrint({ title, index }: {title:string; index:number}) {
  const uid = 'print'+useId().replace(/:/g,'')
  const ref = (id:string) => 'url(#'+uid+id+')'
  const sea = ['After the storm','The signal','Below the surface'].includes(title)
  const wood = ['The oak door','A sky underwater','The answer'].includes(title)
  const [night,mid,horizon] = (sea
    ? [['#26396c','#f38064','#ffe6a1'],['#151c42','#536ba2','#ffb090'],['#092233','#036e80','#60f5ee']]
    : [['#062532','#348374','#ffc15a'],['#191650','#5646ae','#f9a1df'],['#10304e','#3687a4','#ffc477']])[index]
  const x = [78,60,83][index], y = [46,30,49][index]
  return <svg className="ko-print" viewBox="0 0 136 92" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id={uid+'sky'} x2="0" y2="1">
        <stop stopColor={night}/><stop offset=".52" stopColor={mid}/><stop offset=".74" stopColor={horizon}/><stop offset="1" stopColor={mid}/>
      </linearGradient>
      <radialGradient id={uid+'halo'}><stop stopColor="#fff9c7"/><stop offset=".18" stopColor={horizon} stopOpacity=".9"/><stop offset="1" stopColor={horizon} stopOpacity="0"/></radialGradient>
      <linearGradient id={uid+'water'} x2="0" y2="1"><stop stopColor={mid}/><stop offset="1" stopColor="#030e26"/></linearGradient>
      <path id={uid+'pine'} d="M0 0l-4 13 2-1-5 10 3-1-6 11 9-2v6h2v-6l9 2-6-11 3 1-5-10 2 1Z"/>
    </defs>
    <path fill={ref('sky')} d="M0 0h136v92H0z"/>
    {Array.from({length:38},(_,n)=><circle key={n} cx={n*47%134} cy={n*n*3%41} r={n%7===0?.82:.36} fill="ivory" opacity=".7"/>)}
    <circle cx={x} cy={y} r="34" fill={ref('halo')}/>
    <circle cx={x} cy={y} r={index===1?10:7} fill="#fff8cc"/>
    <path fill={night} opacity=".7" d="M0 34l15 4 12 8 6-3 12 6 8-3 10 7 22-9 8 2 13-8 5 1 25-12v57H0Z"/>
    <path fill="#081731" d="M0 42l22 1 14 7 9 1 12 5 18 2 16-6 15-7 12 1 18-8v54H0Z"/>
    {(!wood || index===1) && <>
      <path fill={ref('water')} d="M0 58h136v35H0z"/>
      {Array.from({length:42},(_,n)=><path key={n} stroke={n%3===0?horizon:mid} opacity=".55" d={'M'+(n*43%136)+' '+(59+n*5%31)+'h'+(3+n%12)}/>)}
      {Array.from({length:12},(_,n)=><path key={n} stroke={horizon} opacity={1-n/14} d={'M'+(x-10+n%4+n/2)+' '+(59+n*2.3)+'h'+(20-n*1.4)}/>)}
    </>}
    {sea && index===0 && <g fill="#14162c">
      <path d="M22 54h47l-8 7H30ZM44 19h1v36h-1zM42 21Q32 36 21 49l21 3ZM47 24q15 9 15 26l-15 2Z"/>
      <path d="M85 21q5-3 7 1 1-5 7-5M68 28q4-1 6 2 2-4 6-3" fill="none" stroke="#212336"/>
    </g>}
    {sea && index===1 && <>
      <path d="M95 26L0 18v19Z" opacity=".58" fill="#fff2af"/>
      <path fill="#091428" d="M65 68l23-18 4-19-2-1v-7l5-5 5 5v7l-2 1 3 18 9 1 26-8v43z"/>
      <circle cx="95" cy="26" r="20" fill={ref('halo')}/><path fill="#fffde4" d="M91 24h8v4h-8z"/>
    </>}
    {sea && index===2 && <>
      <path fill={ref('water')} d="M0 0h136v92H0z"/>
      <ellipse cx="76" cy="-1" rx="87" ry="40" fill={ref('halo')}/>
      <path d="M46 0L0 80 60 0ZM68 0L26 92 93 0ZM99 0l-18 90L119 0Z" fill="#8ff" opacity=".18"/>
      <path fill="#03172a" d="M27 52q6-16 34-12l10-6 1 7q26 10 33 1l-4-10 9 5q7-5 14-5l-14 13q-13 15-44 13L53 73l3-16q-22 1-29-5Z"/>
    </>}
    {!sea && <>
      {Array.from({length:14},(_,i)=><use key={i} href={'#'+uid+'pine'} transform={'translate('+(i<7?i*7:136-(i-7)*7)+' '+(15+i%7*6)+') scale('+(1.35-(i%7)*.16)+')'} fill="#071a29"/>)}
      {wood && index===0 && <>
        <path fill="#112426" d="M41 0h55L85 18l4 14 5 20 13 12-32-1-13-4-24 7 10-18 5-25Z"/>
        <circle cx="68" cy="51" r="31" fill={ref('halo')}/>
        <path fill="#ffe399" stroke="#fffbd2" strokeWidth="1.8" d="M57 62V44a11 11 0 0 1 22 0v18Z"/>
        <path fill="#673523" d="M58 62V44q0-9 15-9v25Z"/><circle cx="71" cy="50" r="1.2" fill="#fff7ad"/>
      </>}
      {wood && index!==1 && <path fill={horizon} opacity=".75" d="M65 61q27 7 1 11t9 20H43q-8-9 14-15t8-16Z"/>}
      {Array.from({length:24},(_,i)=><circle key={i} cx={8+i*23%119} cy={29+i*17%57} r={i%6===0?1.6:.85} fill={i%2?'#ffae39':'#fff7bc'}/>)}
    </>}
  </svg>
}
