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
async function open(url, actor, plan) {
  const requests = []
  const t = aba({[tpl]: (await import('node:fs')).readFileSync(tpl,'utf8')
    .replace('const actor = useAccountActor()', 'const actor = props.accountId')
    .replace("import { readMediaDraft, saveMediaDraft } from '@/lib/create/visitorMediaDraft'", 'const {readMediaDraft,saveMediaDraft}=globalThis.testTransfer')})
  globalThis.testTransfer = {
    saveMediaDraft: async (_, fields) => { transfer = fields; return '/signup' },
    readMediaDraft: async () => ({fields:transfer}),
  }
  const dest = new URL(url)
  window.location = { pathname:dest.pathname, href:url, search:dest.search, hash:dest.hash, assign:u=>t.log.pushes.push(u) }
  window.history = {state:null, replaceState(_,__,u){window.location.href=String(u);window.location.search=u.search;window.location.hash=u.hash}}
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
  assert.equal(k.stage,'review')
  assert.equal(k.character,'lumi')
  assert.equal(k.char.kind.en,'Lantern fox')
  assert.equal(k.duration,35)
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
g.t.type((p,tag)=>tag==='textarea' && p.value===story,edited,'script')
await g.click()
assert.equal(transfer.sceneScript,edited)
assert.equal(g.requests.length,0)
assert.deepEqual(g.t.log.pushes,['/signup'])
const after=await open('https://www.usekineo.com/create/cartoon?volta=1&draft='+ref,'fixture',false)
assert.equal(after.k.script,edited)
await after.click()
assert.match(after.t.log.pushes[0],/plans|pricing/)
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
