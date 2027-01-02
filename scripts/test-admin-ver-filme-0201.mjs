// Leitura do filme no painel. Dados em memória, sem rede nem credenciais.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import React from 'react'
import * as jsx from 'react/jsx-runtime'
import { renderToStaticMarkup } from 'react-dom/server'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const rota = 'app/api/admin/ver-filme/[id]/route.ts'
const leitura = 'lib/admin/painel/verFilme0201.ts'
const tela = 'components/admin/painel/QuemFezFilme0201.tsx'
const id = '00000000-0000-4000-8000-000000000001'
const url = 'https://storage.invalid/final.mp4'
const roteiro = 'Uma luz acende no horizonte, quando a última estrela some.'
const original = '  <b>Mar</b>\n' + 'Luz! '.repeat(500) + '  '
const data = s => new Date(Date.UTC(2027, 0, 2, 10, 0, s)).toISOString()
const evento = (name, s, metadata, user_id = 'u') => ({ user_id, name, session_id:'g', created_at:data(s), metadata })
const valor = (v, col) => col.split(/->>?/).reduce((o, k) => o?.[k], v) ?? null

async function prova(source) {
  const video = { id, user_id:'u', render_id:'r', created_at:data(20), status:'completed', duration:15,
    video_url:'https://storage.invalid/pre.mp4', final_video_url:url, topic:'Não é a ideia', script:'Narração final' }
  const resposta = { prompt:roteiro, verbatim:true, voiceover_script:'Fala', language:'pt-BR' }
  const envio = evento('cinematic_submission_claim', 0, {response:resposta, studio_order:{look:'animated3d',voice:'characters'}})
  const montagem = evento('compose_submission_claim', 12, {render_id:'r',generation_id:'g'})
  const escrita = evento('script_written',-50,{script_head:roteiro,original_idea:original})
  const nota = { link:url, produto:'filme', fonte:'gemini', nota:8.5, defeitos:['voz_baixa'], resumo:'[auto v1] Bom ritmo.' }
  const tables = { videos:[video], film_review_notes:[{...nota,fonte:'outro',nota:3},{...nota,produto:'ads',nota:4},nota],
    events:[montagem,envio,escrita,evento('script_written',-1,{script_head:roteiro, original_idea:'Outra pessoa'},'x'),
      evento('script_written',-2,{script_head:'Outro roteiro completamente diferente',original_idea:'Outro filme'})] }
  const acessos = [], logs = []
  let user = null, servicos = 0, falha
  function from(table) {
    acessos.push(table)
    let rows = tables[table], cols
    const filtro = fn => { rows = rows.filter(fn); return q }
    const resultado = () => falha === table ? {error:new Error(original)} : {data:rows.map(r =>
      Object.fromEntries(cols.split(',').map(c => {
        const [alias,path] = c.trim().split(':')
        return [alias,valor(r,path ?? alias)]
      })))}
    const q = {
      select(c) { cols = c; return q },
      eq:(k,v)=>filtro(r=>valor(r,k)===v), in:(k,v)=>filtro(r=>v.includes(valor(r,k))),
      gte:(k,v)=>filtro(r=>valor(r,k)>=v), lte:(k,v)=>filtro(r=>valor(r,k)<=v),
      order(k) { rows = [...rows].sort((a,b)=>b[k].localeCompare(a[k])); return q },
      limit(n) { rows = rows.slice(0,n); return q },
      maybeSingle() { const res=resultado(); return {...res,data:res.data?.[0]} },
      then(yes) { yes(resultado()) },
    }
    return q
  }
  const registrar = (...v)=>logs.push(v)
  const loader=createOfflineLoader({source,globals:{Response,console:{warn:registrar,log:registrar,error:registrar}},mocks:{
    '@/lib/supabase/server':{createClient:()=>({auth:{getUser:async()=>({data:{user}})}})},
    '../../_shared/db':{isAdminEmail:s=>s==='admin@example.org',serviceClient:()=>{servicos++;return {from}}},
    stripe:{__esModule:true,default:class{}}, '@/lib/stripe':{stripe:{}},
  }})
  const api = loader(rota)
  assert.equal(api.POST,undefined)
  const get = async (status=200,chave=id) => {
    const res=await api.GET(null,{params:{id:chave}})
    assert.equal(res.status,status)
    assert.match(res.headers.get('Cache-Control'),/private, no-store/)
    const json=await res.json()
    if(status!==200) assert.deepEqual(json,{ok:false})
    return json
  }
  await get(403)
  user={email:'comum@example.org'}
  await get(403)
  user={email:'admin@example.org'}
  await get(404,'x')
  assert.equal(servicos,0)
  video.published_via='quarantine'
  video.status='failed'
  await get(423)
  assert.deepEqual(acessos,['videos'])
  video.published_via=null
  await get(404)
  video.status='completed'
  assert.deepEqual(await get(),{url,pedido:original,sugestao:false,fala:'Narração final',estilo:'cartoon 3D · conversa',
    idioma:'português',duracao:15,nota:8.5,resumo:'Bom ritmo.',defeitos:['voz_baixa']})
  tables.film_review_notes=[]
  video.script=null
  escrita.created_at=data(-86400)
  const sem=await get()
  assert.equal(sem.pedido,null)
  assert.equal(sem.sugestao,false)
  assert.equal(sem.nota,null)
  assert.equal(sem.fala,'Fala')
  const origem=evento('create_film_text_origin',-5,{origin:'chip'})
  tables.events.push(origem)
  assert.equal((await get()).sugestao,true)
  tables.events.push({...envio,session_id:'g2'})
  assert.equal((await get()).sugestao,false)
  tables.events.pop()
  origem.metadata.origin='chip_editado'
  assert.equal((await get()).sugestao,false)
  resposta.verbatim=false
  resposta.prompt='  Ideia direta\ncom duas linhas  '
  assert.equal((await get()).pedido,resposta.prompt)
  resposta.verbatim=true
  resposta.original_idea='Pedido gravado'
  montagem.name='compose_stage_timing'
  assert.equal((await get()).pedido,resposta.original_idea)
  tables.events.push(evento('compose_stage_timing',11,{render_id:'r',generation_id:'outra'}))
  assert.equal((await get()).pedido,null)
  falha='events'
  await get(503)
  assert.deepEqual(logs,[])
}

// Renderizar os dois cartões com os próprios botões e disparar os handlers sem DOM.
async function painel(source) {
  const filme={id,titulo:'O farol',pessoa:{id:'u',email:'u@example.org'},em:1,espera:25,depois:[]}
  const periodo={espera:25,viram:1,baixaram:0,fizeram:0,abriram:0,pagaram:0}
  const dados={em:2,lista:[filme,{...filme,id:'v2'}],atual:periodo,anterior:periodo,motores:[]}
  const detalhes={url,pedido:original,fala:roteiro,nota:8.5,defeitos:['voz_baixa'],resumo:'Bom ritmo.'}
  const estados=[], chamadas=[]
  let pos, botoes, efeito, deps, cancelar, mostrar
  const capturarBotao=(tipo,props,key)=>{
    if(tipo==='button' && props['aria-controls']==='pedido-'+id) mostrar=props
    return jsx.jsx(tipo,props,key)
  }
  const capturar=(tipo,props,key)=>{
    if(props.className==='qf-capa') botoes.push(props)
    return jsx.jsxs(tipo,props,key)
  }
  const mocks={
    './useBloco':{useBloco:()=>({dados})}, './Ultimas':{Selos:()=>null}, './quemFez0201.css':{},
    'next/image':()=>null,'next/link':()=>null,'react/jsx-runtime':{...jsx,jsx:capturarBotao,jsxs:capturar},
    '@/lib/admin/painel/contas':{DIA_MS:86400000,variacao:()=>({valor:0})},
    react:{...React,useState(v){
      const i=pos++
      if(!(i in estados)) estados[i]=v
      return [estados[i],x=>{estados[i]=x}]
    },useEffect(fn,d){efeito={fn,d}}},
  }
  const globals={AbortController,fetch:async (path,op)=>{
    chamadas.push([path,op.cache])
    return path.endsWith('v2')?{status:423}:{ok:true,json:async()=>detalhes}
  }}
  const Q=createOfflineLoader({source,mocks,globals})(tela).default
  async function render(){
    pos=0; botoes=[]; efeito=null; mostrar=null
    const html=renderToStaticMarkup(React.createElement(Q))
    if(!efeito){cancelar?.();deps=null;estados.length=pos}
    else if(!deps || efeito.d.some((v,i)=>v!==deps[i])){
      cancelar?.();deps=efeito.d;cancelar=efeito.fn()
      await new Promise(resolve=>setImmediate(resolve))
    }
    return html
  }
  assert.doesNotMatch(await render(),/video|O que a pessoa escreveu/)
  assert.equal(chamadas.length,0)
  botoes[0].onClick()
  await render()
  const html=await render()
  assert.equal(botoes[0]['aria-expanded'],true)
  assert.equal((html.match(/<video /g)??[]).length,1)
  for(const s of ['autoplay','playsinline','controls']) assert.ok(html.toLowerCase().includes(s),s)
  for(const s of ['&lt;b&gt;Mar&lt;/b&gt;',roteiro,'voz baixa','Bom ritmo.']) assert.ok(html.includes(s),s)
  assert.doesNotMatch(html,/<b>Mar|muted/i)
  assert.match(html,/Mostrar tudo/)
  assert.equal(mostrar['aria-expanded'],false)
  mostrar.onClick()
  const aberto=await render()
  assert.ok(aberto.includes(original.replaceAll('<','&lt;').replaceAll('>','&gt;')))
  assert.equal(mostrar['aria-expanded'],true)
  assert.match(aberto,/Mostrar menos/)
  dados.lista=structuredClone(dados.lista)
  assert.equal(await render(),aberto)
  mostrar.onClick()
  assert.equal(await render(),html)
  const curto='🌊'+'a'.repeat(699)
  detalhes.pedido=curto
  assert.ok((await render()).includes(curto))
  assert.equal(mostrar,null)
  detalhes.pedido='Mar\r\nCéu\n\n\n \n  Sol'
  assert.ok((await render()).includes('Mar\nCéu\n\n  Sol'))
  const inicio='🌊 '+'mar '.repeat(123)
  detalhes.pedido=inicio+'estrela'+' luz'.repeat(50)
  assert.equal(Array.from(detalhes.pedido).length,701)
  assert.ok((await render()).includes(inicio.trimEnd()+'…</p>'))
  assert.equal(mostrar.children,'Mostrar tudo')
  detalhes.pedido=inicio+'faróis'+' luz'.repeat(51)
  assert.ok((await render()).includes(inicio+'faróis…</p>'))
  detalhes.pedido='z'.repeat(4000)
  assert.ok((await render()).includes('z'.repeat(500)+'…</p>'))
  assert.deepEqual(chamadas,[['/api/admin/ver-filme/'+id,'no-store']])
  botoes[1].onClick()
  await render()
  const retido=await render()
  assert.match(retido,/Filme retido/)
  assert.doesNotMatch(retido,/<video|Bom ritmo/)
  botoes[1].onClick()
  assert.doesNotMatch(await render(),/Filme retido|qf-aberto/)
}

await prova()
await painel()
const mutantes=[
  [rota,'!isAdminEmail(user.email)','false'],
  [rota,"'private, no-store'","'public'"],
  [leitura,"f?.published_via === 'quarantine'","false"],
  [leitura,".eq('user_id', dono).eq('name', 'script_written')",".eq('name', 'script_written')"],
  [leitura,'quando, Infinity','quando, 600'],
  [leitura,"resolvida.source === 'script_written'","!!resolvida.idea"],
  [leitura,".eq('fonte', 'gemini')",''],
  [leitura,'geracoes.size !== 1','geracoes.size === 0'],
  [leitura,"['chip', 'exemplo']","['chip_editado']"],
  [leitura,'texto(f.script) || registro?.fala','registro?.fala || texto(f.script)'],
  [tela,'autoPlay playsInline controls','muted playsInline controls'],
  [tela,'[f.id, tentativa]','[f, tentativa]'],
  [tela,'dados.pedido ??','dados.fala ??'],
  [tela,"res.status === 423","false"],
  [tela,'aberto?.filme.id === f.id ? null','false ? null'],
  [tela,'letras.length <= 700','letras.length < 700'],
  [tela,'letras.length <= 700','letras.length <= 701'],
  [tela,'letras.slice(0, 500)','letras.slice(0, 499)'],
  [tela,'/\\s/.test(letras[500])','true'],
  [tela,'{2,}/g','{8,}/g'],
  [tela,'aberto ? inteiro : trecho','aberto ? inicio : trecho'],
]
for(const [file,a,b] of mutantes){
  assert.ok(readFileSync(file,'utf8').includes(a),a)
  const testar=file===tela?painel:prova
  await assert.rejects(testar((path,src)=>path===file?src.replace(a,b):src),{name:'AssertionError'},a)
}
console.log('Ver filme no quadro OK · '+mutantes.length+' mutantes detectados')
