// Offline React render of real page JSX. No effects, requests, analytics or credentials.
// Stdout only; the caller saves the artifact with apply_patch.
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const React = require('react')
const ts = require('typescript')
const { renderToStaticMarkup } = require('react-dom/server')
export const BASE = '28e7a163'
const root = path.resolve(import.meta.dirname, '..')
// KINEO-ESTREIA-3110 — guardião antigo que congela uma tela pode pedir a árvore SEM as entregas novas (camadas desfaz-*), em memória.
let currentFilter = (text) => text
export function setCurrentFilter(fn) { currentFilter = fn }
export function source(file, before = false, comparisonBase = BASE) {
  return before ? execFileSync('git', ['show', `${comparisonBase}:${file}`], {cwd:root,encoding:'utf8'}) : currentFilter(fs.readFileSync(path.join(root,file),'utf8'), file)
}
export function renderPage(entry, before = false, fixture = {}, props = {}, comparisonBase = BASE) {
  const cache = new Map()
  const sf = ts.createSourceFile(entry,source(entry,before,comparisonBase),99,true,4)
  const names = []
  const stateCalls = []
  function walk(n) {
    if (ts.isVariableDeclaration(n) && ts.isArrayBindingPattern(n.name) && n.initializer && ts.isCallExpression(n.initializer) && n.initializer.expression.getText(sf)==='useState') {
      const name=n.name.elements[0].getText(sf)
      names.push(name)
      stateCalls.push([n.initializer.getStart(sf),n.initializer.end,`__previewState(${JSON.stringify(name)}, ${n.initializer.arguments[0]?.getText(sf)??'undefined'})`])
    }
    ts.forEachChild(n,walk)
  }
  // Only the page's own state receives fixtures. Child components and imported
  // hooks use real SSR defaults; their call order must not shift page fixtures.
  const component=sf.statements.find(n=>ts.isFunctionDeclaration(n)&&(fixture.exportName ? n.name?.text===fixture.exportName : n.modifiers?.some(m=>m.kind===ts.SyntaxKind.DefaultKeyword)))
  if(component)walk(component)
  for(const extra of fixture.previewFunctions??[]) { const fn=sf.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name?.text===extra);if(fn)walk(fn) }
  let index=0
  const previewState=(name,value)=>{
    if(!names.includes(name))throw Error('Unmapped state in '+entry)
    index++
    return [Object.hasOwn(fixture,name)?fixture[name]:typeof value==='function'?value():value,next=>{if(fixture.onStateChange)return fixture.onStateChange(name,next);throw Error('State mutation in offline render')}]
  }
  const react={...React,useContext:context=>fixture.interfaceLanguage ? {language:fixture.interfaceLanguage,dict:fixture.interfaceDictionary??null,reserva:(()=>{if(fixture.interfaceLanguage==='en')return null;try{return load('lib/ui/interfaceReserva.ts').RESERVA}catch{return null}})(),choose:()=>{throw Error('Language mutation in offline render')}} : React.useContext(context),useEffect:()=>{},useCallback:fn=>fn,useMemo:fn=>fn(),useRef:current=>({current})}
  if(fixture.captureControls) react.createElement=(type,props,...children)=>{if(typeof type==='string' && (props?.onClick || props?.onChange))fixture.captureControls.push({type,props,children});return React.createElement(type,props,...children)}
  function load(file) {
    if(cache.has(file))return cache.get(file)
    const historical=before && [entry,'components/studioKit.tsx',...(fixture.previewAffiliates?['components/AffiliateBusinessRecruitmentCard.tsx']:[]),...(comparisonBase!==BASE?['app/kineoLandingTheme.ts','lib/ui/workspacePresentation.ts','lib/ui/homePresentation.ts','components/LibraryRecentProject.tsx','lib/freeTierOffer.ts','components/CreditMinutesSummary.tsx']:[])].includes(file)
    let code=source(file,historical,comparisonBase)
    if(file===entry)for(const [start,end,text] of [...stateCalls].sort((a,b)=>b[0]-a[0]))code=code.slice(0,start)+text+code.slice(end)
    const box={exports:{}}; cache.set(file,box.exports)
    const shim=id=>{
      if(file==='app/tools/editor/VideoEditor.tsx' && id==='./editor.css')return {}
      if(file==='components/library/CinemaHero.tsx' && id==='./cinema14.css')return {}
      if(file==='components/premiere/Premiere.tsx' && id==='../create/cartoon-screen.css')return {}
      // Run the real hook during static rendering. Effects stay off and fetch remains forbidden.
      if(file==='components/LibraryOrganization.tsx' && id==='./library/useLibraryFavorites')return load('components/library/useLibraryFavorites.ts')
      if(id==='../new/adsWizardTheme')return load('app/(dashboard)/ads/new/adsWizardTheme.ts')
      if(id==='./AdsV2Simple')return load('app/(dashboard)/ads/v2/AdsV2Simple.tsx')
      if(id==='react')return react
      if(id==='react/jsx-runtime')return require(id)
      if(id.endsWith('.module.css'))return {__esModule:true,default:new Proxy({},{get:(_target,key)=>String(key)})}
      if(id==='next/link')return {__esModule:true,default:({children,prefetch,...p})=>React.createElement('a',p,children)}
      if(id==='next/image')return {__esModule:true,default:({priority,fill,...p})=>React.createElement('img',p)}
      if(id==='./BusinessAdsOffers')return load('app/business-video-ads/BusinessAdsOffers.tsx')
      if(id==='@/components/Maestro2912')return {useTelaCoordenada:()=>['/library','/account','/studio/create','/pricing'].includes(fixture.pathname)}
      if(id==='next/navigation')return {useSearchParams:()=>new URLSearchParams(),usePathname:()=>fixture.pathname??'/studio',useRouter:()=>({})}
      if(id==='@/lib/analytics')return {trackEvent:()=>{throw Error('Analytics forbidden')}}
      if(fixture.previewAffiliates && id==='@/lib/push')return {VAPID_PUBLIC_KEY:'preview-only-effects-disabled'}
      if(id==='@/components/FreeTierOfferProvider' && fixture.demoOffer){const offer=load('lib/freeTierOffer.ts').buildFreeTierOffer(fixture.demoOffer !== 'current');return {useFreeTierOffer:()=>offer,FreeTierCopy:({legacy,on,onKey})=>load('lib/freeTierOffer.ts').swapFreeTierCopy(offer,legacy,on??(onKey?offer.copy[onKey]:undefined))}}
      if(id==='@/lib/supabase/client' && fixture.demoShell)return {createClient:()=>({auth:{signOut:()=>{throw Error('Auth mutation forbidden')}}})}
      if(id==='@/lib/supabase/client')return {createClient:()=>{throw Error('Database access forbidden in offline preview')}}
      if(id==='@/lib/seriesDoorImpressions')return {useSeriesDoorSeen:()=>({registrarPorta:()=>()=>{}})}
      if(id==='server-only')return {}
      // Canonical public facts now import gptHandoff, whose hashing helper uses
      // Node crypto. Allow this built-in only; network, DB and env stay blocked.
      if(id==='node:crypto'||id==='crypto')return require(id)
      if(id==='@/components/home/HomePlansButton')return load('components/home/HomePlansButton.tsx')
      if(fixture.previewAffiliates && ['OrganicCtaLink','AffiliateBusinessRecruitmentCard','Footer'].some(name=>id==='@/components/'+name))return load(id.slice(2)+'.tsx')
      // KINEO-PRECOS-REFINO-2026-10-09 — o cartão de plano do /pricing (e o modelo de clipes e filmes que ele conta) é o
      // conteúdo principal da página desde 09/10: renderiza de verdade, não como stub.
      if(['EngineVisualReference','BusinessVisualReferences','PublicNavDropdown','ControlIcon','LibraryOrganization','ImageResultPreview','MobileCreationShortcut','DeliveryControls','AdsPlanChanges','pricing/PlanValueStage','pricing/TwoProductsPricing'].some(name=>id==='@/components/'+name))return load(id.slice(2)+'.tsx')
      if(['./ControlIcon','./InterfaceLanguage'].includes(id))return load('components/'+id.slice(2)+'.tsx')
      if(id==='@/components/studioKit')return load('components/studioKit.tsx')
      if(id==='@/components/AccountMenuScope')return {useAccountMenuScope:()=>null,useAccountCreditsScope:()=>null}
      if(id==='@/components/billing/useVisibleAccountOffer')return {useVisibleAccountOffer:()=>null,useAccountOfferImpression:()=>{}}
      if(id==='@/components/InterfaceLanguage')return load('components/InterfaceLanguage.tsx')
      if(id==='@/components/KineoBolt')return load('components/KineoBolt.tsx')
      // Exports hooks as well as the dialog, so the real module runs. ROTEIRO-LONGO-2312
      if(id==='@/components/create/RoteiroLongo')return load('components/create/RoteiroLongo.tsx')
      if(id==='react-dom' && file==='components/create/RoteiroLongo.tsx')return {createPortal:node=>node}
      // Premiere exports a hook as well as components. A component-only stub
      // cannot execute usePremiereBeacon; run the real hook with effects disabled.
      if(id==='@/components/premiere/Premiere')return load('components/premiere/Premiere.tsx')
      if(id==='@/components/video/useReadyBeacon')return load('components/video/useReadyBeacon.ts')
      if(id==='@/components/Kling4PaidNotice')return load('components/Kling4PaidNotice.tsx')
      if(id==='@/components/pricing/AnnualOfferCountdown')return load('components/pricing/AnnualOfferCountdown.tsx')
      if(id==='@/components/pricing/usePrimeiroMes')return load('components/pricing/usePrimeiroMes.ts') // só ganchos, nenhuma peça: roda o de verdade, com os efeitos desligados
      if(file.startsWith('components/premiere/') && id.startsWith('.') && !id.endsWith('.css'))return load(path.posix.join(path.posix.dirname(file),id)+'.tsx')
      if(id==='@/components/AppearanceSettings')return load('components/AppearanceSettings.tsx')
      if(id==='@/components/CreditMinutesSummary')return load('components/CreditMinutesSummary.tsx')
      if(id==='@/components/LibraryRecentProject')return load('components/LibraryRecentProject.tsx')
      if(id==='@/components/HomeFeaturedFilms')return load('components/HomeFeaturedFilms.tsx')
      if(id==='@/components/NavEngineItem')return load('components/NavEngineItem.tsx')
      if(id==='@/components/AppearanceSettings')return load('components/AppearanceSettings.tsx')
      if(id==='@/app/examples/ExamplesGallery')return load('app/examples/ExamplesGallery.tsx')
      // A folha da home é montada com constantes, não com componentes. Leia os
      // módulos reais antes dos stubs e mantenha fechadas as outras dependências.
      if(file==='app/KineoLanding.tsx' && id==='./landingStyle')return load('app/landingStyle.ts')
      if(file==='app/landingStyle.ts' && id==='./landingBase')return load('app/landingBase.ts')
      if(file==='app/landingStyle.ts' && ['@/components/siteNovo/palette','@/components/siteNovo/homeStyle','@/components/home/homeMobileStyle'].includes(id))return load(id.slice(2)+'.ts')
      if(id==='./kineoLandingTheme')return load('app/kineoLandingTheme.ts')
      if(id==='./AutopilotBreakEvenCalculator')return load('app/pricing/AutopilotBreakEvenCalculator.tsx')
      // Explicit demo balance only, never a customer balance or a DB request.
      if(id==='@/components/NavCreditsBadge' && fixture.previewCredits!==undefined)return {__esModule:true,default:()=>React.createElement('a',{href:'/pricing',style:{whiteSpace:'nowrap',padding:'8px 14px',fontSize:13}},`⚡ ${fixture.previewCredits} credits`)}
      if(id==='@/components/HomeFilmLink')return load('components/HomeFilmLink.tsx')
      if(id==='@/components/AccountActorContext')return load('components/AccountActorContext.ts')
      if(id.startsWith('@/components/') || id==='./RevealOnScroll' || id==='./HomeTopicForm'){
        const Stub=({children,...props})=>children??null
        return new Proxy({default:Stub},{get:(target,key)=>key==='__esModule'?true:target[key]??Stub})
      }
      const base=id.startsWith('@/')?id.slice(2):id.startsWith('.')?path.posix.join(path.posix.dirname(file),id):null
      if(!base || !base.startsWith('lib/'))throw Error('Unexpected dependency '+id+' in '+file)
      if(base.endsWith('.json'))return JSON.parse(source(base))
      for(const ext of ['.ts','.tsx'])if(fs.existsSync(path.join(root,base+ext)))return load(base+ext)
      throw Error('Missing '+base)
    }
    const js=ts.transpileModule(code,{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.React,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText
    const context={module:box,exports:box.exports,require:shim,React:react,__previewState:previewState,process:{env:{}},URL,URLSearchParams,console,fetch:()=>{throw Error('Network forbidden')}}
    if(file===entry && fixture.exportName && !sf.statements.some(n=>ts.isFunctionDeclaration(n)&&n.name?.text===fixture.exportName))throw Error('Unknown preview component')
    vm.runInNewContext(js+(file===entry&&fixture.exportName?`\nexports.__previewComponent=${fixture.exportName};`:''),context,{filename:file})
    cache.set(file,box.exports);return box.exports
  }
  const Component=fixture.exportName?load(entry).__previewComponent:load(entry).default
  const html=renderToStaticMarkup(React.createElement(Component,props))
  if(index!==names.length)throw Error('Conditional hooks in '+entry)
  return html
}
export const PAGES = [
 ['Home','app/KineoLanding.tsx',{}],
 ['Free tools','app/tools/page.tsx',{}],
 ['Images','app/(dashboard)/images/ImagesClient.tsx',{galleryLoading:false}],
 ['Audio','app/(dashboard)/audio/AudioClient.tsx',{galleryLoading:false}],
 ['Library','app/(dashboard)/library/LibraryClient.tsx',{loaded:true,vids:[{id:'fixture',title:'Example project · demonstration only',video_url:null}]}],
 ['Animate','app/(dashboard)/animate/AnimateClient.tsx',{}],
 ['Avatar','app/(dashboard)/avatar/AvatarStudioClient.tsx',{}],
 ['Footer','components/Footer.tsx',{}],
]
if(process.argv.includes('--preview') || process.argv.includes('--language-preview') || process.argv.includes('--workspace-language')){
 const workspaceLanguage=process.argv.includes('--workspace-language')
 const languagePreview=process.argv.includes('--language-preview') || workspaceLanguage
 const escape=s=>s.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;')
 const selected=workspaceLanguage ? [['Studio','app/(dashboard)/studio/StudioClient.tsx',{}],...PAGES.filter(([name])=>['Animate','Avatar'].includes(name))] : languagePreview ? PAGES.filter(([name])=>!['Animate','Avatar'].includes(name)) : PAGES
 const pairs=selected.map(([name,file,fixture])=>`<section><h2>${name}</h2>${[1280,390].map(width=>`<h3>${width===390?'Mobile':'Desktop'}</h3><div class="pair">${[true,false].map(before=>`<article><h4>${languagePreview?(before?'English · current UI':'Español · cobertura parcial'):(before?'BEFORE · '+BASE:'AFTER · working code')}</h4><iframe title="${name} ${before?'before':'after'} ${width}" width="${width}" height="${name==='Home'?2400:1050}" sandbox="allow-same-origin" srcdoc="${escape('<!doctype html><html lang="en"><meta charset="utf-8"><style>body{margin:0;background:#0b0e13;font-family:Arial,sans-serif}a{color:inherit}</style><body>'+renderPage(file,languagePreview?false:before,{...fixture,...(languagePreview&&!before?{interfaceLanguage:'es'}:{})})+'</body></html>')}"></iframe></article>`).join('')}</div>`).join('')}</section>`).join('')
 console.log(`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Kineo · reformulação integral · comparação</title><style>body{background:#080b10;color:#eaf1ff;font:15px Arial;margin:24px}h1{font-size:28px}.pair{display:flex;gap:24px;align-items:flex-start;overflow:auto}article{flex-shrink:0}iframe{border:1px solid #344055;border-radius:12px}section{margin-bottom:50px}</style><h1>Kineo — comparação do código real</h1><p>Antes fixado em ${BASE}. Depois: JSX atual, desktop e mobile. Offline: integrações e galerias externas omitidas; Library usa um projeto fictício identificado. Sem geração, compra, telemetria ou acesso ao banco. Os vídeos curados são protegidos por teste separado.</p>${pairs}</html>`)
}
