// Offline behavior and integration checks for the five approved improvements.
import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import ts from 'typescript'
import {execFileSync} from 'node:child_process'
import {createOfflineLoader} from './test-support/offline-ts-loader.mjs'
import {renderPage} from './preview-ux-complete.mjs'
let checks=0
const ok=(v,m)=>{assert.ok(v,m);checks++},eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++}
// Engine pricing now imports its paid-policy modules. Resolve real local imports
// with the shared fail-closed loader; network, SDKs and credentials stay blocked.
const pure=createOfflineLoader()
const focus=pure('lib/ui/workspaceFocus.ts')
for(const path of ['/studio','/studio/create','/library','/images','/audio','/avatar'])eq(focus.isFocusedWorkspace(path),true,'creation is focused')
for(const path of ['/pricing','/affiliate','/referral','/studio-not-real','/'])eq(focus.isFocusedWorkspace(path),false,'other paths keep contextual notices')
const retry=pure('lib/navigation/reviewVideoRetry.ts')
for(const text of [null,'','   '])eq(retry.reviewVideoRetryHref(text),'/studio','empty topic opens Studio')
const prompt='My story & <not code> ñ ?'
const href=retry.reviewVideoRetryHref(prompt),query=new URL('https://example.invalid'+href).searchParams
eq(query.get('prompt'),prompt,'input survives encoding');eq(query.get('duration'),'35','old duration preserved');eq(query.get('engine'),'fast','old engine preserved');eq(query.get('script_mode'),'ai','review mode preserved')
ok(href.startsWith('/studio?'),'retry opens Studio review, not old composer')
ok(!query.has('autostart'),'retry never submits automatically')
eq(new URL('https://example.invalid'+retry.reviewVideoRetryHref('a'.repeat(1500))).searchParams.get('prompt').length,1000,'old text bound preserved')
const recent=pure('lib/ui/recentLibraryProject.ts')
const one={id:'one',title:'Old project',created_at:'2026-09-01',status:'completed',video_url:'/fixture.mp4'}
const two={id:'two',title:'Newest project',created_at:'2026-09-07',status:'processing',video_url:null}
eq(recent.selectRecentLibraryProject([one,two]).id,'two','latest includes processing, not just playable')
eq(recent.selectRecentLibraryProject([]),null,'empty list is empty')
eq(recent.selectRecentLibraryProject([{...one,id:'../unsafe'}]),null,'unsafe id not a destination')
eq(recent.recentProjectState(one),'ready','playable completed ready')
eq(recent.recentProjectState(two),'processing','processing is not success')
eq(recent.recentProjectState({...one,status:'failed'}),'failed','failed project needs review')
eq(recent.recentProjectState({...one,video_url:null}),'processing','missing file not a playable success')
for(const language of ['en','es'])for(const video of [one,two,{...one,status:'failed'}]){
 const html=renderPage('components/LibraryRecentProject.tsx',false,{interfaceLanguage:language},{video})
 ok(html.includes(`/history#v-${video.id}`),'status links existing authoritative history')
 ok(html.includes(video.title),'user title untouched')
 eq(html.includes('studio_continuation=topic-v1'),recent.recentProjectState(video)==='ready','only ready video offers next episode')
 ok(!html.includes('/api/'),'no mutate link in recent card')
}
const provider=fs.readFileSync('components/InterfaceLanguage.tsx','utf8')
ok(provider.includes('document.documentElement.lang = contentLanguage ?? language') &&
  provider.includes("pathname?.match(/^\\/(de|fr|es)(?:\\/|$)/)?.[1]"),
  'HTML language follows preference except pages authored at a fixed language path')
ok(!provider.includes('MutationObserver'),'never auto-translates user DOM')
// Reancorado 29/09 (revisão da E2b, texto achado 9): com a entrada nova o Studio abre no Seedance 1.5 (60 s = 25 cr), e o
// saldo fixo de 25 dava floor(25/25)=1 "vídeo" (singular) — a checagem do PLURAL espanhol morria aqui e apagava as 648
// seguintes. O saldo agora é DERIVADO do custo que o Studio mostra: 2 filmes de 60 s no Seedance → "vídeos" no plural.
const seedance60=pure('lib/credits/engineCost.ts').creditCostForDuration('cinematic_ai',true,60)
ok(Number.isInteger(seedance60)&&seedance60>0,'custo do Seedance de 60 s lido da função que cobra')
const ui=renderPage('app/(dashboard)/studio/StudioClient.tsx',false,{interfaceLanguage:'es',prompt:'Texto privado del autor',balance:2*seedance60})
ok(ui.includes('Texto privado del autor'),'author script untouched')
ok(ui.includes('palabras'),'Spanish count');ok(!ui.includes('Every film is delivered'),'HD explanation localized')
ok(ui.includes('vídeos'),'Spanish film unit')
const empty=renderPage('app/(dashboard)/studio/StudioClient.tsx',false,{interfaceLanguage:'es'})
ok(empty.includes('Basta con una frase'),'empty hint translated');ok(empty.includes('¿De qué trata tu vídeo?'),'placeholder translated')
for(const tab of ['videos','images','audio']) {
 const failed=renderPage('app/(dashboard)/library/LibraryClient.tsx',false,{loaded:true,loadFailed:true,tab})
 ok(failed.includes('role="alert"'),'failed library read has an error')
 ok(!failed.includes('No '+tab+' yet'),'failed read is never empty collection')
}
const labels=pure('lib/ui/interfaceLabels.ts').INTERFACE_ES
// Execute the actual Promise settlement callback: HTTP 200 can still explicitly
// say historyReliable:false. A network-only empty-state test misses that case.
const librarySource=fs.readFileSync('app/(dashboard)/library/LibraryClient.tsx','utf8')
const libraryAst=ts.createSourceFile('LibraryClient.tsx',librarySource,99,true,4)
let settlement
function findSettlement(n){if(ts.isArrowFunction(n)&&n.parameters[0]?.name.getText(libraryAst)==='[v, i, a]')settlement=n.getText(libraryAst);ts.forEachChild(n,findSettlement)}
findSettlement(libraryAst);ok(settlement,'real library settlement found')
for(const reliable of [true,false]){
 const failures=[],box={exports:{},version:1,loadVersion:{current:1},selectRecentLibraryProject:recent.selectRecentLibraryProject,setVids:()=>{},setRecentVideo:()=>{},setImgs:()=>{},setAuds:()=>{},setLoaded:()=>{},setLoadFailed:v=>failures.push(v)}
 vm.runInNewContext(ts.transpileModule('exports.run = '+settlement,{compilerOptions:{module:1,target:9}}).outputText,box)
 box.exports.run([{videos:[],historyReliable:reliable},{images:[]},{audios:[]}])
 eq(failures.includes(true),!reliable,'HTTP 200 unreliable history is not empty success')
 box.loadVersion.current++;failures.length=0
 box.exports.run([{videos:[],historyReliable:false},{images:[]},{audios:[]}])
 eq(failures,[],'a late response cannot replace the current account or retry')
}
for(const language of ['en','es']) {
 const waiting=renderPage('app/(dashboard)/library/LibraryClient.tsx',false,{loaded:true,loadFailed:false,tab:'videos',vids:[],recentVideo:two,interfaceLanguage:language})
 ok(waiting.includes(two.title),'processing project remains visible in the real library')
 ok(waiting.includes(language==='es'?'Todavía no hay vídeos reproducibles':'No playable videos'),'empty playable list describes availability, not absence of projects')
 ok(!waiting.includes('make your first film')&&!waiting.includes('haz tu primer'),'existing project never gets first-film empty state')
}
for(const [en,es] of Object.entries(labels))eq(es.match(/\d+/g),en.match(/\d+/g),'translation preserves every numeric claim')
const history=fs.readFileSync('app/(dashboard)/history/HistoryClient.tsx','utf8')
// Reancorado 29/09 (KINEO-ENTRADA-SEEDANCE15, E2b/B9): o chamador real passa o filme original (motor e duração).
ok(history.includes('return reviewVideoRetryHref(video.topic, { quality: video.quality_mode, durationSeconds: video.duration ?? null })'),'real retry caller connected')
ok(fs.readFileSync('components/AvatarLaunchBanner.tsx','utf8').includes('href="/avatar"'),'avatar CTA goes to avatar workspace')
const shell=fs.readFileSync('app/(dashboard)/DashboardShell.tsx','utf8'),layout=fs.readFileSync('app/(dashboard)/layout.tsx','utf8')
ok(shell.includes('<WorkspaceSecondaryNotice><AffiliateFirstClickNudge'),'actual promotional caller uses policy')
for(const component of ['PaymentConfirmedToast','ActiveRenderPill','TrialActiveBanner'])ok(layout.includes('<'+component),'critical notices preserved')
ok(shell.includes('<WelcomeOfferModal'),'explicit upgrade offer preserved')
ok(layout.indexOf('<EnablePushBanner />')>layout.indexOf('</WorkspaceSecondaryNotice>'),'push subscription maintenance stays mounted')
const pushSource=fs.readFileSync('components/EnablePushBanner.tsx','utf8')
ok(pushSource.indexOf('isFocusedWorkspace(pathname)')>pushSource.indexOf('useEffect(() =>'),'only UI is suppressed, not subscription effect')
ok(!renderPage('components/EnablePushBanner.tsx',false,{show:true,pathname:'/studio'}),'push prompt absent in Studio')
// Actual existing CTA is Notify me, not an invented Enable label.
ok(!renderPage('components/EnablePushBanner.tsx',false,{show:true,pathname:'/account'}).includes('Notify me'),'KINEO-AVISOS-ANTIGOS-0511: o cartão de push não aparece em tela nenhuma')
const affiliate=fs.readFileSync('lib/affiliateFirstClick.ts','utf8')
ok(affiliate.includes("'/affiliate'")&&affiliate.includes("'/referral'"),'affiliate nudge remains reachable in its own area')
// Scope the blocking policy to the delivery job. The diagnostic job is deliberately advisory.
const wf=fs.readFileSync('.github/workflows/guardiao.yml','utf8').replace(/\r\n/g,'\n')
function ciJob(name){
  const block=wf.split('\n  '+name+':\n')
  eq(block.length,2,'unique job '+name)
  return block[1].split(/\n  [a-zA-Z0-9_-]+:\s*\n/)[0]
}
const critical=ciJob('portao'),diagnostic=ciJob('diagnostico')
const listed=(name,file)=>fs.readFileSync('scripts/ci/'+name+'.txt','utf8').split(/\r?\n/).some(line=>line.trim()==='node scripts/'+file)
ok(!critical.includes('continue-on-error')&&!critical.includes('|| true'),'critical CI cannot ignore failure')
ok(critical.includes('run: npm ci')&&critical.includes('run: npx tsc --noEmit --incremental false')&&
  critical.includes('run: bash scripts/ci/rodar-lista.sh scripts/ci/portao.txt')&&listed('portao','test-sharing-safety.mjs'),'current blocking contracts run with dependencies')
ok(diagnostic.includes('run: npm ci')&&diagnostic.includes('run: bash scripts/ci/rodar-lista.sh scripts/ci/diagnostico.txt')&&
  listed('diagnostico','test-five-improvements.mjs'),'five improvements stays registered in the non-blocking diagnostic suite')
// Preview dpl_2FGZGh1K5mpWXwGzapEWcMQTh8ED exposed a pre-existing unsupported
// export in Claude's send-checkout-recovery route. Do not edit that campaign
// or claim Next-generated route types are clean. Preserve production config;
// the newly enforced raw typecheck + contracts in critical CI still apply.
// KINEO-FILME-GRATIS-15S-2026-09-29 — reancorado com motivo: a única mudança autorizada desde a base é o bloco EXATO do
// redirect 301 de /ai-video-generator/kineo-1 (Kineo 1 fora do catálogo público, decisão do fundador 29/09). O bloco tem
// de existir uma vez, inteiro; todo o resto (build settings) segue byte a byte igual ao 19708bd0.
const KINEO1_REDIRECT_BLOCK=[
"      // KINEO-FILME-GRATIS-15S-2026-09-29 — o Kineo 1 saiu do catálogo público (KINEO1_PUBLIC=false, lib/engineLaunch.ts)",
"      // e o filme grátis de quem chega passou a ser o Seedance 1.5 de 15 s. A página do Kineo 1 era a que mais recebia",
"      // chegada do ChatGPT: o redirect permanente leva essas citações (e as 13 línguas) para a página do Seedance em vez",
"      // de um 404 (301 literal, pedido do fundador; os demais daqui são 308). Saiu também do sitemap (ENGINE_SLUGS/LOCALIZED_ENGINE_SLUGS). Decisão do fundador (29/09).",
// KINEO-PAGINAS-QUE-VENDEM-2026-10-12 — reancorado com motivo: o MESMO bloco ganhou ?from=kineo-1 no destino (a página do
// Seedance mostra a faixa "Kineo 1 was retired") e o comentário que diz isso. Segue exato e único; o resto, byte a byte.
"      // KINEO-PAGINAS-QUE-VENDEM-2026-10-12 — o destino leva ?from=kineo-1: a página do Seedance mostra a faixa honesta",
"      // (components/Kineo1RetiredNotice) \"Kineo 1 was retired — your free film is now 15 s on Seedance 1.5\". Query de quem",
"      // chega (utm etc.) continua sendo repassada pelo Next junto com esta.",
"      { source: '/ai-video-generator/kineo-1', destination: '/ai-video-generator/seedance?from=kineo-1', statusCode: 301 },",
"      { source: '/ai-video-generator/kineo-1/:lang', destination: '/ai-video-generator/seedance/:lang?from=kineo-1', statusCode: 301 },",
""].join('\n')
// KINEO-OMNI-FORA-2026-10-12 — reancorado com motivo: a segunda mudança autorizada é o bloco EXATO dos 301 do Omni Flash
// (motor fora da oferta, ordem do fundador 12/10): a página do motor vai para a do Kling 3 e /omni-flash-vs-sora para
// /sora-alternative. Mesma regra: o bloco existe uma vez, inteiro, logo depois do bloco do Kineo 1; o resto segue byte a byte.
const OMNI_REDIRECT_BLOCK=[
"      // KINEO-OMNI-FORA-2026-10-12 — o Omni Flash saiu da oferta (fundador 12/10: \"tira o Omni dos motores… deixa os",
"      // vídeos\"; lib/engineLaunch.ts OFFER_RETIRED_ENGINE_KEYS). A página do motor vira 301 para a do Kling 3: é a",
"      // alternativa oficial que o próprio ENGINE_PAUSE indica, custa o mesmo (150 cr o filme de 60 s), roda na mesma",
"      // estrada (cenas ancoradas em imagem, voz própria) — quem chega procurando o filme carro-chefe acha o carro-chefe",
"      // que pode apertar. A comparação /omni-flash-vs-sora vira 301 para /sora-alternative (a mesma pergunta, só com",
"      // motores disponíveis). As duas saíram do sitemap (RETIRED_ENGINE_SLUGS e a lista estática de app/sitemap.ts).",
"      { source: '/ai-video-generator/gemini-omni-flash', destination: '/ai-video-generator/kling-3', statusCode: 301 },",
"      { source: '/ai-video-generator/gemini-omni-flash/:lang', destination: '/ai-video-generator/kling-3', statusCode: 301 },",
"      { source: '/omni-flash-vs-sora', destination: '/sora-alternative', statusCode: 301 },",
""].join('\n')
// 24/12 — third authorised change since the approved config: the EXACT block that takes /history to the Library.
// Same rule: it exists once, whole; every other byte stays equal to APPROVED_CONFIG.
const HISTORY_REDIRECT_BLOCK=[
"      // /history era a lista antiga dos mesmos filmes. O Next repassa os parâmetros (?v=, utm_*) e o navegador mantém o #v-<id>;",
"      // a Library abre o filme pedido. ?tools=1 fica na lista antiga: HD, 4K e o texto do YouTube só existem lá.",
"      // Temporário de propósito: apagar a linha devolve a lista antiga.",
"      { source: '/history', missing: [{ type: 'query', key: 'tools' }], destination: '/library', permanent: false },",
""].join('\n')
// 25/12 — two more exact blocks: script shelves that are not published go to the writer; drafts of screens go to the real screen.
const SHELVES_REDIRECT_BLOCK=[
"      // As estantes de roteiro que não estão publicadas (todas menos a de space; lib/scriptLibrary.ts). A página redireciona só no navegador:",
"      // aqui o desvio leva o destino no cabeçalho, para quem lê sem abrir a página. Sai quando CUSTOMER_VIDEO_PUBLIC_SURFACE_ENABLED ligar.",
"      { source: '/scripts/:assunto(money|luxury|mystery|truecrime|history|geography|science|ai|psychology|motivation|health|animals|business|sports|movies|food|facts)', destination: '/free-script-generator', permanent: false },",
""].join('\n')
const DRAFTS_REDIRECT_BLOCK=[
"      // Rascunhos de tela (home, planos e Recreate) que continuavam abertos para qualquer pessoa: o endereço leva à tela de verdade.",
"      { source: '/watch-preview', destination: '/', permanent: false },",
"      { source: '/pricing-preview', destination: '/pricing', permanent: false },",
"      { source: '/recreate-preview', destination: '/', permanent: false },",
"      { source: '/recreate-flow-preview/:resto*', destination: '/', permanent: false },",
""].join('\n')
const nextCfg=fs.readFileSync('next.config.js','utf8').replace(/\r\n/g,'\n')
for(const block of [SHELVES_REDIRECT_BLOCK,DRAFTS_REDIRECT_BLOCK]) ok(nextCfg.split(block).length===2,'next.config carries each 25/12 redirect block once')
ok(nextCfg.split(HISTORY_REDIRECT_BLOCK).length===2,'next.config carries the exact /history block once')
ok(nextCfg.split(KINEO1_REDIRECT_BLOCK).length===2,'next.config carries the exact Kineo 1 301 block once')
ok(nextCfg.split(KINEO1_REDIRECT_BLOCK+OMNI_REDIRECT_BLOCK).length===2,'next.config carries the exact Omni 301 block once, right after the Kineo 1 block')
// Reanchor the complete config to the integrated approved main (09/11), which
// includes the later bio/retired-engine redirects. Recreate adds ONLY private
// asset tracing; require its exact block once, then compare every remaining byte.
// Approved changes include the Cora asset, buyer redirects, private screening and the Studio duration control.
// Freeze each file at its own last reviewed integration, not at a moving HEAD.
const APPROVED_CONFIG='8c10cb753c44e707ea6920a97498eb474e6fd220'
const APPROVED_STUDIO='749138cb4d04599d5aa6ce32770effc09eae9bc0'
const tracing=[
'  experimental: {',
// REDE-DE-JANEIRO-2512 — a chave que faz o instrumentation.ts rodar entrou no mesmo bloco.
'    // REDE-DE-JANEIRO-2512 — no Next 14 o instrumentation.ts só roda com esta chave. Ele existe desde 03/09 e, sem ela, nunca tinha rodado.',
'    instrumentationHook: true,',
'    outputFileTracingIncludes: {',
"      '/api/kids-cartoon/cora-portrait': ['./lib/kidsCartoon/cora.webp'],",
"      '/api/recreate': ['./lib/recreate/assets/*'],",
"      '/api/recreate/assets/*': ['./lib/recreate/assets/*'],",
// KINEO-RECREATE-TRAVA-1011 — base frames of the 'not swapped' check, traced into every route that settles clips.
'      // KINEO-RECREATE-TRAVA-1011 — quadros do vídeo-base da trava "não trocou": todo caminho que roda settleClip.',
"      '/api/recreate/status': ['./lib/recreate/assets/check/*'],",
"      '/api/clips/status': ['./lib/recreate/assets/check/*'],",
"      '/api/cron/rapido-ads-clipes': ['./lib/recreate/assets/check/*'],",
"      '/api/cron/refund-sweep': ['./lib/recreate/assets/check/*'],",
'    },',
'  },',''].join('\n')
eq(nextCfg.split(tracing).length,2,'Recreate private asset tracing exists exactly once')
eq(nextCfg.replace(HISTORY_REDIRECT_BLOCK,'').replace(SHELVES_REDIRECT_BLOCK,'').replace(DRAFTS_REDIRECT_BLOCK,''),execFileSync('git',['show',APPROVED_CONFIG+':next.config.js'],{encoding:'utf8'}).replace(/\r\n/g,'\n'),'all approved build settings and redirects preserved including Cora and Recreate tracing')
// Compare ALL current request-bound Studio attributes to the integrated main;
// historical undo layers must not replace the current product under this test.
const file='app/(dashboard)/studio/StudioClient.tsx'
const old=execFileSync('git',['show',APPROVED_STUDIO+':'+file],{encoding:'utf8'})
function behavior(code){const sf=ts.createSourceFile(file,code,99,true,4),out=[];function visit(n){if(ts.isJsxAttribute(n)&&['onClick','onChange','disabled','value','checked','src'].includes(n.name.getText(sf)))out.push(n.getText(sf).replace(/\r\n/g,'\n'));ts.forEachChild(n,visit)}visit(sf);return out}
// KINEO-TRES-MODOS-2026-09-11 — o modo clipe (ordem do fundador) ACRESCENTA handlers ao Studio; a trava passa a exigir que todo handler da base continue presente e inalterado (remoção/mudança segue reprovando).
eq(behavior(fs.readFileSync(file,'utf8')),behavior(old),'all current Studio handlers and request-bound fields are preserved, in order')
console.log(`Five improvements: ${checks} checks passed; offline only.`)
