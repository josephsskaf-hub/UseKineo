import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const load = createOfflineLoader()
const {rotaAntiga} = load('lib/telasAntigas2912.ts')
const paths = load('lib/create/molduraNova.ts').CLIENT_PAGES_2912
assert.equal(paths.length,20)
for (const path of paths) assert.equal(rotaAntiga(path+'/?name=private#other'),path)
for (const [raw,expected] of [
  ['/referral?token=user','/referral'],['/referral/123','/…'],['/ads/team/join?token=secret','/ads/team/join'],
  ['/ads/team/secret','/ads/…'],['/library/abc','/library/…'],['/go/token','/go/…'],['/go/extra/private','/go/…'],
  ['/audio%2Fname','/…'],['//example.com','/…'],['/admin','/…'],['/api/secret','/…'],['','/…'],
]) {
  assert.equal(rotaAntiga(raw),expected)
  assert.equal(rotaAntiga(expected),expected,'the server also filters this route')
}
assert.match(readFileSync('app/api/events/route.ts','utf8'),/body.path = rotaAntiga\(/)
assert.match(readFileSync('components/VisitPageSignal.tsx','utf8'),/useEffect\(observarTelasAntigas, \[pathname\]\)/)

function exercise({brokenKey=false, brokenTimer=false, blocked=false}={}) {
  const storage = new Map([['legacy:menu','1']]), calls = []
  let time=0, tick, observer
  class Element {
    isConnected = true
    constructor(code){this.code=code}
    hasAttribute(){return !!this.code}
    getAttribute(){return this.code}
    closest(){return null}
    querySelectorAll(){return [block]}
    contains(other){return other===this}
    getBoundingClientRect(){return {left:0,top:0,right:120,bottom:24,width:120,height:24}}
  }
  const block = new Element('menu')
  const document = {body:new Element(), visibilityState:'visible', elementFromPoint:()=>block, querySelector:()=>null, addEventListener(){}, removeEventListener(){}}
  const location = {pathname:'/referral', search:'?token=user'}
  const sessionStorage = {
    getItem(k){if (blocked) throw Error();return storage.get(k)},
    setItem(k,v){if (blocked) throw Error();storage.set(k,v)},
  }
  const world = () => createOfflineLoader({
    source(p,s) {
      if (p.endsWith('alarmeTelasAntigas2912.ts')) {
        if (brokenKey) return s.replace("'legacy:' + codigo + ':' + rota","'legacy:' + codigo")
        if (brokenTimer) return s.replace('!inicio || inicio.chave !== chave','!inicio')
      }
      return s
    },
    mocks:{
      './analytics':{trackEvent:(event,meta,path)=>calls.push([event,meta.codigo,path])},
      './deviceClass':{deviceClass:()=> 'desktop'}, './ui/instalar':{esteAparelho:()=>({})},
    },
    globals:{ Element, location, document, sessionStorage, innerHeight:844, innerWidth:390,
      getComputedStyle:()=>({display:'block',visibility:'visible',opacity:'1'}),
      performance:{now:()=>time},
      window:{clearTimeout:()=>{tick=null}, setTimeout:f=>{tick=f;return 1}},
      IntersectionObserver:class {
        constructor(f){this.f=f;observer=this}
        observe(n){this.node=n}
        unobserve(){this.node=null}
        disconnect(){this.node=null}
      },
      MutationObserver:class{observe(){}disconnect(){}},
    },
  })('lib/alarmeTelasAntigas2912.ts').observarTelasAntigas
  const enter=()=>{if(observer.node) observer.f([{target:block,isIntersecting:true}])}
  const advance=ms=>{time+=ms;tick?.()}
  let mount=world()
  const visit=(path,code='menu')=>{
    location.pathname=path;block.code=code
    const clean=mount();enter();advance(1001);clean()
  }
  visit('/referral')
  visit('/referral')
  visit('/affiliate')
  visit('/affiliate','falha')
  if (!blocked) mount=world()
  visit('/referral')
  assert.deepEqual(calls,[
    ['legacy_block_seen','menu','/referral'],
    ['legacy_block_seen','menu','/affiliate'],
    ['legacy_block_seen','falha','/affiliate'],
  ],'code and route')
  location.pathname='/audio'
  const clean=mount()
  enter();advance(800);location.pathname='/video';advance(200)
  assert.equal(calls.length,3,'new page needs its own second')
  advance(1000);clean()
  assert.equal(calls.at(-1)[2],'/video')
  visit('/ads/team/private')
  visit('/ads/team/another')
  visit('/ads/team/join','unknown')
  assert.equal(calls.length,5)
  assert.equal(calls.at(-1)[2],'/ads/…')
  assert.doesNotMatch(JSON.stringify([calls,[...storage.keys()]]),/private|another|unknown|token|user/)
}
exercise()
exercise({blocked:true})
assert.throws(()=>exercise({brokenKey:true}),/code and route/)
assert.throws(()=>exercise({brokenTimer:true}),/new page needs its own second/)
console.log('PASS allowlist, redaction, shared header, same tab, storage blocked, visibility threshold, two counterproofs')
