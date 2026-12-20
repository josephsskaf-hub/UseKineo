// Offline contracts of the episode path. No database, provider call, render or charge.
import assert from 'node:assert/strict'
import { webcrypto } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const id='30000000-0000-4000-8000-000000000003'
const userId='owner-one'
const shot={nome:'Sol',tipo:'animal',nucleo:'red panda',canonica:'Sol wears a yellow raincoat',protagonista:true}
const snapshot = {version:'film_quality_2910_v1', sourceGenerationId:'gen', characters:[shot,{...shot,nome:'Lumi'}],
  characterSheet:'SENSITIVE', portraitUrl:'https://example.invalid/private',characterReferences:[{nome:'Sol',url:'https://example.invalid/photo'}],
  style:{look:'anime',lookPhrase:'anime',suffix:'ink'}}
const original = { status:'settled',generationId:'gen',userId, quality:'cinematic_ai',falModels:['google/gemini-omni-flash/v1.2/text-to-video'],
  response:{quality_snapshot:snapshot,requested_duration:60,duration:52,aspect:'9:16',language:'pt'}}
let receipt = original
const claim = {loadSettledCinematicClaimForRender:async ({userId,renderId})=>({ok:!!userId&&renderId==='render',claim:receipt})}
const load = createOfflineLoader({globals:{crypto:webcrypto},mocks:{
  '@supabase/supabase-js':{createClient:()=>({})},'@/lib/cinematic/claim':claim,'./claim':claim,
},env:{NEXT_PUBLIC_SUPABASE_URL:'https://fixture.invalid', SUPABASE_SERVICE_ROLE_KEY:'offline'}})
const {lookForRender,settingsForRender} = load('lib/library/episodeLookServer')
const {episodeRecommendation,productForSeries,episodeSetup,supportsEpisode}=load('lib/growth/episodeGuide')
const {linkDoProximoEpisodio}=load('lib/proximoEpisodioLink')
const {namedCast}=load('lib/cinematic/episodeCast')
{
  const {ownIdentity,returningIdentity,snapshotCast,castingIdea}=load('lib/cinematic/characterContinuity')
  const {characterBrief}=load('lib/create/ownCast')
  for (const name of ['Fynn','Zoé','星','dudu','Pip 2']) {
    const line=name+' opens a box.'
    const brief=characterBrief({name,story:'a'.repeat(400),look:'a blue robot with a red button',anchor:'b'.repeat(120)})
    assert.ok(brief.length>600)
    assert.equal(castingIdea(brief,line),brief)
    assert.equal(castingIdea('a'.repeat(700),line).length,600)
    const card=ownIdentity(brief,line)
    const characters=snapshotCast([],card)
    const guest={...characters[0],nome:'Guest',canonica:'Guest, a brown bear'}
    const recovered=snapshotCast([guest,{...characters[0],protagonista:false}],card)
    assert.deepEqual(recovered.map(c=>c.protagonista),[false,true])
    assert.equal(returningIdentity(recovered,line).sheet,card.sheet)
    assert.equal(guest.protagonista,true)
    const ambiguous=[characters[0],{...characters[0]}]
    assert.equal(snapshotCast(ambiguous,card),ambiguous)
    assert.equal(returningIdentity(ambiguous,line),null)
    const claim={...original,response:{quality_snapshot:{...snapshot,characters}}}
    const memory=namedCast(claim,userId,id,line,x=>x)
    assert.equal(returningIdentity(memory.fichas,line).sheet,card.sheet)
    assert.equal(memory.referencias.length,0)
    assert.equal(namedCast(claim,'someone-else',id,line,x=>x),null)
    assert.equal(namedCast(claim,userId,id,'A cat runs.',x=>x),null)
    assert.equal(returningIdentity(memory.fichas,name+' turns into a dragon.'),null)
  }
}
const {directNarratedShots}=load('lib/cinematic/shotFidelity')
const {conflictingDoor}=load('lib/cinematic/sceneAnchor')
const {cartoonVoiceBand35}=load('lib/kidsCartoon/cartoonVoiceBand35')
const {preferredInterface}=load('lib/ui/interfaceLanguage')
const {ownCastLink,cleanCast,importPlan,portablePlan}=load('lib/create/ownCast')
const {takeHomeFilmIdea}=load('lib/create/homeFilmIdea')
const {startSeries}=load('lib/kidsCartoon/seriesPlan')
const {durationOnSwitch,duracoesDoMotor}=load('lib/create/motorOpcional')
const standard=duracoesDoMotor('seedance',true), kling=duracoesDoMotor('hollywood',true)
assert.equal(standard.join(),'15,30,35,45,60')
assert.equal(kling.join(),'15,30,60')
assert.equal(durationOnSwitch(30,standard),30)
assert.equal(durationOnSwitch(35,kling),60)
assert.equal(durationOnSwitch(30,kling),30)
assert.equal(durationOnSwitch(15,standard),15)
assert(!duracoesDoMotor('hollywood',false).includes(30))
const data = await settingsForRender(userId,'render')
assert.equal(data.provider,'omni')
assert.equal(data.engine,'seedance')
assert.equal(data.seconds,60)
assert.equal(data.language,'pt')
assert.equal(data.look,'anime')
assert.equal(await lookForRender('owner-two','render'),undefined)
for (const bad of [{status:'pending'},{generationId:'other'},{response:{...original.response,kids_cartoon:'lumi'}}]){
 receipt={...original,...bad}
 assert.equal(await lookForRender(userId,'render'),undefined)
}
for(const [quality,engine,supported] of [['cinematic_ai','seedance',[15,30,35,45,60]],['cinematic_hollywood','hollywood',[15,30,60]]]){
  for(const seconds of [15,30,35,45,60,90]){
   assert.equal(supportsEpisode(engine,seconds),supported.includes(seconds))
   if(!supported.includes(seconds)){assert(!episodeSetup({engine,seconds}));continue}
   for(const look of ['anime','photoreal','animated3d']){
    receipt={...original,quality,response:{...original.response,requested_duration:seconds,quality_snapshot:{...snapshot,style:{...snapshot.style,look}}}}
    const settings=await settingsForRender(userId,'render')
    const current=episodeSetup(settings)
    assert.equal(current.seconds,seconds)
    assert.equal(current.engine,engine)
    const route=linkDoProximoEpisodio({...settings,prompt:'Sol walks to the tree.',parentVideoId:id,duration:current.seconds})
    const q=new URL(route,'https://fixture.invalid').searchParams
    assert.equal(q.get('look'),look)
    assert.equal(q.get('engine'),engine)
    assert.equal(q.get('duration'),String(seconds))
    assert.equal(q.get('language'),'pt')
    assert(!route.includes('SENSITIVE')&&!route.includes('example.invalid'))
    assert.equal(episodeRecommendation(9,seconds,supported),seconds)
   }
  }
}
assert.equal(productForSeries('cinematic_h3'),undefined)
assert.equal(episodeRecommendation(27,15,[60,35,15]),35)
assert.equal(episodeRecommendation(61,60,[15,30,60]),undefined)
assert.equal(episodeRecommendation(7,60,[15,30,60],30),30)
assert.equal(episodeRecommendation(8,60,[]),undefined)
assert.equal(episodeSetup({engine:'hollywood',seconds:30,aspect:'16:9'}),undefined)
const cast=(source=original,owner=userId,intro='Sol goes home.')=>namedCast(source,owner,id,intro,s=>s)
assert.equal(cast().fichas.length,1)
assert.equal(cast().fichas[0].canonica,shot.canonica)
assert(!JSON.stringify(cast()).match(/SENSITIVE|example.invalid|Lumi/))
assert(!cast(original,'stranger'))
assert(!cast(original,userId,'Solar returns.'))
const ensemble = (characters,line) => cast({...original,response:{quality_snapshot:{...snapshot,characters}}},userId,line)
const guest = {...shot,nome:'Sol Maior',nucleo:'Sol Maior',canonica:'Sol Maior, a black dog',protagonista:false}
assert.equal(ensemble([shot,guest],'Sol Maior returns.').fichas.length,1)
assert.equal(ensemble([shot,guest],'Sol Maior returns.').fichas[0].nome,'Sol Maior')
assert.equal(ensemble([shot,guest],'Sol Maior, Sol Maior!').fichas.length,1)
assert.equal(ensemble([shot,guest],'Sol opens the gate for Sol Maior.').fichas.length,2)
assert.equal(ensemble([shot,{...shot,canonica:'Sol, a different dog'}],'Sol arrives.'),null)
assert.equal(ensemble([shot,guest,{...guest,nome:'Sol-Maior'}],'Sol Maior arrives.'),null)
assert(!cast({...original,generationId:'wrong'}))
assert(!cast({...original,response:{quality_snapshot:{...snapshot,characters:[{...shot,canonica:'https://example.invalid'}]}}}))
for(const [lang,line] of Object.entries({en:'A door in the tree.',pt:'Uma porta na árvore.',es:'Una puerta en el árbol.',fr:'Une porte dans le tronc.',it:'Una porta nel tronco.',de:'Eine Tür im Baum.'})){
 const visual='3D animated film. Sol opens the door in the floor. Warm light.'
 const fix=directNarratedShots([visual],[line],line,false)[0]
 assert.equal(fix,'3D animated film. Sol opens the door in the tree trunk. Warm light.',lang)
 assert.equal(directNarratedShots([visual],[line],line,true)[0],visual)
 assert.equal(directNarratedShots([visual],[line],'Other line',false)[0],visual)
 assert(conflictingDoor(line,'The fox opens the door in the floor.'))
 assert(!conflictingDoor(line,'A second door in the floor.'))
 const a=cartoonVoiceBand35('Sol goes home',lang,35),b=cartoonVoiceBand35('Sol goes home',lang,60)
 assert(b.max>a.max && b.aceita>=b.max && b.min<b.max)
 assert.equal(preferredInterface(null,[lang+'-XX'],'ES'),'en')
 assert.equal(preferredInterface(lang),lang==='pt'?'en':lang)
}
const floorLine = 'Sol abre uma porta no chão.'
const treeShot = 'Sol opens the door in the tree trunk.'
assert.equal(directNarratedShots([treeShot],[floorLine],floorLine,false)[0],'Sol opens the door in the floor.')
for (const line of ['Sol não abre uma porta no chão.', 'No door in the floor.', 'Keine Tür im Boden.']) {
 assert.equal(directNarratedShots([treeShot],[line],line,false)[0],treeShot)
 assert(!conflictingDoor(line,treeShot))
}
for(const line of ['Another door in the tree.','No door in the tree.','A door in the tree or a door in the floor?','The door moves into a tree.']){
 const before='A door in the floor.'
 assert.equal(directNarratedShots([before],[line],line,false)[0],before)
}
assert.equal(preferredInterface('en',['pt-BR'],'BR'),'en')
assert.equal(preferredInterface('hi',['de-DE'],'IT'),'en')
assert.equal(preferredInterface(null,['ja-JP'],'DE'),'en')
assert.equal(preferredInterface(null,[],null),'en')
const store=new Map()
const shelf={setItem:(k,v)=>store.set(k,v),getItem:k=>store.get(k),removeItem:k=>store.delete(k)}
const own={name:'Sol',look:'Red panda',anchor:'Golden key',story:'Sol finds a door in the oak.'}
assert(!cleanCast({...own,name:'a'.repeat(50)}))
const take=o=>{
 const route=ownCastLink(own,userId,shelf)
 assert(!route.includes('Sol'))
 const hash=new URL(route,'https://fixture.invalid').hash.replace('own-cast','home-film')
 const read=()=>takeHomeFilmIdea(hash,false,shelf,Date.now(),o,true)
 const text=read()
 assert(!read())
 return text
}
assert(!take('owner-two'))
assert(take(userId).includes('Golden key'))
const plan=startSeries('Sol in the rain','lumi')
const fresh=importPlan({...portablePlan(plan),line:{root:'invalid'},owner:userId},false)
assert(fresh && fresh.id!==plan.id && !fresh.line && !fresh.owner)
assert(!importPlan({...portablePlan(plan),character:'cora'},false))
assert(!importPlan({...portablePlan(plan),episodes:[[]]},false))
const ui=JSON.parse(readFileSync('lib/ui/seriesCopy.json','utf8'))
for (const lang of ['es','de','fr','pt','it'])assert.deepEqual(Object.keys(ui[lang]),Object.keys(ui.pt))
console.log('PASS · 18 episode setups, 6 languages, owner, signed receipt, named cast, placement, voice, export and negative cases')
