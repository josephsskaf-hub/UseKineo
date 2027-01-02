import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'
import React from 'react'
import * as jsx from 'react/jsx-runtime'
import {renderToStaticMarkup} from 'react-dom/server'
import {createOfflineLoader} from './test-support/offline-ts-loader.mjs'

const root='app/(dashboard)/studio/create/page.tsx'
const door='app/(dashboard)/generate/page.tsx'
const local='app/(dashboard)/studio/create/PedidoLocal.tsx'
const screen='components/growth/SameFilmReceiptReturn.tsx'
const legacy='app/(dashboard)/generate/GenerateClient.tsx'
const read=file=>fs.readFileSync(file,'utf8').replaceAll('\r\n','\n')
const source=Object.fromEntries([root,door,screen,legacy,local].map(file=>[file,read(file)]))
const product=createOfflineLoader()
const policy=product('lib/growth/ofertaMesmoFilme0712.ts')
const accounts=product('lib/internalAccounts.ts')
const externalEmail='customer@fixture.invalid'
const owner='11111111-2222-4333-8444-555555555555',other='99999999-8888-4777-8666-555555555555'
const a='a0000000-0000-4000-8000-00000000000a',b='b0000000-0000-4000-8000-00000000000b'
const sA='cs_test_AAAAAAAAAAAAAAAAAAAAaaaa',sB='cs_test_BBBBBBBBBBBBBBBBBBBBbbbb'
const SUPA='https://fixture.supabase.co'
const urlFor=id=>SUPA+'/storage/v1/object/sign/copias-limpas/'+owner+'/'+id+'.mp4?token=synthetic'
const flush=()=>new Promise(r=>setImmediate(r))
const noop=()=>{}
const compiled=new Map()
function module(src,name,imports,globals={}){
  if(!compiled.has(src))compiled.set(src,ts.transpileModule(src,{fileName:name,compilerOptions:{
    jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText)
  const exports={}
  vm.runInNewContext(compiled.get(src),{exports,URL,URLSearchParams,AbortController,process:{env:{}},...globals,
    require:id=>{assert.ok(Object.hasOwn(imports,id),'Unexpected import in '+name+': '+id);return imports[id]}},{filename:name})
  return exports
}
const redirect=url=>{throw Object.assign(new Error('redirect'),{url})}
function clientModule(id){return {__esModule:true,default:id}}
const link=({href,children,...rest})=>React.createElement('a',{href,...rest},children)
function studio(s,{user=owner,email=accounts.INTERNAL_EXACT_EMAILS[0],mode}={}){
  function Receipt(){}
  function Generate({initialUserId}) {return React.createElement('span',{'data-generator':initialUserId})}
  const routing=product('lib/create/pedidoNaAba2912.ts')
  const PedidoLocal=module(s[local],local,{
    'react':React,'react/jsx-runtime':jsx,'../../generate/GenerateClient':clientModule(Generate),
    '@/lib/create/pedidoNaAba2912':routing,'@/lib/create/scenePlanning':product('lib/create/scenePlanning.ts'),'@/lib/create/saidaDaParede2712':{},
    '@/lib/durationByEngine':{},'@/lib/growth/descidaFilmeGratis':{},
  }).default
  const q={data:null};for(const method of ['select','eq','order','limit','maybeSingle','single'])q[method]=()=>q
  const plan={
    '@/lib/cinematic/classicDryRun':product('lib/cinematic/classicDryRun.ts'),
    'react':React,'react/jsx-runtime':jsx,'next/navigation':{redirect},'next/headers':{cookies:()=>({get:noop,getAll:()=>[]}),headers:()=>({get:()=>null})},
    '@/lib/supabase/server':{createClient:()=>({auth:{getUser:async()=>({data:{user:user?{id:user,email}:null}})},from:()=>q})},
    '@/lib/cinematic/filmVoice2511':{voiceModeFields:()=>({})},'@/lib/cinematic/filmLook2511Server':{selectedFilmLook:noop},
    '@/lib/reverseTrial':{maybeActivateReverseTrial:noop,isTrialActive:()=>false},'@/lib/freeFilmPolicy':{paisDaListaConfirmado:()=>null,paisDoRequest:()=>null},
    '@/lib/telaDoFim2812':{telaLigada2812:()=>false},
    '@/lib/espera3112':product('lib/espera3112.ts'),
    '@/lib/cinematic/terminaSemAba3112':product('lib/cinematic/terminaSemAba3112.ts'),
    '@/lib/internalAccounts':accounts,'@/lib/growth/ofertaMesmoFilme0712':{sameFilmReleased:h=>policy.sameFilmReleased(h,mode)},
    '@/lib/kineo1Access':{},'@/lib/engineLaunchAccess':{resolveKineo1Flag:async()=>null,seedance15sVisible:()=>false},
    '@/lib/trialFingerprint':{trialFingerprintFromHeaders:noop},'@/lib/serverEvents':{writeServerEvent:noop},'@/lib/viralTopics':{getViralTopicById:()=>null},
    '@/lib/returningSeed':{escolherSementeDeRetorno:()=>null},'@/lib/lifecycle/emailReturnDoor':{arrivouDeEmailNosso:()=>false,escolherPortaDeAuth:()=>'/login'},
    '@/lib/entrega/refusalNoticeServer':{lerAvisoDeRecusa:noop},'./PedidoLocal':clientModule(PedidoLocal),
    '@/lib/create/homeFilmSignupReceipt':product('lib/create/homeFilmSignupReceipt.ts'),
    '@/lib/create/pedidoNaAba2912':routing,'@/components/growth/SameFilmReceiptReturn':clientModule(Receipt),
    '@/lib/proximoEpisodioLink':{origemDoEpisodioNaPagina:noop},'@/lib/previaDoEpisodio':{},'@/lib/scenePreview':{shouldRouteGenerateToPreview:()=>false},
    '@/lib/navigation/studioEntry':product('lib/navigation/studioEntry.ts'),
    '@/lib/create/access':product('lib/create/access.ts'),
    '@/lib/credits/regraDaConta2701':{regraParaMostrar:async()=>'filme'}, // KINEO-CREDITO-POR-SEGUNDO-2612
    '@/lib/credits/engineCost':{},'@/lib/growth/descidaFilmeGratis':{duracaoPedidaDaUrl:noop},'@/lib/durationByEngine':{},'@/lib/cinematic/bichoFala2412':{bichoFalaLigado2412:()=>false}, // KINEO-BICHO-FALA-2412
  }
  const page=module(s[root],root,plan).default,oldPage=module(s[door],door,{'next/navigation':{redirect}}).default
  async function arrive(params){
    let url;try{oldPage({searchParams:params})}catch(e){url=e.url;if(!url)throw e}
    assert.equal(new URL(url,'https://fixture.invalid').pathname,'/studio/create')
    return page({searchParams:Object.fromEntries(new URL(url,'https://fixture.invalid').searchParams)})
  }
  return {arrive,Receipt,PedidoLocal}
}
function boundary(s,props,{holder=owner,post,bytes,wait,swapSilently}={}){
  let idx=0,now=0,authCallback=null,fetches=0
  const state=[],effects=[],timers=new Map(),blobs=new Map(),downloads=[],calls=[]
  const listeners={
    useState(initial){const k=idx++;if(!(k in state))state[k]=initial;return [state[k],v=>{state[k]=typeof v==='function'?v(state[k]):v}]},
    useEffect(fn,deps){const k=idx++,old=state[k];if(old&&deps.every((v,i)=>Object.is(v,old.deps[i])))return;old?.cleanup?.();state[k]={deps};effects.push(()=>{state[k].cleanup=fn()})},
  }
  const server=post??(async session=>({status:200,body:{video_id:session===sA?a:b,url:urlFor(session===sA?a:b)}}))
  const auth={getUser:async()=>({data:{user:holder?{id:holder}:null}}),onAuthStateChange(cb){authCallback=cb;return{data:{subscription:{unsubscribe(){authCallback=null}}}}}}
  class ObjectUrl extends URL{
    static createObjectURL(v){const id='blob:local/'+blobs.size;blobs.set(id,v);return id}
    static revokeObjectURL(id){blobs.delete(id)}
  }
  const imports={'react':listeners,'react/jsx-runtime':jsx,'next/link':clientModule(link),'@/components/InterfaceLanguage':{useInterfaceLanguage:()=>'en'},
    '@/lib/supabase/client':{createClient:()=>({auth})},'@/lib/videoDownload':{ehBlobDeVideo:t=>t==='video/mp4'},
    '@/lib/proximoEpisodioCliente':{abrirProximoEpisodio:noop,useProximoEpisodioEmVoo:()=>null,useProximoEpisodioVisto:noop},
    '@/lib/growth/voltaEpisodio2212':{readPaidEpisode:()=>null}}
  const globals={URL:ObjectUrl,process:{env:{NEXT_PUBLIC_SUPABASE_URL:SUPA}},
    setTimeout(fn,ms){const key=++now;timers.set(key,{fn,ms});return key},clearTimeout:key=>timers.delete(key),
    document:{body:{appendChild:noop},createElement(tag){assert.equal(tag,'a');return {remove:noop,click(){downloads.push({file:this.download,blob:blobs.get(this.href)})}}}},
    fetch:async(url,opts)=>{
      calls.push({url,method:opts.method})
      if(url==='/api/compose/clean-copy'){
        assert.equal(opts.method,'POST','POST of the receipt');assert.equal(opts.credentials,'same-origin')
        assert.deepEqual(Object.keys(JSON.parse(opts.body)),['session_id'])
        const session=JSON.parse(opts.body).session_id
        const r=await server(session,holder,++fetches);return {status:r.status,json:async()=>r.body}
      }
      if(!url.startsWith(SUPA+'/storage/'))throw Error('Unexpected resource')
      assert.equal(opts.credentials,'omit')
      const id=url.includes('/'+a+'.mp4')?a:b
      return {ok:true,blob:async()=>{if(wait)await wait;if(swapSilently)holder=other
        return bytes??new Blob(['bytes:'+id],{type:'video/mp4'})}}
    }}
  const Component=module(s[screen],screen,imports,globals).default
  const render=()=>{idx=0;const el=Component(props);for(const e of effects.splice(0))e();return {el,html:renderToStaticMarkup(el)}}
  function retryTimer(){const entry=[...timers.entries()].find(([,t])=>t.ms>0&&t.ms<=15000);assert(entry,'Pending must poll per receipt');timers.delete(entry[0]);entry[1].fn()}
  return {render,click(label){
    const button=React.Children.toArray(render().el.props.children.props.children)
      .find(n=>n.type==='button'&&n.props.children===label)
    assert.ok(button&&!button.props.disabled,'Available action: '+label)
    button.props.onClick()
    render()
  },async settle(){await flush();return render().html},retryTimer,downloads,calls,timers,
    account(value){holder=value;authCallback?.('SIGNED_IN',holder?{user:{id:holder}}:null)},dispose(){for(const x of state)x?.cleanup?.()}}
}
async function expectedDownload(el,id){
  assert.equal(el.downloads.length,1,'One download from the receipt')
  assert.equal(el.downloads[0].file,'kineo-'+id+'.mp4','Film of the current return')
  assert.equal(await el.downloads[0].blob.text(),'bytes:'+id,'Bytes of the paid film')
}
async function check(s){
  const {arrive,Receipt,PedidoLocal}=studio(s);const query=(id,session)=>({wm_unlock:'1',session_id:session,clean_copy_video:id})
  const first=await arrive(query(a,sA)),second=await arrive(query(b,sB))
  for(const el of [first,second])assert.equal(el.type,Receipt,'Marked return must bypass the old shared draft')
  assert.equal(first.props.video,a);assert.equal(second.props.session,sB)
  const legacyEl=await arrive({wm_unlock:'1',session_id:sB})
  assert.equal(legacyEl.props.children.type,PedidoLocal,'Untagged legacy route')
  assert.ok(renderToStaticMarkup(legacyEl).includes('data-generator="'+owner+'"'),'The untagged return still reaches the generator')
  assert.match(s[legacy],/localStorage\.getItem\('kineo_wm_unlock'\)[\s\S]{0,1500}fetch\('\/api\/compose\/unlock'/,'Legacy replay remains')
  for(const settings of [{mode:'off'},{mode:'off',email:externalEmail},{mode:'internal',email:externalEmail}]){
    const app=studio(s,settings),el=await app.arrive(query(a,sA))
    assert.equal(el.type,app.Receipt);const ui=boundary(s,el.props);ui.render();await ui.settle()
    assert.equal(ui.calls.length,0,'Disabled receipt has no effects');ui.dispose()
  }
  const publicApp=studio(s,{email:externalEmail})
  const publicReceipt=await publicApp.arrive(query(a,sA))
  assert.equal(publicReceipt.props.enabled,true,'Public release admits the external receipt by default')
  const externalReturn=boundary(s,publicReceipt.props)
  externalReturn.render()
  await externalReturn.settle()
  await expectedDownload(externalReturn,a)
  assert.match(await externalReturn.settle(),/Download started/)
  externalReturn.click('Download MP4 again')
  await externalReturn.settle()
  assert.equal(externalReturn.downloads.length,2,'Click repeats delivery')
  assert.equal(await externalReturn.downloads[1].blob.text(),'bytes:'+a)
  externalReturn.dispose()
  const recovering=boundary(s,first.props,{post:async(session,_holder,n)=>{
    assert.equal(session,sA)
    return n===1?{status:503,body:{error:'offline',retry_after_ms:3000}}:{status:200,body:{video_id:a,url:urlFor(a)}}
  }})
  recovering.render()
  await recovering.settle()
  assert.equal(recovering.downloads.length,0)
  recovering.retryTimer()
  await recovering.settle()
  await expectedDownload(recovering,a)
  recovering.dispose()
  await assert.rejects(()=>studio(s,{user:null}).arrive(query(a,sA)),e=>e.url?.startsWith('/login?redirect='))
  const malformed=await arrive(query('invalid',sA));const dead=boundary(s,malformed.props);dead.render();await dead.settle();assert.equal(dead.calls.length,0,'Malformed return')
  let release;const delay=new Promise(r=>{release=r})
  const tabA=boundary(s,first.props,{wait:delay}),tabB=boundary(s,second.props)
  tabA.render();await tabA.settle();tabB.render();await tabB.settle()
  await expectedDownload(tabB,b);assert.equal(tabA.downloads.length,0)
  release();await tabA.settle();await expectedDownload(tabA,a);tabA.dispose();tabB.dispose()
  const pending=boundary(s,first.props,{post:async(_session,_actor,n)=>n===1?{status:202,body:{status:'awaiting_payment',retry_after_ms:1000}}:
    n===2?{status:202,body:{status:'pending',on_demand:true,retry_after_ms:1000}}:{status:200,body:{video_id:a,url:urlFor(a)}}})
  pending.render();assert.match(await pending.settle(),/Waiting for payment confirmation/,'Waiting for payment')
  pending.retryTimer();assert.match(await pending.settle(),/Preparing your film without the watermark, about a minute/,'Waiting for file')
  assert.equal(pending.downloads.length,0,'Pending is never treated as delivery')
  pending.retryTimer();await pending.settle();await expectedDownload(pending,a);pending.dispose()
  for (const on_demand of [true,false]) {
    const stuck=boundary(s,first.props,{post:async()=>({status:202,body:{status:'pending',on_demand}})})
    stuck.render()
    await stuck.settle()
    stuck.retryTimer()
    await stuck.settle()
    const limit=[...stuck.timers.values()].find(t=>t.ms===120000)
    assert.ok(limit,'The receipt always has a deadline')
    limit.fn()
    assert.match(await stuck.settle(),/longer than usual.*email you/)
    assert.equal(stuck.timers.size,0,'No polling after the deadline')
    stuck.dispose()
  }
  const delayed=boundary(s,first.props,{post:async()=>({status:202,body:{status:'pending',on_demand:true,delayed:true}})})
  delayed.render()
  assert.match(await delayed.settle(),/Your film without the watermark is taking longer than usual\. We.*ll email you as soon as it.*s ready\./)
  assert.equal(delayed.downloads.length,0)
  delayed.dispose()
  for(const [label,result] of [['Mismatched film',{status:200,body:{video_id:b,url:urlFor(b)}}],['Foreign file path',{status:200,body:{video_id:a,url:urlFor(a).replace(owner,other)}}],['Read failure',{status:503,body:{error:'read_failed'}}],['Not found',{status:404,body:{error:'unavailable'}}]]){
    const ui=boundary(s,first.props,{post:async()=>result});ui.render();await ui.settle();assert.equal(ui.downloads.length,0,label);ui.dispose()
  }
  let allow;const paused=new Promise(r=>{allow=r})
  const switched=boundary(s,first.props,{wait:paused});switched.render();await switched.settle()
  switched.account(other);allow();await switched.settle()
  assert.equal(switched.downloads.length,0,'Identity change cancels a pending file')
  const silent=boundary(s,first.props,{swapSilently:true});silent.render();await silent.settle()
  assert.equal(silent.downloads.length,0,'Recheck identity after fetching the bytes');silent.dispose()
  const wrong=boundary(s,first.props,{holder:other});wrong.render();await wrong.settle();assert.equal(wrong.calls.length,0,'Another account cannot use the receipt')
}
await check(source)
const mutants=[
 [root,"&& searchParams?.clean_copy_video !== undefined","&& false",/Marked return must bypass/],
 [local,'if (!id) return <GenerateClient {...props} />','if (!id) return null',/still reaches the generator/],
 [screen,'onClick={() => setAttempt(n => n + 1)}','onClick={() => {}}',/Click repeats delivery/],
 [screen,"method: 'POST', credentials: 'same-origin'","method: 'GET', credentials: 'same-origin'",/One download from the receipt/],
 [screen,"receipt?.video_id !== video","false",/Mismatched film/],
 [screen,"parts.at(-2) === owner","true",/Foreign file path/],
 [screen,"setState(receipt.status === 'awaiting_payment' ? 'payment' : 'preparing')","setState('sent')",/Waiting for payment/],
 [screen,"if (!await sameOwner()) return\n        const url = URL.createObjectURL(blob)","if (signal.aborted) return\n        const url = URL.createObjectURL(blob)",/Recheck identity after/],
 [screen,"data.user?.id !== owner","false",/Recheck identity after/],
]
for(const [file,from,to,reason] of mutants){
  assert.equal(source[file].split(from).length,2,'Unique target '+from)
  await assert.rejects(()=>check({...source,[file]:source[file].replace(from,to)}),reason)
}
console.log('PASS · porteiro /generate → tela do recibo → POST e bytes; duas abas invertidas, HTTP 202/404/503, troca de conta e retorno antigo; '+mutants.length+' mutantes.')
