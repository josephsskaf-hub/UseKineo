const { spawnSync } = require('node:child_process'), fs=require('node:fs'), path=require('node:path')
const tests=JSON.parse(fs.readFileSync(path.join(__dirname,'partes.json'),'utf8'))[Number(process.argv[2])]
const tags={missing:/ENOENT|cannot find module|ERR_MODULE_NOT_FOUND/i,syntax:/SyntaxError/,import:/Unexpected token|require is not defined|Cannot use import|invalid module/i,network:/OFFLINE_FIXTURE/,undo:/desfaz-|fonte divergente|manifesto divergente|\bsem[A-Z][A-Za-z0-9]+ \(/,wrapper:/loader|offlineModules|test-support|test-helper/,copy:/useUiCopy/,mock:/missing mock|missing stub|mock not found|unmocked|not mocked|no stub|unexpected import/i,template:/fixture|snapshot|mutante|mutant|hash|ancora|âncora/i,path:/did not expect|unexpected|not allowed|unexpected module|blocked import/i,assert:/AssertionError|ERR_ASSERTION/,reference:/ReferenceError/,type:/TypeError:/,verify:/✖|✗|❌|FAIL|FALH|not ok/,history:/fatal: (invalid|bad|ambiguous)|not a valid object/i}
let reds=0
const run=t=>{
  const p=spawnSync(process.execPath,[process.argv[3],'scripts/'+t],{encoding:'utf8',timeout:240000,maxBuffer:32<<20,killSignal:'SIGKILL',env:{...process.env,NODE_OPTIONS:'--require='+path.join(__dirname,'trace.cjs'),CHECK_FILE:t}})
  const s=(p.stdout||'')+'\n'+(p.stderr||'')
  const locs=[...new Set(s.split('\n').flatMap(l=>l.includes('CHECK_AT ')?l.match(/CHECK_AT ([\d/]+)/)?.[1]?.split('/')||[]:l.includes(t+':')? [l.split(t+':')[1].match(/^(\d+)/)?.[1]].filter(Boolean):[]))].slice(0,14)
  const classes=Object.keys(tags).filter(k=>tags[k].test(s))
  const support=[...new Set([...s.matchAll(/(?:\/scripts\/(?:test-support\/)?)([\w.-]+\.[mc]?[jt]s):(\d+)/g)].map(m=>m[1]+':'+m[2]).filter(k=>!k.startsWith(t+':'))) ].slice(0,3)
  const original=[...new Set([...s.matchAll(/(?:fonte divergente |(?:Error|ERROR): [\w.-]+[: ]+[^\n]{0,36})((?:app|lib|components)\/[\w()\/.\[\]-]+\.tsx?)/g)].map(m=>m[1]).filter(f=>fs.existsSync(f)))].slice(0,2)
  const okCount=s.split('\n').filter(l=>/^\s*(ok\b|✓|PASS\b)/i.test(l)).length
  return {support,original,okCount,r:p.status===0?'OK':p.error?'LIMIT':'RED',l:locs.map(Number),c:classes}
}

function counter(t,source){
 if(t==='test-cartoon-link-kids-stories-1012.mjs'){
   return source.replace("sub('href=\"/free-ai-shorts/cartoon\"', 'href=\"/pricing\"')","sub('href=\"/free-ai-shorts/cartoon\" style={{ fontSize:', 'href=\"/pricing\" style={{ fontSize:')")
 }
 if(t==='test-gpt-handoff-verdade.mjs'){
   return source.replace("const fitLine = describeOutcome\\(","const needsDurationReview = row\\.duration_sec > MAX_NEW_FILM_SECONDS\\s+const fitLine = needsDurationReview\\s*\\? 'This saved script was prepared for a longer film\\.[^']+60 seconds\\.'\\s*:\\s*describeOutcome\\(")
 }
 if(t==='test-primeira-tela-home-0912.mjs'){
   return source.replace('useInterfaceLanguage: () => "en",','useInterfaceLanguage: () => "en", useUiCopy: () => en => en,')
 }
 return source
}
for(const t of tests){
 if(!/^test-[\w.-]+\.(?:[cm]?js|[cm]?ts)$/.test(t)) throw Error('list')
 const file=path.join('scripts',t)
 if(!fs.existsSync(file)){console.log('TRIAGE',JSON.stringify({t,r:'ABSENT'}));continue}
 const initial=fs.readFileSync(file,'utf8')
 const first=run(t)
 const alternate=counter(t,initial)
 if(alternate!==initial){
   try{fs.writeFileSync(file,alternate);first.alt=run(t)}finally{fs.writeFileSync(file,initial)}
 }
 console.log('TRIAGE',JSON.stringify({t,...first}))
 if(spawnSync('git',['checkout','--','.']).status!==0)throw Error('isolation')
}
