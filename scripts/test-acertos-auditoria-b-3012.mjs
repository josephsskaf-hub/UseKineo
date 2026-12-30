import assert from 'node:assert/strict'
import { mock } from 'node:test'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import recreate from '../docs/recreate-0911/test-recreate.cjs'
import { tela, le } from './test-support/pessoa-na-tela-2712.mjs'
import { abrir } from './test-support/tela-viva-2312.mjs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const id='11111111-2222-4333-8444-555555555555', outro='22222222-3333-4444-8555-666666666666'
const library='components/library/LibraryCinema0912.tsx'
const audio='components/fluxoA/OuveHistoria2912.tsx'
const ativo='app/api/compose/active/route.ts'
const fotos='lib/growth/fotosDaEspera2712.ts'
const editor='lib/create/libraryFilmDraft.ts'
const ajustes='lib/create/validEditorFilmDraft.ts'
const cartoes='components/library/FilmDirections.tsx'

async function prova(nome,teste,...mudancas) {
  await teste()
  for(const [arquivo,de,para] of mudancas) {
    const original=le(arquivo)
    assert.equal(original.split(de).length,2,de)
    await assert.rejects(teste(arquivo,original.replace(de,()=>para)),e=>e.code==='ERR_ASSERTION',de)
  }
  console.log(nome,'OK · mutantes',mudancas.length)
}
const alterar=(arquivo,novo)=>(f,s)=>arquivo===f?novo:s
async function parede(arquivo,novo) {
  const film={id,title:'The Old Dog',video_url:'https://example.invalid/film.mp4',status:'completed',quality_mode:'cinematic_seedance',duration:15,created_at:'2026-12-30T00:00:00Z',cartoon:null}
  const t=await tela({perfil:{plan:'basic'}},library,{ownerId:'u1',films:[film],episode2:null},'/library',
    c=>c==='/api/season'?[{season:null}]:null,arquivo?['parede',arquivo,le(arquivo),novo]:undefined)
  try {
    assert.equal(t.de('/api/season').length,0)
    t.aba.m('react-dom').flushSync=f=>f()
    await t.clica(t.classe('la-vai'))
    assert.deepEqual(t.de('/api/season'),[{videoId:id}])
  } finally { t.fala(); await t.aba.desmontar() }
}
async function narracao(arquivo,novo) {
  const el={pause(){this.paused=true},async play(){this.paused=false},currentTime:1,paused:false,ended:false}
  const t=abrir({fontes:arquivo?{[arquivo]:novo}:{},comoNoNavegador:true,elemento:()=>el})
  const {useHistoria2912}=t.m(audio.slice(0,-4))
  let h,pronta=false,visibilidade
  document.addEventListener=(evento,fn)=>{if(evento==='visibilitychange')visibilidade=fn}
  globalThis.requestAnimationFrame=()=>1
  globalThis.cancelAnimationFrame=()=>{}
  const Tela=()=>{h=useHistoria2912(id,pronta,true);return h.painel([])}
  await t.montar(React.createElement(Tela))
  const chega=()=>{h.recebe({geracao:id,cenas:[0],palavras:[],url:'https://example.invalid/audio.mp3'});return t.assentar()}
  await chega()
  const props=()=>t.um((_,tipo)=>tipo==='audio','voz').props
  const play=()=>{el.paused=false;props().onPlaying({currentTarget:el})}
  const ativa=async esperada=>{await t.assentar();assert.equal(h.aguarda,esperada)}
  mock.timers.enable({apis:['setTimeout']})
  try {
    play()
    await t.assentar()
    pronta=true
    await t.montar(React.createElement(Tela))
    await ativa(true)
    props().onWaiting()
    mock.timers.tick(2000)
    await ativa(true)
    play()
    mock.timers.tick(6000)
    await ativa(true)
    props().onWaiting()
    mock.timers.tick(5000)
    props().onWaiting()
    mock.timers.tick(999)
    await ativa(true)
    mock.timers.tick(1)
    await ativa(false)
    for(const acao of ['pausa','aba','erro']) {
      pronta=false
      await t.montar(React.createElement(Tela))
      play()
      pronta=true
      await t.montar(React.createElement(Tela))
      await ativa(true)
      props().onWaiting()
      if(acao==='pausa') props().onPause({currentTarget:{paused:true,ended:false}})
      if(acao==='aba') { document.hidden=true; visibilidade(); document.hidden=false }
      if(acao==='erro') props().onError()
      await ativa(false)
    }
    // Com o filme ainda sendo feito, a voz parada vira pausa e o botão retoma. Um avanço pequeno não recomeça a conta.
    pronta=false
    await t.montar(React.createElement(Tela))
    await chega()
    const botao=p=>p.className==='fa-ouve-tocar'
    const ver=async(estado,parada,rotulo)=>{
      await t.assentar()
      assert.deepEqual([t.um(p=>p['data-estado'],'voz').props['data-estado'],el.paused,t.um(botao,'botão').props['aria-label']],[estado,parada,rotulo])
    }
    play()
    props().onWaiting()
    mock.timers.tick(500)
    el.currentTime+=.2
    mock.timers.tick(5499)
    await ver('tocando',false,'Pause narration')
    mock.timers.tick(1)
    await ver('pausa',true,'Resume narration')
    await t.clicar(botao,'botão')
    assert.equal(el.paused,false)
    play()
    props().onWaiting()
    el.currentTime+=3
    mock.timers.tick(6000)
    await ver('tocando',false,'Pause narration')
    // Uma voz que ainda não começou continua chegando depois do toque.
    await t.montar(React.createElement(Tela,{key:'nova'}))
    await chega()
    Object.assign(el,{currentTime:0,paused:true})
    await t.clicar(botao,'botão')
    props().onWaiting()
    mock.timers.tick(9000)
    await ver('convite',false,'Hear your story')
    play()
    await ver('tocando',false,'Pause narration')
    props().onWaiting()
    mock.timers.tick(6000)
    await ver('pausa',true,'Resume narration')
  } finally { mock.timers.reset(); await t.desmontar() }
}
async function cenas(arquivo,novo){
  const makeDb=()=>({from(table){
    const filtros={}
    return {
      select(){return this},eq(k,v){filtros[k]=v;return this},or(){return this},gte(){return this},order(){return this},
      maybeSingle:async()=>({data:null}),
      limit(){
        if(table==='videos')return this
        const data=filtros.name==='cinematic_submission_claim'?[['u2',outro],['u1',id]]
          .filter(([user])=>!filtros.user_id||filtros.user_id===user)
          .map(([user_id,session_id])=>({user_id,session_id,created_at:new Date().toISOString(),metadata:{status:'settled',quality:'cinematic_seedance',duration:15}})):[]
        return {data}
      }
    }
  }})
  const load=createOfflineLoader({source:alterar(arquivo,novo),env:{NEXT_PUBLIC_SUPABASE_URL:'https://example.invalid',SUPABASE_SERVICE_ROLE_KEY:'offline'},
    globals:{Headers},mocks:{
      'next/server':{NextResponse:{json:x=>x}},
      '@/lib/supabase/server':{createClient:()=>({auth:{getUser:async()=>({data:{user:{id:'u1'}}})}})},
      '@supabase/supabase-js':{createClient:makeDb}
    }})
  const res=await load(ativo).GET({url:'https://example.invalid/api/compose/active',headers:new Headers()})
  assert.deepEqual([res.stage,res.generation_id],['ai_scenes',id])
}
async function previa(arquivo,novo){
  const fila=[],urls=[]
  const load=createOfflineLoader({source:alterar(arquivo,novo),globals:{AbortController,setTimeout:f=>fila.push(f)}})
  let g=null
  const parar=load(fotos).vigiaDasFotos2712({geracao:()=>g,antes:0,recebe(){},busca:async url=>{urls.push(url)}})
  for(g of [null,'cr_render_abc123','invalid-generation',id]) await fila.shift()()
  parar()
  assert.deepEqual(urls,['/api/film-preview/first?g='+id])
}
async function rascunhos(arquivo,novo){
  const cache=new Map()
  const sessionStorage={getItem:k=>cache.get(k),setItem:(k,v)=>cache.set(k,v),removeItem:k=>cache.delete(k)}
  const load=createOfflineLoader({source:alterar(arquivo,novo),globals:{window:{sessionStorage,location:{search:''}},crypto:globalThis.crypto}})
  const {editorForDraft,takeLibraryFilmDraft}=load(editor)
  const Cartoes=recreate.loader({'@/components/InterfaceLanguage':{useUiCopy:()=>s=>s},'@/lib/analytics':{}},arquivo?{[arquivo]:novo}:{})(cartoes.slice(0,-4)).default
  const episodios=[2,3,4].map(n=>({n,title:'Bento '+n,seed:'Bento segue o bilhete até o vagão '+n+'.'}))
  const abrem=props=>[...renderToStaticMarkup(React.createElement(Cartoes,{videoId:id,title:'Bento',episodios,...props})).matchAll(/href="([^"]+)" data-episodio-pronto/g)]
    .map(m=>new URL(m[1].replaceAll('&amp;','&'),'https://example.invalid').searchParams).map(q=>q.get('engine')+' '+q.get('duration'))
  for(const engine of ['seedance','hollywood','kling','veo','sora','h3','h3max','omni','s25']) {
    for(const duration of [15,30,35,45,60,90,31,46]) {
      const draft={engine,duration,aspect:'16:9',language:'pt',verbatim:duration!==15,dialogue:null,origem:{episodioDe:id},text:'Bento segue o bilhete até o último trem.'}
      const href=editorForDraft('u1',draft)
      assert.ok(href)
      const key=new URL(href,'https://example.invalid').searchParams.get('checkout_return')
      const saved=JSON.parse([...cache.values()][0]).draft
      const standard=duration===31||duration===46||duration===45||duration===30&&engine!=='hollywood'
      const expected={...draft,engine:standard?'seedance':engine,duration:duration===31?35:duration===46?60:duration}
      assert.deepEqual(saved,expected)
      assert.deepEqual(JSON.parse(JSON.stringify(takeLibraryFilmDraft('u1',key))),expected)
      assert.deepEqual(abrem({surface:'delivery',engine,duration}),Array(3).fill(expected.engine+' '+expected.duration))
    }
  }
  // Na Library vale o alvo gravado. Sem ele, a medida do arquivo passa um pouco do alvo e o motor continua.
  assert.deepEqual(abrem({surface:'library',engine:'cinematic_hollywood',duration:52,settings:{engine:'hollywood',seconds:45}}),Array(3).fill('seedance 45'))
  assert.deepEqual(abrem({surface:'library',engine:'cinematic_hollywood',duration:78}),Array(3).fill('hollywood 60'))
}
await prova('Library',parede,[library,'aberta && activeFilm?.id === f.id && <ProximosEpisodios','<ProximosEpisodios'])
await prova('Narração',narracao,[audio,'}, 6000)','}, 2000)'],[audio,'- posicao >= 1','- posicao > 0'],[audio,'- posicao >= 1','- posicao >= 9'],
  [audio,"audio.current?.pause(); mudar('pausa') }",'}'],[audio,"enviados.current.has('story_preview_played')",'true'],[audio,'cancelarEspera(); aoOuvir(voz.geracao)','aoOuvir(voz.geracao)'])
await prova('Cenas',cenas,[ativo,'? activeCinematic.session_id : null','? null : null'],[ativo,".eq('user_id', user.id)\n        .eq('name', CINEMATIC_CLAIM_EVENT)",".eq('name', CINEMATIC_CLAIM_EVENT)"])
await prova('Prévia',previa,[fotos,'g && /^[0-9a-f-]{16,64}$/i.test(g)','g'])
await prova('Editor',rascunhos,[editor,'draft = ajustarEpisodio(draft)',''],[ajustes,'d >= draft.duration','d <= draft.duration'],
  [cartoes,'...ajustarEpisodio({ origem: { episodioDe: videoId }, dialogue: null, engine: motor, duration: Number(alvo) })','engine: motor, duration: alvo'],
  [cartoes,"surface === 'delivery' || isStandardDuration(settings?.seconds)",'false'],[cartoes,"surface === 'delivery' || isStandardDuration(settings?.seconds)",'true'],[cartoes,' ?? engine\n','\n'])
