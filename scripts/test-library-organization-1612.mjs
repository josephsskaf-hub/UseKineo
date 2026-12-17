// Offline behavior checks only: no network, secrets, customer records or generation.
import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import ts from 'typescript'
let checks=0
const check=(condition,label)=>{assert.ok(condition,label);checks++}
const states=[], effects=[];let cursor=0
const storage=new Map(),listeners=new Map()
const window={addEventListener:(k,fn)=>listeners.set(k,fn),removeEventListener:k=>listeners.delete(k),setInterval:()=>1,clearInterval(){},setTimeout,clearTimeout}
const localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}
const owner='abcdabcd-1111-4222-8444-abcdabcdabcd'
const fileId='bbbbbbbb-1111-4222-8444-bbbbbbbbbbbb'
const favorites=new Set()
const fetch=async(url,init)=>{
  assert.equal(url,'/api/library/favorites')
  assert.equal(init.headers['x-library-owner'],owner)
  const data=init.body&&JSON.parse(init.body)
  if(data) data.starred?favorites.add(data.id):favorites.delete(data.id)
  return {ok:true,json:async()=>({owner,favorites:[...favorites],accepted:data?[data.id]:[]})}
}
const react={
  useState(init){const i=cursor++;if(!(i in states))states[i]=init;return [states[i],v=>{states[i]=v}]},
  useMemo:fn=>fn(),useRef:init=>{const i=cursor++;return states[i]??={current:init}},
  useEffect:fn=>effects.push(fn),
}
const box={exports:{},require:id=>id==='react'?react:{},window,document:window,localStorage,fetch,AbortController}
function compile(path){
  const code=ts.transpileModule(fs.readFileSync(path,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.React}}).outputText
  vm.runInNewContext(code,{...box})
}
box.require=id=>id==='react'?react:{useAccountActor:()=>owner}
compile('components/library/useLibraryFavorites.ts')
const sync=box.exports
box.exports={}
box.require=id=>id==='react'?react:id.endsWith('/useLibraryFavorites')?sync:{}
compile('components/LibraryOrganization.tsx')
const {organizeAssets,libraryFormat,useLibraryOrganization}=box.exports
const items=[{id:'new',name:'Z'},{id:'old',name:'A'}]
check(organizeAssets(items,[],false,'oldest',x=>x.name)[0].id==='old','oldest first')
check(items[0].id==='new','source order is never mutated')
check(organizeAssets(items,['old','other-account'],true,'newest',x=>x.name).length===1,'favorites only intersect currently authorized assets')
check(organizeAssets(items,[],false,'name',x=>x.name)[0].name==='A','name sorting')
check(libraryFormat('youtube_shorts')==='9:16'&&libraryFormat('youtube')==='16:9'&&libraryFormat(null)==='','format is derived only from known metadata')
const render=()=>{cursor=0;return useLibraryOrganization([{id:fileId}],owner)}
const tick=()=>new Promise(resolve=>setImmediate(resolve))
render()
const dispose=effects.shift()()
await tick()
render().toggle(fileId)
check(render().favorites.includes(fileId),'favorite changes immediately')
await tick()
const key='kineo:library:favorites:v2:'+owner
check(storage.get(key)===JSON.stringify([fileId])&&favorites.has(fileId),'only opaque ID persisted to its own account')
render().toggle(fileId)
check(render().favorites.length===0,'favorite can be removed')
await tick()
storage.set('kineo:library:favorites:v1','{"corrupt":true}')
listeners.get('storage')({key:'kineo:library:favorites:v1'})
await tick()
check(render().favorites.length===0&&!favorites.has(fileId),'corrupt storage safely ignored')
dispose()
console.log(`PASS library organization · ${checks} offline checks including optimistic save, removal and malformed storage`)
