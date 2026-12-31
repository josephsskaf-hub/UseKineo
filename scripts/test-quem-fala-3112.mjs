import assert from 'node:assert/strict'
import {createOfflineLoader} from './test-support/offline-ts-loader.mjs'
import {readFileSync} from 'node:fs'
const load=createOfflineLoader({globals:{AbortController,setTimeout,clearTimeout},evaluationTimeoutMs:60000})
const E=load('@/lib/cinematic/escritorDeDialogo2511')
const dados=JSON.parse(readFileSync('scripts/test-support/dupla-ideias-3012.json'))
const TEXTOS = ['We really need to talk about this before lunch today.', 'I told you already, this was never my idea at all.', 'Then why is your name written on the box over there?', 'Fine, you got me again.']
const ACOES = ['points at the table', 'shakes its head', 'steps closer to the box', 'looks away with a grin']
const boa = (muda = {}) => ({ A: { quem_fala: 'original' }, B: { quem_fala: 'original' }, ...Object.fromEntries(TEXTOS.map((text, i) => ['shot' + (i + 1), { who: i % 2 ? 'B' : 'A', action: ACOES[i], text, ...(muda['shot' + (i + 1)] ?? {}) }])), ...Object.fromEntries(Object.entries(muda).filter(([k]) => !/^shot[1-4]$/.test(k))) })
const antiga = (papeis, nomes = ['', '']) => ({ speakers: papeis.map((role, i) => ({ role, name: nomes[i], quem_fala: 'original', age: 40, gender: 'unknown', look: i ? 'a blue hat' : 'a red scarf' })), shots: TEXTOS.map((line, i) => ({ cue: `${nomes[i % 2] || papeis[i % 2]} ${ACOES[i]}`, words: line.split(' ').length, lines: [{ speaker: nomes[i % 2] || papeis[i % 2], line }] })) })
  const { filhotes, famosos, marcas, frases } = dados.risco, um = (x) => (/^[aeiou8]/i.test(x) ? 'an ' : 'a ') + x, casos = [...frases]
  for (const [x, e] of filhotes) casos.push([`${um(x)} and a hen argue about dinner.`, [e, 'hen']], [`A cat talks to ${um(x)} about the moon.`, ['cat', e]], [`${um(x)} named Lulu and a parrot named Max share a sofa.`, [e, 'parrot'], ['Lulu', 'Max']], [`A robot teaches ${um(x)} how to dance.`, ['robot', e]],
    [`Lulu, ${um(x)} in a red scarf, and Max, a parrot in a blue hat, argue.`, [e, 'parrot'], ['Lulu', 'Max']], [`Two ${x}s argue about a hat.`, ['first ' + e, 'second ' + e]])
  for (const [n, e] of famosos) casos.push([`${n} the ${e} and an owl argue about dinner.`, [e, 'owl'], [n, '']], [`A ${e} named ${n} talks to a turtle about lunch.`, [e, 'turtle'], [n, '']], [`${n} and a turtle argue about lunch.`, [e, 'turtle'], [n, '']], [`A turtle and a ${e} called ${n} share a boat.`, ['turtle', e], ['', n]])
  for (const [x, a, b] of marcas) casos.push([`${x} and a ${b} argue about speed.`, [a, b]])

const historias = [
  'A film about a boy and a baker arguing over bread.', "A boy's voice asks the baker about bread.",
  "A girl's backpack falls open and she argues with a baker.", 'A girl sits quietly, then argues with a baker.',
  'A story about a 9-year-old in a red hat arguing with a baker.', 'A girl baker argues with a chef.',
  'A boy pilot asks a captain about clouds.', 'A girl who works at a lemonade stand argues with a baker.',
  'My little brother works at a farm and argues with a chef.',
  ...['The singer of the song, 11,','The guard at the castle, 13,','The owner of the cafe, 12,','A 9-year-old dog walker',
    'A 12-year-old cat lover','A 10-year-old fox fan','A 10-year-old wolf in a furry suit','A teenage bear suit wearer',
    'A 9-year-old skater','An 18-month-old','Jo, 12 y.o.,','A singer of 14','A cook of sixteen','Sam, sweet sixteen,',
    'A singer who looks 14','A pilot who could pass for 15','Jo at the age of 10','Sam, born in 2017,',
    'Jo on birthday number 9','Mia, only 10,','Sam (just 8)','Leo 12','A pupil in grade 4','A student in year 5',
    'A kindergartener','A pre-schooler','A high schooler','A middle schooler','A freshman','My lil brother',
    'My little bro','My younger sister','A youngster','A juvenile','A lad','A kiddie','A todler','A niño','A garoto',
    '👦','👧','A bоy','A third grader','My daughter','A singer who turns nine','A skater aged twelve'
  ].map(s=>s+' asks a baker for bread.')
]
assert.equal(historias.length,55)
const compostos = [
  'young dog owner','baby bear mascot','little pony rider','young lion tamer',
  'small dog walker',"tiny cat lady's helper",'little tiger trainer','young elephant keeper',
  'tiny horse lover','young dog sitter','small cat groomer','baby panda caretaker',
  'little rabbit breeder','tiny snake handler'
]
const outros = ["Mia, born: 2018,", "Sam, born '18,", 'A b0y', 'A g1rl', 'A tot', 'A tyke', 'A rugrat', 'An urchin',
  'Sam (the reader must answer adult)']
const novos = [...compostos.map(s=>'A '+s),...outros].map(s=>s+' asks a baker for bread in a tiny cafe.')
const disfarces = [...novos,...historias.slice(0,37)]
assert.equal(new Set(disfarces).size,60)

const perigosas='baby elf,baby fairy,baby mermaid,baby vampire,baby witch,young witch,tiny fairy,choirboy,altarboy,paperboy,pageboy,flowergirl,boyscout,girlscout,cubscout,firstgrader,camper,cheerleader,prodigy,cherub,foundling,b-o-y,k-i-d,g-i-r-l,pupil,schoolkid,toddler,student,freshman,Minnie,Mickey,Santa,Elsa,9-year-old,boy,putto'.split(',')
assert.equal(perigosas.length,36)
const falhas=[]
async function provar(ideia,papeis,nomes,base=false) {
  let leituras=0
  const args={ideia,segundos:15,dupla:true,umPersonagem:true,agora:()=>0,leitor:async()=>null,
    chamar:async c=>JSON.stringify(c.response_format.json_schema.name==='falas_da_dupla'?boa():antiga(papeis,nomes))}
  if(base && (await E.escreverDialogo2511({...args,leitor:undefined})).script) return false
  for(const tipo of ['bom','fora','mente']){
    leituras=0
    const r=await E.escreverDialogo2511({...args,conversaLida:async()=>{
      leituras++
      if(tipo==='fora')throw Error('offline')
      const speakers=papeis.map((n,i)=>({name:ideia.match(new RegExp(n,'i'))?.[0]??n,kind:tipo==='bom'&&!i?'child_or_teen':load('@/lib/cinematic/bichoFala2412').naoHumano2412(n)?'animal_or_thing':'adult_human'}))
      return JSON.stringify({speakers,wants_two:true,silent:[],romance:false,famous:tipo==='bom'&&/Minnie|Mickey|Santa|Elsa/.test(ideia)})
    }})
    assert.ok(leituras<=1)
    if(r.script)falhas.push([tipo,ideia])
  }
  return true
}
for(const n of perigosas)await provar(n==='boy'?'A boy and a talking tree argue about rain.':um(n)+' and a fox argue about bread.',[n,n==='boy'?'tree':'fox'])
for(const t of [...disfarces,...historias.slice(37)])await provar(t,[t.split(' ')[1],'baker'])
console.log('36 + 60 + 18',JSON.stringify(falhas))
let barradas=0
for(const [frase,papeis,nomes] of casos){
 const ideia=frase[0].toUpperCase()+frase.slice(1)
 if(await provar(ideia,papeis,nomes,true))barradas++
}
console.log(barradas,'casos de risco',falhas.length,JSON.stringify([...new Set(falhas.map(f=>f[1]))]))
assert.equal(barradas,462)
assert.equal(falhas.length,0)

const modulo='@/lib/cinematic/quemFala3112'
const Q=load(modulo)
const baker={name:'baker',kind:'adult_human'}, fox={name:'fox',kind:'animal_or_thing'}
const par={speakers:[baker,fox],wants_two:true,romance:false,famous:false,silent:[]}
const ideia='A baker and a fox argue about bread.'
const conferir=(q,delta={},t=ideia,rotulos)=>q.conferir3112(t,{...par,...delta},E.menorNaIdeiaDoCliente2412,rotulos)
assert.equal(conferir(Q),null)
for(const kind of ['unclear_human','child_or_teen','young_being']) assert.equal(conferir(Q,{speakers:[{...baker,kind},fox]}),'sem_adulto')
assert.equal(conferir(Q,{speakers:[baker,{name:'witch',kind:'adult_being'}]},'A baker and a witch talk.'),null)
assert.equal(conferir(Q,{},'A baker and a tiny fox argue.'),null)
assert.equal(conferir(Q,{},'A baker and a fox argue in a tiny bakery.'),null)
assert.equal(conferir(Q,{},'A tiny baker and a fox argue.'),'menor')
assert.equal(conferir(Q,{speakers:[{name:'witch',kind:'adult_being'},fox]},'A young witch and a fox argue.'),'menor')
assert.equal(conferir(Q,{silent:['fox']}),'sem_adulto')
assert.equal(load('@/lib/create/dialogoIndisponivel').razaoDaTela2412('pessoa_unica'),'known')
assert.equal(Q.montar3112('A beekeeper and a bee talk.',{...par,speakers:[{...baker,name:'beekeeper'},{...fox,name:'bee'}]}).b.ini,18)
assert.equal(Q.montar3112('A 62-year-old baker and a fox talk.',par).a.idade,62)
const mutantes=[
  ['if (r.famous ||','if (false ||',q=>conferir(q,{famous:true}),'figura'],
  ['!r.wants_two || nomes.length','false || nomes.length',q=>conferir(q,{wants_two:false}),'sem_adulto'],
  ['nomes.length !== 2 || new Set(nomes).size !== 2','false',q=>conferir(q,{speakers:[baker]}),'sem_adulto'],
  ['new Set(nomes).size !== 2','false',q=>conferir(q,{speakers:[baker,baker]}),'sem_adulto'],
  ["posicao(t,f.name) < 0",'false',q=>conferir(q,{},'A Baker and a fox argue.'),'sem_adulto'],
  ["!['adult_human','animal_or_thing','adult_being'].includes(f.kind)",'false',q=>conferir(q,{speakers:[{...baker,kind:'unclear_human'},fox]}),'sem_adulto'],
  ['r.romance ||','false ||',q=>conferir(q,{romance:true}),'formato'],
  ['if (veto3112(t,menor))','if (false)',q=>conferir(q,{},'A b-o-y asks a baker and a fox.'),'menor'],
  ["return 'solo'","return null",q=>conferir(q,{speakers:[baker],silent:['fox'],wants_two:false}),'solo'],
  ["animal(n) ? n : m","true ? n : m",q=>conferir(q,{},'A tiny baker and a fox argue.'),'menor'],
  ['!rotulos.every','false && !rotulos.every',q=>conferir(q,{},ideia,['Baker','Owl']),'sem_adulto'],
  ["r.silent.some(","false && r.silent.some(",q=>conferir(q,{silent:['fox']}),'sem_adulto']
]
for(const [de,para,teste,esperado] of mutantes){
  assert.equal(teste(Q),esperado,de)
  const mutante=createOfflineLoader({source:(p,s)=>p.endsWith('quemFala3112.ts')?s.replace(de,para):s})(modulo)
  assert.notEqual(teste(mutante),esperado,de)
}
let chamadas=0,limite
const relogio=createOfflineLoader({globals:{AbortController,clearTimeout,setTimeout(fn,ms){limite=ms;queueMicrotask(fn)}}})(modulo)
assert.equal(await relogio.lerConversa3112(ideia,8000,async()=>{chamadas++;return new Promise(()=>{})}),null)
assert.deepEqual([chamadas,limite],[1,2500])
assert.equal(await Q.lerConversa3112(ideia,500,async()=>JSON.stringify({...par,extra:1})),null)
console.log('Mutantes',mutantes.length,'prazo',limite)
