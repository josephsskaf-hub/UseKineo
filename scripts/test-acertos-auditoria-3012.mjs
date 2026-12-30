// Revisor 2 · A, B2, C e língua. Só telas e servidor simulados.
import assert from 'node:assert/strict'
import { pessoa, tela, GERADOR, le } from './test-support/pessoa-na-tela-2712.mjs'
import { abrir } from './test-support/tela-viva-2312.mjs'
import React from 'react'

const id='11111111-2222-4333-8444-555555555555'
const script='O cão Bento procura o dono na estação. '.repeat(20).trim()
const episodes=[2,3,4].map(n=>({n,title:'Bento no vagão '+n,seed:'Bento segue o cheiro do dono até o vagão '+n+'.'}))
const ponto="  if (entryView !== 'render') {"
const preparar=`
  window.entrega=(motor,segundos)=>{
    setPhase('done')
    setPublicVideoId('${id}')
    setFinalVideoUrl('/teste.mp4')
    setAnalysis({ title:'The Old Dog at the Station' })
    setDuration(segundos)
    if (motor==='fast' && segundos===15) {setServerWatermark(true);setFinalVideoTiming({url:'/teste.mp4',seconds:15})}
    setQuality(motor==='fast'?'fast':'cinematic_ai')
    setAiEngine(motor==='fast'?'seedance':motor)
  }
  window.retomar=async()=>{
    await refreshServerActiveRender()
    resumeServerActiveRender()
  }
`
const fonte=le(GERADOR)
const alterar=(de,para)=>{
  assert.equal(fonte.split(de).length,2,de)
  return fonte.replace(de,()=>para)
}
const geracao='22222222-3333-4444-8555-666666666666'
async function ensaio(codigo,modo='gratis') {
  const gratis=modo==='gratis', retomada=modo==='retomada'||modo==='semGeracao'
  codigo=codigo.replace('  const showNextFilmBenefit =', '  window.oferta = {showReadyOffer,shortPlansBelowPlayer,isPaidAccount,fullVersionOfferEligible,planTier,deliveryOfferSlot,cleanReadySlot,currentResultHasWatermark,activationAccountStatus}; const showNextFilmBenefit =')
  const troca=['entrega',GERADOR,fonte,codigo.replace(ponto,()=>preparar+ponto)]
  const previews=[]
  let ativo=false
  const p=await tela(pessoa(gratis?0:150),GERADOR,{initialUserId:'u1',initialViralPrompt:'The Old Dog at the Station',
    initialChipSeed:.5,fluxoA:true,seedance15:true},'/studio/create?engine=seedance&duration=15&language=en',(c,b,url)=>{
      if(c==='/api/compose/active')return [ativo?{state:'rendering',render_id:id,generation_id:modo==='semGeracao'?null:geracao,
        resumable:true,quality:'cinematic_seedance',duration:15,started_at:new Date().toISOString()}:{state:'none'}]
      if(c==='/api/film-preview/first'){previews.push(url);return [{fotos:[],fora:[]}]}
      if(gratis && c==='/api/me/plan')return [{plan:'free'}]
      if(gratis && /\/credits$/.test(c))return [{credits:0,video_credits:0,plan:'free',hasPaid:false,isCreator:false,isStudio:false,
        isStarter:false,entitlementsResolved:true,entitlementTier:'free',filmsDelivered:0,trialActive:false,seedance15:true,kineo1:false}]
      if(c==='/api/season')return [{season:{fromVideoId:id,language:'pt',episodes}}]
      if(c==='/api/next-episode')return [{title:'A volta de Bento',script}]
      return null
    },troca)
  try{
    globalThis.requestAnimationFrame=window.requestAnimationFrame
    if(retomada){
      ativo=true
      await window.retomar()
      await p.assenta()
      await new Promise(r=>setTimeout(r,40))
      assert.deepEqual(previews,modo==='semGeracao'?[]:['/api/film-preview/first?g='+geracao],'C')
      return
    }
    const aviso=p.aba.m('components/video/FilmReadyNotice1112'),reveal=aviso.useFilmReadyReveal
    aviso.useFilmReadyReveal=props=>({...reveal(props),visible:true})
    for(const [motor,segundos] of gratis?[['fast',15]]:[['fast',30],['fast',45],['hollywood',45],['h3',30],['h3max',30],['omni',30],['s25',30]]){
      window.entrega(motor,segundos)
      await p.assenta()
      const cards=p.acha(a=>a['data-episodio-pronto'])
      assert.equal(p.de('/api/season').length,1,'B2')
      assert.equal(cards.length,6,'B2')
      assert.ok(p.classe('film-ready-next'),'B2')
      assert.doesNotMatch(p.texto(p.classe('film-ready-next')),/Across the aisle|The last stop|The ticket/)
      if(gratis){
        assert.ok(!window.oferta.isPaidAccount && (window.oferta.showReadyOffer||window.oferta.shortPlansBelowPlayer),JSON.stringify(window.oferta))
        assert.equal(p.de('/api/next-episode').length,0)
      } else assert.equal(p.de('/api/next-episode')[0]?.language,'pt','língua')
      for(const card of [cards[0],cards[3]]){
        assert.equal(card.type,'button','A')
        const antes=p.aba.log.pushes.length
        await p.clica(card)
        assert.equal(p.aba.log.pushes.length,antes+1,'A')
        const link=new URL(p.aba.log.pushes.at(-1),'https://teste.invalid')
        const draft=p.aba.m('lib/create/libraryFilmDraft').takeLibraryFilmDraft('u1',link.searchParams.get('checkout_return'))
        assert.deepEqual([draft.text,draft.verbatim,draft.duration,draft.engine,draft.language,draft.origem.episodioDe],
          [gratis?episodes[0].seed:script,!gratis,segundos,'seedance','pt',id],'A')
      }
    }
  }finally{p.fala();await p.aba.desmontar()}
}
async function aba(mutante=false){
  const arquivo='lib/create/useFilmeEmAndamento2812.ts'
  const t=abrir({comoNoNavegador:true,fontes:mutante?{[arquivo]:le(arquivo).replace('const revalidar = () => {','const revalidar = () => { setResposta(undefined)')}:{} })
  const {useGeracao2812}=t.m('lib/create/useFilmeEmAndamento2812')
  let mudar,pendente=false
  document.addEventListener=(nome,f)=>{if(nome==='visibilitychange')mudar=f}
  globalThis.fetch=async()=>pendente?new Promise(()=>{}):{ok:true,json:async()=>({films:[{id:geracao,stage:'final_cut',started_at:new Date().toISOString()}]})}
  const Tela=()=>React.createElement('span',{'data-geracao':useGeracao2812(true,true,1,'render')?.id})
  await t.montar(React.createElement(Tela));await t.assentar()
  const ver=()=>assert.equal(t.achar(a=>a['data-geracao']===geracao).length,1,'aba')
  ver()
  pendente=true
  for(const v of ['hidden','visible']){document.visibilityState=v;mudar();await t.assentar();ver()}
  await t.desmontar()
}
await aba()
await assert.rejects(aba(true),/aba/)
for(const modo of ['gratis','pago','retomada','semGeracao']){await ensaio(fonte,modo);console.log(modo,'OK')}
for(const [modo,de,para,erro] of [
  ['gratis','verbatim: duration !== 15','verbatim: true',/^A\b/],
  ['gratis','(destaque || showReadyOffer || shortPlansBelowPlayer)','(destaque && !showReadyOffer && !shortPlansBelowPlayer)',/^B2\b/],
  ['pago','engine: motorDoEpisodio, duration,','engine: motorDoEpisodio, duration: 35,',/^A\b/],
  ['pago','language: linguaDoFilme }','language }',/^língua/],
  ['retomada','probe.generationId !== probe.renderId ? probe.generationId : null','probe.renderId',/^C\b/],
  ['semGeracao','probe.generationId !== probe.renderId ? probe.generationId : null','probe.generationId ?? probe.renderId',/^C\b/],
]){
  await assert.rejects(ensaio(alterar(de,para),modo),e=>e.code==='ERR_ASSERTION'&&erro.test(e.message),de)
  console.log('mutante detectado',de)
}
process.exit(0)
