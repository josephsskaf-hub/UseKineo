import assert from 'node:assert/strict'
import fs from 'node:fs'
import {citationFilmBaseline} from './test-support/citacoes-crescimento-referencias-2411.mjs'
import {createRequire} from 'node:module'
import {offlineModules,React,renderToStaticMarkup,source} from './gpt24h-offline-support.mjs'
const ts=createRequire(import.meta.url)('typescript')
const CLIENT='app/free-script-generator/FreeScriptClient.tsx',PAGE='app/free-script-generator/page.tsx',PROVIDER='components/seo/CitationFilmExperiment.tsx',RELEASE='lib/growth/citationFilmRelease.ts',FORM='app/text-to-video-shorts/TextToVideoIntentForm.tsx',PROOF='components/seo/CitationFilmProof.tsx'
const old=Object.fromEntries([PAGE,CLIENT,FORM].map(f=>[f,citationFilmBaseline(f)]))
const plain=({children})=>React.createElement('div',null,children)
const mocks={'lib/analytics.ts':{trackEvent(){},trackClosedEvent(){},rememberSignupCampaign(){}},'components/StickyFreeShortCTA.tsx':{__esModule:true,default:plain},'components/Footer.tsx':{__esModule:true,default:plain},'components/ExitIntentOffer.tsx':{__esModule:true,default:plain}}
const dep={'lib/gptHandoff.ts':source('lib/gptHandoff.ts').replace("import { createHash } from 'node:crypto'","const createHash=()=>{throw Error('No hash in this proof')}")}
// Lock the independent public-editor switch OFF when comparing the historical writer HTML.
// Public ON is exercised with the real script and mode in test-signup-creation-proof.
const make=(rep={})=>offlineModules({mocks,replacements:{'lib/create/publicEditorRelease.ts':'export const PUBLIC_CREATE_EDITORS = false',...dep,...rep}})
// KINEO-CITACOES-PUBLIC-2411: o padrão agora é 'public'; a troca casa qualquer valor e confere a âncora (nunca no-op calado).
const set=(rep,value)=>{const t=(rep[RELEASE]??source(RELEASE)).replace(/(CITATION_FILM_RELEASE: CitationFilmRelease = )'(?:off|internal|public)'/,"$1'"+value+"'");assert.ok(t.includes("CITATION_FILM_RELEASE: CitationFilmRelease = '"+value+"'"),'RELEASE override anchor');return{...rep,[RELEASE]:t}}
const render=(l,f,props={})=>renderToStaticMarkup(React.createElement(l(f).default,props))
const view=(l,props)=>renderToStaticMarkup(React.createElement(l(PROVIDER).default,null,React.createElement(l(PROVIDER).CitationFilmDraftScope,null,React.createElement(l(CLIENT).default,props))))
const decode=s=>s.replaceAll('&amp;','&').replaceAll('&quot;','"').replaceAll('&#x27;',"'")
const sample='The lighthouse keeper found three keys.\nOnly the smallest key opened the door.'
function body(code,name){const sf=ts.createSourceFile('fixture.tsx',code,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);let found;const visit=n=>{if(ts.isFunctionDeclaration(n)&&n.name?.text===name)found=n.body.getText(sf).replace(/\r\n/g,'\n');ts.forEachChild(n,visit)};visit(sf);assert.ok(found,'function exists');return found}
let checks=0
function verify(rep={}){
 const l=make(set(rep,'off')),base=make(old)
 assert.equal(make(rep)(RELEASE).CITATION_FILM_RELEASE,'public','DEFAULT film release public')
 assert.equal(render(make(rep),PAGE),render(make(set(rep,'public')),PAGE),'DEFAULT script page is the public page')
 assert.equal(body(rep[CLIENT]??source(CLIENT),'generate'),body(old[CLIENT],'generate'),'FREE writer request and handling unchanged')
 assert.equal(render(l,PAGE),render(base,PAGE),'OFF script page exact')
 assert.equal(render(make(set(rep,'internal')),PAGE),render(base,PAGE),'INTERNAL script page exact')
 for(const props of [{initialTopic:sample},{initialTopic:sample,fromPublicVideo:true,sourceVideoId:'11111111-1111-4111-8111-111111111111'},{initialTopic:sample,fromWebShareTarget:true}]){
  assert.equal(view(l,props),render(base,CLIENT,props),'OFF tool and prefill exact')
  const pub=make(set(rep,'public')),h=view(pub,props)
  assert.equal((h.match(/<textarea\b/g)||[]).length,1,'ONE script input')
  if(props.fromPublicVideo||props.fromWebShareTarget){assert.equal(h,renderToStaticMarkup(React.createElement(pub(PROVIDER).default,null,React.createElement(base(CLIENT).default,props))),'SHARE approved tool exact');continue}
  assert.ok(h.includes('Generate my script →'),'FREE writer remains available')
  for(const mode of ['idea','finished_script']){
   const r=set(rep,'public');r[FORM]=(r[FORM]??source(FORM)).replace("useCampoDaAba<TextToVideoInputMode>(formId + ':mode', 'idea')","useCampoDaAba<TextToVideoInputMode>(formId + ':mode', '"+mode+"')")
   const loader=make(r),html=view(loader,props)
   const safe = [...html.matchAll(/href="([^"]+)"/g)].map(m=>new URL(decode(m[1]),'https://www.usekineo.com')).find(u=>u.searchParams.get('intent_campaign')==='push22_script_generator')
   assert.equal(safe?.pathname,'/create/film','FILM native link exists')
   assert.equal(safe.searchParams.get('script_mode'),mode==='idea'?'ai':'verbatim','FILM mode')
   assert.ok(!safe.searchParams.has('prompt') && !safe.searchParams.has('redirect'),'private link')
   assert.match(html,/<textarea[^>]+name="prompt"[^>]+form="script-film-post"[^>]*>/)
   assert.ok(html.includes('<form id="script-film-post" action="/create/film" method="post" encType="multipart/form-data"'))
   assert.ok(html.includes('name="script_mode" value="'+safe.searchParams.get('script_mode')+'"'))
   assert.equal(decode(html.match(/<textarea[^>]*>([\s\S]*?)<\/textarea>/)[1]),sample,'FILM exact input')
   // Inspect the legacy handoff before private link conversion as well.
   const hook='lib/create/useTextoPublico.ts'
   const original=view(make({...r,[hook]:source(hook).replace('export function linkDoTexto(', 'export const linkDoTexto = href => ({href}); function originalLink(')}),props)
   const hrefs=[...original.matchAll(/href="([^"]+)"/g)].map(m=>decode(m[1]))
   const target=hrefs.map(v=>new URL(v,'https://www.usekineo.com')).find(u=>u.searchParams.get('intent_campaign')==='push22_script_generator'&&u.searchParams.has('redirect'))
   assert.ok(target,'FILM native link exists')
   assert.equal(target.searchParams.get('prompt'),sample,'FILM exact input')
   assert.equal(target.searchParams.get('script_mode'),mode==='idea'?'ai':'verbatim','FILM mode')
   for(const key of ['utm_source','utm_medium','utm_campaign','duration'])assert.equal(target.searchParams.has(key),false,'FILM no invented origin or duration')
   assert.equal(target.pathname,'/api/citations/film-entry','ENTRY script uses actual server route')
   const after=loader('lib/growth/ideiaPousaNoStudio.ts').destinoDaIdeia(target.searchParams.get('redirect'))
   const studio=new URL(after,'https://www.usekineo.com')
   assert.equal(studio.pathname,'/studio','AUTH actual landing rule to Studio')
   assert.equal(studio.searchParams.get('prompt'),sample,'AUTH exact text to editable Studio')
   assert.equal(studio.searchParams.get('script_mode'),target.searchParams.get('script_mode'),'AUTH mode to Studio')
   assert.equal(studio.searchParams.has('create_intent'),false,'AUTH no autostart')
  }
  checks++
 }
 const evidence=render(l,PROOF,{comparison:true,children:React.createElement('span',null,'form fixture')})
 const example=l('lib/publicExamples.ts').PUBLIC_EXAMPLES.find(x=>x.slug==='turkmenistan-door-to-hell')
 assert.ok(evidence.includes('src="'+example.videoPath+'"'),'PROOF existing owned video')
 assert.ok(evidence.includes('dateTime="2026-11-24"')||evidence.includes('datetime="2026-11-24"'),'PROOF dated review')
 assert.ok(evidence.includes('Comparison method:'),'PROOF explicit comparison method')
}
verify()
const sub=(f,a,b)=>{const s=source(f).replace(/\r\n/g,'\n');assert.equal(s.split(a).length,2,'unique mutant');return{[f]:s.replace(a,b)}}
for(const[name,mutate,message]of[
 ['default back to internal',()=>sub(RELEASE,"CITATION_FILM_RELEASE: CitationFilmRelease = 'public'","CITATION_FILM_RELEASE: CitationFilmRelease = 'internal'"),'DEFAULT film release public'],
 ['default back to off',()=>sub(RELEASE,"CITATION_FILM_RELEASE: CitationFilmRelease = 'public'","CITATION_FILM_RELEASE: CitationFilmRelease = 'off'"),'DEFAULT film release public'],
 ['writer altered',()=>sub(CLIENT,"fetch('/api/demo-script'","fetch('/api/fixture-wrong'"),'FREE writer request and handling unchanged'],
 ['writer hidden',()=>sub(CLIENT,"'Generate my script →'","'Removed writer'"),'OFF script page exact'],
 ['share paths diverted',()=>sub(CLIENT,'&& !fromPublicVideo && !fromWebShareTarget && !affiliateContext','&& !affiliateContext'),'SHARE approved tool exact'],
 ['mode lost',()=>sub(CLIENT,"script_mode: scriptMode, redirect","script_mode: 'ai', redirect"),'FILM mode'],
 ['example removed',()=>sub(PROOF,'src={example.videoPath}','src=""'),'PROOF existing owned video'],
]){
 assert.throws(()=>verify(mutate()),e=>e?.code==='ERR_ASSERTION'&&e.message.startsWith(message),name+' exact assertion');console.log('PASS mutant '+name+' -> '+message)
}
console.log('PASS actual free script tool preserved, one input, two film modes, share paths exact, real auth destination rule and dated own example/method; 7 exact mutants; no network/account/render')
