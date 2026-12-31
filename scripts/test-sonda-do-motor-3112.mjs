// ONDA-DO-MOTOR-3112 · fila da fal, relógio e events locais. Um processo novo pode retomar só pelo banco.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const S='lib/cinematic/sondaDoMotor3112.ts',O='lib/cinematic/ondaDoMotor3112.ts'
const R='app/api/cron/sonda-do-motor/route.ts', P='components/admin/painel/EstadoOmni.tsx'
const min=60000, iso=t=>new Date(t).toISOString(), data=s=>Date.parse('2026-12-'+s.slice(0,2)+'T'+s.slice(2,4)+':'+s.slice(4)+'-03:00')
const zero=data('302307')
const ler=f=>readFileSync(f,'utf8').replaceAll('\r','')
const nome='sonda_do_motor_3112'
const resposta=(status,valor)=>({ok:status===200,status,json:async()=>valor})
function mundo(mut,secret='teste'){
  const a={t:zero,rows:[],posts:[],cancel:[],queries:[],modo:504}
  const db={from(t){
    assert.equal(t,'events')
    const q={eqs:[],select(col,opts){this.col=col;this.count=opts?.count;return q},
      eq(k,v){this.eqs.push([k,v]);return q},gte(k,v){this.de=Date.parse(v);return q},
      in(k,v){this.nomes=v;return q},or(cond){this.cond=cond;return q},order(){return q},
      limit(n){this.n=n;return q},update(r){this.patch=r;return q},
      async insert(r){
        if(a.rows.some(x=>x.id===r.id))return {error:{code:'23505'}}
        a.rows.push(structuredClone(r))
        return {error:null}
      },
      async maybeSingle(){return run(true)},async abortSignal(){return run(false)}
    }
    function run(single){
      a.queries.push(q)
      const rows=a.rows.filter(r=>(!q.nomes||q.nomes.includes(r.name))&&(!q.de||Date.parse(r.created_at)>=q.de)&&
        q.eqs.every(([k,v])=>(k==='metadata->>estado'?r.metadata.estado:r[k])===v)).sort((x,y)=>Date.parse(y.created_at)-Date.parse(x.created_at))
      if(single){
        if(!q.patch && a.entreLeituras){const fn=a.entreLeituras;a.entreLeituras=null;fn()}
        const r=rows[0]
        if(q.patch&&r)Object.assign(r,structuredClone(q.patch))
        return {data:r?structuredClone(r):null}
      }
      return {count:rows.length,data:rows.slice(0,q.n).map(({id,name,created_at,session_id,metadata})=>({id,name,created_at,session_id,...metadata}))}
    }
    return q
  }}
  const fetch=async(u,p)=>{
    if(p.method==='POST'){
      a.posts.push({t:a.t,url:u,body:JSON.parse(p.body)})
      if(a.modo==='incerto')throw Error('sem recibo')
      return resposta(200,{request_id:'id'+a.posts.length})
    }
    if(p.method==='PUT'){a.cancel.push(u);return resposta(200,{})}
    const id=u.split('/requests/')[1].split('/')[0]
    if(u.endsWith('/status'))return resposta(200,{request_id:id,status:a.modo==='fila'?'IN_QUEUE':'COMPLETED'})
    if(a.atraso)a.t+=a.atraso
    return a.modo===200?resposta(200,{video:{url:'https://fal.media/pronto.mp4'}})
      :resposta(a.modo,{detail:[{type:'downstream_service_unavailable',msg:a.msg??'Downstream service unavailable'}]})
  }
  const novo=()=>createOfflineLoader({globals:{Date:class extends Date{static now(){return a.t}},setTimeout,clearTimeout,AbortSignal,AbortController,fetch},
    env:{FAL_KEY:'offline',CRON_SECRET:secret},source:(f,s)=>mut?.[0]===f?s.replace(mut[1],mut[2]):s,
    mocks:{'@/app/api/admin/_shared/db':{serviceClient:()=>db},'next/server':{NextResponse:{json:(obj,{status})=>({...obj,status})}},
      'react/jsx-runtime':{jsxs:(_,o)=>o.children.join(''),jsx:(_,o)=>o.children}}})
  let load=novo()
  const marco=(name,metadata,id)=>a.rows.push({name,metadata,id,session_id:id,created_at:iso(a.t)})
  return Object.assign(a,{
    F:(id='f'+a.t)=>marco('gemini_esteira_queda',{motivo:'api_fora',erro:'http_504'},id),
    OK:()=>marco('content_safety_video_checked',{superficie:'film',engine:'omni',veredito:'limpo'}),
    reiniciar:()=>{load=novo()},rodar:()=>load(S).sondar3112(db,'falso'),
    cron:(token='Bearer teste')=>load(R).GET({headers:{get:k=>k==='authorization'?token:null}}),
    fora:()=>load(O).motorFora3112(db,a.t),painel:()=>load(P).default(),
    ultimo:()=>a.rows.filter(r=>r.name===nome).at(-1)?.metadata,
  })
}
async function contrato(m){
  const a=mundo(m)
  assert.equal((await mundo(m,'').cron('Bearer ')).status,401)
  assert.equal((await a.cron('teste')).status,401)
  assert.equal((await a.cron()).estado,'normal')
  assert.equal(a.queries.length,1)
  assert.equal(a.posts.length,0)
  assert.equal(a.rows.length,0)
  assert.equal(await a.painel(),'Google (Omni): no ar')
  assert.ok(a.queries.slice(1).every(q=>!q.nomes&&q.eqs[0]?.[0]==='name'&&q.de))
  a.F()
  assert.equal(await a.fora(),false)
  const arr=await Promise.all([a.cron(),a.cron()])
  assert.equal(arr.filter(r=>r.estado==='enviada').length,1)
  assert.equal(a.posts.length,1)
  assert.equal(a.posts[0].url,'https://queue.fal.run/google/gemini-omni-flash/v1.2/reference-to-video')
  assert.deepEqual(a.posts[0].body,{duration:3,resolution:'720p',aspect_ratio:'9:16',image_urls:['https://www.usekineo.com/kids-cartoon/dino.webp'],prompt:'The cartoon dinosaur blinks slowly. Static camera, soft daylight.'})
  a.reiniciar()
  a.t+=min
  await Promise.all([a.rodar(),a.rodar()])
  assert.equal(await a.fora(),true)
  assert.equal(await a.painel(),'Google (Omni): fora desde 23:07, sondando')
  assert.equal(a.posts.length,1)
  a.t+=4*min-1
  assert.equal(await a.rodar(),'intervalo')
  a.t++
  assert.equal(await a.rodar(),'enviada')
  a.t+=min;a.modo=200
  assert.equal(await a.rodar(),'ok')
  assert.equal(await a.fora(),false)
  assert.equal(await a.rodar(),'normal')
  assert.equal(a.ultimo().acertos,1)
  a.t+=min;a.F()
  assert.equal(await a.rodar(),'enviada')
  a.t+=min
  assert.equal(await a.rodar(),'ok')
  assert.equal(await a.fora(),false)
  assert.equal(a.ultimo().acertos,2)
}
async function simultaneas(m){
  const a=mundo(m);a.F();await a.rodar()
  a.t+=min
  // A outra rotina concluiu a mesma sonda entre a leitura dos sinais e a do recibo.
  a.entreLeituras=()=>Object.assign(a.ultimo(),{estado:'ok',acertos:1})
  assert.equal(await a.rodar(),'concorrente')
  assert.equal(a.posts.length,1)
}
async function prazo(m){
  for(const modo of ['incerto','fila',200]){
    const a=mundo(m);a.F();a.modo=modo
    await a.rodar()
    a.reiniciar()
    a.t+=3*min
    if(modo===200)a.atraso=min+1
    else {
      assert.equal(await a.rodar(),'aguardando')
      a.t+=min
      a.modo=200
    }
    assert.equal(await a.rodar(),'inconclusiva')
    assert.equal(a.cancel.length,modo==='incerto'?0:1)
    if(a.cancel.length)assert.match(a.cancel[0],/requests\/id1\/cancel$/)
    assert.equal(a.ultimo().acertos,0)
    assert.equal(await a.fora(),false)
    a.t+=4*min-1
    assert.equal(await a.rodar(),'intervalo')
    a.t++
    assert.equal(await a.rodar(),'enviada')
    assert.equal(a.posts.length,2)
  }
  const a=mundo(m);a.F();await a.rodar()
  a.t+=min;a.OK();a.modo=200
  assert.equal(await a.rodar(),'ok')
  assert.equal(await a.rodar(),'normal')
  const b=mundo(m);b.F();await b.rodar()
  b.t+=min;b.msg='policy_violation'
  assert.equal(await b.rodar(),'inconclusiva')
  assert.equal(await b.fora(),false)
}
async function teto(m){
  const a=mundo(m);a.modo=200
  for(let i=0;i<8;i++){
    a.F();assert.equal(await a.rodar(),'enviada')
    a.t+=min;assert.equal(await a.rodar(),'ok')
    a.t+=min
  }
  a.F();assert.equal(await a.rodar(),'teto')
  assert.equal(a.posts.length,8)
  a.t=data('312100');a.F();assert.equal(await a.rodar(),'enviada')
  assert.equal(a.ultimo().acertos,0)
  assert.equal(a.ultimo().tentativas,1)
  const virada=mundo(m);virada.modo=200;virada.t=data('302059');virada.F();await virada.rodar()
  virada.ultimo().acertos=7
  virada.t+=min;assert.equal(await virada.rodar(),'ok')
  assert.equal(virada.ultimo().acertos,1)
  virada.t+=min;virada.F();assert.equal(await virada.rodar(),'enviada')
  assert.equal(virada.ultimo().tentativas,1)
  assert.equal(virada.ultimo().acertos,1)
  const b=mundo(m);b.F();await b.rodar();b.t+=min;await b.rodar()
  b.ultimo().tentativas=199
  b.t+=4*min;assert.equal(await b.rodar(),'enviada')
  b.t+=min;await b.rodar();b.t+=4*min
  assert.equal(await b.rodar(),'teto')
  assert.equal(b.ultimo().tentativas,200)
}
async function ritmo(m){
  const a=mundo(m);a.F()
  for(let i=0;i<=250;i++){
    a.t=zero+i*min
    await a.rodar()
    assert.equal(await a.fora(),i>=1)
  }
  const minutos=a.posts.map(p=>(p.t-zero)/min)
  assert.deepEqual(minutos,Array.from({length:51},(_,i)=>i*5))
  assert.equal(await a.painel(),'Google (Omni): fora desde 23:07, sondando')
  a.t=zero+261*min
  assert.equal(await a.fora(),true)
  a.t++
  assert.equal(await a.fora(),false)
}
// Queda longa. Uma sonda some na fila por 4 min e a proteção continua, com o relógio do agendador atrasando alguns segundos.
async function travada(m){
  for(const quando of [20,95,180]){
    const a=mundo(m);a.F()
    for(let i=0;i<=quando+30;i++){
      a.t=zero+i*min+(i%4)*9000
      if(i>=2)assert.equal(await a.fora(),true,'antes do minuto '+i)
      a.modo=a.posts.length&&a.posts.at(-1).t>=zero+quando*min&&!a.sumiu?'fila':504
      if(await a.rodar()==='inconclusiva')a.sumiu=true
      if(i>=1)assert.equal(await a.fora(),true,'minuto '+i)
    }
    assert.equal(a.sumiu,true)
  }
}
async function noite(volta){
  const a=mundo()
  const fila='F282318 OK290115 F291148 OK291345 F292009 OK292308 F300007 OK300118 F300127 OK300128 F300139 OK300658 F300947 OK300950 F301223 OK301226 F302307 F302327 F302344 F302351 F310005 F310043'.split(' ')
  const sinais=new Map(fila.map(e=>[data(e.slice(-6)),e.startsWith('F')]))
  const clientes=['302307','302327','310043','310110'].map(data)
  const historico=[],antes=[],depois=[]
  let fora=false
  for(a.t=data('282318');a.t<=data('310110');a.t+=min){
    const cliente=clientes.includes(a.t)
    const falha=sinais.get(a.t)
    if(falha!==undefined)fora=falha
    if(volta&&a.t===data('310054'))fora=false
    a.modo=fora?504:200
    // Pedido antes da rodada. Não reinjetar falhas dos clientes desviados na fila simulada.
    const desvia=cliente&&await a.fora()
    if(cliente){
      antes.push(historico.filter(t=>a.t-t<=12*min).length>=2?'Kling':'Omni')
      depois.push(desvia?'Kling':'Omni')
    }
    if(falha){historico.push(a.t);if(!desvia)a.F()}
    if(falha===false){historico.length=0;a.OK()}
    await a.rodar()
    if(!volta&&a.t>zero)assert.equal(await a.fora(),true,iso(a.t))
  }
  assert.deepEqual(antes,['Omni','Omni','Omni','Omni'])
  assert.deepEqual(depois,['Omni','Kling','Kling',volta?'Omni':'Kling'])
  console.log('Minuto a minuto, volta às 00:54?',volta,antes,'→',depois,'sondas desde 23:07',a.posts.filter(p=>p.t>=zero).map(p=>(p.t-zero)/min))
}
for(const prova of [contrato,simultaneas,prazo,teto,ritmo,travada])await prova()
await noite(false);await noite(true)
const mutantes=[
  [simultaneas,S,' || m?.estado !== leitura.estado',''],
  [contrato,R,'!secret ||',''],
  [contrato,R,"'Bearer ' + secret",'secret'],
  [contrato,S,"duration: 3","duration: 5"],
  [contrato,S,"'720p'","'1080p'"],
  [contrato,S,"'9:16'","'16:9'"],
  [contrato,S,"dino.webp","outro.webp"],
  [contrato,S,"blinks slowly","moves"],
  [contrato,S,'if (inseriu.error)','if (false)'],
  [contrato,S,'leitura.desde === null && !leitura.pendente','false'],
  [contrato,S,'resultado.estado = \'ok\'','resultado.estado = \'falha\''],
  [contrato,S,'resultado.acertos++',''],
  [contrato,S,"m.estado !== 'ok' && fim >= leitura.desde","true"],
  [contrato,O,"s.estado === 'ok'","false"],
  [contrato,O,"s.estado !== 'falha'","true"],
  [contrato,P,'undefined, true','undefined, false'],
  [contrato,P,'America/Sao_Paulo','UTC'],
  [prazo,S,'m.envio + 4 * MIN','m.envio + 5 * MIN'],
  [prazo,S,'hora >= vence','agora > vence'],
  [prazo,S,'expirou && recibo','false'],
  [prazo,S,'falhaOmni3112(r.erro)','true'],
  [prazo,S,'&& !leitura.pendente',''],
  [prazo,S,"m.estado === 'enviando' ||",""],
  [teto,S,'acertos >= 8','acertos > 8'],
  [teto,S,'tentativas >= 200','tentativas > 200'],
  [teto,S,'(m.diaAcertos ?? m.dia) === dia','true'],
  [teto,S,'resultado.diaAcertos !== m.dia','false'],
  [teto,S,'m.diaAcertos ?? m.dia','m.dia'],
  [teto,S,'m?.dia === dia ? m.tentativas','m ? m.tentativas'],
  [ritmo,S,'agora - fim < 4 * MIN','agora - fim < 3 * MIN'],
  [ritmo,S,'agora - fim < 4 * MIN','agora - fim < 5 * MIN'],
  [travada,O,'15 * 60_000','12 * 60_000'],
  [travada,S,'agora - fim < 4 * MIN','agora - fim < 8 * MIN'],
  [ritmo,O,'inicio > entrega','false'],
]
for(const [prova,...m] of mutantes){
  assert.equal(ler(m[0]).split(m[1]).length,2,'alvo único '+m[1])
  await assert.rejects(async()=>prova(m),e=>e.code==='ERR_ASSERTION','sobreviveu '+m[1])
}
console.log('PASS SONDA',mutantes.length,'mutantes mortos')
