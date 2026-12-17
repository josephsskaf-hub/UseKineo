// Offline. No network, persisted media, user accounts or billing.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { randomUUID } from 'node:crypto'
const { loader } = createRequire(import.meta.url)('../docs/recreate-0911/test-recreate.cjs')
const load = loader({'@/lib/cinematic/claim':{CINEMATIC_CLAIM_EVENT:'cinematic_submission_claim',CINEMATIC_CLAIM_PATH:'/api/generate-video-cinematic'}})
const { chapterVersions, relatedFilms, shelfStyle } = load('lib/library/libraryShelf')
const { attachShelfStyles } = load('lib/library/libraryShelfServer')
const { cartoonMemory, nextCartoonIdeas, nextCartoonDraft } = load('lib/kidsCartoon/cartoonSequel')
const { readSeries, nextEpisodeLine } = load('lib/kidsCartoon/seriesPlan')
const { FILM_QUALITY_SNAPSHOT_VERSION:version } = load('lib/filmComplete/qualityInheritance')
const owner = randomUUID()
const rows = ['photoreal','animated3d','anime','noir','unknown','illustration','anime'].map((look,i) => ({
  session_id:'session'+i,source:'session'+i,version,look,render:'render'+i,
}))
rows[3].lead = 'tico'
rows[6].source = 'mismatch'
const calls=[]
const reader = {
  from(table) {
    const q={table}
    calls.push(q)
    return {
      select(fields){q.fields=fields;return this},
      eq(k,v){q[k]=v;return this},order(){return this},limit(v){q.limit=v;return this},
      abortSignal(){return {data:q.name==='compose_submission_claim'?rows:[...rows].reverse()}}
    }
  }
}
const films = rows.map((_,i)=>({ id:randomUUID(),canCheckCartoon:true,status:'completed',title:'The hidden mountains',video_url:'fixture'+i }))
const raw = rows.map(r=>({render_id:r.render}))
await attachShelfStyles(reader,owner,films,raw)
assert.equal(calls.length,2)
for (const q of calls) {
  assert.equal(q.table,'events')
  assert.equal(q.user_id,owner)
  assert.ok(q.path && q.name && q.limit<=1000)
  assert.doesNotMatch(q.fields,/script|prompt|url|caption|\*/)
}
assert.deepEqual(films.map(shelfStyle),['Film','Cartoon','Anime','Cartoon',undefined,'Cartoon',undefined])
assert.doesNotMatch(JSON.stringify(films),/session|render|sourceGeneration|tico/i)
await attachShelfStyles(reader,'',films,raw)
assert.equal(calls.length,2)
const lost = [{canCheckCartoon:true}]
await attachShelfStyles({from(){throw Error('offline')}},owner,lost,raw)
assert.equal(lost[0].shelfStyle,undefined)
assert.deepEqual(relatedFilms(films[1],films,new Set([films[3].id])),[films[5]])
assert.deepEqual(relatedFilms(films[4],films,new Set()),[])
assert.equal(relatedFilms({...films[1],title:'The hidden world'},films,new Set()).length,0)
const items = [1,2,3,3,4].map((part,i)=>({part,id:films[i].id,created_at:new Date(i*1000).toISOString()}))
const versions = chapterVersions([...items].reverse())
assert.deepEqual(versions.map(v=>v.version),[null,null,1,2,null])
for (const parent of versions.filter(v=>v.part===3)) {
  for (const duration of [15,30,35,45,60]) {
    const memory=cartoonMemory({character:'preta',captions:false,duration,language:'pt',script:'Amora e Guilhermina encontram Preta. As três correm pelo parque.'})
    const line=nextEpisodeLine(parent.id,'preta',{root:items[0].id,parent:items[1].id,part:3,character:'preta'})
    for(const idea of nextCartoonIdeas(memory,'en')){
      assert.ok(idea.idea.length<=300)
      for(const name of ['Preta','Amora','Guilhermina'])assert.ok(idea.idea.includes(name))
      const draft=nextCartoonDraft(memory,idea,randomUUID(),line)
      const plan=readSeries(draft.series,false)
      assert.equal(plan.line.parent,parent.id)
      assert.equal(plan.line.part,4)
      assert.equal(draft.language,'pt')
      assert.equal(draft.duration,duration)
      assert.equal(draft.captions,false)
    }
  }
}
const fynn=cartoonMemory({character:'fynn',language:'pt',duration:35,captions:true,script:'Uma borboleta amarela pousou no nariz de Fynn.'})
for (const c of nextCartoonIdeas(fynn,'en')) {
  assert.match(c.plot,/borboleta/)
  assert.doesNotMatch(c.idea,/chave|tronco/)
}
console.log('PASS Library styles, owner scope, partial history, suggestions, two branches, all five durations, Fynn and trio')
