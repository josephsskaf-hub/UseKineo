import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import ts from 'typescript'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { offlineModules } from '../../scripts/gpt24h-offline-support.mjs'
import { createOfflineLoader } from '../../scripts/test-support/offline-ts-loader.mjs'

const run = vm.runInNewContext
vm.runInNewContext=(s,c,o)=>run(s,c,{...o,timeout:60000})
const require=createRequire(import.meta.url)
const prior = process.argv.includes('--base')
const base = '69b0b878c060cdf5a2e18ce177d3727aaead880b'
const changed = new Set(['lib/seo/linguasPublicas0311.ts','lib/clips/clipEffectPages.ts','app/free-ai-shorts-generator/page.tsx','app/ai-video-generator/[engine]/page.tsx','app/free-shorts-generator/[lang]/page.tsx','app/generador-de-shorts-gratis/page.tsx','app/gerador-de-shorts-gratis/page.tsx','app/ai-video-generator/[engine]/[lang]/page.tsx'])
const read=f=>prior && changed.has(f) ? execFileSync('git',['show',base+':'+f],{encoding:'utf8'}):fs.readFileSync(f,'utf8')
const files=fs.readdirSync('app',{recursive:true}).map(p=>p.replaceAll('\\','/')).filter(p=>/^(?:.*\/)?page\.(?:tsx|ts|mdx)$/.test(p))
const aux=createOfflineLoader({globals:{Response}})
function keys(file,id){
 const s=ts.createSourceFile(file,read(file),99,true)
 let found
 function scan(n) {
  if(ts.isVariableDeclaration(n)&&n.name.getText(s)===id){
   let root=n.initializer
   while(ts.isAsExpression(root)||ts.isSatisfiesExpression(root)||ts.isParenthesizedExpression(root))root=root.expression
   if(ts.isObjectLiteralExpression(root))found=root.properties.filter(p=>p.name).map(p=>p.name.text)
  }
  ts.forEachChild(n,scan)
 }
 scan(s)
 if(!found)throw Error(id)
 return found
}
const load=offlineModules({replacements:prior ? Object.fromEntries([...changed].filter(f=>f.startsWith("lib/")).map(f=>[f,read(f)])) : {},mocks:{
 'app/free-ai-shorts/[niche]/page.tsx':{NICHE_SLUGS:keys('app/free-ai-shorts/[niche]/page.tsx','NICHES')},
 'app/alternatives/[competitor]/page.tsx':{COMPETITOR_SLUGS:keys('app/alternatives/[competitor]/page.tsx','COMPETITORS')},
 'lib/scriptLibrary.ts':{SCRIPT_VERTICAL_SLUGS:['space']},
 'lib/publicExamples.ts':aux('lib/publicExamples.ts'),
 'lib/kineoFacts.ts':aux('lib/kineoFacts.ts'),
}})
const sitemap=load('app/sitemap.ts').default()
const robots=aux('app/robots.ts').default()
const redirects=await require('../../next.config.js').redirects()
const {caminhoForaDasLinguas,alternatesDasLinguasIndexadas}=load('lib/seo/linguasPublicas0311.ts')
const paths=files.map(file=>{
 const raw=file.split('/').slice(0,-1)
 const visible=raw.filter(s=>!/^\(.*\)$/.test(s))
 const metadataSources=['app/'+file]
 for(let i=1;i<=raw.length;i++){
  const layout='app/'+raw.slice(0,i).join('/')+'/layout.tsx'
  if(fs.existsSync(layout))metadataSources.push(layout)
 }
 return {pattern:'/'+visible.join('/'),file:'app/'+file,metadataSources}
}).sort((a,b)=>Number(a.pattern.includes('['))-Number(b.pattern.includes('[')))
const escape=s=>s.replace(/[.*+?^$(){}|[\]\\]/g,'\\$&')
const regex=p=>new RegExp('^'+p.split('/').map(s=>s.startsWith('[...')?'.+':s.startsWith('[')||s.startsWith(':')?'[^/]+':escape(s)).join('/')+'$')
const byPath=new Set(sitemap.map(e=>new URL(e.url).pathname))
const configPath=p=>redirects.find(rule=>!rule.has&&!rule.missing&&regex(rule.source).test(p))
const blocked=p=>{
 const list=robots.rules[0]
 const longest=items=>Math.max(-1,...items.filter(rule=>p.startsWith(rule)).map(rule=>rule.length))
 return longest(list.disallow)>longest(list.allow)
}
function row(p,match){
 const route=match?read(match.file):''
 const handler = !match && fs.existsSync('app'+p+'/route.ts') ? 'app'+p+'/route.ts' : null
 const canonicalCandidates=[...route.matchAll(/\bcanonical:\s*['"]([^'"]+)['"]/g)].map(m=>m[1])
 return {p,file:match?.file??handler,redirect:configPath(p)?.destination??null,robotsDenied:blocked(p),
  languageNoindex:caminhoForaDasLinguas(p),noindexCandidates:(match?.metadataSources??[]).filter(f=>/\bindex:\s*false\b/.test(read(f))),
  canonicalCandidates,candidateMetadata:/generateMetadata|export (const|let) metadata/.test(route)}
}
const mapped=sitemap.map(({url,alternates})=>{
 const p=new URL(url).pathname
 return {...row(p,paths.find(e=>regex(e.pattern).test(p))),alternates:alternates?.languages??null}
})
const unmapped=paths.filter(e=>!e.pattern.includes('[')&&!byPath.has(e.pattern)).map(e=>row(e.pattern,e))
const {freeShortsAlternates}=load('lib/seo/freeShortsGeneratorLangs.ts')
const {engineAlternates,LOCALIZED_ENGINE_SLUGS}=load('lib/seo/enginePageLangs.ts')
const {effectMetadata,publicEffectPages}=load('lib/clips/clipEffectPages.ts')
const projected=(file,links)=>read(file).includes('languages: alternatesDasLinguasIndexadas(')?alternatesDasLinguasIndexadas(links):links
const groups={shorts:projected('app/free-ai-shorts-generator/page.tsx',freeShortsAlternates('https://www.usekineo.com')),...Object.fromEntries(LOCALIZED_ENGINE_SLUGS.map(s=>[s,projected('app/ai-video-generator/[engine]/page.tsx',engineAlternates('https://www.usekineo.com',s))])),effect:effectMetadata(publicEffectPages()[0],'en').alternates.languages}
const conflicts=Object.fromEntries(Object.entries(groups).map(([group,links])=>[group,Object.entries(links).filter(([,url])=>{
 const p=new URL(url).pathname
 return caminhoForaDasLinguas(p)||configPath(p)||!byPath.has(p)
}).map(([code,url])=>({code,p:new URL(url).pathname}))]))
const literals=new Map()
for(const dir of ['app','components','lib'])for(const file of fs.readdirSync(dir,{recursive:true}).filter(f=>/\.(?:tsx?|mdx)$/.test(f))){
 const full=path.join(dir,file)
 for(const match of read(full).matchAll(/['"]((?:https:\/\/www\.usekineo\.com)?\/[a-zA-Z0-9_/-]*)['"]/g)){
  const p=match[1].replace('https://www.usekineo.com','')||'/'
  if(!literals.has(p))literals.set(p,new Set())
  literals.get(p).add(full.replaceAll('\\','/'))
 }
}
const noLiteralInbound=mapped.filter(x=>x.file&&!x.file.includes('[')).filter(x=>![...(literals.get(x.p)??[])].some(f=>f!==x.file&&f!=='app/sitemap.ts'&&f!=='app/llms.txt/route.ts')).map(x=>x.p)
const out={ref:prior?base:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),mapped,unmapped,groups,conflicts,noLiteralInbound,routeCount:paths.length,uniqueSitemapCount:byPath.size}
if(process.argv.includes('--assert')){
 const previous=JSON.parse(fs.readFileSync(process.argv[3],'utf8'))
 assert.deepEqual(Array.from(mapped,e=>e.p),previous.mapped.map(e=>e.p),'same sitemap URLs and order')
 for(const group of Object.keys(groups)){
  assert.equal(previous.conflicts[group].length,11)
  assert.equal(conflicts[group].length,0)
  assert.deepEqual(Object.keys(groups[group]).sort(),Object.keys(previous.groups[group]).filter(locale=>!previous.conflicts[group].some(c=>c.code===locale)).sort())
 }
 for(const href of ['/free-shorts-generator/[lang]','/gerador-de-shorts-gratis','/generador-de-shorts-gratis','/ai-video-generator/[engine]/[lang]'])assert.match(read('app'+href+'/page.tsx'),/languages: alternatesDasLinguasIndexadas\(/)
}
fs.writeFileSync(process.argv[2],JSON.stringify(out,null,2)+'\n')
console.log(JSON.stringify({sitemap:mapped.length,unique:byPath.size,routes:paths.length,missing:mapped.filter(r=>!r.file).map(r=>r.p),redirect:mapped.filter(r=>r.redirect).map(r=>r.p),robots:mapped.filter(r=>r.robotsDenied).map(r=>r.p),noindexCandidates:mapped.filter(r=>r.noindexCandidates.length).length,unmapped:unmapped.length,canonical:mapped.filter(r=>r.canonicalCandidates.some(c=>c!==r.p&&c!=='https://www.usekineo.com'+r.p)).map(r=>[r.p,r.canonicalCandidates]),hreflang:Object.fromEntries(Object.entries(conflicts).map(([k,v])=>[k,v.length])),noLiteralInbound:noLiteralInbound.length},null,2))



