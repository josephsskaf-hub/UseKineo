import assert from 'node:assert/strict'
import {createOfflineLoader} from './offline-ts-loader.mjs'

export async function checkRead(source) {
  const now = Date.parse('2026-12-06T09:51:00-03:00')
  const at = new Date(now-10_000).toISOString()
  const old = '2026-09-01T09:00:00-03:00'
  const landing = (sid,bot,extra={})=>({created_at:at,user_id:null,session_id:sid,path:'/',country:'US',is_bot:bot,...extra})
  const landings=[landing('real','false',{source:'chatgpt'}),landing('real','false'),landing('house','false',{user_id:'team'}),landing('bot','true',{bot_family:'bingbot'}),landing('anonbot','true')]
  const video=(id,user_id,created_at,url)=>({id,user_id,created_at,status:'completed',quality_mode:'cinematic_ai',video_url:url,final_video_url:null,engine_used:null})
  const film=(id,score,fonte='gemini')=>({link:id,nota:score,quando:at,updated_at:at,produto:'filme',fonte})
  const yesterday = new Date(now-86_400_000-2000).toISOString()
  const view=(uid,sid,is_bot)=>({user_id:uid,session_id:sid,name:'page_view',path:'/',is_bot,created_at:yesterday})
  const base = createOfflineLoader()
  const generation='fixture-15s-kling', owner='previous', render='renderB'
  const claim={id:base('lib/composeClaim.ts').composeClaimId(owner,generation),name:'compose_submission_claim',
    user_id:owner,path:'/api/compose',session_id:generation,metadata:{status:'done',generation_id:generation,quality:'cinematic_ai',duration:15,render_id:render}}
  const constants=base('lib/cinematic/filme15sSemH30212.ts')
  const receipt={id:base('lib/cinematic/filme15sSemH30212Server.ts').idDoSeloDoFilme15s0212(owner,generation),
    name:constants.FILME_15S_MOTOR_EVENTO_0212,user_id:owner,path:'/api/generate-video-cinematic',session_id:generation,
    metadata:{generation_id:generation,versao:constants.FILME_15S_SEM_H3_0212_VERSAO,seconds:15,porta:'pago',cost_basis:'assumed_per_second',engine_used:'kling4',modelo:'kling/v4/pro/image-to-video'}}
  const notes=[film('urlA',8),film('urlB',6,'gemini'),film('urlTeam',10),film('urlHistorical',8),film('urlNoReceipt',6),
    ...['auto','revisor',null].flatMap(fonte=>['urlA','urlB'].map(id=>({...film(id,1,fonte),updated_at:new Date(now).toISOString()})))] // KINEO-ADMIN-NOTA-GEMINI-2612: outra fonte, mesmo mais nova, não entra
  const tables={videos:[{...video('a','new',at,'urlA'),engine_used:'seedance15_fallback',render_id:'renderA'},
    {...video('b',owner,at,'urlB'),render_id:render},video('c','previous',old,'urlOld'),video('d','team',at,'urlTeam'),
    {...video('archive',owner,old,'urlHistorical'),engine_used:'seedance'},video('unknown',owner,old,'urlNoReceipt')],
    film_review_notes:notes,film_review_notes_com_motor:notes,
    profiles:[{id:'new',email:'fixture@example.invalid'},{id:owner,email:'returning@example.invalid'}],events:[view('new','x','false'),view('new','y','false'),view('team','z','false'),view('bad','w','true')]}
  // 02:30 UTC belongs to the preceding São Paulo day. updated_at is the review time.
  for(const [stamp,grades] of [['2026-12-06T02:30:00Z',[3,4,6,7,8,9]],['2026-12-05T02:30:00Z',[2,4,6,5,8]]]) {
    for(const [index,grade] of grades.entries()){
      const id=stamp+'-'+index
      tables.videos.push({...video(id,owner,stamp,id),quality_mode:'cinematic',engine_used:index%2?'h3_max_turbo':'omni'})
      notes.push({...film(id,grade,'gemini'),quando:stamp})
    }
  }
  for (const link of ['unmatched','ambiguous','missing-profile']) notes.push({...film(link,10,'gemini'),quando:'2026-12-05T12:00:00-03:00'})
  tables.videos.push(...[video('dup-a',owner,old,'ambiguous'),video('dup-b',owner,old,'ambiguous'),video('no-owner','unknown-owner',old,'missing-profile')].map(v=>({...v,quality_mode:'cinematic'})))
  tables.events.push(claim,receipt,{name:'compose_submission_claim',metadata:{render_id:'renderA',generation_id:'legacy-generation'}},
    {name:'free_film_engine_used',metadata:{generation_id:'legacy-generation',engine_used:'seedance15_fallback',motor_real:'h3_max_turbo'}})
  const columns=[],value=(row,key)=>key.startsWith('metadata->>') ? row.metadata?.[key.slice(11)] : row[key]
  const db={from(table){
    let items=tables[table]
    if(!items)throw Error(table)
    let projection=''
    const q={select(fields){projection=fields;columns.push(fields);return q},eq(k,v){items=items.filter(x=>value(x,k)===v);return q},not(k,op,v){items=items.filter(x=>x[k]!=null);return q},
      in(k,vs){items=items.filter(x=>vs.includes(value(x,k)));return q},gte(k,v){items=items.filter(x=>Date.parse(x[k])>=Date.parse(v));return q},
      lt(k,v){items=items.filter(x=>Date.parse(x[k])<Date.parse(v));return q},lte(k,v){items=items.filter(x=>Date.parse(x[k])<=Date.parse(v));return q},
      or(filter){if(filter==='fonte.is.null,fonte.neq.auto')items=items.filter(x=>x.fonte!=='auto');return q},order(){return q},
      get data(){return items.map(x=>Object.fromEntries(projection.split(',').map(entry=>{const [name,field]=entry.split(':');return [name,field && !(field.startsWith('metadata') && x.metadata) ? x[name] : value(x,field||name)]})))}}
    return q
  }}
  const make = (name,metadata)=>({id:name,name,created_at:at,path:'/api/stripe/checkout',session_id:'x',user_id:'new',metadata})
  const checkout={eventos:[make('checkout_started',{stripe_session_id:'s1'}),make('checkout_started',{stripe_session_id:'s2'}),
    {...make('checkout_started',{stripe_session_id:'s3',prefetch:true}),session_id:'prefetch'},make('payment_success',{})],
    casa:{contas:new Set(['team']),sessoes:new Set(['house']),ips:new Set()}}
  const real=base('lib/admin/checkoutHonesto.ts')
  const mocks={'./checkoutHonesto':{...real,lerPeriodoCheckout:async()=>checkout},'@/lib/supabase/readAll':{readAll:async f=>({data:f().data})},
    '@/app/api/admin/_shared/mrr':{isNewSubscriberEvent:()=>{throw Error('No subscriptions in fixture')}}}
  const load=createOfflineLoader({mocks,source})
  const accounts=[{id:'new',created_at:at,signup_country:'US'}]
  // Same second on the previous Brasília day and just past the cut.
  const matchingTime = now - 86400000
  for (const offset of [0,1]) {
    const created_at = new Date(matchingTime+offset).toISOString()
    accounts.push({id:'external-'+offset,created_at,signup_country:'US'})
    landings.push(landing('session-'+offset,'false',{created_at}))
  }
  const blocked=new Set(['house']),house=new Set(['team'])
  const rows=base('lib/admin/fluxoPaisComprador.ts').countryFunnel(now,accounts,landings,blocked,[],[])
  const days=await load('lib/admin/readGrowthDays0612.ts').readGrowthDays(db,now,rows,accounts,landings,house,blocked)
  const today=days[0]
  assert.equal(today.first,1);assert.equal(today.firstFromNew,1)
  assert.equal(today.starts,1);assert.equal(today.traffic,1);assert.equal(today.sources.ChatGPT,1)
  assert.equal(today.visits,4);assert.equal(today.bots,2);assert.equal(today.botFamilies.bingbot,1);assert.equal(today.botFamilies['Sem identificação'],1)
  assert.deepEqual(JSON.parse(JSON.stringify(today.engines)),{
    'MiniMax H3 Turbo':{n:1,sum:8}, 'Kling 4.0':{n:1,sum:6}, 'Seedance 1.5':{n:1,sum:8}, 'Sem recibo':{n:1,sum:6}
  },'Cada filme deve usar a nota do Gemini e o motor comprovado')
  assert.equal(today.score,7);assert.equal(today.good,2);assert.equal(today.scored,4)
  assert.ok(!columns.some(s=>s.split(',').includes('ordem')),'Leitura sem coluna de ordenação não comprovada')
  assert.equal(days[1].online,1);assert.equal(days[2].online,0)
  for (const key of ['first','accounts','filteredVisits','starts','newPayers','scored','score']) {
    assert.equal(today.toTime[key],today[key],key+' today must match the same source')
  }
  for (const key of ['accounts','filteredVisits']) {
    assert.equal(days[1][key],2)
    assert.equal(days[1].toTime[key],1,'exclude next millisecond')
  }
  assert.equal(days[2].toTime.score,null,'missing score is not zero')
  return days
}
