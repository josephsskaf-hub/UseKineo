import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const delivery = 'lib/growth/filmNextSteps.ts'
const shelf = 'lib/growth/libraryFilmShelf.ts'
const metric = 'lib/admin/secondFilmWindow.ts'
async function run(mutation) {
  let applied = false
  const load = createOfflineLoader({
    mocks:{'../serverEvents':{}, '@/lib/analytics':{}},
    source(file,code) {
      if (!mutation || file !== mutation[0]) return code
      assert.ok(code.includes(mutation[1]))
      applied = true
      return code.replace(mutation[1],mutation[2])
    },
  })
  const links=load(delivery)
  assert.equal(links.LIBRARY_NEXT_STEPS_0412,false,'release decision')
  const url=new URL(links.relatedFilmHref('A maré & o farol'),'https://fixture.invalid')
  const fields=load('lib/create/publicEditor.ts').filmEntry(Object.fromEntries(url.searchParams),false,false)
  assert.equal(url.pathname,'/create/film')
  assert.equal(fields.text,links.relatedFilmIdea('A maré & o farol'),'editable text')
  assert.deepEqual([...url.searchParams.keys()].sort(),['ideia','intent_campaign'])

  const calls=[]
  const rows=Array.from({length:1003},(_,i)=>({id:String(i).padStart(4,'0'),title:'Film '+i,video_url:i===0?null:'v',final_video_url:'final',created_at:'2026-12-01',quality_mode:'cinematic_ai'}))
  function query() {
    const q={}
    for(const op of ['select','eq','in','or','order']) q[op]=(...args)=>{calls.push([op,...args]);return q}
    q.range=(start,end)=>{calls.push(['range',start,end]);return {data:rows.slice(start,end+1),error:null}}
    return q
  }
  const films=await load(shelf).libraryFilmShelf({from:query},'owner')
  assert.equal(films.length,1003,'entire collection')
  assert.equal(films[0].video_url,'final')
  assert.equal(calls.filter(c=>c[0]==='eq' && c[1]==='user_id' && c[2]==='owner').length,2,'owner on each page')
  assert.equal(calls.filter(c=>c[0]==='eq' && c[1]==='status' && c[2]==='completed').length,2,'completed films')
  assert.ok(calls.some(c=>c[0]==='in' && c[1]==='quality_mode'))
  assert.ok(calls.some(c=>c[0]==='order' && c[1]==='created_at' && c[2].ascending))
  const epoch=Date.UTC(2026,10,1), h=3600000
  const stamp=n=>new Date(epoch+n*h).toISOString()
  const f=(owner,id,n)=>({user_id:owner,id,created_at:stamp(n)})
  const step=(user_id,video_id,name,n)=>({user_id,video_id,name,created_at:stamp(n),surface:'library',suggestion:'continue'})
  const history=[f('a','a2',74),f('a','a1',2),f('a','a1',2),f('b','b2',75),f('b','b1',2),f('early','e1',-3),f('early','e2',4),f('new','n1',90)]
  const touches=[step('a','a1',links.NEXT_STEP_CLICKED,73),step('a','a1',links.NEXT_STEP_SHOWN,3),step('a','a1',links.NEXT_STEP_SHOWN,4),step('b','b1',links.NEXT_STEP_SHOWN,1),step('other','b1',links.NEXT_STEP_SHOWN,4),step('a','a2',links.NEXT_STEP_CLICKED,75)]
  const result=load(metric).secondFilmWindow(history,touches,epoch,epoch+100*h)
  assert.deepEqual(JSON.parse(JSON.stringify(result)),{all:{accounts:2,second:1},shown:{accounts:1,second:1},clicked:{accounts:1,second:1},pending:1},'72-hour cohort')
  if(mutation) assert.ok(applied)
}
await run()
const mutants=[
  [delivery,'0412 = false','0412 = true','release decision'],
  [delivery,'ideia: relatedFilmIdea(title)','ideia: title','editable text'],
  [shelf,".eq('user_id',owner)",'','owner on each page'],
  [shelf,".eq('status','completed')",'','completed films'],
  [metric,'second <= end','second < end','72-hour cohort'],
  [metric,'start>=since','true','72-hour cohort'],
  [metric,'e.user_id===owner','true','72-hour cohort'],
  [metric,'if (end>cutoff)','if (false)','72-hour cohort'],
]
for(const mutation of mutants) await assert.rejects(()=>run(mutation),error=>error.code==='ERR_ASSERTION' && error.message.includes(mutation[3]),'unfinished mutation '+mutation[1])
console.log('Library A: entrada editável, titular e 1003 filmes, coorte de 72 h; 8/8 mutantes.')
