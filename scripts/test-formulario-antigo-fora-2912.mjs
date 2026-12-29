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
function pedidoDaAba(t,url,texto) {
  const destino=new URL(url,dominio)
  assert.equal(destino.origin,dominio)
  assert.equal(destino.pathname,'/studio/create')
  assert.equal(destino.hash,'')
  assert.deepEqual([...destino.searchParams.keys()].sort(),['autoanalyze','pedido','studio'],'o endereço só leva a referência e os sinais de geração')
  assert.equal(destino.searchParams.get('studio'),'1')
  assert.equal(destino.searchParams.get('autoanalyze'),'1')
  const id=destino.searchParams.get('pedido')
  assert.ok(t.aba.m('lib/create/publicEditor').validFilmDraftId(id))
  const {readFilmRequest}=t.aba.m('lib/create/pedidoNaAba2912')
  assert.equal(readFilmRequest('outra-conta',id),null)
  const salvo=readFilmRequest('u1',id)
  assert.ok(salvo,'o gerador consegue ler o pedido na mesma aba')
  assert.equal(salvo.draft.text,texto)
  assert.equal(salvo.query.get('prompt'),texto)
  return salvo.query
}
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
    globalThis.requestAnimationFrame=window.requestAnimationFrame;executar?.()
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
const email = {prompt:ideia,autoanalyze:'1',utm_medium:'email', engine:'seedance',duration:'30',intent_campaign:'trial_email'}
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
  ['inglês escolhido',cria({prompt:ideia,engine:'seedance',duration:30,language:'en',language_chosen:1}),ideia,{duration:'30',language_chosen:'1'}],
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
    assert.deepEqual(t.idas,[]);assert.doesNotMatch(tudo(t),/This engine is unavailable here/)
    if(nome==='cadastro com ideia') capturar(t,'cadastro')
    if(nome==='Templates') capturar(t,'templates')
    if(!texto) return
    if(nome==='origem com recusa') assert.match(tudo(t),/17 more words for 35 s/)
    await t.clica(gerar(t))
    if(texto===longo){ assert.equal(t.idas.length,0); assert.ok(t.acha((p,tag)=>tag==='dialog'||p.role==='dialog').length,'texto extenso avisa');quieto(t);limpo(t);return }
    if(op.executar===bloquear){
      assert.deepEqual(t.idas,[])
      assert.equal(campo(t).props.value,texto)
      assert.ok(t.acha(p=>p.role==='alert').some(n=>/Allow session storage/.test(t.texto(n))),'sem armazenamento, o aviso aparece na caixa')
      quieto(t);limpo(t);return
    }
    assert.equal(t.idas.length,1,nome+' · só após o clique')
    const consulta = pedidoDaAba(t,t.idas[0],texto)
    for(const [k,v] of Object.entries({engine:'seedance',studio:'1',autoanalyze:'1',...esperado})) assert.equal(consulta.get(k),v,nome+' · '+k)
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
    if(ativo) { assert.match(tudo(t),/camera setting/);assert.ok(t.botao(/See it/)) }
    assert.equal(campo(t).props.value,ativo ? ideia : roteiro)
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
  const t=await abrir(local?cria({signup:1,autoanalyze:1,prompt:ideia}):envio(),{conta:local?conta:{...conta,credits:0},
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
const B = 'A lighthouse keeper finds a letter written tomorrow'
const nova = { ...gratis, trialActive:true, trial:{phase:'active',creditsGranted:10,creditsUsedForDisplay:0,creditsUsed:0,msLeft:432000000} }
const clique = () => [[CLIQUE,JSON.stringify({ t:Date.now(),prompt:B,engine:'seedance',language:'en' })]]
const filmando = {...filme, render_id:null}
const script = '[Pexels: A lighthouse keeper opens an old letter]\nThe letter was dated tomorrow. Elias read it twice.\n\n[Pexels: Wet ink on yellow paper]\nThe ink was still wet.\n\n[Pexels: The dark lamp room at dusk]\nIt told him not to light the lamp tonight.'
const resp = k => k===ESCRITOR ? [{script,language:'en'}] : k===ANALISE ? [{title:'The letter',summary:'A keeper and a letter',niche:'mystery',scenePlan:['a','b'],hook:'The letter was dated tomorrow.',voiceover_script:roteiro,scenes:[{voiceover:roteiro}],hashtags:['#x']}] : k===FILMES ? new Promise(()=>{}) : null
const revisar = t => t.acha(p=>p['data-fluxo-filme-criar']==='')[0]
const montagemLocal=()=>localStorage.setItem('kineo_active_render_v1:u1',JSON.stringify({userId:'u1',startedAt:Date.now()-30000,renderId:'render45',quality:'cinematic_ai',duration:35,prompt:'Original film'}))
async function segundo(anterior=filmando,executar,dados=clique()){
  const t=await abrir(envio(B),{dados,executar,extra:k=>k===ativa?[anterior]:resp(k)})
  try{
    await t.ate(()=>revisar(t)||t.de(FILMES).length,'segundo filme chega à revisão')
    if(revisar(t)) { assert.equal(t.de(FILMES).length,0);await t.clica(revisar(t)) }
    await t.ate(()=>t.de(FILMES).length,'pediu o segundo')
    assert.equal(t.de(FILMES).length,1); assert.equal(t.de(ESCRITOR).length,1)
    assert.deepEqual(t.idas,[]); limpo(t)
  }finally{await sair(t)}
}
async function pagou(){
  let dados,url
  const a=await abrir(envio(B),{conta:{...nova,credits:0},dados:clique(),executar:()=>localStorage.setItem('kineo:idea-in-progress:1:u1',JSON.stringify({m:'1:zzz',em:Date.now()-60000})),extra:k=>k===ativa?[filmando]:null})
  try{
    await a.ate(()=>a.idas.length,'nova ideia vai aos planos')
    const planos=new URL(a.idas[0],dominio)
    assert.equal(planos.origin,dominio);assert.equal(planos.pathname,'/pricing')
    assert.equal(planos.searchParams.get('from'),'next_film')
    assert.equal(planos.searchParams.has('prompt'),false)
    assert.equal(a.de(FILMES).length,0)
    const {editorCheckoutLink,purchasedEditorHref}=a.aba.m('lib/create/editorAttemptClient')
    const pagar=editorCheckoutLink('/api/stripe/checkout?tier=basic&billing=monthly','u1',planos.searchParams)
    const consulta=new URL(pagar,dominio).searchParams
    assert.equal(consulta.get('editor_attempt'),planos.searchParams.get('editor_attempt'))
    assert.equal(purchasedEditorHref(consulta,'outra-conta'),null)
    url=purchasedEditorHref(consulta,'u1')
    assert.match(url,/^\/create\/film\?checkout_return=[a-f0-9-]{36}$/)
    dados=sessao(a)
  }finally{await sair(a)}
  // A entrada antiga continua devolvendo o pedido. O clique atual usa a referência da compra acima.
  const t=await abrir('/studio/create?resume=card_entry&utm_source=checkout_success',{dados,executar:montagemLocal,extra:k=>k===ativa?[{...filme,resumable:true}]:null})
  try{
    await t.ate(()=>t.idas.length,'devolução ao editor')
    assert.match(t.idas[0],/^\/create\/film\?checkout_return=/)
    const id=new URL(t.idas[0],dominio).searchParams.get('checkout_return')
    assert.equal(t.aba.m('lib/create/libraryFilmDraft').peekFilmDraft('u1',id)?.text,B)
    assert.equal(t.de(FILMES).length,0);limpo(t)
  }finally{await sair(t)}
  const entry=load('lib/create/publicEditor').filmEntry(Object.fromEntries(new URL(url,dominio).searchParams),false,false)
  const e=await abrir(url,{arquivo:'components/create/StudioNaMoldura.tsx',dados,extra:k=>k===ativa?[filmando]:null,
    props:{entry,caixaNova:true,fluxoA:true,showFilmStyle:true,showRecreate:false,motor:'seedance',campanha:'create_film',ideiaInicial:entry.text}})
  try{
    assert.equal(campo(e).props.value,B);assert.ok(e.botao(/See it/));quieto(e);limpo(e)
    await e.clica(gerar(e));assert.equal(e.aba.log.pushes.length,1)
    pedidoDaAba(e,e.aba.log.pushes[0],B)
  }finally{await sair(e)}
}
async function revisao(){
  let conta={...paga,credits:21}
  const t=await abrir(envio(B),{conta,dados:clique(),extra:k=>['/api/credits','/api/me/credits'].includes(k)?[conta]:resp(k)})
  try{
    await t.ate(()=>revisar(t),'chegou à revisão')
    const frase = 'My own words: the letter smelled of rain.'
    await t.clica(t.acha(p=>p['data-film-scene-open']===1)[0])
    t.acha(p=>p['data-film-scene-speech']===1)[0].props.onChange({target:{value:frase}})
    const saldo=async credits=>{ conta={...paga,credits};window.dispatchEvent(new Event('creditsChanged'));await t.assenta(16) }
    await t.assenta(6);await saldo(3);await t.clica(revisar(t));await t.assenta()
    assert.deepEqual(t.idas,[]);assert.equal(t.de(FILMES).length,0)
    assert.match(tudo(t),/need more credits/);assert.ok(t.acha(p=>p.value===frase).length||tudo(t).includes(frase))
    const planos=t.acha(p=>p.target==='_blank'&&p.href?.startsWith('/pricing'))[0]
    const eventos=()=>t.aba.log.events.filter(([k])=>k==='film_credit_plans_opened')
    assert.equal(eventos().length,0);planos.props.onClick();assert.equal(eventos().length,1)
    const {credits,required_credits,reason}=eventos()[0][1];assert.equal(credits,3);assert.ok(required_credits>credits);assert.equal(reason,'credits')
    await saldo(21);assert.doesNotMatch(tudo(t),/need more credits/);await t.clica(revisar(t))
    await t.ate(()=>t.de(FILMES).length,'segundo clique despacha')
    assert.equal(t.de(FILMES).length,1);assert.ok(JSON.stringify(t.pedidos).includes(frase))
  }finally{await sair(t)}
}
async function cartas(){
  const rota='app/api/cron/trial-lifecycle-emails/route.ts'
  const carta=createOfflineLoader({source:(p,s)=>p!==rota?s:"const APP_URL='https://www.usekineo.com'\n"+s.match(/^function utm\([\s\S]*?^\}/m)[0]+'\nexport '+s.match(/^function oneClickTopicUrl\([\s\S]*?^\}/m)[0]})(rota).oneClickTopicUrl
  assert.match(fs.readFileSync('components/MrrFirstFilm.tsx','utf8'),/router\.push\(firstFilmGenerateHref\(\)\)/)
  const u=new URL(carta('Why the ocean glows at night','trial_d0'))
  assert.equal(u.pathname,'/generate')
  const pago=await abrir(legado({...Object.fromEntries(u.searchParams),utm_source:'checkout_success'}),{conta:nova,extra:resp})
  try{quieto(pago);limpo(pago)}finally{await sair(pago)}
  for(const url of [legado(Object.fromEntries(u.searchParams)),load('lib/growth/mrrFirstFilm').firstFilmGenerateHref()]){
    const t=await abrir(url,{conta:nova,extra:resp})
    try{
      await t.ate(()=>t.de(FILMES).length,'ativação '+url)
      assert.equal(t.de(FILMES).length,1)
      assert.equal(t.aba.log.events.filter(([k])=>k==='activation_autostart_dispatched').length,1);limpo(t)
    }finally{await sair(t)}
  }
}
async function acompanhar(){
  let pronto=false
  const timer=globalThis.setInterval, relogios=[]
  const t=await abrir(cria({welcome:1,prompt:ideia}),{
    executar:()=>{globalThis.setInterval=(f,ms,...args)=>{if(ms===10000||ms===15000)relogios.push(f);return timer(f,ms,...args)}},
    extra:c=>c===ativa?[pronto?{state:'completed',video_url:pronta,title:'Original film',video_id:'abc',completed_at:new Date().toISOString()}:filme]:null})
  try{
    assert.equal(campo(t).props.value,ideia);assert.ok(t.botao(/See it/))
    pronto=true; for(const f of relogios)f(); await t.assenta(10)
    assert.equal(campo(t).props.value,ideia);assert.ok(t.botao(/Build episode 2/));assert.ok(t.botao(/Watch it/));quieto(t);limpo(t)
  }finally{globalThis.setInterval=timer;await sair(t)}
}
async function limite(){
  const antes=globalThis.setTimeout
  let abre
  const t=await abrir(modeloUrl,{executar:()=>{globalThis.setTimeout=(f,n,...args)=>{if(n===4000)abre=f;return antes(f,n,...args)}},extra:k=>k===ativa?new Promise(()=>{}):null})
  try{
    assert.match(tudo(t),/Opening Studio/);abre();await t.assenta()
    assert.equal(campo(t).props.value,modelo);quieto(t)
  }finally{globalThis.setTimeout=antes;await sair(t)}
}

async function voltar(){
  const url=cria({prompt:ideia,duration:35,language:'en',aspect:'16:9'})
  const t=await abrir(url)
  let dados
  try{
    campo(t).props.onChange({target:{value:B},currentTarget:{value:B}});await t.assenta(8)
    await t.clica(gerar(t));await t.assenta(6)
    pedidoDaAba(t,t.idas[0],B)
    dados=sessao(t)
  }finally{await sair(t)}
  const v=await abrir(url,{dados})
  try{assert.equal(campo(v).props.value,B);quieto(v)}finally{await sair(v)}
}
async function visitante(){
  const page='app/(dashboard)/studio/create/page.tsx'
  const {createPath}=createOfflineLoader({source:(p,s)=>p!==page?s:'export '+s.match(/^function createPath\([\s\S]*?^\}/m)[0]})(page)
  const {normalizeInternalRedirect}=load('lib/authRedirect')
  const arquivo='app/(dashboard)/studio/create/LoginComPedido.tsx'
  for(const nome of ['prompt','topic','ideia']){
    const path=createPath({[nome]:longo,language:'pt'})
    const t=await abrir(path,{arquivo,props:{path:'/signup',query:path.split('?')[1]}})
    try{
      quieto(t);assert.equal(t.idas.length,1)
      const login=new URL(t.idas[0],dominio)
      assert.equal(login.pathname,'/signup')
      assert.deepEqual([...login.searchParams.keys()],['redirect'])
      const destino=new URL(normalizeInternalRedirect(login.searchParams.get('redirect')),dominio)
      assert.equal(destino.pathname,'/create/film')
      assert.deepEqual([...destino.searchParams.keys()].sort(),['draft','resume'])
      assert.equal(destino.searchParams.get('resume'),'1')
      const salvo=t.aba.m('lib/create/publicEditor').restoreFilm(destino.searchParams.get('draft'),true,'u1')
      assert.equal(salvo?.text,longo,nome+' · o cadastro preserva o texto inteiro')
      assert.equal(salvo.language,'pt')
    }finally{await sair(t)}
  }
}
async function tentativa(falha=false){
  const t=await abrir(falha ? modeloUrl : vazio,{extra:k=>k===ativa&&falha?[{state:'failed'}]:!falha&&k==='/api/next-action'?[{ok:true,state:'attempt_lost',primary:{kind:'retry_first_film',href:'/studio/create?src=next_action_lost'}}]:null})
  try{
    assert.match(tudo(t),/Your film didn't finish/)
    await t.clica(t.botao(/Try again/));quieto(t);limpo(t)
    assert.equal(campo(t).props.value,falha?modelo:'');assert.doesNotMatch(tudo(t),/Your film didn't finish/)
  }finally{await sair(t)}
}
/** Quem chega por um link de um clique (carta, cadastro) espera o roteiro na mesma tela de quem veio do Studio: nada de "Making your film" com o roteiro já marcado como feito. */
async function linkDeUmClique(troca){
  let solta; const escrevendo = new Promise(ok=>{solta=ok}), nova = {...gratis,trialActive:true,trial:{creditsGranted:10,phase:'active',creditsUsed:0,creditsUsedForDisplay:0}}
  const t=await abrir(cria({prompt:'Why the ocean glows at night',create_intent:'fast',signup:1}),{conta:nova,troca,extra:k=>k===ESCRITOR?escrevendo:null})
  try{
    await new Promise(ok=>setTimeout(ok,1500));await t.assenta(10)
    assert.equal(t.pedidos.filter(([p])=>p===ESCRITOR).length,1,'o roteiro foi pedido uma vez')
    assert.match(tudo(t),/Writing your script/,'a espera diz o que está acontecendo');assert.match(tudo(t),/Nothing is charged yet/);assert.doesNotMatch(tudo(t),/Making your film/)
    limpo(t)
  }finally{solta([{error:'fim'},500]);await t.assenta(4);await sair(t)}
}
async function contraprovas(){
  assert.doesNotMatch(fs.readFileSync('app/api/compose/status/[renderId]/route.ts','utf8'),/\+25 credits/i)
  const caso = casos.find(([nome])=>nome==='Templates')
  await assert.rejects(entrada(caso,['remonta o formulário',GERADOR,"const avancado = porta === 'avancado'","const avancado = true"]),/editor do Film|AssertionError/)
  await assert.rejects(entrada(caso,['volta a faixa',GERADOR,'<StudioNaMoldura entry={entry}','<b>No card needed</b><StudioNaMoldura entry={entry}']),{name:'AssertionError',actual:'No card needed'})
  await assert.rejects(entrada(caso,['texto na URL','components/studio/StudioSimples.tsx','window.location.assign(referencia)','window.location.assign(destino)']),/o endereço só leva a referência/)
  const viral = casos.find(([nome])=>nome==='topic')
  await assert.rejects(entrada(viral,['perde topic',GERADOR,"searchParams.get('topic') || searchParams.get('ideia')","searchParams.get('ideia')"]),/topic · texto/)
  await assert.rejects(entrada(casos.find(([nome])=>nome==='e-mail'),['aceita autoanalyze sem clique',GERADOR,"if (porta !== 'pedido' || voltaDoPagamento || !auto || !sp.trim()) return","if (voltaDoPagamento || !auto || !sp.trim()) return"]),{name:'AssertionError'})
  await assert.rejects(linkDeUmClique(['só espera quem veio do Studio',GERADOR,"(porta === 'pedido' || (editorNovo && !avancado && (phase === 'scripting' || phase === 'analyzing'))) &&","porta === 'pedido' &&"]),/a espera diz o que está acontecendo/)
}
try{
  assert.equal(legado({}),'/studio')
  const grupo = process.argv.find(a=>a.startsWith('--só='))?.slice(5)
  const rodar = (nome,f)=>!grupo||new RegExp(grupo,'i').test(nome)?teste(nome,f):null
  for(const caso of casos) await rodar(caso[0],()=>entrada(caso))
  await rodar('link de um clique',linkDeUmClique)
  await rodar('saldo pendente e falhou',saldo)
  await rodar('aviso longo',avisos)
  await rodar('recusa sem armazenamento',()=>recusa(paga))
  await rodar('recusa durante filme',()=>recusa(paga,true))
  await rodar('parede sem memória',planosSemMemoria)
  await rodar('segundo na montagem',()=>segundo({...filme,resumable:true},montagemLocal))
  await rodar('revisão demorada',()=>segundo({...filme,resumable:true},undefined,[[CLIQUE,JSON.stringify({t:Date.now()-125000,prompt:B,engine:'seedance'})]]))
  await rodar('revisão sem armazenamento',()=>segundo({...filme,resumable:true},bloquear,[]))
  await rodar('voltar e editar',voltar)
  await rodar('visitante no cadastro',visitante)
  await rodar('tentativa perdida',tentativa)
  await rodar('filme anterior falhou',()=>tentativa(true))
  await rodar('acompanhar sem clique',acompanhar)
  await rodar('segundo filme durante o primeiro',segundo)
  await rodar('pagou durante o grátis',pagou)
  await rodar('cena na revisão',revisao)
  await rodar('cartas do primeiro filme',cartas)
  await rodar('sonda de 4 segundos',limite)
  for(const engine of ['fast','kling','veo']) await rodar('motor antigo '+engine,()=>entrada(['motor antigo',cria({prompt:B,engine}),B]))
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
