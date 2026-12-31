// node scripts/test-roteiro-no-tempo-3112.mjs — sem rede, banco ou voz.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { runInNewContext } from 'node:vm'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { world } from './test-support/roteiro3012.mjs'
const G = 'app/api/generate-script/route.ts', E = 'app/api/expand-script/route.ts'
const R = 'lib/cinematic/reguaMultiBloco0912.ts', L = 'lib/roteiroPorLetras3112.ts'
const D = 'lib/cinematic/classicDryRun.ts', C = 'lib/roteiroComCena3012.ts'
const read = f => readFileSync(f,'utf8').replaceAll('\r\n','\n')
const base = f => execFileSync('git',['show','e64a784e2:'+f],{encoding:'utf8',maxBuffer:4e6}).replaceAll('\r\n','\n')
const load = createOfflineLoader()
const {parseUserScript} = load('lib/scriptParser.ts')
const {reguaPorLetras3112, guardaFatos3112} = load(L)
const {classicDryRunReport} = load(D)
const faixa = s => load(R).faixaDoRoteiroEmBlocos0912({segundos:s,palavrasPorSegundo:2.85})
const regua = (segundos=30,opts={}) => reguaPorLetras3112({segundos, emBlocos:true, nosso:true, casa:false, language:'en', ...opts})
const fala = t => parseUserScript(t).narration.replace(/\s+/g,' ').trim()
const bytes = x => Buffer.from(JSON.stringify(x))

// Reutilizar apenas os geradores locais. Nenhum outro ensaio é iniciado aqui.
function fixture(f,start,end,name) {
  const src = read('scripts/test-'+f+'.mjs')
  assert.ok(src.indexOf(start)>=0 && src.indexOf(end)>src.indexOf(start))
  return runInNewContext(src.slice(src.indexOf(start),src.indexOf(end))+'\n'+name, {})
}
const pie = fixture('roteiro-nosso-no-tamanho-3012','const cues','import { world','script')
const bread = fixture('roteiro-com-cena-3012','const planos','const ideias','roteiro')
const lake = fixture('escritor-teto-blocos-0912','const PAYOFF','let pass','roteiro')
let changes=0
for (const [s,teto] of [[30,498],[35,579],[45,747],[60,997]]) {
  const {min,max}=faixa(s), r=regua(s)
  assert.equal(r.teto,teto)
  assert.equal(r.piso({min,max}), Math.ceil(teto*min/max))
  for (const raw of [pie(min),pie(max),bread(82),lake(min),lake(max)]) {
    const n=fala(raw),w=n.split(' ').length
    const {speech_seconds_by:m,segundos}=r.medir(n,w,2.85)
    const delta=+(segundos-w/2.85).toFixed(2)
    console.log(s,w,n.length,m.words,m.letters,delta)
    if (delta>0) changes++
  }
}
assert.equal(changes,16)
for (const [s,real,w,n,v,erro] of [[30,36.6,82,611,1,-.23],[30,29,82,506,1,1.12],
  [35,33.4,96,543,.92,1.73],[45,45.7,129,804,1,2.16],[45,43.6,108,685,.91,1.21],
  [60,53.5,139,912,1,.79],[60,59.7,165,1050,1,2.8],[60,62.2,178,1022,1,-1.37],[60,55.6,170,977,1,2.55]]) {
  const r=regua(s,{speed:v})
  assert.equal(+(r.medir('a'.repeat(n),0,2.85).segundos-real).toFixed(2),erro)
  console.log('medido',s,w,n,erro)
}
for (const language of 'ja zh yue ko th ar he hi ru uk el bg bn ur'.split(' ')) assert.equal(regua(30,{language}),null)
for (const language of 'en es pt fr de it vi'.split(' ')) assert.ok(regua(30,{language}))
for (const opts of [{emBlocos:false},{nosso:false},{modo:'off'},{modo:'internal'}]) assert.equal(regua(30,opts),null)
assert.ok(regua(30,{modo:'internal',casa:true}))
assert.equal(regua(15),null)
assert.equal(regua(90),null)
const citacao='A NASA ouviu Ana dizer “12,5%”.'
assert.equal(regua().contar('  '+citacao.replace(' ','  \n')+' '),citacao.length)
for(const a of ['NASA','Ana','12','dizer “12,5%”']) assert.ok(!guardaFatos3112(citacao,citacao.replace(a,'a')))
assert.ok(guardaFatos3112(citacao,citacao))
assert.ok(!guardaFatos3112('Érica won.', 'She won.', 'Tell the story of Érica'))

// Mesmas contagens da ocorrência, sem fingir conhecer seu texto.
function make(chars,words=82) {
  const t=pie(words).replace('sorts apples','sorts fruit'), n=(t.match(/apples/g)||[]).length
  const extra=chars-fala(t).length
  let i=0
  const s=t.replace(/apples/g,()=> 'a'.repeat(6+Math.floor(extra/n)+Number(i++<((extra%n)+n)%n)))
  assert.equal(fala(s).length,chars)
  assert.equal(fala(s).split(' ').length,words)
  return s
}
const longo=make(611), justo=make(506), cabe=make(495,80), menor=make(550)
const opts={scenes:[{voiceover:fala(longo)}],targetSeconds:30,secondsPerClip:10,verbatim:true,wordsPerSecond:2.85,
  multiBloco:{alvoPalavras:82,maxPalavras:83,imagemUtilSegundos:29.68,tetoSegundos:29.18}}
const report=classicDryRunReport({...opts,letras:regua()})
assert.equal(report.speech_seconds,36.4)
assert.equal(report.speech_seconds_by.words,28.8)
assert.equal(report.speech_seconds_by.letters,36.4)
assert.equal(report.scenes[0].speech_seconds,36.4)
assert.equal(report.pass,false)
const anterior=createOfflineLoader({source:(f,s)=>f===D?base(D):s})(D).classicDryRunReport
assert.equal(anterior(opts).pass,true)
assert.deepEqual(bytes(anterior(opts)),bytes(classicDryRunReport(opts)))
assert.equal(classicDryRunReport({...opts,letras:regua(),scenes:[{voiceover:fala(bread(82))}]}).pass,true)
assert.equal(classicDryRunReport({...opts,letras:regua(),scenes:[{voiceover:fala(make(490,80))}]}).pass,true)
assert.equal(classicDryRunReport({...opts,letras:regua(),scenes:[{voiceover:fala(bread(65))}]}).pass,false)
const mutate=(f,a,b)=>{
  const s=read(f)
  assert.equal(s.split(a).length,2,a)
  return {[f]:s.replace(a,()=>b)}
}
const mode=m=>mutate(L,"ROTEIRO_POR_LETRAS_3112: Modo = 'public'","ROTEIRO_POR_LETRAS_3112: Modo = '"+m+"'")
const run=world()
const event=r=>r.events.find(e=>e.name==='script_written').metadata.teto_em_blocos_0912
async function proof(post) {
  const good=await post(30,[[longo],[cabe.replace(/\[Pexels: [^\]]+\] /g,'')]])
  assert.equal(good.calls.length,2)
  assert.equal(good.script,cabe)
  assert.ok(good.fits)
  assert.equal(event(good).letras.antes,611)
  assert.equal(event(good).letras.depois,495)
  assert.equal(good.minWords,80)
  assert.equal(good.writerLetters,true)
  assert.match(good.calls[0].req.messages[0].content,/83 spoken words and 498 characters/)
  assert.match(good.calls[0].req.messages[0].content,/short, everyday words/)
  assert.equal(good.calls[1].op.maxRetries,0)
  assert.equal((await post(30,[[justo]])).calls.length,1)
  const still=await post(30,[[longo],[menor]])
  assert.equal(still.script,menor)
  assert.equal(still.fits,false)
}
await proof(run)
await proof(world(mutate(C,"'public' = 'internal'","'public' = 'public'")))
const dado=t=>t.replace(/Red a+ a+ a+ a+\b/,'Red NASA data says “42%”')
for(const errado of ['“43%”','NASA','“42%”']) {
  const alterado=errado==='“43%”'?dado(cabe).replace('“42%”',errado):dado(cabe).replace(errado,'news')
  const r=await run(30,[[dado(longo)],[alterado]])
  assert.equal(r.script,dado(longo))
  assert.equal(r.calls.length,2)
}
const semFormato=await run(30,[[fala(longo)],[cabe]])
assert.equal(semFormato.calls.length,2)
assert.equal(semFormato.script,fala(longo))
for (const alt of [new Error('offline'),'', 'just some text', make(625),bread(65),cabe.replace('Mara brings','Lena brings'),cabe.slice(0,-7)]) {
  const out=await run(30,[[longo],[alt]])
  assert.equal(out.calls.length,2)
  assert.equal(out.script,longo)
  assert.equal(out.fits,false)
}
const curto=await run(30,[[bread(65)],[bread(82)]])
assert.equal(curto.script,bread(82))
assert.equal(curto.calls.length,2)
const tarde=await run(30,[[longo,48000],[cabe]])
assert.equal(tarde.calls.length,1)
assert.equal(tarde.script,longo)
assert.equal((await run(30,[[longo,30000],[cabe,27001]])).script,longo)
assert.equal((await run(30,[[justo],[cabe]],{speed:.92})).calls.length,2)
const old=world({[G]:base(G),[E]:base(E),[R]:base(R)})
const off=world(mode('off')), internal=world(mode('internal'))
const args=[30,[[longo],[cabe]]]
for(const fn of [off,internal]) assert.deepEqual(bytes(await fn(...args)),bytes(await old(...args)))
for (const extra of [{targetSeconds:15},{targetSeconds:90},{engine:'fast'},{script_mode:'verbatim'},
  {topic:'Use my exact words for this short film.'},{series_text_parent:'episode'},
  {voice_mode:'characters'}, {topic:bread(82)}, {topic:fala(longo)}, {revisao_3012:'colado'},
  ...'ja zh ko th ar he hi ru'.split(' ').map(language=>({language}))]) {
  assert.deepEqual(bytes(await run(...args,extra)),bytes(await old(...args,extra)),JSON.stringify(extra))
}
for(const f of ['lib/checkoutPricing.ts','lib/durationByEngine.ts','lib/credits/refund.ts']) assert.equal(read(f),base(f))
const sentence=(n,len)=>Array(n).fill('x'.repeat(len)).join(' ')+'.'
const script=sentence(74,4), baseScript=script, expanded=script+' '+sentence(18,9), excess=expanded+' '+sentence(3,12)
const input={script,baseScript,gateWordsPerSecond:2.7,writerMinWords:90,writerMaxWords:95}
const expand=(post,extra={})=>post(35,[[excess]],{...input,...extra},E)
assert.deepEqual(bytes(await expand(run)),bytes(await expand(old)))
const auto=await expand(run,{writerLetters:true})
assert.equal(auto.script,expanded)
assert.equal(auto.calls.length,1)
assert.match(auto.calls[0].req.messages[1].content,/579 characters/)
for (const mutation of [mutate(G,'        letras,\n        piso: faixaNossa.min','        piso: faixaNossa.min'),
  mutate(G,'preservarCenas3012(atual, aparado)','aparado'), mutate(L,'16.8 * velocidade','18 * velocidade'),
  mutate(R,'restantes < l.piso','true')]) {
  await assert.rejects(proof(world(mutation)), assert.AssertionError)
}
console.log('PASS 3112')
