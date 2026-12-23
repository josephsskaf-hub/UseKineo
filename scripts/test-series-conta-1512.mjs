// Offline: real routes and parsers, simulated accounts and in-memory data only.
import { strict as assert } from 'node:assert'
import { webcrypto } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const a = '10000000-0000-4000-8000-000000000001'
const b = '10000000-0000-4000-8000-000000000002'
const id = '30000000-0000-4000-8000-000000000003'
const url = 'https://fixture.invalid'
const rows = []
let actor = a
let authChecks = 0
function from(name) {
  assert.equal(name,'story_drafts')
  const where = {}
  let mode, values
  const match = row => Object.entries(where).every(([k,v]) => row[k] === v)
  return {
    select() { return this },
    eq(k,v) { where[k] = v; return this },
    order() { return this },
    limit(n) { return { data: rows.filter(match).slice(0,n) } },
    insert(data) { mode = 'insert'; values = data; return this },
    update(data) { mode = 'update'; values = data; return this },
    delete() { mode = 'delete'; return this },
    maybeSingle() {
      if (mode === 'insert') {
        if (rows.some(r => r.id === values.id && r.owner_id === values.owner_id && r.kind === values.kind)) {
          return { error: {code:'23505'} }
        }
        rows.push(values)
      } else {
        const index = rows.findIndex(match)
        if (index === -1) return { data: null }
        if (mode === 'delete') rows.splice(index,1)
        else Object.assign(rows[index], values)
      }
      return { data: {id} }
    },
  }
}
const client = {from, auth:{ getUser() { authChecks++; return {data:{user:actor ? {id:actor} : null}} } }}
const loader = flag => createOfflineLoader({
  mocks: {
    'next/server':{ NextResponse:{ json:(body,init) => ({body,...init}) } },
    '@/lib/supabase/server':{createClient:()=>client},
    '@/lib/internalAccounts':{isConfirmedFounder:()=>false},
  },
  globals: {crypto:webcrypto},
  source(file,code) {
    return file === 'lib/create/storyShelf.ts' ? code.replace(/const STORY_SYNC = (true|false)/,'const STORY_SYNC = '+flag) : code
  },
})
const route = 'app/api/story-shelf/route'
const {menuLanguages,preferredInterface,landingLanguages,interfaceLanguageIsRtl,INTERFACE_LANGUAGE_OPTIONS} = loader(false)('lib/ui/interfaceLanguage')
const primary = ['de','en','es','fr','he','it','nl','pl','ru']
for (const {code} of INTERFACE_LANGUAGE_OPTIONS) {
  assert.equal(preferredInterface(code),primary.includes(code) ? code : 'en')
  assert.deepEqual(Array.from(menuLanguages(code), item=>item.code).sort(),primary)
}
assert.equal(preferredInterface(null,['de-DE'],'BR'),'en')
assert.equal(preferredInterface(null,['pt-BR'],'US'),'en')
assert.equal(preferredInterface(null,[],'MX'),'en')
for(const saved of [null,undefined,'','pt-BR','pt','ar','__proto__',true,{}]) assert.equal(preferredInterface(saved),'en')
assert.equal(JSON.stringify(landingLanguages('pt-BR','pt')),'{"browser_language":"pt"}')
for(const code of primary) assert.equal(landingLanguages('pt-BR',code).ui_language,code)
assert.equal(interfaceLanguageIsRtl('ar'),true)
assert.equal(interfaceLanguageIsRtl('en'),false)
assert.equal(JSON.stringify(landingLanguages('pt-BR','en')),'{"browser_language":"pt","ui_language":"en"}')
assert.equal(JSON.stringify(landingLanguages('de-AT',null)),'{"browser_language":"de"}')
assert.equal(JSON.stringify(landingLanguages('not a language','xx')),'{}')
assert.equal((await loader(false)(route).GET({})).status,404)
assert.equal(authChecks,0)
const load = loader(true)
const api = load(route)
const {nextCartoonDraft,cartoonMemory,nextCartoonIdeas} = load('lib/kidsCartoon/cartoonSequel')
const {portablePlan,importPlan} = load('lib/create/ownCast')
const {seasonGuide} = load('lib/library/seasonGuide')
const {readSeries} = load('lib/kidsCartoon/seriesPlan')
const {filmDirections} = load('lib/growth/filmDirections')
const dictionary = JSON.parse(readFileSync('lib/ui/seriesCopy.json','utf8'))
const memory = cartoonMemory({character:'lumi',duration:35,language:'pt',captions:false,
  script:'Lumi e Fynn caminham juntos pelo bosque. Uma lanterna aparece entre as raízes do carvalho.'})
assert(memory)
const [choice] = nextCartoonIdeas(memory,'en')
assert(choice.idea.includes('carvalho') && choice.idea.includes('Lumi') && choice.idea.includes('Fynn'))
for (const lang of ['pt','es']) assert.equal(nextCartoonIdeas(memory,lang)[0].idea,choice.idea)
const draft = nextCartoonDraft(memory,choice,id)
const plan = readSeries(draft.series)
assert(plan)
assert.equal(plan.setup.language,'pt')
assert.equal(plan.setup.duration,35)
assert.equal(plan.setup.captions,false)
const portable = portablePlan({...plan, setup:{...plan.setup,owner:a}, line:{root:a,parent:b,part:2},owner:a})
assert(!('line' in portable) && !('id' in portable) && !('owner' in portable.setup) && !('owner' in portable))
const reopened = importPlan(portable,false)
assert.notEqual(reopened.id,id)
assert.equal(JSON.stringify(reopened.setup),JSON.stringify(plan.setup))
assert.equal(JSON.stringify(reopened.episodes),JSON.stringify(plan.episodes))
assert.equal(importPlan({...portable,setup:{...plan.setup,captions:'false'}},false),null)
assert.equal(importPlan({...portable,setup:{...plan.setup,duration:600}},false),null)
assert(readSeries(JSON.stringify({...plan,setup:undefined})))
assert.equal(seasonGuide(a,memory,1,false).remaining,42)
assert.equal(seasonGuide(a,memory,2,false).remaining,21)
assert.equal(seasonGuide(a,memory,1,false).group,seasonGuide(a,memory,2,false).group)
assert.notEqual(seasonGuide(a,memory,1,false).group,seasonGuide(b,memory,1,false).group)
for(const args of [[null,memory,1,false],[a,{...memory,duration:15},1,false],[a,memory,1,true],[a,memory,3,false]]) {
  assert.equal(seasonGuide(...args),undefined)
}
for(const lang of ['pt','es','de','fr','it']) {
  const phrases = dictionary[lang]
  for(const theme of ['other','paper boat','fox','cat','ship','train','moon','dogs','key']) {
    for(const entry of filmDirections(theme)) assert(phrases[entry.idea] && phrases[entry.label],lang+' '+entry.label)
  }
  {
    const paths = readFileSync('lib/kidsCartoon/cartoonSequel.ts','utf8').replaceAll('\r\n','\n')
    let covered = 0
    for (const [,choices] of paths.matchAll(/  en: \[\n([\s\S]*?)\n  \],/g)) {
      for (const [,title,script] of choices.matchAll(/\['([^']+)', '([^']+)'\]/g)) {
        const hint = script.split(/(?<=[.!?])\s+/u).slice(0,2).join(' ')
        assert(phrases[title] && phrases[hint], lang+' '+title)
        covered++
      }
    }
    assert(covered>=33)
  }
}
async function call(method, data, {owner=actor, origin=url, kind='series'}={}) {
  const headers = new Map([['x-draft-owner',owner],['origin',origin],['content-type','application/json']])
  const response = await api[method]({method,headers,nextUrl:new URL(url+'/api/story-shelf?kind='+kind),text:()=>JSON.stringify(data)})
  assert.match(response.headers['Cache-Control'],/no-store/)
  return response
}
const item = {id,revision:0,payload:{...plan,untrusted:'extra',setup:{...plan.setup,owner:a}}}
actor = null
assert.equal((await call('GET')).status,401)
actor = a
assert.equal((await call('PUT',item,{origin:'https://other.invalid'})).status,403)
assert.equal((await call('PUT',item,{owner:b})).status,403)
assert.equal((await call('PUT',{...item,id:b})).status,400)
assert.equal((await call('PUT',item)).body.revision,1)
assert.equal((await call('PUT',item)).status,409)
const list = (await call('GET')).body.items
assert.equal(list.length,1)
assert.equal(list[0].payload.setup.language,'pt')
assert(!('untrusted' in list[0].payload) && !('owner' in list[0].payload.setup))
assert.equal((await call('PUT',list[0])).body.revision,2)
assert.equal((await call('DELETE',list[0])).status,409)
assert.equal((await call('PUT',list[0])).status,409)
const cast = {id,revision:0,payload:{name:'Lumi',look:'orange fox',anchor:'oak',story:'',image:'ignored'}}
assert.equal((await call('PUT',cast,{kind:'character'})).status,200)
assert(!('image' in (await call('GET',null,{kind:'character'})).body.items[0].payload))
actor = b
assert.equal((await call('GET')).body.items.length,0)
assert.equal((await call('GET',null,{kind:'character'})).body.items.length,0)
assert.equal((await call('GET',null,{owner:a})).status,403)
assert.equal((await call('DELETE',{...item,revision:2})).status,409)
assert.equal((await call('PUT',{...item,revision:2})).status,409)
actor = a
assert.equal((await call('DELETE',{...item,revision:2})).status,200)
assert.equal((await call('GET')).body.items.length,0)
assert.equal(rows.length,1)
console.log('OK · plans, setup, translations, guide and two isolated mock accounts, stale versions and injection')
