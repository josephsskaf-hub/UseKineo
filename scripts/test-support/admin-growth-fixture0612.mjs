import assert from 'node:assert/strict'
import {createOfflineLoader} from './offline-ts-loader.mjs'

export async function checkRead() {
  const now = Date.parse('2026-12-06T09:51:00-03:00')
  const at = new Date(now-10_000).toISOString()
  const old = '2026-09-01T09:00:00-03:00'
  const landing = (sid,bot,extra={})=>({created_at:at,user_id:null,session_id:sid,path:'/',country:'US',is_bot:bot,...extra})
  const landings=[landing('real','false',{source:'chatgpt'}),landing('real','false'),landing('house','false',{user_id:'team'}),landing('bot','true',{bot_family:'bingbot'}),landing('anonbot','true')]
  const video=(id,user_id,created_at,url)=>({id,user_id,created_at,status:'completed',quality_mode:'cinematic_ai',video_url:url,final_video_url:null,engine_used:null})
  const film=(id,score)=>({link:id,nota:score,quando:at,updated_at:at,produto:'filme',ordem:1})
  const yesterday = new Date(now-86_400_000-2000).toISOString()
  const view=(uid,sid,is_bot)=>({user_id:uid,session_id:sid,name:'page_view',path:'/',is_bot,created_at:yesterday})
  const tables={videos:[video('a','new',at,'urlA'),video('b','previous',at,'urlB'),video('c','previous',old,'urlOld'),video('d','team',at,'urlTeam')],
    film_review_notes_com_motor:[film('urlA',8),film('urlB',6),film('urlTeam',10)],
    profiles:[{id:'new',email:'fixture@example.invalid'}],events:[view('new','x','false'),view('new','y','false'),view('team','z','false'),view('bad','w','true')]}
  const db={from(table){
    let items=tables[table]
    if(!items)throw Error(table)
    const q={select(){return q},eq(k,v){items=items.filter(x=>x[k]===v);return q},not(k,op,v){items=items.filter(x=>x[k]!=null);return q},
      in(k,vs){items=items.filter(x=>vs.includes(x[k]));return q},gte(k,v){items=items.filter(x=>Date.parse(x[k])>=Date.parse(v));return q},
      lt(k,v){items=items.filter(x=>Date.parse(x[k])<Date.parse(v));return q},lte(k,v){items=items.filter(x=>Date.parse(x[k])<=Date.parse(v));return q},
      or(){return q},get data(){return items}}
    return q
  }}
  const make = (name,metadata)=>({id:name,name,created_at:at,path:'/api/stripe/checkout',session_id:'x',user_id:'new',metadata})
  const checkout={eventos:[make('checkout_started',{stripe_session_id:'s1'}),make('checkout_started',{stripe_session_id:'s2'}),
    {...make('checkout_started',{stripe_session_id:'s3',prefetch:true}),session_id:'prefetch'},make('payment_success',{})],
    casa:{contas:new Set(['team']),sessoes:new Set(['house']),ips:new Set()}}
  const base = createOfflineLoader()
  const real=base('lib/admin/checkoutHonesto.ts')
  const mocks={'./checkoutHonesto':{...real,lerPeriodoCheckout:async()=>checkout},'@/lib/supabase/readAll':{readAll:async f=>({data:f().data})},
    '@/app/api/admin/_shared/mrr':{isNewSubscriberEvent:()=>{throw Error('No subscriptions in fixture')}}}
  const load=createOfflineLoader({mocks})
  const accounts=[{id:'new',created_at:at,signup_country:'US'}]
  const blocked=new Set(['house']),house=new Set(['team'])
  const rows=base('lib/admin/fluxoPaisComprador.ts').countryFunnel(now,accounts,landings,blocked,[],[])
  const days=await load('lib/admin/readGrowthDays0612.ts').readGrowthDays(db,now,rows,accounts,landings,house,blocked)
  const today=days[0]
  assert.equal(today.first,1);assert.equal(today.firstFromNew,1)
  assert.equal(today.starts,1);assert.equal(today.traffic,1);assert.equal(today.sources.ChatGPT,1)
  assert.equal(today.visits,4);assert.equal(today.bots,2);assert.equal(today.botFamilies.bingbot,1);assert.equal(today.botFamilies['Sem identificação'],1)
  assert.equal(today.score,7);assert.equal(today.good,1);assert.equal(today.scored,2)
  assert.equal(days[1].online,1);assert.equal(days[2].online,0)
}
