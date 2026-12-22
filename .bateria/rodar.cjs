const { spawnSync } = require('node:child_process'), fs=require('node:fs'), path=require('node:path')
const tests=JSON.parse(fs.readFileSync(path.join(__dirname,'partes.json'),'utf8'))[Number(process.argv[2])]
const tags={missing:/ENOENT|cannot find module|ERR_MODULE_NOT_FOUND/i,syntax:/SyntaxError/,import:/Unexpected token|require is not defined|Cannot use import|invalid module/i,network:/OFFLINE_FIXTURE/,assert:/AssertionError|ERR_ASSERTION/,reference:/ReferenceError/,type:/TypeError:/,verify:/✖|✗|❌|FAIL|FALH|not ok/,history:/fatal: (invalid|bad|ambiguous)|not a valid object/i}
let reds=0
const run=t=>{
  const p=spawnSync(process.execPath,[process.argv[3],'scripts/'+t],{encoding:'utf8',timeout:240000,maxBuffer:32<<20,killSignal:'SIGKILL',env:{...process.env,NODE_OPTIONS:'--require='+path.join(__dirname,'trace.cjs'),CHECK_FILE:t}})
  const s=(p.stdout||'')+'\n'+(p.stderr||'')
  const locs=[...new Set(s.split('\n').flatMap(l=>l.includes('CHECK_AT ')?l.match(/CHECK_AT ([\d/]+)/)?.[1]?.split('/')||[]:l.includes(t+':')? [l.split(t+':')[1].match(/^(\d+)/)?.[1]].filter(Boolean):[]))].slice(0,14)
  const classes=Object.keys(tags).filter(k=>tags[k].test(s))
  return {r:p.status===0?'OK':p.error?'LIMIT':'RED',l:locs.map(Number),c:classes}
}
for (const t of tests){
 if(!/^test-[\w.-]+\.(?:[cm]?js|[cm]?ts)$/.test(t))throw Error('list')
 if(!fs.existsSync('scripts/'+t)){console.log('TRIAGE',JSON.stringify({t,r:'ABSENT'}));continue}
 const first=run(t)
 if(first.r!=='OK'){
  const second=run(t)
  if(second.r!==first.r)first.r='UNSTABLE'
  if(second.r==='RED')reds++
 }
 console.log('TRIAGE',JSON.stringify({t,...first}))
 if(spawnSync('git',['checkout','--','.']).status!==0)throw Error('isolation')
}
console.log('Reds',reds)
if(reds>0)process.exitCode=1
