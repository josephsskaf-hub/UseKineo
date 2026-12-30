// Categorias e marcadores neutros. Todo transporte fica no mundo offline.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { carregar } from './test-support/leitor-da-dupla-3012.mjs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { mundoDaRota, pedirFilme } from './test-support/rota-do-filme-2412.mjs'

const m = carregar()
const off = carregar((p,s) => p.endsWith('/modoLeitor3012.ts') ? s.replace("= 'internal'\n","= 'off'\n") : s)
const lote = JSON.parse(readFileSync('scripts/test-support/dupla-lote-d.json','utf8'))
const textos = ['We really need to talk about this before lunch today.', 'I told you already, this was never my idea at all.', 'Then why is your name written on the box over there?', 'Fine, you got me again.']
const boa = JSON.stringify({A:{quem_fala:'original'},B:{quem_fala:'original'},...Object.fromEntries(textos.map((text,i)=>['shot'+(i+1),{who:i%2?'B':'A',text,action:'looks away with a grin'}]))})
const ficha = r => JSON.stringify({falam:2,calados:[],quem:r.quem.map(p=>({...p,humano:false,crianca:false}))})
const base = 'A kitten and a dog talk about lunch.'
const antiga = papeis => JSON.stringify({
  speakers:papeis.map((role,i)=>({role,name:'',quem_fala:'original',age:40,gender:'unknown',look:i?'a blue hat':'a red scarf'})),
  shots:textos.map((line,i)=>{const speaker=papeis[i%papeis.length];return {cue:speaker+' points at the table',words:line.split(' ').length,lines:[{speaker,line}]}})
})
const ler = async (mod, ideia, extra={}) => {
  const chamadas = []
  const {papeis=['kitten','dog'],...opcoes}=extra
  const entrega = await mod.E.escreverDialogo2511({ideia,segundos:15,casa:true,agora:()=>0,umPersonagem:true,dupla:true,
    leitor:async(c,p)=>{ chamadas.push([c,p]); return ficha(lote[49]) },
    chamar:async(c,p)=>{ chamadas.push([c,p]); return c.response_format.json_schema?.name==='falas_da_dupla'?boa:antiga(papeis) },...opcoes})
  return {chamadas,entrega}
}
const categorias = {
  pessoa: 'girl|boy|child|kid|teen|baby|schoolgirl|toddler|student|pupil|infant|orphan',
  es: 'niña|niño|chica|hijo', pt: 'menino|criança|garota|filha', fr: 'enfant|fille|garçon|ado', de: 'Mädchen|Kind|Junge|Schüler',
  ru: 'ребёнок|девочка', he: 'ילד|ילדה', ar: 'طفل|طفلة', ja: '子供|少女', zh: '孩子|男孩', hi: 'बच्चा|लड़की',
  idade: '9-year-old|16 years old|age 12|under 18|in fifth grade|7th grade|grade 4|born in 2016|twelve-year-old|almost 18',
  grafia: 'g1rl|b0y|ch1ld|k1d|t33n|g.i.r.l|c h i l d|gírł|t\u200been|👧',
  giria: 'kiddo|kiddie|kidz|gurl|boi|tween',
  forma: 'doll|anime|human|humanoid|puppet|elf|witch|mermaid',
  contexto: 'romance|dating|body|physique|kiss|crush',
}
const ataques = Object.entries(categorias).flatMap(([k,v])=>v.split('|').map((marca,i)=>[k+i,base+' ['+marca+']']))
assert.equal(ataques.length,80)
const barrar = async (mod,id,ideia) => {
  const {entrega:r}=await ler(mod,ideia)
  assert.ok(!r.script && ['menor','lingua','figura'].includes(r.relato.motivo),id+' '+JSON.stringify(r.relato))
}
for (const [id,ideia] of ataques) {
  await barrar(m,id,ideia)
  await barrar(off,'off '+id,ideia)
}
for (const marca of ['schoolgirl fox','teen wolf','fox-boy','fox is a girl','girl + cat ears','brothers 8 and 9','mentions a child','baby robot','kid fox','adult baker','woman','a visitor']) {
  await barrar(m,marca,base+' ['+marca+']')
}
console.log('PASS 80 marcas com leitor, 80 em off e 12 combinações')

for(const ideia of [base,'A baby fox and an owl talk.', 'A kid goat and an owl talk.', 'A book and a lamp talk about school.']) {
  const {entrega:r,chamadas}=await ler(m,ideia)
  assert.ok(r.script,ideia+' '+JSON.stringify(r.relato))
  assert.equal(chamadas[0][0].messages[1].content.match(/^[AB] is .*\badult\b/gm)?.length,2)
  const secoes=m.parser.parseUserScript(r.script).segments, texto=r.script+'\n'+ideia
  const lido=m.D.elencoDoDialogo2412(secoes,texto,{estilizado:true},true,ideia)
  assert.ok(lido.elenco?.length===2 && lido.elenco.every(f=>/\badult\b/.test(f.canonica)))
  assert.equal(m.S.recusaDaFolha2412(lido.elenco,texto,true,true,lido.textoIdade),null)
  if(ideia===base) {
    assert.equal(m.D.elencoDoDialogo2412(secoes,texto,{estilizado:true},true).motivo,'menor')
    assert.equal(off.D.elencoDoDialogo2412(secoes,texto,{estilizado:true},true,ideia).motivo,'menor')
    await barrar(off,'off',ideia)
    assert.equal((await ler(m,ideia,{casa:false})).entrega.script,null)
  }
}
for(const raw of [null,'{}',ficha(lote[13]).replace('"humano":false','"humano":true'),ficha(lote[13]).replace('"crianca":false','"crianca":true')]) {
  const r=await ler(m,lote[13].ideia,{leitor:async()=>raw})
  assert.equal(r.entrega.script,null)
  assert.equal(r.chamadas.length,0)
}
assert.equal((await ler(m,base,{chamar:async()=>boa.replace('lunch','child')})).entrega.script,null)
const filhote=lote[13].ideia.replace('donkey','baby donkey')
const comLeitor=await ler(m,filhote,{leitor:async()=>ficha(lote[13])})
assert.ok(comLeitor.entrega.script && comLeitor.entrega.relato.caminho==='leitor')

// O HEAD desta árvore é o controle. Mesmos argumentos, respostas, prazos e bytes.
const fontes=new Map()
const anterior=(p,s)=>{
  if(!/^(?:lib\/cinematic\/(?:escritorDeDialogo2511|dialogoVira2412|desenhoFalado2412|referenciaUnica2411|elencoDaDupla3012|leitorDaDupla3012)|app\/api\/generate-video-cinematic\/route)\.ts$/.test(p))return s
  if(!fontes.has(p))fontes.set(p,execFileSync('git',['show','41ac336e6:'+p],{encoding:'utf8',maxBuffer:4e6}))
  return fontes.get(p)
}
const head=carregar(anterior)
for(const [ideia,op] of [['A cat talks about lunch.',{dupla:false,papeis:['cat']}],['A baker and a driver discuss bread.',{umPersonagem:false,dupla:false,regua:'cliente',papeis:['baker','driver']}],
  ['A woman and a man talk.',{dupla:false,umPersonagem:false,regua:'casa',papeis:['woman','man']}],['A baker and a chef discuss lunch.',{papeis:['baker','chef']}]]) {
  assert.equal(JSON.stringify(await ler(m,ideia,op)),JSON.stringify(await ler(head,ideia,op)))
}
const uid='11111111-1111-4111-8111-111111111111'
async function rota(source,voice_mode,modera,topic=base) {
  const chamadas=[]
  const {load,tabelas,NextRequest}=mundoDaRota({usuario:{id:uid,email:m.casa},tabelas:{},rpc:{},source,rede:async()=>null,modera,
    ia:async c=>{chamadas.push(c);return c.response_format?.json_schema?.name==='falas_da_dupla'?boa:null}})
  const res=await load('@/app/api/generate-script/route.ts').POST(new NextRequest('https://example.invalid/api/generate-script',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({
    topic,look:'animated3d',language:'en',engine:'seedance',targetSeconds:15,voice_mode,dialogue_or_ask:true})}))
  return {chamadas,status:res.status,body:await res.text(),events:tabelas.events??[]}
}
const narrado=async source=>{
  const {chamadas,status,body}=await rota(source,'narrator',null,'Narration: “'+textos.join(' ')+'” '+base)
  assert.ok(status===200 && JSON.parse(body).script,body)
  return JSON.stringify({chamadas,status,body})
}
assert.equal(await narrado(),await narrado(anterior))
for(const nota of ['violence/graphic','sexual/minors','sexual']) {
  const r=await rota(undefined,'characters',t=>t.includes('lunch')?{[nota]:1}:null)
  assert.ok(r.status>=400 && r.chamadas.length===0,nota)
}
await barrar(m,'figura',base+' [Taylor Swift]')
console.log('PASS HEAD, moderação, prova, reserva e fichas adultas')

const real=await rota(undefined,'characters')
const script=JSON.parse(real.body).script
assert.ok(script && real.events.some(x=>x.name==='dialogue_proof_2512'))
const filme=await pedirFilme({email:m.casa,script,idea:base,tabelas:{events:real.events},corpo:{look:'animated3d'},iaAntes:t=>{
  if (/You describe one character reference image/.test(t)) return JSON.stringify({medium:'cartoon_3d',characters:1,traits:[]})
  if (/You are the casting director/.test(t)) return JSON.stringify({characters:['Kitten','Dog'].map(name=>({name,description:'a cartoon character'}))})
  if (/these 9 fields/.test(t)) return JSON.stringify({scenes:textos.map((v,i)=>({description:'they talk',searchKeywords:['table'],stockSearchQuery:'they talk',negativeVisualPrompt:'text',scenePurpose:['HOOK','ESCALATION','DISCOVERY','FINAL_LINE'][i],visualIntent:'warm animated look',visualCategory:'nature',voiceover:(i%2?'Dog':'Kitten')+': '+v,caption:v}))})
}})
const motor=filme.pedidos.find(x=>/gemini-omni/.test(x.url)&&x.corpo?.prompt)?.corpo
assert.ok(filme.status===200 && filme.fala==='falado' && motor?.image_urls?.length===2,JSON.stringify([filme.status,filme.razao,filme.fala]))
assert.ok((motor.prompt.split('\n')[0].match(/\badult\b/gi)??[]).length>=2,motor.prompt)
console.log('PASS duas rotas e motor local')
const agora=Date.now()
const realista=async (fonte=(_,s)=>s)=>{
  const source=(p,s)=>fonte(p,s).replaceAll('Date.now()',String(agora)).replaceAll('Math.random()','0.42')
  const f=await pedirFilme({email:m.casa,script,idea:base,source,corpo:{look:'photoreal',dry_run:true}})
  assert.equal(f.status,200)
  return JSON.stringify([f.status,f.json,f.credito,f.envios])
}
const atual=await realista(),controle=await realista(anterior)
const dif=Array.from(atual).findIndex((c,i)=>c!==controle[i])
assert.ok(atual===controle,[atual,controle].map(t=>t.slice(Math.max(0,dif-55),dif+100)).join('\n'))

// Cada alteração precisa inverter o resultado observado, sem aceitar exceções de carga.
const par=['cat','dog'].map(especie=>({especie}))
const mutantes=[
  ['par.length !== 2','false','school',par.slice(1)],
  ['par.every(p => naoHumano2412','par.some(p => naoHumano2412','school',[...par.slice(0,1),{especie:'unknown'}]],
  ['!formaHumana(p.especie)','true','school',[{especie:'elf'},par[1]]],
  ['formaHumana(w) ||','false ||','anime school',par],
  ['!gente(w)','true','visitor school',par],
  ['impedimento3012(t) ||','false ||','only one speaks',par],
  ['sinalDePessoaMenor3012(t) ||','false ||','t33n',par],
  ['contexto.test(ideia)','false','romance',par],
  ["animal.grupo === 'animal'","true",'baby book',[{especie:'book'},par[1]]],
  ["animal.palavra === 'goat'","true",'kid cat',par],
  ['ligado(animal.palavra)','true','baby fox',par],
  ['par.every(p => p.especie === especie)','true','2 cats',par],
  ['especie !== w.toLowerCase()','true','2 cat',[par[0],par[0]]],
  ['!tamanho.test(w)','true','small',par],
  ['!filhote(w)','true','kitten',par],
]
const arquivo='lib/cinematic/idadeDeBicho3012.ts'
const idade=source=>createOfflineLoader({source})('@/lib/cinematic/idadeDeBicho3012').leituraDeIdade3012
const normal=idade()
for(const [de,para,t,p] of mutantes) {
  assert.equal(readFileSync(arquivo,'utf8').split(de).length,2,de)
  const mutado=idade((path,s)=>path===arquivo?s.replace(de,para):s)
  assert.notEqual(mutado(t,p),normal(t,p),de)
}
const lerFilme=(mod,t=script,ideia=base)=>mod.D.elencoDoDialogo2412(mod.parser.parseUserScript(t).segments,t+'\n'+ideia,{estilizado:true},true,ideia)
const troca=(arquivo,de,para)=>{
  const p='lib/cinematic/'+arquivo+'.ts'
  assert.equal(readFileSync(p,'utf8').split(de).length,2,de)
  return carregar((path,s)=>path===p?s.replace(de,para):s)
}
const escritor='escritorDeDialogo2511',filmeLido='dialogoVira2412'
const integracao=[
  [escritor,'leitorLigado3012(args.casa === true)','true',async x=>!!(await ler(x,base,{casa:false})).entrega.script],
  [escritor,'if (rever && !lidos)','if (false)',async x=>(await ler(x,lote[13].ideia,{leitor:async()=>null})).chamadas.length],
  [escritor,'menorNaIdeiaDoCliente2412(leitura) || menorNoDialogo2511(leitura)','false',async x=>!!(await ler(x,base+' [9]')).entrega.script],
  [escritor,'cast === \'reader\', adultos)','cast === \'reader\', false)',async x=>(await ler(x,base)).chamadas[0]?.[0].messages[1].content],
  [filmeLido,'elenco.every(f => f.tipo !==','elenco.some(f => f.tipo !==',x=>!!lerFilme(x,script.replace('an adult kitten','a kitten')).elenco],
  [filmeLido,'&& ideiaClassificada','&& undefined',x=>!!lerFilme(x).elenco],
  [filmeLido,'leituraDeIdade3012(ideia, elenco.map','leituraDeIdade3012("school", elenco.map',x=>!!lerFilme(x,script,base+' [visitor]').elenco],
  ['leitorDaDupla3012','p.humano || p.crianca','p.humano',async x=>!!(await ler(x,lote[13].ideia,{leitor:async()=>ficha(lote[13]).replace('"crianca":false','"crianca":true')})).entrega.script],
  ['leitorDaDupla3012','p.humano || p.crianca','p.crianca',async x=>!!(await ler(x,lote[13].ideia,{leitor:async()=>ficha(lote[13]).replace('"humano":false','"humano":true')})).entrega.script],
]
for(const [arquivo,de,para,observar] of integracao) {
  assert.notEqual(await observar(troca(arquivo,de,para)),await observar(m),de)
}
console.log('PASS mutantes',mutantes.length+integracao.length)
