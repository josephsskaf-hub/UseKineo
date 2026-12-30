// Local: contrato estático. Só no GitHub: PostgreSQL descartável em socket Unix,
// duas conexões, sem URL de banco ou credencial do projeto.
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { execFileSync, spawn } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const sql = name => readFileSync('supabase/migrations/'+name+'.sql','utf8').replaceAll('\r','')
const inicial = sql('20261029011109_kling4_trial_daily_budget')
const vizinha = sql('20261117180000_kling4_trial_clip_longo')
const nova = sql('20261229210000_kling4_trial_settle')
const release = vizinha.slice(vizinha.indexOf('create or replace function public.release_kling4_trial'))
const trava = release.match(/perform pg_catalog\.pg_advisory_xact_lock[^;]+;/)[0]
assert.ok(nova.includes(trava))
assert.match(nova,/security invoker set search_path = ''/)
assert.match(nova,/where user_id=p_user_id and job_id=p_job_id for update/)
assert.match(nova,/where request_day=f.request_day and reserved_milliusd=total/)
assert.match(nova,/revoke all on function public\.settle_kling4_trial\(text,uuid,text\) from public, anon, authenticated;/)
assert.match(nova,/grant execute on function public\.settle_kling4_trial\(text,uuid,text\) to service_role;/)
assert.doesNotMatch(nova,/\bdrop\b|\bdelete\b/i)
console.log('OK contrato estático SQL')
if (process.env.GITHUB_ACTIONS === 'true') await postgres()
else console.log('PostgreSQL reservado ao GitHub')

async function postgres() {
  const raiz='/usr/lib/postgresql'
  const bin=readdirSync(raiz).map(v=>join(raiz,v,'bin')).filter(d=>existsSync(join(d,'initdb')) && existsSync(join(d,'psql'))).at(-1)
  assert.ok(bin,'runner sem PostgreSQL')
  const dir=mkdtempSync(join(tmpdir(),'k4-settle-')), data=join(dir,'pg')
  const cmd=(nome,args)=>execFileSync(join(bin,nome),args,{stdio:'ignore'})
  const query=text=>new Promise((resolve,reject)=>{
    const p=spawn(join(bin,'psql'),['-X','-h',dir,'-p','55436','-U','postgres','-v','ON_ERROR_STOP=1','-qAt','postgres'])
    let out='',err=''
    p.stdout.on('data',d=>out+=d)
    p.stderr.on('data',d=>err+=d)
    p.on('error',reject)
    p.on('close',n=>n===0?resolve(out.trim()):reject(Error(err)))
    p.stdin.end(text)
  })
  let started=false
  try {
    cmd('initdb',['-D',data,'-U','postgres','-A','trust','--no-sync'])
    cmd('pg_ctl',['-D',data,'-w','-o',"-p 55436 -k "+dir+" -c listen_addresses=''","-l",join(dir,'pg.log'),'start'])
    started=true
    // Estrutura e funções reais, sem reexecutar a sequência histórica de migrations.
    await query(`create role service_role bypassrls; create role anon; create role authenticated;
      create table public.events(id uuid primary key,name text,user_id uuid,path text,metadata jsonb);
      grant select,insert,update on public.events to service_role;
      create table public.trial_signup_fingerprints(user_id uuid,fingerprint_hash text);
      grant select on public.trial_signup_fingerprints to service_role;
      ${inicial.slice(inicial.indexOf('create table'),inicial.indexOf('create function public.reserve_kling4_trial'))}
      alter table public.kling4_trial_films add column released_at timestamptz;
      ${vizinha.slice(vizinha.indexOf('create function public.reserve_kling4_trial'),vizinha.indexOf('commit;'))}`)
    await query(nova)
    const id='00000000-0000-4000-8000-000000000012'
    const role=text=>query('set role service_role; '+text)
    const run=(job,op)=>role(`select public.settle_kling4_trial('${job}','${id}','${op}')->>'code';`)
    const dia="(now() at time zone 'UTC')::date"
    const total=()=>role('select reserved_milliusd from public.kling4_trial_days where request_day='+dia)
    const abrir=async job=>{
      assert.equal(await role(`select public.reserve_kling4_trial('${job}','${id}','BR',false)->>'code'`),'ok')
      assert.equal(await role(`select public.record_kling4_trial_film('${job}','${id}','BR','kling4',2355)->>'code'`),'ok')
    }
    for(const r of ['anon','authenticated']) assert.equal(await query(`select has_function_privilege('${r}','public.settle_kling4_trial(text,uuid,text)','EXECUTE')`),'f')
    // As duas quedas cedo não geram movimento extra. Uma corrida cobra ambos.
    const serie=['begin;']
    for(let n=1;n<=30;n++){
      const job='filme-'+n
      serie.push(`select public.reserve_kling4_trial('${job}','${id}','BR',false)->>'code';
        select public.record_kling4_trial_film('${job}','${id}','BR','kling4',2355)->>'code';`)
      if(n===22) serie.push(`select public.settle_kling4_trial('${job}','${id}','reserve_race')->>'code';`)
      serie.push(`select public.settle_kling4_trial('${job}','${id}','${n===22?'both':'omni'}')->>'code';`)
    }
    serie.push('select reserved_milliusd from public.kling4_trial_days; rollback;')
    const resultado=(await role(serie.join('\n'))).split('\n')
    assert.equal(resultado.pop(),'39225')
    assert.deepEqual(resultado,Array(91).fill('ok'))
    await abrir('a')
    assert.equal(await run('a','both'),'unavailable')
    assert.deepEqual((await Promise.all([run('a','omni'),run('a','omni')])).sort(),['ok','unchanged'])
    assert.equal(await run('a','reserve_race'),'unchanged')
    assert.equal(await role(`select public.release_kling4_trial('a','${id}')->>'code'`),'unavailable')
    assert.equal(await total(),'1229')
    assert.equal(await role("select metadata->>'settled_milliusd' from public.events"),'1229')
    for (const [job,op,n] of [['b','cancelled_kling4',1229],['c','cancelled_omni',2355],['d','both',3584],['recusa','rejected_kling4',1229]]) {
      const prev=Number(await total())
      await abrir(job)
      assert.deepEqual((await Promise.all([run(job,'reserve_race'),run(job,'reserve_race')])).sort(),['ok','unchanged'])
      assert.equal(Number(await total()),prev+3584)
      assert.equal(await run(job,'omni'),'unavailable')
      assert.equal(await run(job,op),'ok')
      assert.equal(Number(await total()),prev+n)
    }
    await abrir('e')
    await abrir('f')
    await query('update public.kling4_trial_days set reserved_milliusd=58771')
    assert.deepEqual((await Promise.all([run('e','reserve_race'),run('f','reserve_race')])).sort(),['cap','ok'])
    assert.equal(await total(),'60000')
    await query(`insert into public.kling4_trial_days values (${dia}-1,2355);
      insert into public.kling4_trial_films(user_id,job_id,request_day,reserved_milliusd,engine_used,cost_milliusd,recorded_at)
      values ('${id}','ontem',${dia}-1,2355,'kling4',2355,now());`)
    assert.equal(await run('ontem','omni'),'ok')
    assert.equal(await total(),'60000')
    assert.equal(await role('select reserved_milliusd from public.kling4_trial_days where request_day='+dia+'-1'),'1229')
    console.log('OK PostgreSQL: concorrência, devolução, papéis, meia-noite UTC')
  } finally {
    if(started)cmd('pg_ctl',['-D',data,'-m','immediate','stop'])
    rmSync(dir,{recursive:true,force:true})
  }
}
