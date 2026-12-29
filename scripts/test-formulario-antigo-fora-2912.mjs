// Obra 45 · Os componentes reais, com os serviços e os dados de uma aba simulados.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { ANALISE, CLIQUE, ESCRITOR, FILMES, GERADOR, pessoa, tela } from './test-support/pessoa-na-tela-2712.mjs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const log = console.log.bind(console), falha = console.error.bind(console)
const load = createOfflineLoader()
const viral = load('lib/viralTopics').getViralTopicById('bill-01')
const serie = load('lib/seriesContinuation')
const dominio = 'https://www.usekineo.com'
const preco = 'app/pricing/PricingClient.tsx'
const ideia = 'Uma raposa de papel atravessa o deserto.\nO vento vira a página e revela um oceano.'
const modelo = 'Create a Space Mystery Short about [topic]'
const roteiro = 'A child finds a letter. The ink is still wet. She puts it in a bottle.'
const pronta = 'https://exemplo.test/filme.mp4'
const ativa = '/api/compose/active'
const filme = { state:'rendering', render_id:'render45', quality:'cinematic_ai', duration:35, started_at:new Date().toISOString() }
const paga = { plan:'basic', isCreator:true, hasPaid:true, credits:150, entitlementTier:'creator', filmsDelivered:2, hd1080:true, entitlementsResolved:true, seedance15:true, kineo1:true }
const gratis = { ...paga, plan:'free', isCreator:false, hasPaid:false, credits:10, filmsDelivered:0, entitlementTier:'free', hd1080:false }
const recusada = { ...paga, subscription_status:'past_due', status:'past_due', plan:'starter', isStarter:true, isCreator:false, entitlementTier:'starter' }
const velhas = /Choose a category|2 · Your idea|Welcome to Kineo|No card needed|A freelance editor charges|Go Creator|stay on the free plan|Up to 3 \/ 24h|watermark · no card|Running low|Your Fast previews are free|Create my free Short|You[’']re out of credits|Unlock premium AI engines|Loved your Short|Make more Shorts|Your Short Package|\+25 credits|Published it\?|Paste the link and get paid|Post it, get 20 credits/i
const retiradas = new Set('form boas planos retomar saldo fala limite oferta episodio cota saida inicio previa gratis recentes serie ideia midia texto motor custo entrada espera recon andando pronto recusa postar comprar pacote diario'.split(' '))
const cria = q => '/studio/create?' + new URLSearchParams(q)
const envio = (texto=ideia, extras={}) => cria({studio:1, prompt:texto, engine:'seedance', duration:35, autoanalyze:1, script_mode:'ai', ...extras})
const cadastro = cria({signup:1, prompt:ideia, duration:35, language:'pt', aspect:'16:9', look:'animated3d', script_mode:'verbatim', hd:'1080'})
const modeloUrl = cria({prompt:modelo})
const capturas = {}
function elemento(n,i=0) {
  if (Array.isArray(n)) return n.map(elemento)
  if (!n || typeof n !== 'object') return n
  const { children,ref,...props } = n.props ?? {}
  const tag = typeof n.type === 'string' ? n.type : React.Fragment
  return React.createElement(tag, tag === React.Fragment ? { key:i } : { ...props,key:i }, elemento(children))
}
function capturar(t,nome,raiz) {
  if (!process.argv.includes('--capturas')) return
  capturas[nome] = renderToStaticMarkup(elemento(raiz ?? t.acha((_,tag)=>tag==='main')[0]))
}
const sessao = t => [...t.aba.log.sessao]
const campo = t => t.aba.um(p=>p.id==='cx-ideia','editor do Film')
const gerar = t => t.aba.um(p=>p['data-testid']==='studio-simple-generate','Generate')
const sair = async t => { await t.aba.desmontar(); t.fala() }
const tudo = t => t.acha((_,tag)=>!['script','style'].includes(tag)).map(n=>typeof n.props.children==='string' ? n.props.children : '').join(' ') + t.acha((_,tag)=>['main','dialog','section'].includes(tag)).map(t.texto).join(' ')
function limpo(t) {
  assert.equal(tudo(t).match(velhas)?.[0],undefined)
  assert.deepEqual(t.acha(p=>retiradas.has(p['data-legacy-block']) || p['aria-labelledby']==='upgrade-modal-title' || p['data-conversion-upgrade']!=null).map(n=>n.props['data-legacy-block']),[])
  assert.deepEqual(t.acha(p=>typeof p.href==='string' && /[?&]advanced=1/.test(p.href)),[])
}
function quieto(t) {
  assert.deepEqual(t.pedidos.filter(([p,b])=>[ESCRITOR,ANALISE,FILMES,'/api/compose','/api/generate-video','/api/stripe/checkout'].includes(p) || (b && p.startsWith('/api/stripe/'))),[])
  assert.equal(t.aba.log.pushes.length,0)
}
const novas = (q,conta) => ({initialViralPrompt: q.get('viral_topic') ? viral.prompt : '', initialUserId:'u1', initialChipSeed:.5, refusalNotice:null,
  kineo1Visible:conta.kineo1, fluxoA:true, seedance15:true, filmLook:q.get('look') || undefined, initialVoiceMode:q.get('voice_mode') || undefined, publicLookEntry:true })
async function abrir(url, {conta=paga, dados=[], extra, troca, executar, props, arquivo=GERADOR}={}) {
  const q = new URL(url,dominio).searchParams
  const listeners = new Map()
  const antes = { *[Symbol.iterator]() {
    const ouvir = document.addEventListener
    document.addEventListener = (n,f,...args) => { if(n==='mouseleave') listeners.set(n,f); ouvir(n,f,...args) }
    executar?.()
    yield* dados
  }}
  const m = pessoa(conta.credits)
  m.zera(conta.plan,conta.credits,{}, {has_paid:conta.hasPaid,is_pro:conta.hasPaid,...(!conta.hasPaid?{stripe_subscription_id:null,stripe_customer_id:null}:{})})
  if(conta.subscription_status)m.sub.status=conta.subscription_status
  const t = await tela(m,arquivo,props ?? novas(q,conta),url,async(c,b,u)=>
    (await extra?.(c,b,u)) ?? (c==='/api/credits' || c==='/api/me/credits' || c==='/api/me/plan' ? [conta]
      : c===ativa ? [{state:'none'}]
      : c==='/api/characters' ? [{characters:[{id:'a',name:'Lia',image_url:'https://exemplo.test/lia.jpg'}]}]
      : c==='/api/geo' ? [{ country:'BR', currency:'usd', region:'standard', settlement_currency:'brl' }]
      : c==='/api/videos' ? [{videos:[]}]
      : c===ESCRITOR ? [{script:roteiro}]
      : c===ANALISE ? [{error:'Only the camera setting came through, without the idea. Add the idea text and press Generate.'},400] : null),
    troca,antes)
  await t.assenta(8)
  listeners.get('mouseleave')?.({clientY:-1})
  await t.assenta()
  return t
}
const porta = createOfflineLoader({mocks:{'next/navigation':{redirect: url=>{throw new Error(url)}}}})('app/(dashboard)/generate/page.tsx').default
function legado(query) {
  try { porta({searchParams:query}) } catch(e) { assert.match(e.message,/^\/studio(\/create\?|$)/); return e.message }
  assert.fail('faltou redirecionar')
}
const teste = async (nome, f) => { try{await f(); log('OK · '+nome)}catch(e){falha(nome+' · '+e.stack); erros.push(nome)} }
const erros = []
const vazio = cria({welcome:1})
const email = {create_intent:'trial_best',prompt:ideia,autoanalyze:'1',utm_medium:'email', engine:'seedance',duration:'30',intent_campaign:'trial_email'}
const herdado = [[CLIQUE,JSON.stringify({t:Date.now(),prompt:ideia,engine:'seedance',language:'pt'})]]
const pendente = [['pendingVideoPrompt',ideia]]
const longo = 'The sea reflects the stars. '.repeat(91) + 'Fim.'
const casos = [
  ['cadastro com ideia',cadastro,ideia,{duration:'35',language:'pt',aspect:'16:9',look:'animated3d',script_mode:'verbatim',hd:'1080'}, {conta:paga}],
  ['welcome',vazio,'',{}, {conta:gratis}],
  ['signup',legado({signup:'1'}),''],
  ['Templates',modeloUrl,modelo],
  ['Viral Now',cria({viral_topic:viral.id,autoanalyze:1,duration:45}),viral.prompt,{duration:'45'}],
  ['e-mail',legado(email),ideia,{duration:'30',intent_campaign:'trial_email'},{dados:herdado}],
  ['e-mail sem texto',cria({utm_medium:'email',utm_source:'lifecycle'}),''],
  ['prompt',legado({prompt:ideia,script_mode:'verbatim',duration:'60'}),ideia,{duration:'60',script_mode:'verbatim'}],
  ['prompt extenso',legado({prompt:longo,script_mode:'verbatim',duration:'60'}),longo,{duration:'60',script_mode:'verbatim'}],
  ['topic',cria({topic:modelo,autoanalyze:1,duration:15,voice_mode:'characters',language:'en'}),modelo,{duration:'15',voice_mode:'characters'}, {dados:pendente}],
  ['Pick up where you left off',serie.buildSeriesContinuationHref('The last moon','composer_empty'),serie.buildSeriesContinuationPrompt('The last moon'),{series:'1',continuation_source:'composer_empty'}],
  ['continuação do e-mail',serie.buildSeriesContinuationHref('The last moon','video_ready_email'),serie.buildSeriesContinuationPrompt('The last moon'),{series:'1',continuation_source:'video_ready_email'}],
  ['origem com recusa',modeloUrl,modelo,{}, {props:{...novas(new URL(modeloUrl,dominio).searchParams,paga),refusalNotice:{speechSeconds:12,targetSeconds:35,missingWords:17,suggestedDuration:15,nothingCharged:true,minutesSince:4}}}],
  ['ideia da home','/studio/create',ideia,{}, {dados:pendente}],
  ['texto sem armazenamento',cria({prompt:ideia,engine:'seedance',duration:30,language:'en',language_chosen:1}),ideia,{duration:'30',language_chosen:'1'},{executar:bloquear}],
]
function bloquear() {
  for(const mem of [localStorage,sessionStorage]) for (const k of ['getItem','setItem','removeItem']) mem[k]=()=>{throw Error('storage disabled')}
}
async function entrada([nome,url,texto,esperado={},op={}],troca) {
  const t = await abrir(url,{...op,troca})
  try{
    quieto(t); limpo(t)
    assert.equal(campo(t).props.value,texto, nome+' · texto')
    assert.deepEqual(t.idas,[])
    if(nome==='cadastro com ideia') capturar(t,'cadastro')
    if(nome==='Templates') capturar(t,'templates')
    if(!texto) return
    if(nome==='origem com recusa') assert.match(tudo(t),/17 more words for 35 s/)
    await t.clica(gerar(t))
    if(texto===longo){ assert.equal(t.idas.length,0); assert.ok(t.acha((p,tag)=>tag==='dialog'||p.role==='dialog').length,'texto extenso avisa');quieto(t);limpo(t);return }
    assert.equal(t.idas.length,1,nome+' · só após o clique')
    const destino = new URL(t.idas[0],dominio)
    assert.equal(destino.pathname,'/studio/create')
    for(const [k,v] of Object.entries({prompt:texto,engine:'seedance',studio:'1',...esperado})) assert.equal(destino.searchParams.get(k),v,nome+' · '+k)
  }finally{await sair(t)}
}
const plano = {arquivo:preco,props:{initialBilling:'monthly',siteNovoActive:true,characterLimits:{free:1,trial:1,starter:1,basic:3,pro:5}}}
async function semCredito(conta) {
  const zerada = {...conta, credits:0}
  const t = await abrir(envio(),{conta:zerada})
  let url,dados
  try{
    limpo(t); quieto(t)
    assert.equal(t.idas.length,1)
    url=t.idas[0];dados=sessao(t)
    const u=new URL(url,dominio)
    assert.equal(u.pathname,'/pricing')
    assert.equal(u.origin,dominio)
    assert.ok(!u.searchParams.has('prompt'))
    assert.equal(t.de('/api/stripe/checkout').length,0)
  }finally{await sair(t)}
  const p=await abrir(url,{...plano,dados,conta:zerada})
  try{
    assert.ok(p.acha(x=>x['data-moeda']==='brl').length,'real na compra BR')
    assert.equal(p.acha(x=>x.className==='pc-nota').filter(n=>/Charged in BRL: R\$/.test(p.texto(n))).length,3,'cobrança local nos três cartões')
    quieto(p)
    if(conta===gratis)capturar(p,'sem-credito',p.aba.um(x=>x['data-fluxo-a']==='','planos'))
  }finally{await sair(p)}
}
async function avancado(conta) {
  const t=await abrir(cria({advanced:1,prompt:ideia,engine:'hollywood',autoanalyze:1,signup:1}),{conta})
  try{
    assert.equal(t.acha(p=>p.id==='cx-ideia').length,0)
    assert.equal(t.aba.um((p,tag)=>tag==='textarea','entrada avançada').props.value,ideia)
    for(const botao of ['My footage','My voice','Fast Mode','Lock a character']) assert.ok(tudo(t).includes(botao),botao)
    limpo(t);quieto(t)
  }finally{await sair(t)}
}
async function recusa(conta,ativo=false) {
  let liberar
  const consulta = new Promise(r=>liberar=r)
  const t=await abrir(envio(),{conta,extra:c=> c===ativa && ativo ? consulta : c===ANALISE ? (bloquear(),[{error:'Only the camera setting came through, without the idea. Add the idea text and press Generate.'},400]) : null})
  try{
    const botao = t.acha(p=>p['data-fluxo-filme-criar']==='')[0]
    if(botao) await t.clica(botao)
    liberar([filme]); await t.assenta(8)
    assert.equal(t.de(ANALISE).length,1)
    assert.equal(t.de(FILMES).length,0)
    assert.deepEqual(t.idas,[])
    limpo(t)
    if(ativo) { assert.ok(t.botao(/Check progress/)); assert.match(tudo(t),/camera setting/); return }
    assert.equal(campo(t).props.value,roteiro)
    assert.ok(t.acha(p=>p.role==='alert' && p.className==='fa-aviso').length)
  }finally{liberar([filme]);await sair(t)}
}
async function saldo() {
  let resolve
  const espera = new Promise(r=>resolve=r)
  const t=await abrir(envio(),{extra:c=>c.endsWith('/credits') ? espera : null})
  try{
    assert.ok(t.acha(p=>p['data-fluxo-filme-etapa']==='escrevendo').length)
    quieto(t);limpo(t)
    resolve([{error:'offline'},503]); await t.assenta(10)
    assert.ok(t.botao(/^Try again$/))
    assert.ok(t.acha(p=>p['data-testid']==='autoanalyze-credits-hold').length)
    quieto(t);limpo(t)
  }finally{resolve([paga]);await sair(t)}
}
async function entrega(conta,local=false) {
  let liberar,consulta
  const sonda = new Promise(r=>liberar=r)
  const t=await abrir(cria({signup:1,autoanalyze:1,prompt:ideia}),{conta,
    executar:()=>{globalThis.requestAnimationFrame=window.requestAnimationFrame
      if(local)localStorage.setItem('kineo_active_render_v1:u1',JSON.stringify({userId:'u1',startedAt:Date.now(),renderId:'render45',quality:'cinematic_ai',duration:35,prompt:'Original film'}))},
    extra:(c,b,u)=>c===ativa ? sonda : c==='/api/compose/status/render45' ? (consulta=new URL(u,dominio),[{phase:'done',final_video_url:pronta,video_id:'00000000-0000-4000-8000-000000000045'}]) : null})
  try{
    limpo(t)
    assert.equal(t.acha(p=>p.id==='cx-ideia').length,0)
    liberar([local?{state:'none'}:filme]);await t.assenta()
    if(!local) await t.clica(t.botao(/Check progress/))
    await t.ate(()=>t.acha(p=>p['data-fluxo-a-filme']==='ready').length,'entrega do filme')
    assert.ok(t.acha((p,tag)=>tag==='video' && p.src===pronta).length,'mesmo vídeo')
    if(local)assert.equal(consulta.searchParams.get('topic'),'Original film')
    t.aba.um(p=>p['data-ff-mais']==='','More').props.onToggle({currentTarget:{open:true}})
    await t.assenta()
    quieto(t);limpo(t)
    assert.deepEqual(t.idas,[])
  }finally{liberar([filme]);await sair(t)}
}
async function avisos() {
  const t=await abrir(envio(longo,{script_mode:'verbatim',duration:60}),{conta:paga})
  try {
    assert.equal(campo(t).props.value,longo)
    assert.ok(t.acha((p,tag)=>tag==='dialog'||p.role==='dialog').length,'roteiro longo')
    limpo(t);quieto(t)
  }finally{await sair(t)}
}
async function planosSemMemoria(){
  const t=await abrir(envio(),{conta:{...paga,credits:0},executar:bloquear})
  try{
    assert.deepEqual(t.idas,[])
    assert.equal(campo(t).props.value,ideia)
    assert.ok(t.acha(p=>p.href?.startsWith('/pricing') && p.target==='_blank').length)
    await t.clica(t.botao(/^Keep editing$/))
    assert.equal(campo(t).props.value,ideia)
    quieto(t);limpo(t)
  }finally{await sair(t)}
}
async function acompanhar(){
  let passou,pronto=false
  const timer=globalThis.setInterval
  const t=await abrir(cria({welcome:1,prompt:ideia}),{
    executar:()=>{globalThis.setInterval=(f,ms,...args)=>{ if(ms===10000) passou=f; return timer(f,ms,...args) }},
    extra:c=>c===ativa?[pronto?{state:'completed',video_url:pronta,completed_at:new Date().toISOString()}:filme]:null})
  try{
    assert.ok(t.botao(/Check progress/)); assert.ok(passou)
    pronto=true; passou(); await t.assenta()
    assert.ok(t.acha((p,tag)=>tag==='video'&&p.src===pronta).length,'entrega sem pedir atualização')
    quieto(t); limpo(t)
    await t.clica(t.botao(/^Back to Studio$/))
    assert.equal(campo(t).props.value,ideia)
  }finally{globalThis.setInterval=timer;await sair(t)}
}
async function contraprovas(){
  assert.doesNotMatch(fs.readFileSync('app/api/compose/status/[renderId]/route.ts','utf8'),/\+25 credits/i)
  const caso = casos.find(([nome])=>nome==='Templates')
  await assert.rejects(entrada(caso,['remonta o formulário',GERADOR,"const avancado = porta === 'avancado'","const avancado = true"]),/editor do Film|AssertionError/)
  await assert.rejects(entrada(caso,['volta a faixa',GERADOR,'<StudioNaMoldura entry={entry}','<b>No card needed</b><StudioNaMoldura entry={entry}']),{name:'AssertionError',actual:'No card needed'})
  const viral = casos.find(([nome])=>nome==='topic')
  await assert.rejects(entrada(viral,['perde topic',GERADOR,"searchParams.get('topic') || searchParams.get('ideia')","searchParams.get('ideia')"]),/topic · texto/)
  await assert.rejects(entrada(casos.find(([nome])=>nome==='e-mail'),['aceita autoanalyze sem clique',GERADOR,"if (porta !== 'pedido' || voltaDoPagamento || !auto || !sp.trim()) return","if (voltaDoPagamento || !auto || !sp.trim()) return"]),{name:'AssertionError'})
}
try{
  assert.equal(legado({}),'/studio')
  const grupo = process.argv.find(a=>a.startsWith('--só='))?.slice(5)
  const rodar = (nome,f)=>!grupo||new RegExp(grupo,'i').test(nome)?teste(nome,f):null
  for(const caso of casos) await rodar(caso[0],()=>entrada(caso))
  await rodar('saldo pendente e falhou',saldo)
  await rodar('aviso longo',avisos)
  await rodar('recusa sem armazenamento',()=>recusa(paga))
  await rodar('recusa durante filme',()=>recusa(paga,true))
  await rodar('parede sem memória',planosSemMemoria)
  await rodar('acompanhar sem clique',acompanhar)
  await rodar('contraprovas',contraprovas)
  for(const [nome,conta] of Object.entries({gratis,paga,recusada})) {
    await rodar('saldo baixo e boas-vindas '+nome,()=>entrada([nome,cria({welcome:1,signup:1}),'',{}, {conta:{...conta,credits:1}}]))
    await rodar('planos '+nome,()=>semCredito(conta))
    await rodar('avançado '+nome,()=>avancado(conta))
    await rodar('entrega '+nome,()=>entrega(conta,conta===paga))
  }
  if(process.argv.includes('--capturas')) fs.writeFileSync('scripts/.obra-local/telas45.json',JSON.stringify(capturas))
  if(erros.length) throw Error(erros.join(' / '))
  log('OK · Obra 45')
  process.exit(0)
}catch(e){falha(e.stack);process.exit(1)}
