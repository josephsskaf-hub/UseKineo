import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

async function prova(source, off = false) {
  let t = 0, registro, pedidos = 0, espera = 33700, ok = false
  const historico = [], logs = []
  let aguardando = false, bloqueado = false
  const db = { from: () => ({
    insert: async row => { registro = row.metadata; return {} },
    update: row => ({ eq: async () => { registro = row.metadata; historico.push(registro.musica); return {} } }),
    select: () => ({eq: () => ({maybeSingle: async () => ({data: {metadata: registro}})})}),
  }) }
  const prompt = 'A lighthouse on a quiet island'
  const loader = createOfflineLoader({source, mocks:{'@/lib/pixabayMusic':{},'@/lib/musicDirection':{}},
    env:{FAL_KEY:'mock'}, globals:{AbortController, Date:class extends Date { static now(){return t} },
      console:{warn:(...v)=>logs.push(v)}, setTimeout:(f,ms)=>{if(ms<=2500){t+=ms; f()}}, clearTimeout(){},
      fetch: async (url, opts) => {
        if(opts.method==='POST' && bloqueado) return Response.json({error_type:'rate_limit',error:prompt},{status:429})
        if(opts.method==='POST') return Response.json({request_id:String(++pedidos)})
        if(url.endsWith('/status')) return Response.json(aguardando ? {status:'IN_PROGRESS'} :
          ok ? {status:'COMPLETED'} : {status:'COMPLETED',error:prompt})
        t+=espera-2500
        return ok ? Response.json({audio:{url:'https://ilha'}}) :
          Response.json({detail:[{type:'content_policy_violation',msg:prompt,input:prompt}]},{status:422})
      }}})
  const a=loader('lib/audioNoClique.ts'), l=loader('lib/lyriaMusic.ts')
  const deps={db,agora:()=>t,submeterLyria:l.submeterLyria,esperarLyria:l.esperarLyria}
  const pedido={generationId:'ilha',userId:'A',promptMusica:prompt,voz:null,cenas:[]}
  const rodar=async(d=deps)=>a.executarAquecimento(d,pedido,(await a.reservarAquecimento(db,pedido,t)).registro)
  const ler=(patch={})=>a.musicaAquecida({...deps,generationId:'ilha',prompt,orcamentoMs:45000,dormir:async ms=>{t+=ms},...patch})
  const prazos=[]
  await rodar({...deps,esperarLyria:(job,prazo,motivo)=>{prazos.push(prazo);return l.esperarLyria(job,prazo,motivo)}})
  assert.equal(pedidos,off?1:3,'pedidos durante a filmagem')
  assert.equal(await ler(),off?undefined:'','falha conhecida não dispara outro Lyria')
  assert.equal(t,pedidos*33700)
  if(off) return
  assert.deepEqual(prazos,[150000,150000,150000])
  assert.equal(registro.musica.tentativas,3)
  assert.equal(registro.musica.falha.http,422)
  assert.equal(registro.musica.falha.tipo,'content_policy_violation')
  assert.ok(!JSON.stringify([historico,logs]).includes(prompt))
  assert.deepEqual(historico.filter(m=>m.status==='pendente'&&m.job).map(m=>m.job.requestId),['1','2','3'])
  assert.equal(await ler({prompt:'Ocean'}),undefined)
  registro=null
  assert.equal(await ler(),undefined)
  const inicio=t
  let chamadas=0
  await rodar({...deps,submeterLyria:(...args)=>{chamadas++;return l.submeterLyria(...args)},esperarLyria:async (_,prazo)=>{assert.equal(prazo,inicio+150000);t=prazo;return null}})
  assert.equal(chamadas,1)
  assert.equal(pedidos,4)
  ok=true
  await rodar()
  assert.equal(pedidos,5)
  assert.equal(await ler(),'https://ilha')
  const vivo=id=>({...registro.musica,status:'pendente',url:null,job:{requestId:id,statusUrl:'https://s/status',responseUrl:'https://r'}})
  registro.musica=vivo('a')
  const fim=t+15000, vistos=[]
  assert.equal(await ler({esperarLyria:async (job,prazo)=>{
    if(vistos.length>4){t+=16000;return null}
    vistos.push([job.requestId,prazo])
    t+=3000
    registro.musica=vivo('b')
    return job.requestId==='b'?'https://nova':null
  }}),'https://nova')
  assert.deepEqual(vistos,[['a',fim],['b',fim]])
  let vezes=0
  assert.equal(await ler({esperarLyria:async()=>{vezes++;t+=1000;return null}}),'')
  assert.equal(vezes,1)
  aguardando=true
  const antes=t
  assert.equal(await ler(),'')
  assert.equal(t-antes,15000)
  aguardando=false
  registro.musica={...vivo('c'),job:null,tentativas:1}
  assert.equal(await ler({dormir:async ms=>{t+=ms;registro.musica=vivo('d')},esperarLyria:async()=> 'https://d'}),'https://d')
  registro.musica={...registro.musica,job:null,falha:{http:422,tipo:'http'}}
  const falhou=t
  assert.equal(await ler(),'')
  assert.equal(t,falhou)
  bloqueado=true
  await rodar()
  assert.equal(registro.musica.falha.tipo,'rate_limit')
  assert.equal(registro.musica.falha.http,429)
  assert.equal(registro.musica.tentativas,3)
  assert.ok(!JSON.stringify([historico,logs]).includes(prompt))
  bloqueado=false
  await rodar({...deps,esperarLyria:async(job,prazo,motivo)=>{
    if(job.requestId==='6'){motivo({http:422,tipo:'http'});return null}
    return 'https://ok'
  }})
  assert.equal(registro.musica.tentativas,2)
  assert.equal(registro.musica.falha?.http,422)
  assert.equal(await ler(),'https://ok')
}
await prova()
// Quem não tem catálogo (luto, festa) nunca fica em silêncio: sem a faixa do clique, a montagem gera, como antes de 31/12.
for (const [pronta,catalogo,espera] of [['',false,'gerada'],['',true,'catalogo'],[null,false,null],[undefined,false,'gerada'],['https://faixa',false,'https://faixa']]) {
  let geradas=0
  const m=createOfflineLoader({globals:{console:{log(){},warn(){}}},mocks:{
    '@/lib/musicDirection':{resolveMusicDirection:()=>({source:'theme',emotion:'grief',mood:'emotional',enabled:true,curatedFallback:catalogo})},
    '@/lib/lyriaMusic':{lyriaPromptFor:()=>'texto',getLyriaMusicUrl:async()=>{geradas++;return 'gerada'}},
    '@/lib/pixabayMusic':{getBackgroundMusicUrl:async()=>'catalogo'}}})('lib/musicScore.ts')
  assert.equal(await m.selectMusicForScript({script:'A quiet goodbye',lyriaPronta:async()=>pronta}),espera,'trilha com '+pronta+' e catálogo '+catalogo)
  assert.equal(geradas,espera==='gerada'?1:0)
}
const trocar=(de,para)=>(f,s)=>s.replace(de,para)
await prova(trocar("= 'public'\n", "= 'off'\n"),true)
for(const [de,para] of [
  ['tentativas <= 3','tentativas <= 4'],['tentativas <= 3 && deps.agora() < prazo','tentativas <= 3'],
  ['esperarLyria(job, prazo, motivo)','esperarLyria(job, deps.agora()+150000, motivo)'],
  ['r.musica.prompt_sha === shaDoPrompt(a.prompt)','true'],
  ["catalogo('falhou')","sem('falhou')"],['Math.min(15_000,','Math.min(45_000,'],
  ['job: null, falha','job: null, falha: {}'],['...musica, tentativas, job','...musica, tentativas: 1, job'],
  ['vistos.has(job.requestId)','false'],['vistos.add(job.requestId)','vistos.add("b")'],
  ['vistos.size || m.falha','vistos.size || false'],
  ['body?.error_type','undefined'],['body.status === \'COMPLETED\' ||','false ||'],
  ['detalhe?.type','detalhe?.msg'],['http = res.status','http = 400'],
  ['tipo: tipoDaFal(body,','input: body, tipo: tipoDaFal(body,'],
  ['if (!reg) return sem','if (!reg) return null; if (!reg) return sem'],
  ['if (url) return gravar','if (false) return gravar'],
]){
  let erro
  try { await prova(trocar(de,para)) } catch(e){ erro=e }
  if(erro?.code!=='ERR_ASSERTION'){ console.error('Mutante vivo ou inválido',de,erro?.name);process.exitCode=1 }
}
if (!process.exitCode) console.log('Música, prazos, catálogo e mutantes OK')
