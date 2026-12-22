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
const theme='@font-face{font-family:Manrope;src:url(/fonts/manrope-v23/latin.woff2);font-weight:200 800}*{box-sizing:border-box}body{margin:0;background:#f7f7f5;font:16px/1.5 Manrope,Arial,sans-serif;--font-sans:Manrope,Arial,sans-serif}button,textarea,select{font:inherit}.klp{background:#101114;color:#faf8f6;--card:#1b1d20;--line2:#41454c;--home-action:#ffb35b;--muted:#ced0d2;--blue:#ffb35b}.block{margin:0 auto;padding:20px;max-width:940px}.klp a{text-decoration:none}.klp h3,.klp p{margin:0}.klp p{color:#ced0d2;font-size:14px}.home-card{padding-block:18px}.proof{max-width:780px;margin:auto;padding:20px;overflow-wrap:anywhere}.proof strong{display:block;margin-bottom:8px}'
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
  const styles=theme + '\n'+content+'\n'+src[css]+'\n'+local('components/home/story-stage.css')
  return {styles,home:'<div id="home" class="klp edition-home home-card"><div class="hfc" data-story-stage="true">'+demos+'<div class="proof">'+(free||'')+'<h3>Download &amp; post</h3><p>'+notice+'</p></div></div></div>',
    chat:'<div class="kpl"><div id="intro" class="block">'+intro+'</div><div id="panel" class="block"></div><div class="block" id="note"><strong>ChatGPT to YouTube Shorts</strong><p>'+note+'</p></div></div>',
    cartoon:'<div class="kpl" id="sample"></div>',src}
}
const assets=new Set(['/fonts/manrope-v23/latin.woff2','/posters/galeria/raposa-lanterna-5.jpg','/posters/galeria/raposa-lanterna-35.jpg','/posters/galeria/raposa-lanterna.webp','/posters/home-card-mars-door-2611.webp'])
async function mount(page,selector,source,props){
  await page.addScriptTag({content:local('node_modules/react/umd/react.production.min.js')})
  await page.addScriptTag({content:local('node_modules/react-dom/umd/react-dom.production.min.js')})
  await page.evaluate(({selector,code,props})=>{
    const calls=window.calls=[]
    const deps = {
      'react':React,'@/components/LiveStatsBadge':{__esModule:true,default:()=>null},
      '@/components/AccountActorContext':{useAccountActor:()=>null},
      '@/lib/analytics':{trackEvent:(...a)=>calls.push(a),trackClosedEvent:(...a)=>calls.push(a),editorSignupAttribution:()=>new URLSearchParams()},
      '@/lib/checkoutPricing':{TIER_CREDITS:{},getTierPrice:()=>0},
      '@/lib/create/publicEditor':{},'@/lib/credits/engineCost':{creditCostForDuration:()=>0},
      '@/lib/freeTierOffer':{publicFreeFirstFilmOfferSentence:()=>'',TRIAL_FREE_FILM_SECONDS:props.trialDuration},
      '@/lib/kidsCartoon/cartoonReturnDraft':{},'@/lib/kidsCartoon/kidsCartoon':{KIDS_IDEA_MAX_CHARS:300,KIDS_CARTOON_DEFAULT_DURATION:35},'@/lib/settlementCurrency':{}
    }
    const mod={exports:{}}
    new Function('module','exports','require','React',code)(mod,mod.exports,id=>{if(!deps[id])throw Error('Missing mock '+id);return deps[id]},React)
    ReactDOM.createRoot(document.querySelector(selector)).render(React.createElement(mod.exports.default,props))
  },{selector,code:js(source),props})
}

async function run(browser,m,previous,width,kind) {
  const page = await browser.newPage({viewport:{width,height:width===390?844:1080}, reducedMotion:'reduce', serviceWorkers:'block'})
  page.setDefaultTimeout(6500)
  const errors=[],requests=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error('UI error',e.message)})
  const name = (previous?'antes':'depois')+'-'+width+'-'+kind
  try {
    await page.route('**/*',async route=>{
      const req=route.request(),url=new URL(req.url()), p=url.pathname
      if(url.origin!=='https://fixture.invalid')return route.abort()
      if(p==='/view')return route.fulfill({contentType:'text/html; charset=utf-8',body:'<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>'+m.styles+'</style><body>'+m[kind]+'</body></html>'})
      if(assets.has(p)) return route.fulfill({path:'public'+p})
      if(p==='/api/geo')return route.fulfill({json:{first_film_country_eligible:true,settlement_currency:'usd'}})
      if(p==='/api/gpt/handoff/paste' && req.method()==='POST'){requests.push(req.postDataJSON());return route.fulfill({status:503,json:{error:'Offline test. Please retry.'}})}
      if(req.method()!=='GET')errors.push('Unexpected mutation')
      return route.abort()
    })
    await page.goto('https://fixture.invalid/view',{waitUntil:'domcontentloaded'})
    if(kind==='chat')await mount(page,'#panel',m.src[panel],props)
    if(kind==='cartoon')await mount(page,'#sample',m.src[fox],{trialDuration:props.trialDuration,example:{id:'raposa-lanterna',title:'Fox and the lantern',poster:'/posters/galeria/raposa-lanterna.webp',video:'/fox.mp4'},ideas:['A fox at dawn']})
    const main=page.locator(kind==='cartoon'?'#lumi-series':kind==='home'?'#home':'#chatgpt-paste-script')
    await main.waitFor()
    if(kind==='chat')await main.fill('A fox raises her lantern. A path of fireflies lights the way home.')
    async function shot(id){
      const el = page.locator('#'+id)
      await el.scrollIntoViewIfNeeded()
      await el.evaluate(async el=>{for(const img of el.querySelectorAll('img')){img.loading='eager';await img.decode()}await document.fonts.ready})
      await el.screenshot({path:out+name+'-'+id+'.png', animations:'disabled'})
      const size = await el.evaluate(el=>({x:el.getBoundingClientRect().left,right:el.getBoundingClientRect().right,spill:el.scrollWidth-el.clientWidth}))
      if(!previous)assert(size.x>=-1&&size.right<=width+1&&size.spill<=1,'horizontal overflow '+id+' '+JSON.stringify(size))
    }
    if(kind==='chat'){
      await shot('intro');await shot('panel');await shot('note')
      if(!previous){
        await page.locator('a[href="#chatgpt-paste-script"]').click()
        assert.equal(await page.evaluate(()=>document.activeElement?.id),'chatgpt-paste-script')
        const original=await main.inputValue()
        const choose=page.getByRole('button',{name:'Choose '+props.trialDuration+' s'})
        await choose.click()
        const durations=page.locator('#chatgpt-paste-duration')
        assert.equal(await durations.inputValue(),String(props.trialDuration))
        const send=page.getByRole('button',{name:/Review in Studio/})
        await send.click();await page.getByText('Offline test. Please retry.').waitFor()
        assert.equal(await main.inputValue(),original)
        assert.equal(requests.length,1)
        assert.equal(requests[0].script,original)
        assert.equal(requests[0].durationSec,props.trialDuration)
        await durations.selectOption('35')
        assert.equal(await main.inputValue(),original)
      }
    }
    if(kind==='cartoon'){
      await shot('lumi-series')
      if(!previous){
        const area=page.locator('#niche-cartoon-idea')
        const pick=main.getByRole('button',{name:/hidden bridge/})
        await pick.click()
        await main.getByRole('button',{name:/Edit episode 2/}).click()
        assert.match(await area.inputValue(),/reveals a bridge/)
        await area.fill('Personal edit stays intact')
        await main.getByRole('button',{name:/glowing heart/}).click()
        await main.getByRole('link',{name:/Back to your draft/}).click()
        assert.equal(await area.inputValue(),'Personal edit stays intact')
        assert.equal(requests.length,0)
        assert(!JSON.stringify(await page.evaluate(()=>window.calls)).includes('Personal edit'))
      }
    }
    if(kind==='home'){
      await shot('home')
      if(!previous){
        assert.equal(await main.locator('a[href="/free-ai-shorts/cartoon#lumi-series"]').count(),1)
        assert.equal(await main.locator('.hfc-demo-art').count(),2)
        assert.match(await main.innerText(),/watermark/i)
      }
    }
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
      for(const width of [390,1440])for(const kind of ['cartoon','home','chat']){
        try{await run(browser,m,previous,width,kind)}catch(e){console.error('FAIL',previous,width,kind,String(e).slice(0,540));bad++}
      }
    }
  }finally{await browser.close()}
  assert.equal(bad,0)
}
verify().catch(e=>{console.error(e);process.exitCode=1})
