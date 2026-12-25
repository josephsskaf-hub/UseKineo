import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { existsSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const storage = {
  getItem(k) { return this[k] ?? null },
  setItem(k, value) { this[k] = String(value) },
  removeItem(k) { delete this[k] },
}
const load = createOfflineLoader({globals:{sessionStorage:storage,crypto:{randomUUID}}})
const { guestDraft } = load('@/components/originals/guestDraft')
const { ticoStory, publicSelection, viewerIdea, cartoonStory } = load('@/lib/originals/story')
const { cartoonArrivalSupported } = load('@/lib/create/entry')
const { validFilmDraftId } = load('@/lib/create/publicEditor')
const { cartoonMemory } = load('@/lib/kidsCartoon/cartoonSequel')
const { readCartoonReturn, saveCartoonReturn } = load('@/lib/kidsCartoon/cartoonReturnDraft')
const { TRIAL_FREE_FILM_SECONDS } = load('@/lib/freeTierOffer')
assert.equal(publicSelection({}).kind, 'cartoon') // 25/12: the page opens on Lumi. Tico is the last tab.
assert.equal(publicSelection({story:'tico'}).kind, 'tico')
assert.equal(publicSelection({story:'cartoon'}).kind, 'cartoon')
assert.equal(publicSelection({story:'film',path:'3'}).index, 2)
assert.equal(publicSelection({path:'2'}).kind, 'cartoon')
assert.equal(publicSelection({story:'tico',path:'3'}).index, -1)
assert.equal(publicSelection({story:'tico',path:['1','2']}).index, -1)
assert.equal(publicSelection({story:'private'}).kind, 'cartoon')
assert.throws(() => guestDraft(ticoStory, 2, null))
assert.throws(() => guestDraft(ticoStory, 0, undefined))
assert.equal(ticoStory.paths.length, 2)
assert.equal(TRIAL_FREE_FILM_SECONDS, 15)
for (const name of ['previews/galeria/tico-originals.mp4','home-zero/ideias/tico.webp',...ticoStory.paths.map(path => path.art.slice(1))]) assert(existsSync('public/'+name))
for (const actor of [null, randomUUID()]) {
  for (const [i,friend] of ['Lumi','Fynn'].entries()) {
    const {index} = publicSelection({story:'tico',path:String(i+1)})
    const uri = new URL(guestDraft(ticoStory,index,actor),'https://fixture.test')
    const q=uri.searchParams, ref=q.get('draft')
    assert.equal(uri.pathname,'/create/cartoon')
    assert.equal(q.get('resume'),'1')
    assert.equal(q.get('intent_campaign'),'originals_tico_'+friend.toLowerCase())
    // Match app/create/[tab]/page.tsx before it checks functional parameters.
    const arrival=Object.fromEntries(q)
    if (arrival.resume==='1' && arrival.volta===undefined && validFilmDraftId(arrival.draft)) {
      delete arrival.resume
      delete arrival.draft
    }
    assert.equal(cartoonArrivalSupported(arrival,true),true)
    assert.deepEqual([...q.keys()].sort(),['draft','intent_campaign','resume'])
    const draft=readCartoonReturn(ref,actor)
    assert.equal(readCartoonReturn(ref,randomUUID()),null)
    assert.equal(draft.stage,'idle')
    assert.equal(draft.script,'')
    assert.equal(draft.duration,15)
    assert.equal(draft.language,'en')
    assert.equal(draft.character,'tico')
    assert.equal(draft.idea,viewerIdea(ticoStory,i))
    assert(draft.idea.startsWith('Tico'))
    assert(draft.idea.includes(friend) && draft.idea.includes('red scarf') && draft.idea.includes('blue umbrella'))
    assert(draft.idea.includes(i===0?'ice bridge':'cloud'))
    assert(!draft.idea.includes(i===0?'Fynn':'Lumi'))
    const edited={...draft,idea:'Tico visits the silver lake.',duration:45,language:'es',captions:false}
    assert.equal(saveCartoonReturn(ref,actor,edited),true)
    const next=new URL(guestDraft(ticoStory,1-i,actor),'https://fixture.test')
    assert.notEqual(next.searchParams.get('draft'),ref)
    assert.equal(JSON.stringify(readCartoonReturn(ref,actor)),JSON.stringify(edited))
  }
}
const lumi=cartoonStory(cartoonMemory({character:'lumi',script:'Lumi crossed the woods. The lantern glowed in her paws.',duration:35,language:'en',captions:true}))
for(const index of [0,1,2]) {
  const href=new URL(guestDraft(lumi,index,null),'https://fixture.test')
  const draft=readCartoonReturn(href.searchParams.get('draft'),null)
  assert.equal(draft.character,'lumi')
  assert.equal(draft.duration,15)
  assert(!draft.idea.includes('Tico'))
}
console.log('PASS Tico A/B, Lumi, Film links, guest/account boundaries, edited drafts, no generation')
