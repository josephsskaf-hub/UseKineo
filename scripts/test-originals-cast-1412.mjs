import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const load = createOfflineLoader()
const K = load('@/lib/kidsCartoon/kidsCartoon')
const W = load('@/lib/create/cartoonWorld')
const S = load('@/lib/kidsCartoon/cartoonSequel')
const { nextEpisodeLine } = load('@/lib/kidsCartoon/seriesPlan')
const { CARTOON_NOMES_ELENCO_CASA_0612, CARTOON_TIPO_POR_ID_0612 } = load('@/lib/cinematic/cartoonDuasPortas0612')
const { duracoesDoMotor } = load('@/lib/create/motorOpcional')
const { selectedFilmLook } = load('@/lib/cinematic/filmLook2511Server')
const { pedidoDoStudioSimples } = load('@/lib/growth/studioSimples')
const requested = [15,29,30,35,45,46,60,90]
const all = K.cartoonCharacters(false)
assert.equal(all.length,26)
assert.equal(new Set(all.map(c=>c.name)).size,all.length)
assert.equal(K.kidsCharacter('cora'),null)
assert.equal(W.PORTRAIT_STORIES.length,12)
assert.equal(W.CARTOON_WORLDS.length,5)
assert.equal(new Set(W.PORTRAIT_STORIES.flatMap(w=>w.paths.map(p=>p.idea))).size,36)
const from = '20000000-0000-4000-8000-000000000001'
const ref = '30000000-0000-4000-8000-000000000002'
let starts=0,drafts=0
for (const actor of all) {
  assert(existsSync('public'+actor.portrait),actor.id)
  const world = W.worldFor(actor.id)
  assert.ok(CARTOON_NOMES_ELENCO_CASA_0612.includes(actor.name))
  const lead=K.elencoDoDesenho(actor,[])[0]
  assert.equal(lead.tipo,CARTOON_TIPO_POR_ID_0612[actor.id])
  assert.equal(lead.canonica,actor.sheet)
  assert(lead.protagonista)
  if(world){
    assert.equal(W.cartoonArrival(actor.id,'').ideiaInicial,world.paths[0].idea)
    assert.equal(W.cartoonArrival(actor.id,'My idea.').ideiaInicial,'My idea.')
  }
  for(const duration of requested) for(const language of ['de','en','es','pt','fr','it']) {
    for(const path of world?.paths ?? [{idea:'finds a glowing stone beside a stream.'}]){
      const v=K.validateKidsCartoonRequest({character:actor.id,duration,language,idea:path.idea})
      if (![15,30,35,45,60].includes(duration)){
        assert.equal(v.ok,false)
        assert.equal(v.field,'duration')
        continue
      }
      assert(v.ok,actor.id)
      const payload=K.kidsStoryWriterPrompt({request:v.value,minWords:16,maxWords:36})
      assert(payload.system.includes(actor.sheet))
      assert(payload.user.includes(path.idea))
      const script=actor.name+' walks into a cave. A golden lantern glows.'
      const order=K.kidsCinematicPayload({request:v.value,script,captions:false,generationId:ref})
      assert.equal(order.kids_cartoon,actor.id)
      assert.equal(order.duration,duration)
      assert.equal(order.language,language)
      const memory=S.cartoonMemory({...v.value,script,captions:false})
      assert(memory)
      const next=S.nextCartoonIdeas(memory,language==='pt'||language==='es'?language:'en')
      assert.equal(next.length,3)
      for (const choice of next) {
        const d=S.nextCartoonDraft(memory,choice,ref,nextEpisodeLine(from,actor.id))
        assert.equal(d.character,actor.id)
        assert.equal(d.language,language)
        assert.equal(d.duration,duration)
        assert.equal(d.captions,false)
        assert(d.idea.includes(actor.name) && d.idea.includes('lantern'))
        assert(d.series.includes(from))
        assert.equal(K.validateKidsCartoonRequest(d).ok,true)
        drafts++
      }
      starts++
    }
  }
}
const lengths=Array.from(duracoesDoMotor('seedance'))
assert.deepEqual(lengths,[15,30,35,45,60])
for(const duration of lengths) for (const look of ['animated3d','anime','photoreal']) {
  const url=new URL(pedidoDoStudioSimples({motor:'seedance',texto:'A message in a bottle.',duracao:duration,formato:'9:16',lingua:'es',palavraPorPalavra:false,campanha:'originals_film',look,publicFilm:true}),'https://test.invalid')
  const q=Object.fromEntries(url.searchParams)
  assert.equal(q.look,look)
  assert.equal(q.duration,String(duration))
  assert.equal(selectedFilmLook(look,'user@example.invalid',q),look)
}
console.log('PASS · public cast',all.length,'· valid requests',starts,'· sequel drafts',drafts,'· 3 Film styles × 5 lengths')
