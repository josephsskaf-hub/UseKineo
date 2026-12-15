// No network, database, billing or real generation. Follow the public choices through sign-in and the next episode.
import assert from 'node:assert/strict'
import { webcrypto } from 'node:crypto'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

function storage() {
  const map = new Map()
  return {getItem:key=>map.get(key) ?? null, setItem:(key,val)=>map.set(key,val), removeItem:key=>map.delete(key)}
}
const localStorage=storage(), sessionStorage=storage()
const load = createOfflineLoader({ globals:{ crypto:webcrypto, localStorage, sessionStorage }, mocks:{'@/lib/analytics':{}} })
const k = load('lib/kidsCartoon/kidsCartoon')
const film = load('lib/create/publicEditor')
const { readCreationHandoff } = load('lib/creationHandoff')
const { duracaoPedidaDaUrl } = load('lib/growth/descidaFilmeGratis')
const { validateDiretorRequest } = load('lib/diretor/suggest')
const { episodeSetup } = load('lib/growth/episodeGuide')
const review = load('lib/growth/episodeReview1212')
const { duracaoDoStudio, linkDoProximoEpisodio, motorDoStudio } = load('lib/proximoEpisodioLink')
const { retryDurationFor } = load('lib/navigation/reviewVideoRetry')
const { custoDoMotor, duracoesDoMotor } = load('lib/create/motorOpcional')
const { creditCostForDuration } = load('lib/credits/engineCost')
const { duracaoDoFilmeAssinada } = load('lib/cinematic/duracaoDoFilme')
const { checarDuracao } = load('lib/durationByEngine')
const parent='00000000-0000-4000-8000-000000000030',owner='demo'
const script='Fynn and Lumi reach the tree with the golden key.'
const standard = [15,30,35,45,60]
const costs = [10,18,21,27,35]
assert.deepEqual(Array.from(duracoesDoMotor('seedance')), standard)
assert.deepEqual(Array.from(k.KIDS_CARTOON_DURATIONS), standard)
assert.deepEqual(Array.from(duracoesDoMotor('hollywood', true)), [15,30,60])
assert(!duracoesDoMotor('hollywood',false).includes(30))
const base = {text:script, language:'es', aspect:'9:16', verbatim:false, dialogue:null, look:'animated3d'}
for(const [quality,expected,seconds] of [
  ...standard.map(d=>['cinematic_ai','seedance',d]),
  ...[15,30,60].map(d=>['cinematic_hollywood','hollywood',d])
]){
  const engine=motorDoStudio(quality)
  assert.equal(engine,expected)
  const setup=episodeSetup({...base,engine,seconds})
  assert.equal(setup.engine,expected)
  assert.equal(setup.seconds,seconds)
  assert.equal(checarDuracao(engine,seconds).ok,true)
  const duration=duracaoDoStudio(engine,seconds)
  assert.equal(duration,String(seconds))
  const link=linkDoProximoEpisodio({...base,prompt:script,parentVideoId:parent,engine,duration})
  const q=new URL(link,'https://example.invalid').searchParams
  assert.equal(q.get('engine'),expected)
  assert.equal(q.get('series_parent'),parent)
  assert.equal(readCreationHandoff(q).duration,seconds)
  assert.equal(film.filmEntry(Object.fromEntries(q),true,true).duration,seconds)
  assert.equal(duracaoPedidaDaUrl(duration,engine),seconds)
  const draft={ ...base,engine,duration:seconds }
  const key=film.saveGuestFilmDraft(draft,localStorage).get('draft')
  const restored=film.restoreFilm(key,true,owner)
  assert.equal(restored?.engine,expected)
  assert.equal(restored?.duration,seconds)
  assert.equal(restored?.text,script)
  assert.equal(validateDiretorRequest({...draft,mode:'ai'}).input.duration,seconds)
  assert(review.saveEpisodeReview({parent,owner,script,setup,choice:setup,previousEngine:engine,previousSeconds:seconds}))
  const plans = new URL(review.episodeReviewPlansHref(parent),'https://example.invalid')
  assert(review.episodeReviewBackFromPlans(owner,plans.searchParams))
  assert.equal(review.episodeReviewBackFromPlans('someone-else',plans.searchParams),null)
  const next=review.readEpisodeReview(owner,parent)
  assert.equal(next.setup.engine,expected)
  assert.equal(next.setup.seconds,seconds)
  assert.equal(next.script,script)
  if (engine !== 'seedance') continue
  assert.equal(retryDurationFor(engine,seconds),duration)
  const cost=creditCostForDuration(quality,true,seconds)
  assert.equal(custoDoMotor(engine,seconds),cost)
  assert.equal(cost,costs[standard.indexOf(seconds)])
  const request={character:'fynn',language:'es',duration:seconds,idea:script}
  assert(k.validateKidsCartoonRequest(request).ok)
  const payload=k.kidsCinematicPayload({generationId:parent,script,request})
  assert.equal(payload.engine,expected)
  assert.equal(payload.duration,seconds)
  const compose=k.kidsComposePayload({generationId:parent,clipUrls:[],voiceover:script,captions:[],duration:payload.duration,topic:script,quality,language:request.language,speed:null})
  assert.equal(compose.duration,seconds)
  assert.equal(duracaoDoFilmeAssinada({pedida:60,quality,claimResponse:{duration:seconds,verbatim:true}}),seconds)
}
for(const seconds of [29,31,44,46,90,NaN]){
  assert(!episodeSetup({engine:'seedance',seconds}))
  assert(!k.isKidsCartoonDuration(seconds))
}
for(const seconds of [35,45]){
  const choice={engine:'hollywood',seconds,scriptMode:'ai'}
  assert(!episodeSetup(choice))
  assert(!review.saveEpisodeReview({parent,owner,script,choice}))
}
assert(!film.validEditorFilmDraft({...base,engine:'hollywood',duration:45}))
assert.equal(duracaoDoFilmeAssinada({pedida:60,quality:'cinematic_veo',claimResponse:{duration:30,verbatim:true}}),60)
assert.equal(readCreationHandoff(new URLSearchParams('duration=45')).duration,35)
assert.equal(retryDurationFor('hollywood',30),'30')
console.log('PASS Film + Cartoon, same engine on return. Standard credits in duration order',costs)
