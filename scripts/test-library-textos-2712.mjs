// O contrato passa pelo GET real. Nenhuma chamada paga ou rede.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const load = createOfflineLoader()
const M = load('lib/library/textosDoPost2712.ts')
const lang = load('lib/ui/interfaceLanguage.ts')
const english = M.rotulosDoPost('en')
for (const {code} of lang.menuLanguages()) {
  const labels = M.rotulosDoPost(code)
  assert.equal(labels.length, 10)
  assert.ok(labels.every(x => x.trim()))
  if (code !== 'en') assert.notEqual(labels[0], english[0])
}
const received = { ytTitle: 'A turn', ytDescription: 'A turn #Moon #星', tiktokCaption: 'A light #moon #星 #céu' }
const packet = M.lerTextoDoPost({forVideoId:'a', pack:received}, 'a')
assert.equal(M.legendaDaRede(packet, 'youtube'), received.ytDescription)
for (const id of ['tiktok','instagram']) assert.equal(M.legendaDaRede(packet,id),received.tiktokCaption)
assert.equal(M.hashtagsDoPost(packet),'#moon #星 #céu')
for (const bad of [null, {}, {pack:received}, {forVideoId:'b',pack:received}, {forVideoId:'a',pack:{}}, {forVideoId:'a',pack:null}]) {
  assert.equal(M.lerTextoDoPost(bad,'a'), null)
}
let signedIn = true, paid = true, cache = null, lookups = 0
const video = {id:'a',title:'First light',topic:'never copy this private prompt'}
const admin = {from(table) {
  const matches = {}
  return {select(){return this},eq(k,v){matches[k]=v;return this},maybeSingle(){
    if (table==='videos') {
      assert.equal(matches.user_id,'owner')
      return {data:matches.id === video.id ? video : null}
    }
    return {data:{}}
  }}
}}
const handler = createOfflineLoader({
  env:{NEXT_PUBLIC_SUPABASE_URL:'https://example.invalid', SUPABASE_SERVICE_ROLE_KEY:'offline-only'},
  mocks:{
    'next/server':{NextResponse:{json:(body,init)=>({body, status:init?.status ?? 200})}},
    '@supabase/supabase-js':{createClient:()=>admin},
    '@/lib/supabase/server':{createClient:()=>({auth:{getUser:async()=>({data:{user:signedIn?{id:'owner'}:null}})}})},
    '@/lib/reverseTrial':{getEffectiveEntitlement:()=>({treatAsPaid:paid})},
    '@/lib/videoDescription':{KINEO_CREDIT_LINE:'Made with Kineo · usekineo.com'},
    '@/lib/publishPackServer':{garantirPacote:async (_db,id,film,opt)=>{
      assert.equal(opt.escrever,false)
      assert.equal(id,'owner')
      assert.equal(film,video)
      lookups++
      return cache
    }},
  },
})('app/api/publish-pack/route.ts')
const get = (id='a',mode='&draft=title')=>handler.GET({nextUrl:new URL('https://example.invalid/?videoId='+id+mode)})
signedIn=false
assert.equal((await get()).status,401)
signedIn=true
assert.equal((await get('other')).body.pack,null)
assert.equal(lookups,0)
assert.equal((await get('a','')).body.pack,null)
const paidDraft = (await get()).body
assert.equal(paidDraft.pack.ytTitle,video.title)
assert.ok(!JSON.stringify(paidDraft).includes(video.topic))
assert.equal(paidDraft.hasCredit,false)
paid=false
const free = (await get()).body
assert.ok(free.hasCredit && free.pack.tiktokCaption.includes('usekineo.com'))
video.title = 'https://private.invalid/script'
assert.equal((await get()).body.pack,null)
cache=received
assert.equal((await get()).body.pack,received)
const menu=fs.readFileSync('components/library/ShareMenu0912.tsx','utf8')
const post=menu.slice(menu.indexOf('function postTo'),menu.indexOf('async function setVisibility'))
assert.match(post,/void copyPost\([\s\S]+window\.open\([\s\S]+void onDownload\(\)/)
assert.doesNotMatch(post,/\bawait\b/)
assert.match(menu,/void fetch\(path, \{ cache: 'no-store', signal: ctrl.signal \}\)/)
assert.match(menu,/if \(next && !ctrl\.signal\.aborted\)/)
console.log('OK · idioma, isolamento por vídeo e conta, ausência, crédito, GET sem escrita e gesto de compartilhar')
