import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import ts from 'typescript'
import vm from 'node:vm'
const require = createRequire(import.meta.url)
const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n')
const helper = read('lib/lifecycle/sendReadyOnce1012.ts')
const route = read('app/api/compose/status/[renderId]/route.ts')
const cron = read('app/api/cron/finish-stranded-renders/route.ts')
const statusPost = route.slice(route.indexOf('const emailRes = await'), route.indexOf('if (emailRes && !emailRes.ok)'))
const cronPost = cron.slice(cron.indexOf('async function sendEmail('), cron.indexOf('\n}', cron.indexOf('async function sendEmail(')) + 2)
assert.equal(cron.split('\n').filter(x => x.includes('await sendEmail(') && x.includes('readyText(') && x.includes('{ db: admin, renderId }')).length, 2)
assert.match(route, /else if \(emailRes\) \{[\s\S]+?name: 'video_ready_email_sent'/)
assert.equal((route.match(/name: 'video_ready_email_sent'/g) || []).length, 1)
function load(source) {
  const context = {
    require: name => { assert.equal(name, 'node:crypto'); return require(name) },
    exports: {}, console: { warn() {} }, user: { id: 'u', email: 'offline.invalid' },
    RESEND_API_KEY: 'fake', FROM_EMAIL: 'fake', html: 'x', novo2412: null, // desligado: o e-mail de hoje
    emailFooterText: () => '', unsubscribeHeaders: () => ({}),
    fetch: async (_, opts) => {
      context.posts.push(opts.headers['Idempotency-Key'])
      return new Response('{}')
    }, posts: [],
  }
  const body = source + '\n' + cronPost + '\nexport async function status(mailDb,renderId){' + statusPost + 'return emailRes?.ok === true}\nexport { sendEmail }'
  vm.runInNewContext(ts.transpileModule(body, {compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText, context)
  return {...context.exports, posts:context.posts}
}
function mock() {
  const rows = new Map()
  return {rows,from(table) {
    assert.equal(table,'events')
    const filters = {}
    return {
      select(){return this}, eq(k,v){filters[k]=v; return this},
      async in(k,names){return {data:[...rows.values()].filter(x=>names.includes(x[k]) && x.user_id===filters.user_id && x.metadata.render_id===filters['metadata->>render_id'])}},
      async insert(row){if(rows.has(row.id))return {error:{code:'23505'}};rows.set(row.id,row);return {error:null}},
      delete(){return this},then(resolve){const x=rows.get(filters.id); if(x && x.name===filters.name && x.user_id===filters.user_id)rows.delete(filters.id);resolve({error:null})},
    }
  }}
}
async function race(api,db,reverse){
  const status=()=>api.status(db,'r')
  const rescue=()=>api.sendEmail('offline.invalid','u','x','x','x',{db,renderId:'r'})
  const tasks=reverse?[rescue,status,rescue,status]:[status,status,rescue,rescue]
  const out=await Promise.all(tasks.map(f=>f()))
  assert.equal(api.posts.length,1,'only one provider call')
  assert.equal(out.filter(Boolean).length,1,'only one successful caller')
  assert.equal(api.posts[0],'video-ready/'+api.readyMailId('r'),'shared provider key')
  assert.equal(await status(),false,'lost success stamp is still protected')
  assert.equal(await api.status(db,'different'),true)
  assert.equal(await api.sendEmail('offline.invalid','u','rescue','x','x'),true)
  assert.equal(api.posts.at(-1),undefined)
}
for(const reverse of [false,true]) await race(load(helper),mock(),reverse)
const api=load(helper)
for (const name of ['video_ready_email_sent','stranded_ready_sent','stranded_fast_ready_sent']) {
  const db=mock()
  db.rows.set('old',{user_id:'u',name,metadata:{render_id:'r'}})
  assert.equal(await api.status(db,'r'),false,'prior stamp')
}
for(const bad of [null, {from(){throw Error('offline')}}, {from(){return {select(){return this},eq(){return this},in(){return {error:{}}}}}}]) assert.equal(await api.status(bad,'r'),false)
assert.equal(api.posts.length,0)
for(const code of [429,503,'timeout']){
  const db=mock()
  await api.sendReadyOnce(db,'u','r',async()=>{if(code==='timeout')throw Error('lost');return new Response('',{status:code})})
  assert.equal(await api.status(db,'r'),code===429)
}
for(const [before,after] of [['if (claim.error) {','if (false) {'],["'video-ready/' + id","'bad-key'"]]){
  assert.ok(helper.includes(before))
  await assert.rejects(race(load(helper.replace(before,after)),mock(),false), /only one provider call|shared provider key/)
}
if(process.env.KINEO_READY_PGLITE){
  const {PGlite}=require(process.env.KINEO_READY_PGLITE)
  const pg=new PGlite()
  try{
    await pg.exec('create table events (id uuid primary key, user_id text, name text, metadata jsonb)')
    const db=mock()
    const from=db.from
    db.from=t=>({...from(t),async insert(r){try{await pg.query('insert into events values ($1,$2,$3,$4)',[r.id,r.user_id,r.name,JSON.stringify(r.metadata)]);return {error:null}}catch(e){assert.equal(e.code,'23505');return {error:e}}}})
    await race(load(helper),db,true)
    assert.equal((await pg.query('select * from events')).rows.length,2)
    console.log('PostgreSQL UUID PK verified')
  }finally{await pg.close()}
}
console.log('OK status, both stranded paths, races, old stamps, failure/retry, unrelated rescue, 2 mutants. Offline.')
