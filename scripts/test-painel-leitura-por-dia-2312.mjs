// KINEO-PAINEL-LEITURA-2312 — a leitura das visitas do painel é feita por dia, sem perder nem repetir linha.
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const file = 'lib/admin/fluxoPaisLeitura.ts'
const cutoff = Date.parse('2026-12-23T02:18:00-03:00')
const midnight = Date.parse('2026-12-23T00:00:00-03:00'), dia = 86_400_000
const since = midnight - 20*dia

function banco({failAt}={}) {
  const rows = []
  const add = (at,id) => rows.push({id,name:'landing_session_started',session_id:id,user_id:null,created_at:new Date(at).toISOString(),path:'/',metadata:{country:'US',is_bot:'false'}})
  // Bordas: o primeiro instante, cada virada de dia, o milissegundo anterior e o corte.
  for (let d=0; d<=20; d++) { add(since+d*dia,'virada-'+d); if (d) add(since+d*dia-1,'antes-'+d) }
  add(cutoff,'corte'); add(cutoff+1,'depois'); add(since-1,'fora')
  for (let n=0; n<1500; n++) add(midnight-3*dia+n*1000,'cheio-'+n)
  const log = {reads:[],open:0,peak:0}
  const db = {from(table) {
    let items = table==='events' ? [...rows] : [], from = null, to = null, landing = false, range = [0,999]
    const q = {
      select(){return q}, or(){return q}, in(){items=[];return q}, not(){return q}, limit(){return q}, gt(){return q},
      eq(k,v){landing=v==='landing_session_started';items=items.filter(r=>r[k]===v);return q},
      gte(k,v){from=v;items=items.filter(r=>Date.parse(r[k])>=Date.parse(v));return q},
      lte(k,v){to=v;items=items.filter(r=>Date.parse(r[k])<=Date.parse(v));return q},
      lt(k,v){to=v;items=items.filter(r=>Date.parse(r[k])<Date.parse(v));return q},
      order(k){items.sort((a,b)=>a[k]<b[k]?-1:a[k]>b[k]?1:0);return q}, range(a,b){range=[a,b];return q},
      then(ok,ko){return (async()=>{
        let vez = 0
        if (landing) { vez = log.reads.push({from,to}); log.open++; log.peak=Math.max(log.peak,log.open); await new Promise(r=>setImmediate(r)); log.open-- }
        if (landing && failAt===vez) return {data:null,error:{message:'canceling statement due to statement timeout'}}
        return {data:items.slice(range[0],range[1]+1),error:null}
      })().then(ok,ko)},
    }
    return q
  }}
  return {db,log,esperadas:rows.filter(r=>Date.parse(r.created_at)>=since && Date.parse(r.created_at)<=cutoff).map(r=>r.id).sort()}
}

async function check(mutate = s => s, options) {
  const seen = []
  const base = createOfflineLoader()
  const load = createOfflineLoader({
    source:(path,raw) => path===file ? mutate(raw) : raw,
    mocks:{'./readGrowthDays0612':{readGrowthDays:async(_db,_cut,_rows,_acc,landings)=>{seen.push(...landings.map(l=>l.session_id));return []}},
      '@/lib/supabase/readAll':base('lib/supabase/readAll.ts')},
  })
  const {db,log,esperadas} = banco(options)
  await load(file).readCountryFunnel(db,cutoff,true)
  assert.deepEqual([...seen].sort(),esperadas,'Mesmas visitas, sem falta e sem repetição')
  for (const r of log.reads) assert.ok(Date.parse(r.to)-Date.parse(r.from)<=dia,'Nenhuma leitura cobre mais de um dia')
  assert.ok(log.peak<=4,'No máximo quatro leituras ao mesmo tempo')
  assert.equal(new Set(log.reads.map(r=>r.from)).size,21)
}

await check()
await assert.rejects(check(undefined,{failAt:3}),/statement timeout/,'Falha em um dia nunca vira número parcial')
const troca = (a,b) => s => { assert.ok(s.includes(a),a); return s.replace(a,b) }
await assert.rejects(check(troca("from.lt('created_at',piece.end)","from.lte('created_at',piece.end)")),'Contraprova: virada de dia repetida')
await assert.rejects(check(troca('emLotes(janelasPorDia(start,end), 4,','emLotes([{start,end,last:true}], 4,')),'Contraprova: 21 dias de uma vez')
await assert.rejects(check(troca('janelasPorDia(start,end), 4,','janelasPorDia(start,end), 21,')),'Contraprova: 21 leituras juntas')
console.log('PASS painel lê as visitas por dia: 21 janelas, bordas, dia cheio, falha e 3 contraprovas')
