import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import ts from 'typescript'

const require = createRequire(import.meta.url)
function load(file, imports = {}) {
  const { outputText } = ts.transpileModule(fs.readFileSync(file,'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  })
  const exports = {}
  Function('require','exports',outputText)(key => {
    if (key in imports) return imports[key]
    if (key === 'node:crypto') return require(key)
    throw Error('Unmocked import: '+key)
  }, exports)
  return exports
}
const release = load('lib/cinematic/geminiNaEsteiraChave2511.ts')
const labels = load('lib/engineLabel.ts', { './cinematic/nomeMotor0201': load('lib/cinematic/nomeMotor0201.ts'), './cinematic/geminiNaEsteiraChave2511':release })
const noteHelpers = load('lib/admin/filmNotes.ts')
const readAll = async build => await build()
const noteReaders = load('lib/admin/filmNotesRead.ts', { '@/lib/supabase/readAll':{readAll}, './filmNotes':noteHelpers })
const helpers = load('lib/admin/filmMonitor.ts', { '../engineLabel':labels, './filmNotes':noteHelpers })
const history = { engine_used:'kling4', motores:['gemini_omni_flash','kling4'] }
assert.equal(helpers.filmEngineProfile('kling4',history).secondary,labels.engineLabelFor(null,'omni'))
assert.equal(helpers.filmEngineProfile('h3_max_turbo',{...history,engine_used:'seedance15_fallback',motores:['gemini_omni_flash','seedance15_fallback']}).engine,'MiniMax H3 Turbo')
assert.equal(helpers.filmEngineProfile('mixed:h3_max,kling4').engineNote.includes('conjunto'),true)
assert.equal(helpers.filmEngineProfile('unknown').engine,null)
assert.equal(helpers.filmEngineProfile('kling4',{...history,motores:['omni','kling4']}).secondary,labels.engineLabelFor(null,'omni'))
assert.equal(helpers.filmEngineProfile('h3_max',history).secondary,null)
for (const invalid of [null, undefined, '', ' ', -1, 11, Infinity, true]) assert.equal(helpers.reviewerScore(invalid),null)
for (const valid of [0, 5.5, 10]) assert.equal(helpers.reviewerScore(String(valid)),valid)
let allowed = false, broken = false, services = 0, haveDb = true
let testHouse = false
const link = 'https://example.invalid/test.mp4'
const v = { id:'a', user_id:'external', topic:'First', video_url:link, render_id:'render-a', engine_used:'kling4', created_at:new Date().toISOString() }
const r = { link, nota:0, fonte:'revisor', defeitos:['Som'], quando:'2026-11-01T11:00:00Z', updated_at:'2026-11-01T11:00:00Z' }
const house = { ...v, id:'house-film', user_id:'house', render_id:null, video_url:'https://example.invalid/house.mp4' }
const houseNote = { ...r, link:house.video_url, fonte:'gemini', nota:2, defeitos:null }
const noProfile = { ...house, id:'unknown-film', user_id:'unknown', video_url:'https://example.invalid/unknown.mp4' }
const unknownNote = { ...houseNote, link:noProfile.video_url, nota:1 }
const calls = []
function read(table) {
  const actions = []
  const builder = { then(resolve) {
    calls.push({table,actions})
    const rows = table==='videos' ? (testHouse?[v,house,noProfile]:[v]) : table==='film_review_notes' ? (testHouse?[r,houseNote,unknownNote]:[r]) : table==='profiles' ? [{id:'external',email:'outside@example.invalid'},{id:'house',email:'house@example.invalid'}] : actions.some(([fn,col,val])=>fn==='eq' && col==='name' && val==='compose_submission_claim') ? [{render:'render-a',generation:'gen-a'}] : actions.some(([fn,col,val])=>fn==='eq' && col==='name' && val==='nota_auto') ? [{session_id:'a',created_at:'2026-11-01T11:01:00Z',nota:3,versao:noteHelpers.FILM_AUTO_NOTE_VERSION}] : [{generation:'gen-a', ...history}]
    const fonte = table==='film_review_notes' && actions.find(([fn,col])=>fn==='eq' && col==='fonte')?.[2]
    return Promise.resolve({ data:broken?null:fonte?rows.filter(row=>row.fonte===fonte):rows, error:broken?{message:'fixture'}:null }).then(resolve)
  }}
  for (const name of ['select','eq','like','or','not','order','limit','in','gte']) builder[name]=(...args)=>{ actions.push([name,...args]);return builder }
  return builder
}
const route=()=>load('app/api/admin/film-monitor/route.ts',{
  'next/server':{ NextResponse:Response },
  '@/lib/supabase/server':{ createClient:()=>({auth:{getUser:async()=>({data:{user:{email:'tester'}}})}}) },
  '../_shared/db':{ isAdminEmail:()=>allowed, serviceClient:()=>{services++;return haveDb?{from:read}:null} },
  '../_shared/mrr':{ isPayingPlan:plan=>plan==='starter'||plan==='basic'||plan==='pro'||plan==='creator'||plan==='studio'||plan==='business'||plan==='autopilot' },
  '@/lib/admin/liveCache': load('lib/admin/liveCache.ts'),
  '@/lib/admin/filmMonitor':helpers,
  '@/lib/admin/filmNotes':noteHelpers,
  '@/lib/admin/filmNotesRead':noteReaders,
  '@/lib/admin/film15Receipts0212':{readFilm15Receipts:async()=>new Map()},
  '@/lib/engineLabel':labels,
  '@/lib/internalAccounts':{isInternalEmail:email=>email==='house@example.invalid'},
  '@/lib/supabase/readAll':{readAll}
}).GET
const get = route()
assert.equal((await get()).status,403)
assert.equal(services,0)
allowed=true
const response=await get()
assert.equal(response.status,200)
assert.match(response.headers.get('cache-control'),/private, no-store/)
const snapshot=await response.json()
// KINEO-ADMIN-NOTA-GEMINI-2612: a nota do revisor antigo aparece à parte e nunca vira a nota do filme.
assert.equal(snapshot.recent[0].score,null)
assert.equal(snapshot.recent[0].defects,null)
assert.equal(snapshot.recent[0].notes.gemini,null)
assert.deepEqual(snapshot.recent[0].notes.claude,{score:0,at:r.updated_at})
assert.equal('auto' in snapshot.recent[0].notes,false)
assert.equal(snapshot.reviews.length,0)
assert.equal(calls.some(c=>c.actions.some(([fn,col,val])=>fn==='eq' && col==='name' && val==='nota_auto')),false)
assert.equal(snapshot.noteStats[0].engines[0].claude.count,1)
const initialReads = calls.length
assert.equal(initialReads,11)
assert.equal(snapshot.recent[0].engine,'Kling 4.0')
assert.equal(snapshot.recent[0].secondary,labels.engineLabelFor(null,'omni'))
assert.equal(helpers.filmEngineProfile('mixed:h3_max,kling4').secondary,'Kling 4.0')
assert.equal(calls.length,initialReads)
for (const c of calls.filter(c=>c.table==='film_review_notes')) {
  assert(c.actions.some(([fn,col,val])=>fn==='eq' && col==='produto' && val==='filme'))
  assert(c.actions.some(([fn,col,val])=>fn==='eq' && col==='fonte' && val==='gemini') || c.actions.some(([fn,expr])=>fn==='or' && (expr==='fonte.is.null,fonte.neq.auto' || expr==='fonte.is.null,fonte.eq.gemini,fonte.eq.revisor')))
}
assert.equal(calls.filter(c=>c.actions.some(([fn,limit])=>fn==='limit' && limit===30)).length,2)
allowed=false
assert.equal((await get()).status,403)
assert.equal(calls.length,initialReads)
allowed=true
testHouse=true
const extra=await (await route()()).json()
assert(extra.recent.some(film=>film.id===house.id))
for (const window of extra.noteStats) {
  assert.deepEqual(window.engines[0].gemini,{count:0,mean:null,eightPlus:0})
  assert.deepEqual(window.engines[0].claude,{count:1,mean:0,eightPlus:0})
}
haveDb=false
assert.equal((await route()()).status,503)
haveDb=true; broken=true
assert.equal((await route()()).status,502)
// A score of zero remains valid. Even if the score is identical, a change
// of source must refresh all windows without waiting a minute.
broken=false; testHouse=false
const realNow=Date.now
let clock=realNow()
Date.now=()=>clock
try {
  const poll=route()
  const original=await (await poll()).json()
  const outra=structuredClone(original)
  outra.recent[0].notes.gemini={score:5,at:null}
  assert.notEqual(helpers.filmNoteRevision(original),helpers.filmNoteRevision(outra))
  const getExternalReads=()=>calls.filter(c=>c.table==='videos' && c.actions.some(([op])=>op==='gte')).length
  const first=getExternalReads()
  assert.ok(first>0)
  clock+=6000
  await poll()
  assert.equal(getExternalReads(),first)
  r.fonte='gemini'
  clock+=6000
  const [updated,parallel]=await Promise.all([poll(),poll()].map(res=>res.then(x=>x.json())))
  assert.equal(getExternalReads(),first+1)
  assert.equal(updated.noteStats[0].engines[0].gemini.count,1)
  assert.equal(updated.noteStats[0].engines[0].gemini.mean,0)
  assert.equal(updated.recent[0].score,0)
  assert.deepEqual(updated.reviews[0].defects,['Som'])
  assert.equal(updated.reviews[0].title,'First')
  assert.deepEqual(updated.noteStats,parallel.noteStats)
} finally { Date.now=realNow; r.fonte='revisor' }
console.log('Admin monitor: access before reads, private cache, source, limits, matching, grade zero and failure paths passed.')

