// Public samples only. The browser has no outbound network access.
const fs = require('node:fs'), cp = require('node:child_process'), assert = require('node:assert/strict')
const React = require('react'), ts = require('typescript')
const html = require('react-dom/server').renderToStaticMarkup
const { chromium } = require(process.env.TOOLS + '/playwright-core')
const { loader } = require('../docs/recreate-0911/test-recreate.cjs')
const out = '.bateria/telas/'
fs.mkdirSync(out, { recursive:true })
const paths = ['app/chatgpt/ChatgptPastePanel.tsx','app/chatgpt/ChatgptPluginGuide.tsx','app/free-ai-shorts/[niche]/CartoonLandingOffer.tsx','components/home/HomeTwoFormatShowcase.tsx','components/home/HomeIdeaBox.tsx','components/home/home-two-format-showcase.css','app/KineoLanding.tsx','app/chatgpt-to-youtube-shorts/page.tsx']
const [panel,guide,fox,showcase,box,css,landing,shorts] = paths
const stubs = {
  react:React,
  'next/link':{__esModule:true,default:({prefetch,...props})=>React.createElement('a',props)},
  '@/components/LiveStatsBadge':{__esModule:true,default:()=>null},
  '@/components/InterfaceLanguage':{ UiLabel:({children})=>children, useUiCopy:()=>en=>en, useInterfaceLanguage:()=>'en' },
  '@/lib/siteNovoContext':{useSiteNovoActive:()=>true},
  '@/lib/analytics':{trackEvent(){},trackClosedEvent(){},editorSignupAttribution:()=>new URLSearchParams()},
  '@/components/AccountActorContext':{useAccountActor:()=>null}
}
const clean = loader(stubs)
const gpt = clean('lib/gptHandoff')
const offer = clean('lib/freeTierOffer')
const content = clean('app/kineoLandingTheme').KINEO_LANDING_THEME_CSS + '\n' + clean('lib/seo/paginasIaClaras2110').PAGINA_CLARA_CSS
const local = file => fs.readFileSync(file,'utf8')
const js = file => ts.transpileModule(file,{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.React,target:ts.ScriptTarget.ES2022,esModuleInterop:true},fileName:'entry.tsx'}).outputText
const props = {prompt:'Write a story about the moon.',durations:gpt.DURATIONS,defaultDuration:gpt.DEFAULT_DURATION,assistants:[{id:'chatgpt',label:'ChatGPT'}],scriptMaxChars:gpt.SCRIPT_MAX_CHARS,trialDuration:offer.TRIAL_FREE_FILM_SECONDS,muted:'#5a5f67',accent:'#0a5cff',cardStyle:{background:'#fff',border:'1px solid #e4e4e0',borderRadius:14}}
const theme='@font-face{font-family:Manrope;src:url(/fonts/manrope-v23/latin.woff2);font-weight:200 800}*{box-sizing:border-box}body{margin:0;font:16px/1.5 Manrope,Arial,sans-serif;--font-sans:Manrope,Arial,sans-serif;--font-inter:Manrope,Arial,sans-serif;--font-display:Georgia,serif}button,textarea,select{font:inherit}.klp#home{padding-block:18px;min-height:0}.klp#home .proof{max-width:780px;margin:auto;padding:20px}.klp#home .edition-free-note{padding:13px 16px;border-radius:7px;background:var(--film-base);margin:10px 0 18px;max-width:none}'
const edition=clean('components/siteNovo/palette').STUDIO_PALETTE+clean('components/siteNovo/homeStyle').EDITION_HOME_CSS+clean('components/home/homeMobileStyle').HOME_MOBILE_CSS
const presentation=clean('lib/ui/homePresentation').HOME_PRESENTATION_CSS
function model(previous){
  const src=Object.fromEntries(paths.map(p=>[p,previous?cp.execFileSync('git',['show',process.env.BASE+':'+p],{encoding:'utf8',maxBuffer:4e6}):local(p)]))
  const load=loader(stubs,src)
  const home=html(React.createElement(load(showcase).default,{signedIn:false}))
  const demos=home.match(/<section class="hfc-demos"[^]*?<\/section>/)?.[0]
  const free=home.match(/<p class="hfc-ideia-gratis"[^]*?<\/p>/)?.[0]
  const step=src[landing].split('\n').find(s=>s.includes('Download &amp; post') && s.includes('sv3'))
  assert(demos && step, 'Missing home section')
  const notice=step.split('<p><UiLabel>')[1].split('</UiLabel>')[0]
  const note=src[shorts].split('\n').find(l=>l.includes('If your script contains at least two Voiceover:')&&l.includes('note:')).trim().slice(7,-2).replace(/\$\{activeFreeFirstFilmOfferSentence.*?\}Review/, 'Eligible new accounts in supported countries can try a '+offer.TRIAL_FREE_FILM_SECONDS+' s watermarked film. Review')
  const intro=html(React.createElement(load(guide).default)).replace(/<div class="kcg-guides"[^]*/,'</section>')
  const delim=String.fromCharCode(96)
  const klp=src[landing].split('const KLP_CSS = '+delim)[1].split('\n'+delim+'\n')[0].replace(/\$\x7bACCOUNT_MENU_MAY_RENDER[\s\S]*?\x60 : ''\x7d/,'')
  const styles=theme + '\n'+src[css]+'\n'+local('components/home/story-stage.css')+'\n'+edition+'\n'+klp+'\n'+presentation+'\n'+content
  return {styles,home:'<div id="home" class="klp edition-palette edition-home"><div class="hfc" data-story-stage="true">'+demos+'</div><div class="proof"><div class="edition-free-note">'+(free||'')+'</div><div class="step"><h3>Download &amp; post</h3><p>'+notice+'</p></div></div></div>',
    chat:'<div class="kpl"><div id="intro" class="block">'+intro+'</div><div id="panel" class="block"></div><div class="block" id="note"><strong>ChatGPT to YouTube Shorts</strong><p>'+note+'</p></div></div>',
    cartoon:'<div class="kpl" id="sample"></div>',src}
}
const assets=new Set(['/fonts/manrope-v23/latin.woff2','/posters/galeria/raposa-lanterna-5.jpg','/posters/galeria/raposa-lanterna-35.jpg','/posters/galeria/raposa-lanterna.webp','/posters/home-card-mars-door-2611.webp'])
async function run(browser,m,previous,width,scheme) {
  const kind='home'
  const page = await browser.newPage({viewport:{width,height:width===390?844:1080}, reducedMotion:'reduce', serviceWorkers:'block'})
  page.setDefaultTimeout(6500)
  const errors=[],requests=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error('UI error',e.message)})
  const name = (previous?'antes':'depois')+'-'+width+'-'+scheme
  try {
    await page.route('**/*',async route=>{
      const req=route.request(),url=new URL(req.url()), p=url.pathname
      if(url.origin!=='https://fixture.invalid')return route.abort()
      if(p==='/view')return route.fulfill({contentType:'text/html; charset=utf-8',body:'<!doctype html><html lang="en" data-theme="'+scheme+'"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>'+m.styles+'</style><body>'+m[kind]+'</body></html>'})
      if(assets.has(p)) return route.fulfill({path:'public'+p})
      if(p==='/api/geo')return route.fulfill({json:{first_film_country_eligible:true,settlement_currency:'usd'}})
      if(p==='/api/gpt/handoff/paste' && req.method()==='POST'){requests.push(req.postDataJSON());return route.fulfill({status:503,json:{error:'Offline test. Please retry.'}})}
      if(req.method()!=='GET')errors.push('Unexpected mutation')
      return route.abort()
    })
    await page.goto('https://fixture.invalid/view',{waitUntil:'domcontentloaded'})
    const main=page.locator('#home')
    await main.waitFor()
    async function shot(id){
      const el = page.locator('#'+id)
      await el.scrollIntoViewIfNeeded()
      await el.evaluate(async el=>{for(const img of el.querySelectorAll('img')){img.loading='eager';await img.decode()}await document.fonts.ready})
      await el.screenshot({path:out+name+'-'+id+'.png', animations:'disabled'})
      const size = await el.evaluate(el=>({x:el.getBoundingClientRect().left,right:el.getBoundingClientRect().right,spill:el.scrollWidth-el.clientWidth}))
      if(!previous)assert(size.x>=-1&&size.right<=width+1&&size.spill<=1,'horizontal overflow '+id+' '+JSON.stringify(size))
    }
    if(kind==='home'){
      await shot('home')
      if(!previous){
        assert.equal(await main.locator('a[href="/free-ai-shorts/cartoon#lumi-series"]').count(),1)
        assert.equal(await main.locator('.hfc-demo-art').count(),2)
        assert.match(await main.innerText(),/watermark/i)
      }
    }
    const values=await main.locator('article h2, article p, article a, article blockquote').evaluateAll(nodes=>nodes.map(node=>{
        const lum=s=>{const v=s.match(/\d+/g).slice(0,3).map(i=>Number(i)/255).map(c=>c<=0.04045?c/12.92:Math.pow((c+0.055)/1.055,2.4));return .2126*v[0]+.7152*v[1]+.0722*v[2]}
        const text=lum(getComputedStyle(node).color),bg=lum(getComputedStyle(node.closest('article')).backgroundColor)
        return (Math.max(text,bg)+.05)/(Math.min(text,bg)+.05)
    }))
    assert(values.length>=6)
    const min=Math.min(...values)
    console.log('contrast',name,min.toFixed(2))
    assert(min>=4.5,'Low contrast')
    assert.deepEqual(errors,[])
    console.log('PASS',name)
  }finally{await page.close()}
}
async function verify(){
  console.log('Candidate',cp.execFileSync('git',['rev-parse','HEAD~1'],{encoding:'utf8'}).trim(),'base',process.env.BASE)
  const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true})
  let bad=0
  try{
    for(const previous of [true,false]){
      const m=model(previous)
      for(const width of [390,1440])for(const kind of ['dark','light']){
        try{await run(browser,m,previous,width,kind)}catch(e){console.error('FAIL',previous,width,kind,String(e).slice(0,540));bad++}
      }
    }
  }finally{await browser.close()}
  assert.equal(bad,0)
}
verify().catch(e=>{console.error(e);process.exitCode=1})
