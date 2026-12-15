// Offline. Exercise the real editor, signup transfer and verbatim payload with a synthetic story.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const { aba, React } = createRequire(import.meta.url)('../docs/studio-na-moldura-1011/runtime.cjs')
const base = 'https://www.usekineo.com/create/cartoon?character=lumi&utm_source=claude&utm_medium=artifact&utm_campaign=next_scene'
const story = 'Lumi, a little lantern fox, and Fynn, a mint-green dragon. 🦊 & + ? # %\nChão, luz e coração. '.padEnd(596, 'a') + ' END'
assert.equal(story.length, 600)
const link = (text, language) => base + '#scene=' + encodeURIComponent(text) + '&lang=' + language
const tpl = 'components/kidsCartoon/KidsCartoonTemplate.tsx'
let transfer
const transferRef='804f4a4a-0a68-4835-94b5-4484467ace17'
const signupPath='/signup?redirect='+encodeURIComponent('/create/cartoon?draft='+transferRef+'&volta=1')
async function open(url, actor, plan, storage=[], regular=false) {
  const requests = []
  const t = aba({[tpl]: (await import('node:fs')).readFileSync(tpl,'utf8')
    .replace('const actor = useAccountActor()', 'const actor = props.accountId')
    .replace("import { readMediaDraft, saveMediaDraft } from '@/lib/create/visitorMediaDraft'", 'const {readMediaDraft,saveMediaDraft}=globalThis.testTransfer')})
  for(const [key,value] of storage)t.log.storage.set(key,value)
  globalThis.testTransfer = {
    saveMediaDraft: async (_, fields) => { transfer = fields; return signupPath },
    readMediaDraft: async () => ({fields:transfer}),
  }
  const dest = new URL(url)
  window.location = { pathname:dest.pathname, href:url, search:dest.search, hash:dest.hash, assign:u=>t.log.pushes.push(u) }
  window.history = {state:null, replaceState(_,__,u){const v=new URL(u,url);window.location.href=v.href;window.location.search=v.search;window.location.hash=v.hash}}
  document.documentElement = {dataset:{}}
  window.dispatchEvent = () => true
  window.scrollTo = () => {}
  globalThis.localStorage = { getItem:()=>null, setItem(){}, removeItem(){} }
  globalThis.fetch = async (path, init) => {
    const post = !!init?.body
    if (post) requests.push([path,JSON.parse(init.body)])
    return {ok:!post,status:post?400:200,json:async()=>({cartoon_plan:plan,credits:100})}
  }
  const Template=t.m('components/kidsCartoon/KidsCartoonTemplate').default
  const Box=t.m('components/create/CaixaNovaDoCartoon').default
  let k
  t.mount(React.createElement(Template,{accountId:actor,visitante:!actor,personagemInicial:'lumi',moldura:state=>{
    k=state
    return React.createElement(Box,{k,showClip:false,showRecreate:false})
  }}))
  await t.settle()
  assert.equal(k.stage,regular?'idle':'review')
  assert.equal(k.character,'lumi')
  assert.equal(k.char.kind.en,'Lantern fox')
  if (!regular) assert.equal(k.duration,35)
  assert.equal(requests.length,0)
  assert.equal(window.location.hash,'')
  assert.ok(!window.location.href.includes('lantern'))
  assert.ok(!JSON.stringify(t.log.events).includes('lantern'))
  return { t, k, requests, click:async()=>{t.click(p=>p['data-testid']==='cartoon-caixa-generate','continue');await t.settle()} }
}
const g=await open(link(story,'pt'),null,false)
assert.equal(g.k.script, story)
assert.equal(g.k.language,'pt')
const {nextSceneDraft}=g.t.m('lib/kidsCartoon/nextScene')
for(const bad of [link(story+'x','en'),link(' ','en'),link('a','xx'),link(story,'pt')+'&scene=b', ...['character=cora','character=mia','draft=x&character=lumi','example=x&character=lumi','character=lumi&volta=1'].map(v=>link(story,'pt').replace('character=lumi',v)),link(story,'pt').replace('claude','other')]){
  assert.equal(nextSceneDraft(new URL(bad)),null)
}
const ref=new URL(window.location.href).searchParams.get('draft')
const {readCartoonReturn}=g.t.m('lib/kidsCartoon/cartoonReturnDraft')
assert.equal(readCartoonReturn(ref,null).script,story)
assert.equal(readCartoonReturn(ref,'other'),null)
const edited=story.replace('END','FIM')
assert.equal(new URL(window.location.href).searchParams.get('resume'),'1')
g.t.click(p=>p['data-edit-cartoon']!==undefined,'open full script')
await g.t.settle()
g.t.type((p,tag)=>tag==='textarea' && p.value===story,edited,'script')
await g.click()
assert.equal(transfer.sceneScript,edited)
assert.equal(g.requests.length,0)
assert.deepEqual(g.t.log.pushes,[signupPath])
const remembered=[...g.t.log.storage]
const backUrl=window.location.href
assert.equal(new URL(backUrl).searchParams.get('draft'),transferRef)
assert.ok(!decodeURIComponent(backUrl).includes('lantern'))
const guest=await open(backUrl,null,false,remembered)
assert.equal(guest.k.script,edited)
assert.equal(guest.k.language,'pt')
assert.equal(guest.requests.length,0)
assert.equal(guest.t.m('lib/kidsCartoon/cartoonReturnDraft').readCartoonReturn(transferRef,'other'),null)
const after=await open(backUrl,'fixture',false,remembered)
assert.equal(after.t.m('lib/kidsCartoon/cartoonReturnDraft').readCartoonReturn(transferRef,null),null)
assert.equal(after.k.script,edited)
await after.click()
// Plans now open over the edited story. The offer must not navigate or generate.
assert.equal(after.t.log.pushes.length,0)
assert.match(after.t.html(), /<dialog[^>]+aria-labelledby="cartoon-plan-heading"/)
assert.match(after.t.html(), /<figcaption>[\s\S]*?35 s[\s\S]*?Lumi[\s\S]*?FIM<\/p>/)
assert.match(after.t.html(), /data-cartoon-checkout=/)
assert.equal(after.requests.length,0)
const paid=await open(link(story,'en'),'fixture',true)
assert.equal(paid.k.language,'en')
await paid.click()
assert.equal(paid.requests.length,1)
const [[path,payload]]=paid.requests
assert.equal(path,'/api/generate-video-cinematic')
assert.equal(payload.prompt,story)
assert.equal(payload.kids_cartoon,'lumi')
assert.equal(payload.script_mode,'verbatim')
console.log('PASS · 600 chars, edits, PT guest → mocked signup → plans, EN paid mock → verbatim Lumi, draft isolation, invalid links, no auto-render')

const plain=await open(base,null,false,[],true)
const text='Mora e Preta ouviram três sinos.\nGuilhermina achou a chave! 🐶'
plain.t.type((p,tag)=>tag==='textarea',text,'custom cartoon idea')
await plain.click()
assert.equal(transfer.idea,text)
const previous=window.location.href
assert.ok(!decodeURIComponent(previous).includes('Guilhermina'))
const restored=await open(previous,null,false,[...plain.t.log.storage],true)
assert.equal(restored.k.idea,text)
assert.equal(restored.k.character,transfer.character)
assert.equal(restored.k.duration,Number(transfer.duration))
assert.equal(restored.requests.length,0)
const empty=await open(previous,null,false,[],true)
assert.notEqual(empty.k.idea,text)
console.log('PASS · manual Cartoon idea, same tab Back, duration, character, empty separate session')
