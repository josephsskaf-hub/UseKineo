// node scripts/test-roteiro-com-cena-3012.mjs — sem rede, conta, modelo ou banco reais.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const G = 'app/api/generate-script/route.ts', E = 'app/api/expand-script/route.ts', L = 'lib/roteiroComCena3012.ts'
const base = '2b2208f7ef337a8a91746ef7337306668a959fa3'
const antigo = Object.fromEntries([G,E,L].map(r => [r, execFileSync('git', ['show', base + ':' + r], { encoding: 'utf8' }).replace(/\r\n/g, '\n')]))
const load = createOfflineLoader({})
const casa = load('lib/internalAccounts.ts').INTERNAL_EXACT_EMAILS[0]
const planos = [
  'Mara in a blue apron lifts a small copper bowl in the bakery at sunrise.',
  'Mara pours the warm milk into a flour well on the oak bench.',
  'Mara kneads the soft dough against the wooden bench near the window.',
  'Mara shapes a round loaf beside the warm clay oven in the bakery.',
  'Mara slides the last round loaf onto a stone shelf inside the oven.',
  'Mara wraps the golden loaf in a small linen towel by the door.',
  'Mara places the wrapped loaf on the quiet doorstep across the narrow alley.',
]
const titulos = ['HOOK (0-2s)', 'MICRO REWARD 1', 'MICRO REWARD 2', 'MICRO REWARD 3', 'ESCALATION', 'RHYTHM', 'PAYOFF']
const fim = 'The last loaf always goes to the doorstep where Mara once found food.'
function roteiro(n, cenas = planos) {
  const normais = [
    'Why did Mara bake one more loaf than she could sell?',
    'Each morning she mixed fresh milk into the flour by hand.',
    'She kneaded the dough against the old oak bench beside the window.',
    'She shaped one extra loaf after filling every order for the day.',
    'The last loaf went into the oven before the fire burned out.',
    'One more loaf. No price. Just a towel around the crust.',
    fim,
  ]
  const curtas = [
    'Why did Mara always bake one extra loaf?',
    'She mixed fresh milk into the flour in a copper bowl.',
    'She kneaded the dough beside the bakery window.',
    'She shaped another loaf after filling every order.',
    'She slid it inside before the fire went out.',
    'One loaf. No price. Just a linen towel.',
    fim,
  ]
  const extras = [
    'The market had already closed.', 'The copper bowl was nearly empty.', 'Her hands ached.',
    'There were no customers outside.', 'The kitchen filled with smoke.', 'She tied the knot.', '',
  ]
  return titulos.map((h, i) => {
    const fala = n===65 ? curtas[i] : normais[i] + (n===110 && extras[i] ? ' '+extras[i] : '')
    return h + ': ' + (cenas[i] ? '[Pexels: ' + cenas[i] + '] ' : '') + fala
  }).join('\n\n')
}
const ideias = JSON.parse(fs.readFileSync('scripts/test-support/ideias-cena-3012.json','utf8'))
assert.equal(new Set(ideias.map(i=>i.topic)).size,10)
assert.deepEqual(Object.values(Object.groupBy(ideias,i=>i.categoria)).map(a=>a.length),[4,3,2,1])
const pedido = { ...ideias[4], language_chosen: true, cena_inteira: true }
const legado = planos.map(() => 'bread dough')
const cabe = roteiro(82), curto = roteiro(65), comprido = roteiro(110)
const sem = { ...pedido }
delete sem.cena_inteira
const fonte = r => fs.readFileSync(r,'utf8').replace(/\r\n/g,'\n')
const muda = (r, a, b) => {
  assert.equal(fonte(r).split(a).length, 2, 'alvo único ' + a)
  return { [r]: fonte(r).replace(a, () => b) }
}
const chave = (s,m) => s.replace(/^(export const ROTEIRO_COM_CENA_3012: .* = )'[^']+'/m, "$1'"+m+"'")
const modo = m => ({[L]:chave(fonte(L),m)})

function mundo(fontes = modo("internal"), relogio = {}) {
  let email, fila, chamadas, avisos, tamanho, ms, perfis, plano
  const q = { select:()=>q, eq:()=>q, neq:()=>q, like:()=>q, is:()=>q, gte:()=>q, order:()=>q, limit:()=>q,
    maybeSingle: async()=>({data:{plan:plano, has_paid:plano==='pro'}}), then: ok => ok({count:0,data:[]}) }
  const ai = { chat:{ completions:{ create:async (req,op) => {
    const escritor = /world-class viral|You EXPAND/.test(req.messages[0].content)
    chamadas.push({req,op,escritor})
    if (escritor) ms += Math.min(relogio.demora?.[chamadas.filter(c=>c.escritor).length-1] ?? 0,op.timeout)
    const content = escritor ? fila.shift() : '{"hook_promises_answer":false,"ends_with_concrete_answer":true}'
    if (content instanceof Error) throw content
    return {choices:[{message:{content:content ?? ''}}]}
  }}}}
  const local = createOfflineLoader({
    source: (r,s) => fontes[r] ?? s,
    globals:{ setTimeout,clearTimeout,AbortController,AbortSignal:relogio.signal??AbortSignal, console:{ log(){},warn(...a){avisos.push(a)},error(...a){console.error(...a)} },
      Date: class extends Date { static now(){return 1798632000000+(ms||0)} constructor(...a){super(...(a.length?a:[1798632000000]))} } },
    mocks:{
      'next/server':{ NextResponse:{ json:(body,o)=>({status:o?.status??200,body}) } },
      '@/lib/supabase/server':{createClient:()=>({auth:{getUser:async()=>relogio.parado?new Promise(()=>{}):({data:{user:{id:'offline', email}}})},from:t=>{if(t==='profiles')perfis++;return q}})},
      '@/app/api/admin/_shared/mrr':{isPayingPlan:p=>p==='pro'},
      '@/lib/openai':{openai:ai,OPENAI_SCRIPT_TIMEOUT_MS:35000},
      '@/lib/openaiDireto2512':{openaiDireto2512:()=>ai},
      '@/lib/serverEvents':{writeServerEvent:async e=>{ if(e.metadata?.length_retry) tamanho=JSON.parse(JSON.stringify(e.metadata.length_retry)); return true }},
      '@/lib/openaiAlert':{looksOpenAiQuotaDead:()=>false,looksOpenAiHanging:()=>false},
      '@/lib/safety/contentModeration':{moderateContent:async()=>({ok:true})},
      '@/lib/safety/topicModeration':{moderateTopic:async()=>({ok:true})},
      '@/lib/reverseTrial':{getEffectiveEntitlement:()=>({maxDurationSeconds:null}),TRIAL_ENTITLEMENT_COLUMNS:'plan'},
    }
  })
  return async (body=pedido, respostas=[cabe], conta=casa, rota=G) => {
    ms=0;perfis=0;plano=relogio.plan??'pro';email=conta; fila=[...respostas]; chamadas=[]; avisos=[]; tamanho=null
    const res=await local(rota).POST({json:async()=>body,headers:new Headers()})
    const prompts=chamadas.filter(x=>x.escritor).map(x=>x.req.messages)
    return {ms,perfis,chamadas,bytes:JSON.stringify({chamadas,res,perfis}), ...res, prompts, avisos, tamanho}
  }
}
const original=mundo(antigo), atual=mundo(), off=mundo(modo('off')), publico=mundo(modo('public'))
const externo='test-externo@example.org'
const regra = '12-22 words'
for (const targetSeconds of [15,30,45,60]) {
  const semCampo={...sem,targetSeconds}, ligado={...pedido,targetSeconds}
  const entradas = [roteiro(82,legado),roteiro(82,legado)]
  const a=await original(semCampo,entradas)
  assert.equal(a.status,200)
  assert.ok(a.prompts.length && a.body.script)
  assert.equal((await atual(semCampo,entradas)).bytes,a.bytes)
  assert.equal((await off(ligado,entradas)).bytes,a.bytes)
  const cliente = await original(semCampo,entradas,externo)
  assert.equal((await atual(semCampo,entradas,externo)).bytes,cliente.bytes)
  assert.equal((await off(semCampo,entradas,externo)).bytes,cliente.bytes)
  assert.equal((await publico({...semCampo,cena_inteira:false},entradas)).bytes,a.bytes)
  for (const conta of [casa,externo]) {
    const auto = await publico(semCampo,entradas,conta)
    if (targetSeconds===15) assert.equal(auto.bytes,conta===casa?a.bytes:cliente.bytes)
    else assert.ok(auto.prompts[0][0].content.includes(regra))
  }
  assert.equal((await atual(ligado,entradas,externo)).bytes,(await original(ligado,entradas,externo)).bytes)
  const b=await atual(ligado,entradas)
  if(targetSeconds===15) assert.equal(b.bytes,a.bytes)
  else {
    const s=b.prompts[0][0].content
    assert.ok(s.includes(regra) && !s.includes('2-5 lowercase') && !s.includes('search term'))
    assert.equal(s.replace('camera shot','search term').replace(/FOOTAGE CUE RULES[\s\S]*?FACT SELECTION/,'FACT SELECTION'),a.prompts[0][0].content.replace(/FOOTAGE CUE RULES[\s\S]*?FACT SELECTION/,'FACT SELECTION'))
    assert.ok((await publico(ligado,entradas,externo)).prompts[0][0].content.includes(regra))
  }
  console.log(targetSeconds+' s: pedidos e respostas idênticos à base em internal sem campo, off e comparação da casa. Regra conferida.')
}
for(const x of [{cena_inteira:'true'},{cena_inteira:1},{cena_inteira:false},{engine:'fast'},{engine:'hollywood'},{targetSeconds:90},{aspect:'1:1'},{language:'pt'}]) {
  const b={...pedido,...x}
  assert.equal((await atual(b)).bytes,(await original({...b,cena_inteira:false})).bytes,JSON.stringify(x))
}
const ok=await atual()
assert.equal(ok.body.script,cabe)
assert.ok((await atual({...pedido,como_cliente:true})).prompts[0][0].content.includes(regra))
assert.equal(ok.body.words,82)
assert.equal(ok.prompts.length,1)
const p=load('lib/scriptParser.ts'), tela=load('lib/growth/planoDoFilme.ts')
const edits = tela.cenasDoPlano(cabe)
const editado = tela.montarRoteiroDoPlano(cabe, edits, edits.map((e,i)=>i ? e : {...e,texto:'Why the extra loaf?'}))
assert.deepEqual(Array.from(p.parseUserScript(editado).segments, s=>s.pexelsQuery),planos)
const partes = p.parseUserScript(cabe).segments
const agrupadas = load('lib/cinematic/planoPorParte2412.ts').planosDasPartes2412({
  partes, grupo: [0,1], visualDaCena: planos[0], planoPronto: 'Camera: '+planos[0]
})
assert.deepEqual(Array.from(agrupadas, x=>x.imagem), planos.slice(0,2))
assert.equal(load('lib/cinematic/aberturaSujeito0412.ts').etiquetaSoEntorno0412(planos[0]),false)
const voz=t=>p.parseUserScript(t).narration
assert.equal(voz(cabe),voz(roteiro(82,legado)))
assert.deepEqual(Array.from(tela.cenasDoPlano(cabe),c=>c.visual),planos)
assert.equal(tela.cenasDoPlano(cabe).some(c=>c.texto.includes('Pexels') || c.texto.includes('apron')),false)
for(const f of [load('lib/pedidoCerto.ts').limparPreviaDoRoteiro,load('lib/episodeContinuity.ts').assuntoDoFilme,
  load('lib/linguaPelaEscrita3011.ts').falaSemMarcadores,load('lib/cinematic/finalResposta.ts').entradaDoJuizDoFinal]) {
  assert.deepEqual(f(cabe), f(roteiro(82,legado)))
}
for (const [n,t] of [[65,curto],[82,cabe],[110,comprido]]) assert.equal(voz(t).trim().split(/\s+/).length,n)
const ruim = roteiro(82,['bread dough',planos[1],planos[1], ...planos.slice(3)])
const resposta = cabe.replace(fim,'A different ending.').replace(planos[5],planos[0])
const expande={...pedido,script:curto}
const maior=curto.replace(/(?=\n\nMICRO REWARD 1)/,' The old oven keeps the bread warm until the last bell rings.')
const expandida=maior.replaceAll(/\[Pexels: [^\]]+\]/g,'[Pexels: bread dough]')
const expandir = async (run,b=expande) => run(b,[expandida],casa,E)
async function passagem(run,qual) {
  if(qual==='publico') {
    const pub = run
    for (const b of [sem,{...sem,cena_inteira:false}]) {
      const r=await pub(b,[cabe],externo)
      assert.ok(r.prompts[0][0].content.includes(regra))
      assert.equal(r.prompts[0][0].content.includes('HARD CEILING:'),b.language==='en')
    }
    for (const engine of ['fast','hollywood','omni','kling','veo']) assert.equal((await pub({...sem,engine})).bytes,(await original({...sem,engine})).bytes)
    const x=await pub({...sem,script:curto},[expandida],externo,E)
    assert.equal(x.body.script,maior)
    assert.doesNotMatch(x.prompts[0][0].content,/two to five/)
    assert.equal((await pub({...sem,cena_inteira:false})).bytes,(await original(sem)).bytes)
  }
  if (qual==='tamanho') {
    const novas=planos.map(t=>t.replace('Mara','Nia'))
    const completo=roteiro(82,novas)
    const variado=completo.split('\n\n').map((sec,i)=>{
      const [,h,m,f]=/^([^:]+): (\[[^\]]+\]) (.+)$/.exec(sec)
      const titulo=i===0?h:h+' ('+i+'-'+(i+1)+'s)'
      if(i===0) return m+'\n'+titulo+': '+f
      if(i===1) return m+' '+titulo+': '+f
      if(i===2) return titulo+':\n'+m+'\n'+f
      if(i===3) return titulo+': '+m.replace('beside','\nbeside')+' '+f
      if(i===4) return titulo+'\n'+m+' '+f
      return titulo+': '+m+' '+f
    }).join('\n\n')
    for (const faltam of [1,2,3]) {
      const primeira=cabe.replace('the old oak ',['','the old ','the ',''][faltam])
      for (const parcial of [false,true]) {
        const segunda=parcial?variado.replace('[Pexels: '+novas[5]+'] ','').replace(novas[1],'bread dough'):variado
        const r=await run(pedido,[primeira,segunda])
        assert.deepEqual(r.tamanho,{first_words:82-faltam,retry_words:82,kept:'retry'})
        assert.equal(r.prompts.length,2)
        assert.equal(r.body.words,82)
        assert.equal(voz(r.body.script),voz(cabe))
        assert.deepEqual(Array.from(p.parseUserScript(r.body.script).segments,x=>x.pexelsQuery),
          novas.map((t,i)=>parcial&&[1,5].includes(i)?planos[i]:t))
      }
    }
    const falha=await run(pedido,[curto.replace('RHYTHM','RHYTH'),completo])
    assert.equal(falha.body.script,completo)
  }
  if(qual==='porta') assert.equal((await run(sem)).bytes,(await original(sem)).bytes)
  if(qual==='casa') assert.equal((await run(pedido,[cabe],externo)).bytes,(await original(pedido,[cabe],externo)).bytes)
  if(qual==='aumenta' || qual==='corta') {
    const r=await run(pedido,[qual==='aumenta'?curto:comprido,roteiro(82,qual==='aumenta'?[]:legado)])
    assert.equal(r.prompts.length,2,qual)
    assert.equal(r.body.script,cabe,qual)
  }
  if(qual==='repara') {
    const r=await run(pedido,[ruim,resposta])
    assert.equal(r.prompts.length,2)
    assert.match(r.prompts[1].at(-1).content,/Repair only.*too short.*repeated shot/)
    assert.equal(r.body.script,cabe)
    for(const falha of [ruim,new Error('timeout')]) {
      const volta=await run(pedido,[ruim,falha,cabe])
      assert.equal(volta.prompts.length,2)
      assert.equal(volta.body.script,ruim)
      assert.ok(volta.avisos.some(a=>String(a).includes('unrepaired')))
    }
  }
  if(qual==='expande') {
    const r=await expandir(run)
    assert.equal(r.status,200,JSON.stringify(r.body))
    assert.equal(r.body.script,maior)
    assert.doesNotMatch(r.prompts[0][0].content,/two to five/)
  }
}
await passagem(publico,'publico')
for(const q of ['tamanho','porta','casa','aumenta','corta','repara','expande']) await passagem(atual,q)
assert.equal((await expandir(atual,{...expande, aspect:'1:1'})).bytes,(await expandir(original,{...expande, aspect:'1:1'})).bytes)
assert.equal((await atual(expande,[expandida],externo,E)).bytes,(await original(expande,[expandida],externo,E)).bytes)
assert.equal((await expandir(off)).bytes,(await expandir(original,{...sem,script:curto})).bytes)
assert.equal((await expandir(atual,{...sem,script:curto})).bytes,(await expandir(original,{...sem,script:curto})).bytes)

function conferir(lib) {
  const limite = n => 'Mara lifts ' + 'a '.repeat(n-3) + 'box.'
  for (const n of [10,12,22,26]) assert.equal(lib.conferirPlano3012(limite(n)),null)
  assert.equal(lib.conferirPlano3012(limite(9)),'too short')
  assert.equal(lib.conferirPlano3012(limite(27)),'too long')
  assert.equal(lib.conferirPlano3012('A quiet stone bakery in the soft morning light by the river.'),null)
  assert.equal(lib.conferirPlano3012(limite(10).padEnd(150)),null)
  assert.equal(lib.conferirPlano3012(limite(10).padEnd(151)),'too long')
  assert.ok(lib.problemasDeCena3012(cabe+' [Pexels: stray]').length)
  assert.equal(lib.cenaInteira3012(true,true,30,true,'public',false),false)
  assert.equal(lib.planosCheios3012(roteiro(82,planos.map(()=>limite(10)))),true)
  assert.equal(lib.planosCheios3012(cabe.replace(planos[4],limite(9))),false)
  assert.equal(lib.conferirPlano3012(planos[0].toLowerCase().replace('.','!'),planos[0]),'repeated shot')
  for(const texto of ['on-screen text','subtitles','a sign reads SALE','readable words','a logo'])
    assert.equal(lib.conferirPlano3012('Mara lifts the lid in the empty bakery with '+texto),'readable text')
  assert.equal(lib.preservarCenas3012(cabe,cabe.replace('RHYTHM','ESCALATION')),null)
  assert.equal(lib.preservarCenas3012(cabe,cabe+' [Pexels: stray]'),null)
  assert.equal(lib.corrigirCenas3012(roteiro(82,[]),cabe),cabe)
  assert.equal(lib.corrigirCenas3012(ruim,resposta),cabe)
  for(const campo of [true,false,undefined,1,'true']) {
    for (const casa of [true,false]) {
      assert.equal(lib.cenaInteira3012(campo,casa,30,true,'off'),false)
      assert.equal(lib.cenaInteira3012(campo,casa,30,true,'internal'),casa && campo===true)
      assert.equal(lib.cenaInteira3012(campo,casa,30,true,'public'),!(casa && campo===false))
      assert.equal(lib.cenaInteira3012(campo,casa,30,false,'public'),false)
      assert.equal(lib.cenaInteira3012(campo,casa,15,true,'public'),false)
    }
  }
  assert.equal(lib.cenaInteira3012(true,true,15,true),false)
  assert.equal(lib.cenaInteira3012(true,true,30,false),false)
}
conferir(load(L))
for(const ideia of ideias) {
  const r=await atual({...ideia,language_chosen:true,cena_inteira:true})
  assert.ok(r.prompts[0]?.[0].content.includes(regra),'ideia '+ideia.id+' ficou fora da via')
}
for(const marca of ['a quiet bakery',
    'Mara lifts the lid in the empty bakery with on-screen text.', 'Mara lifts ' + 'a '.repeat(24) + 'box.']) {
  const r=await atual(pedido,[cabe.replace(planos[0],marca),cabe])
  assert.equal(r.prompts.length,2)
  assert.equal(r.body.script,cabe)
}
const rotulado = 'MARA: Where did my bread go?\nIVO: I took it down to the docks.'
const colado = voz(cabe)+' The girl smiled and turned back to her family with her loaf.'
const portas = [ {topic:colado}, {topic:cabe,forceAuthoring:false}, {topic:cabe,forceAuthoring:true},
  {topic:'HOOK: [Pexels: warm kitchen] She opens the oven.'}, {topic:rotulado},{topic:rotulado.replace('\n',' ')}, {voice_mode:'characters'},
  ...['pt','fr','de','es'].map(language=>({language})), {aspect:'16:9'}, {aspect:'1:1'} ]
async function limites(run,q) {
  if(q==='fora') {
    for(const x of portas) {
      const b={...pedido,...x}, respostas=[curto.split('\n\n').filter((_,i)=>i!==5).join('\n\n'),cabe.replace(planos[2],'bread dough')]
      const a=await original({...b,cena_inteira:false},respostas), d=await run(b,respostas)
      assert.equal(a.status,200,JSON.stringify(x))
      assert.ok(a.bytes===d.bytes,'contrato antigo '+JSON.stringify(x))
      if(x.topic===colado) assert.equal(voz(d.body.script),voz(cabe))
    }
  } else if(q==='legado') {
    const antigo=roteiro(65,legado), extra=expandida.replace('HOOK (0-2s):','HOOK (0-2s): [Pexels: oven]')
    for (const x of [{script:antigo},{script:curto.replace(planos[6],'bread dough')},{language:'pt'},{aspect:'16:9'},{voice_mode:'characters'}]) {
      const b={...expande,...x}, respostas=[x.script?extra:maior]
      const a=await original({...b,cena_inteira:false},respostas,externo,E), d=await run(b,respostas,externo,E)
      assert.equal(a.status,200,JSON.stringify(a.body))
      assert.ok(d.bytes===a.bytes,'expansão antiga '+JSON.stringify(x))
    }
  } else if(q==='secoes') {
    const semRitmo=curto.split('\n\n').filter((_,i)=>i!==5).join('\n\n')
    const cheia=cabe.replace(planos[3],'bread dough')
    const r=await run(pedido,[semRitmo,cheia,new Error('tempo')])
    assert.equal(r.body.script,cheia)
    assert.equal(r.tamanho.kept,'retry')
  } else if(q==='verbos') {
    for (const v of 'whispers nods glances waits listens laughs weeps sighs gasps shivers exits speaks talks sings prays plays reads studies sips tastes smells gestures greets bows lifts kneads shapes slides wraps places pours'.split(' ')) {
      const t=cabe.replace(planos[1],'Mara '+v+' beside the old copper kettle near the bakery window.')
      const r=await run(pedido,[t])
      assert.equal(r.body.script,t,v)
      assert.equal(r.prompts.length,1,v)
    }
  } else if(q==='prazo') {
    for(const language of ['pt','en']) for(const x of [{},{topic:colado},{engine:'cinematic_ai',forceAuthoring:true},{targetSeconds:35},{engine:'hollywood'}]) {
      const r=await run({...pedido,...x,language},[curto,ruim,cabe])
      assert.ok(r.ms<=45000 && r.prompts.length<=2 && r.status===200,JSON.stringify([x,language,r.ms,r.status,r.prompts.length]))
    }
  } else if(q==='semReparo') {
    const r=await run(pedido,[curto.replace(planos[0],'bread dough').replace(planos[2],planos[1]),ruim,cabe])
    assert.equal(r.prompts.length,2)
    assert.equal(r.body.script,ruim)
  }
}
const cenarios={prazo:{demora:[31000,30000,10000]},semReparo:{demora:[24000,14000,10000]}}
async function travada(fontes) {
  let teto
  const signal={timeout(ms){teto=ms;const c=new AbortController();queueMicrotask(()=>c.abort());return c.signal}}
  const r=await mundo(fontes,{signal,parado:true})()
  assert.equal(r.status,504)
  assert.equal(teto,48000)
  assert.equal(r.chamadas.length,0)
}
for(const m of ['off','internal','public']) await travada(modo(m))
await assert.rejects(travada(muda(G,'AbortSignal.timeout(48_000)','AbortSignal.timeout(58_000)')),{code:'ERR_ASSERTION'})
for(const run of [atual,publico,off]) for(const q of ['fora','legado']) await limites(run,q)
for(const q of ['secoes','verbos','prazo','semReparo']) await limites(mundo(modo('public'),cenarios[q]),q)
for(const targetSeconds of [30,35,60]) {
  const b={...sem,engine:'cinematic_ai',forceAuthoring:true,targetSeconds}
  assert.ok((await publico(b,[cabe],externo)).prompts[0][0].content.includes(regra))
  assert.ok(!(await mundo(modo('public'),{plan:'free'})(b,[cabe],externo)).prompts[0][0].content.includes(regra))
}
const mutantes=[
  ['confere',L,'&& comRegua &&','&& true &&'],
  ['confere',L,'plano.length > 150','plano.length > 151'],
  ['confere',L,'palavrasDoPlano(p.plano).length >= 10','palavrasDoPlano(p.plano).length >= 9'],
  ['confere',L,'length > secoes.length','length > secoes.length + 1'],
  ['fora',G,'colado.pasted ? null : await (async','false ? null : await (async'],
  ['fora',G,"lerVoiceMode(body.voice_mode) !== 'characters' &&\n          !falasRotuladas2512","true &&\n          !falasRotuladas2512"],
  ['fora',G,'!falasRotuladas2512(topic) && !hasViralMarkers(topic)','true && !hasViralMarkers(topic)'],
  ['fora',G,'!/\\[\\s*pexels\\s*:/i.test(topic)','true'],
  ['legado',E,'!planosCheios3012(original)','false'],
  ['legado',E,"body.voice_mode === 'characters' ||","false ||"],
  ['secoes',L,'return tentativa ? novo : null','return null'],
  ['verbos',L,"if (letras.test(plano)","if (plano.includes('whispers')) return 'verb'\n  if (letras.test(plano)"],
  ['prazo',G,'ESCRITA_MS_3012 = 45_000','ESCRITA_MS_3012 = 57_000'],
  ['semReparo',G,'const prazo = prazoParaReescrever()','const prazo = 35000'],
  ['publico',L,'!(casa && campo === false)','campo === true'],
  ['publico',L,'!(casa && campo === false)','true'],
  ['publico',L,'!(casa && campo === false)','campo !== false'],
  ['publico',E,'if (!isSeedance15(body.engine)','if (body.cena_inteira !== true || !isSeedance15(body.engine)'],
  ['tamanho',L,'const usar = boa ? b : a','const usar = a'],
  ['tamanho',L,'const usar = boa ? b : a','const usar = tentativa ? b : a'],
  ['tamanho',L,'texto.replace(antesDoTitulo, (_, plano, nome) => juntar(nome, plano))','texto'],
  ['tamanho',L,"plano.replace(/\\s+/g, ' ').trim()","plano.trim()"],
  ['confere',L,"modo === 'public'","modo !== 'internal'"],
  ['confere',L,"campo === false","!campo"],
  ['confere',L,'campo === true','Boolean(campo)'],
  ['porta',L,'campo === true','true'],
  ['casa',L,"modo === 'internal' && casa","modo === 'internal'"],
  ['confere',L,'segundos > 15','segundos >= 15'],
  ['confere',L,'&& emBlocos &&','&& true &&'],
  ['confere',L,'palavras.length < 10','palavras.length < 9'],
  ['confere',L,'palavras.length > 26','palavras.length > 27'],
  ['confere',L,'if (letras.test(plano)','if (false'],
  ['confere',L,"if (palavras.join(' ')","if (false && palavras.join(' ')"],
  ['confere',L,'p.nome !== depois[i].nome','false'],
  ['aumenta',G,'preservarCenas3012(script, reescrito, true)','reescrito'],
  ['corta',G,'preservarCenas3012(atual, aparado, true)','aparado'],
  ['expande',E,'preservarCenas3012(original, expandido)','expandido'],
  ['repara',G,'corrigirCenas3012(script, resposta) ?? script','resposta'],
  ['repara',G,'if (erros.length && prazo !== null)','if (false)'],
  ['repara',G,'if (erros.length && prazo !== null)','for (let i=0; i<2 && erros.length && prazo !== null; i++)'],
]
for(const [q,r,a,b] of mutantes) {
  const fontes=muda(r,a,b)
  const mutado=createOfflineLoader({source:(nome,s)=>fontes[nome]??s})(L)
  const pub=['publico','fora','legado','secoes','verbos','prazo','semReparo'].includes(q)
  fontes[L]=chave(fontes[L]??fonte(L),pub?'public':'internal')
  await assert.rejects(async()=>q==='confere'?conferir(mutado):pub&&q!=='publico'?limites(mundo(fontes,cenarios[q]),q):passagem(mundo(fontes),q),
    e=>e.code==='ERR_ASSERTION','mutante vivo: '+a)
}
console.log('OK · '+mutantes.length+'/'+mutantes.length+' mutantes mortos · 10 ideias na via · fala, prévia, fim, expansão e corte')

