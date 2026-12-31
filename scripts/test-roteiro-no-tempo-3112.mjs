// Rotas reais, relógio e respostas simulados. Sem serviços externos.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import { world as criarMundo } from './test-support/roteiro3012.mjs'
import { semHistoria3112 } from './test-support/sem-historia-3112.mjs'
const world = fontes => criarMundo({ ...fontes, ...semHistoria3112 })
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const G = 'app/api/generate-script/route.ts', W = 'lib/escritorDoFilme2512.ts', L = 'lib/roteiroPorLetras3112.ts'
const base = f => execFileSync('git',['show','9b8a1b2fa8adbc5474cd3a5f648dc8edf9f01a72:'+f],{encoding:'utf8'}).replaceAll('\r\n','\n')
const old = world({[G]:base(G),[W]:base(W)}), run = world()
const globals = { AbortController,AbortSignal,setTimeout,clearTimeout,console:{warn(){}} }
const load = createOfflineLoader({globals})
const { parseUserScript } = load('lib/scriptParser.ts')
const { contarLetras3112, mesmoPayoff3112 } = load(L)
const text = s => parseUserScript(s).narration
const chars = s => contarLetras3112(text(s))
const prompt = r => r.calls[0].req.messages[0].content
const bytes = r => Buffer.from(JSON.stringify(r))
const site = (a,b) => {
  assert.deepEqual([b.fits,b.minWords,b.maxWords],[a.fits,a.minWords,a.maxWords])
  assert.equal(a.fits,true)
}

const cases = [
  ['Mara','mill','tin'], ['Lila','shop','bag'], ['Nina','farm','box'], ['Rosa','inn','jar'], ['Ella','barn','pot'],
  ['Jane','shed','can'], ['Anna','loft','tub'], ['Lucy','store','case'], ['Sara','yard','bin'], ['Kate','dock','pouch'],
]
const titles = ['HOOK','MICRO REWARD 1','MICRO REWARD 2','MICRO REWARD 3','ESCALATION','RHYTHM','PAYOFF']
function story(seconds, i, long) {
  const [name, place, item] = cases[i]
  const parts = [
    'At the old|ancient '+place+', '+name+' finds|discovers a small|miniature '+item+' full of rare|collectible coins.',
    'Each coin|medallion bears|displays a tiny|minuscule mark|engraving below|underneath the date|timestamp and a red|crimson dot|circle.',
    'She grabs|retrieves a map|chart and sets|positions each coin|medallion on a red|crimson mark|marker.',
    'The dots|inscriptions form|establish a path|route from the front|principal gate|entrance to the well.',
    'She lifts|dislodges a loose|displaced stone|flagstone and spots|discovers a small|miniature fine|ornamental key below|underneath.',
    'It fits|matches the lock|mechanism on a small|miniature chest|strongbox in the back|storage room|chamber.',
    'The chest holds the lost deeds to the '+place+'.',
  ]
  if (seconds >= 35) parts[1] += ' The marks|engravings look|appear like the signs|symbols on the walls|partitions of the old|historic hall|auditorium.'
  if (seconds >= 45) parts[3] += ' The path|route goes|continues past a long|extended row|succession of tall|towering trees|evergreens and ends|terminates at a flat|horizontal rock|boulder. She walks|travels the same|identical path|route with the map|chart in her left hand.'
  if (seconds >= 60) parts[4] += ' The key bears|features a red|crimson mark|engraving on its side|exterior that looks|appears just like the marks|engravings on the coins|medallions. She slowly|methodically rubs|removes the dirt|grime off the key and then|eventually sees|discovers the same|identical date as the date on the last|concluding coin|medallion in the row|sequence.'
  return parts.map((s,j)=>titles[j]+': [Pexels: A hand moves a coin on a map.] '+s.replace(/(\w+)\|(\w+)/g,(_,a,b)=>long?b:a)).join('\n')
}
for (const [seconds,cap] of [[30,490],[35,571],[45,739],[60,988]]) {
  let before = 0, after = 0
  for (let i=0; i<10; i++) {
    const short = story(seconds,i,false), original = story(seconds,i,i<5)
    const args = [seconds,[[original],[short]],{topic:cases[i].join(' ')}]
    const a = await old(...args), b = await run(...args)
    const trace = b.events.find(e=>e.name==='script_written')?.metadata?.teto_em_blocos_0912
    assert.equal(trace?.chamou,i<5)
    assert.equal(trace?.adotada,i<5)
    site(a,b)
    assert.equal(a.script,original)
    assert.equal(b.script,short)
    assert.equal(b.calls.length,i<5 ? 2 : 1)
    assert.ok(prompt(b).includes('Keep '+a.minWords+'-'+a.maxWords+' spoken words within '+cap+' characters'))
    assert.ok(chars(b.script)<=cap)
    before += Number(chars(a.script)/16.8 > seconds)
    after += Number(chars(b.script)/16.8 > seconds)
  }
  assert.deepEqual([before,after],[5,0])
  console.log(seconds+'s',before,'->',after,'/ 10 acima do tempo')
}

const short = story(30,0,false), long = story(30,0,true)
const fail = new Error('offline'), refusal = "I'm sorry, but I can't assist with that request."
function sized(n) {
  const s = short.replace('the old mill','the mill')
  const out = s.replace('tiny','x'.repeat(n-chars(s)+4))
  assert.equal(chars(out),n)
  return out
}

// F36. A voz apresenta a personagem. As marcas visuais não contam como fala.
async function presentation(post) {
  const topic='Mara at the harbor dock'
  function harbor(n, words) {
    const lines = [
      'Mara finds a small box behind a boat at the dock.',
      'Mara takes a map from the box and sees a red dot.',
      'Mara walks past the tall ships and stops at a gate.',
      'Mara sees a mark by the gate and digs in the mud.',
      'Mara pulls a key from the mud and wipes it clean.',
      'Mara puts the key in the lock and turns it to the right.',
      'The gate opens to reveal the lost boat.',
    ]
    const extra=words-lines.join(' ').split(' ').length
    lines[0]=lines[0].replace('small ','very '.repeat(extra)+'small ')
    const s=lines.map((line,i)=>titles[i]+': [Pexels: A boat at the dock.] '+line).join('\n')
    const result=s.replace('small','x'.repeat(n-chars(s)+5))
    assert.equal(chars(result),n)
    return result
  }
  const revised=harbor(436,82).replaceAll('Mara','She').replace(/x{2,}/,m=>m+'xxxxxx')
  for (const words of [83,86]) {
    const first=harbor(606,words)
    const original=await post(30,[[first],[fail]],{topic})
    const rejected=await post(30,[[first],[revised]],{topic})
    assert.equal(rejected.calls.length,2)
    assert.equal(rejected.script,original.script)
    assert.match(text(rejected.script),/\bMara\b/)
    assert.equal(rejected.events.find(e=>e.name==='script_written').metadata.teto_em_blocos_0912.adotada,false)
    const named=revised.replace('She','Mara')
    assert.equal((await post(30,[[first],[named]],{topic})).script,named)
  }
}
await presentation(run)
console.log('F36 · nome na primeira frase, com e sem excesso de palavras')

async function limits(post) {
  for (const n of [470,490,491,505,611]) {
    const answers = [[sized(n)],[sized(490)]]
    const b = await post(30,answers)
    site(await old(30,answers),b)
    assert.equal(b.words,82)
    assert.equal(b.calls.length,n>490?2:1)
    assert.equal(b.script,sized(Math.min(n,490)))
    if (n>490) assert.match(b.calls[1].req.messages.at(-1).content,/shorter words.*490.*PAYOFF/)
  }
}
async function fallback(post) {
  for (const second of [fail,refusal,'',sized(491),short.replace('tiny mark','mark').replace('old mill','mill'),
    short.replace('tiny mark','tiny round mark'),short.replace('Mara','Rita'),short.replace('tiny mark','1991 mark'),
    short.replace('lost deeds','old coins'),short.replace('a tiny','no tiny')]) {
    const answers = [[long],[second]]
    const a = await old(30,answers), b = await post(30,answers)
    site(a,b)
    assert.equal(b.calls.length,2)
    assert.equal(b.script,a.script,String(second).slice(-65))
  }
}
async function speed(post) {
  for (const opts of [{speed:0.92},{topic:'Speed: 0.92\nA lost key'}]) {
    const answers = [[sized(470)],[sized(451)]]
    const r = await post(30,answers,opts)
    site(await old(30,answers,opts),r)
    assert.match(prompt(r),/within 451 characters/)
    assert.equal(r.script,'Speed: 0.92\n'+sized(451))
  }
}
async function budget(post) {
  const small = short.replace(/^MICRO REWARD 1:.*\n/m,'')
  for (const [answers,count] of [[[small,long,short],2],[[fail,refusal,long,short],3],[[refusal,long,short],3],[[fail,long,short],3]]) {
    const b = await post(30,answers.map(a=>[a]))
    assert.equal(b.calls.length,count)
    assert.equal(b.fits,true)
    assert.equal(b.script,answers[count-1])
  }
}
async function time(post) {
  for (const [spent,delay,count,expected] of [[30000,26999,2,short],[30000,27000,2,long],[48000,0,1,long]]) {
    const r = await post(30,[[long,spent],[short,delay]])
    assert.equal(r.calls.length,count)
    assert.equal(r.script,expected)
    assert.equal(r.fits,true)
    if (count===2) assert.ok(r.calls[1].op.timeout<=57000-spent)
  }
  const r = await post(30,[[fail,1000],[long,21000],[short,34999]])
  assert.equal(r.calls.length,3)
  assert.equal(r.calls[2].op.timeout,35000)
  assert.equal(r.script,short)
}
async function unchanged(post,extra) {
  const args = [30,[[long],[short]],extra]
  const a = await old(...args), b = await post(...args)
  assert.ok(bytes(a).equals(bytes(b)),JSON.stringify(extra))
}
for (const extra of [
  {targetSeconds:15},{targetSeconds:90},{engine:'fast'},{aspect:'1:1'},{script_mode:'verbatim'},
  {voice_mode:'characters'},{revisao_3012:'colado'},{series_text_parent:'episode'},
  {topic:long},{topic:text(long)},{topic:'Read this: "The key opens the chest."'},
  ...['Use my exact words','word for word','exactly as written','verbatim','use my text','Do not change a word','Use minhas palavras exatas'].map(t=>({topic:t+' for this short film.'})),
  ...'de fi fr es pt it tr nl pl ru uk ja zh ko ar hi vi'.split(' ').map(language=>({language})),
]) await unchanged(run,extra)
for (const proof of [limits,fallback,speed,budget,time]) await proof(run)
// Se também exceder palavras, a escolha e o corte por frases continuam os do site.
for (const answer of [short, long, fail]) {
  const answers = [[long.replace('the ancient mill','the very ancient mill')],[answer]]
  const a = await old(30,answers), b = await run(30,answers)
  assert.deepEqual([b.script,b.fits,b.calls.length],[a.script,a.fits,2])
  assert.match(b.calls[1].req.messages.at(-1).content,/must lose .*shorter words/s)
}
console.log('F32, bytes, velocidade, falhas, chamadas e prazo OK')

const good = [
  ['Alice ran.','Then Alice ran.'],['Then Alice ran.','Alice ran.'],['Unfortunately, it broke.','Sadly, it broke.'],
  ['Everybody left.','All left.'],['Nevertheless, it ran.','Still, it ran.'],['He cannot.','He can’t.'],
  ['It is cold.','It’s cold.'],['It is one of the oldest.','It is the oldest.'],['He said «yes».','He said „yes“.'],
  ['She said ‘yes’.','She said "yes".'],
]
const bad = [
  ['in Rome','in Paris'],['by Alice','by Eve'],['1997','1998'],['$50','€50'],['3 million','3 billion'],
  ['ten','nine'],['two thousand','two'],['30%','30'],['half','all'],['one coin','coins'],
  ...['no','not','never','without','nobody'].map(w=>[w+' left','left']),
  ['„yes“','„no“'],["'yes'","'no'"],['«yes»','«no»'],['it cannot','it can'],['he won’t','he will'],
]
async function facts({guardaFatos3112}) {
  const first='Mara ran. She hid.'
  assert.equal(guardaFatos3112(first,'She ran. She hid.','mara at the dock'),false)
  assert.equal(guardaFatos3112(first,'She ran. She hid.','','[Pexels: Mara leaves.]'),false)
  assert.equal(guardaFatos3112('Mara ran. Mara hid.','She ran. Mara hid.'),false)
  assert.equal(guardaFatos3112('Mara ran. Mara hid.','Mara ran. She hid.'),true)
  assert.equal(guardaFatos3112('She saw Mara. Mara ran.','She saw her. Mara ran.','Mara'),false)
  assert.equal(guardaFatos3112('It cost $23.','It cost $32.','The $23 key'),false)
  assert.equal(guardaFatos3112('In 1932 it sank. Then it rose.','It sank. In 1932 it rose.','The 1932 sinking'),false)
  assert.ok(guardaFatos3112('Unfortunately, it broke.','Sadly, it broke.','Unfortunately'))
  assert.ok(guardaFatos3112('Alice ran.','Then Alice ran.','alice'))
  for (const [a,b] of good) for (const prefix of ['', 'A bell rang. ']) assert.ok(guardaFatos3112(prefix+a,prefix+b),a)
  for (const [a,b] of bad) assert.ok(!guardaFatos3112(a,b),a)
}
await facts(load(L))
assert.ok(mesmoPayoff3112('PAYOFF: It is safe.  \nCTA: Follow me!',"PAYOFF: It's safe! "))
assert.ok(!mesmoPayoff3112('PAYOFF: It is safe.', 'PAYOFF: It is gone.'))

async function transport(writer) {
  for (const longo of [true,false]) {
    let direct = 0, siteCalls = 0
    const ai = {chat:{completions:{create:async()=>{
      siteCalls++
      if (longo && siteCalls===1) throw fail
      return {choices:[{message:{content:short}}]}
    }}}}
    const {cliente} = writer.escritorDoFilme2512(ai,{userId:'local',longo,vale:false,inicio:Date.now(),
      orcamento:{restantes:2},direto:()=>{direct++;return ai},recusa:()=>false},'off')
    await cliente.chat.completions.create({model:'gpt-4o',messages:[]})
    assert.deepEqual([siteCalls,direct],[longo?2:1,0])
  }
}
await transport(load(W))
let killed = 0
async function mutate(file,from,to,proof) {
  const src = fs.readFileSync(file,'utf8').replaceAll('\r\n','\n')
  assert.equal(src.split(from).length,2,from)
  const changed = src.replace(from,()=>to)
  const post = [transport,language,facts].includes(proof)
    ? createOfflineLoader({globals,source:(f,s)=>f===file?changed:s})(file) : world({[file]:changed})
  await assert.rejects(proof(post),e=>e.code==='ERR_ASSERTION','sobreviveu '+from)
  killed++
}
async function language(m) { assert.equal(m.tetoDoEscritor3112(30,'de','Berlin',null),null) }
await language(load(L))
await mutate(L,'!inicial || nomes.has(t)','!inicial',facts)
await mutate(L,'!inicial || nomes.has(t)','true',facts)
await mutate(L,'if (/^one$/i.test(t)','if (false',facts)
await mutate(L,'pedido.has(chave) || deixas.has(chave)','deixas.has(chave)',facts)
await mutate(L,'deixas.has(chave) || ','',facts)
await mutate(L,'(aberturas.get(t) ?? 0) >= 2','false',facts)
await mutate(L,'!revisao[i]?.includes(t)','!revisao.flat().includes(t)',facts)
await mutate(G,'if (excesso) {','if (excesso && !acima(atual)) {',presentation)
await mutate(L,'no not never without','no not never',facts)
await mutate(L,"idioma !== 'en' || ",'',language)
await mutate(W,'p.orcamento ? cliente : p.direto()','p.direto()',transport)
await mutate(L,'16.8 *','17.8 *',limits)
await mutate(L,'30, 35, 45, 60','15, 35, 45, 60',limits)
await mutate(L,'use my text|','',p=>unchanged(p,{topic:'Use my text for this short film.'}))
await mutate(G,"String(body.script_mode).toLowerCase() !== 'verbatim'","true",p=>unchanged(p,{script_mode:'verbatim'}))
await mutate(G,'Use shorter words','Rewrite',limits)
await mutate(G,'contarLetras3112(fala(script)) > limite','contarLetras3112(fala(script)) >= limite',limits)
await mutate(G,'contarLetras3112(fala(menor)) <= limite','true',fallback)
await mutate(G,'!curtoParaOAlvo(menor)','true',fallback)
await mutate(G,'!acima(menor)','true',fallback)
await mutate(G,'!mesmoPayoff3112(atual, salvo)','false',fallback)
await mutate(G,'!guardaFatos3112(fala(atual), fala(salvo), topic, atual)','false',fallback)
await mutate(G,'typeof body.speed ===','typeof body.ignored ===',speed)
await mutate(G,'restantes: 2','restantes: 3',budget)
await mutate(W,'p.orcamento.restantes++','p.orcamento.restantes += 0',budget)
await mutate(G,'podeEscrever() ? prazoParaReescrever() : null,\n        condensar','35000,\n        condensar',time)
console.log(killed,'mutantes reprovados')
