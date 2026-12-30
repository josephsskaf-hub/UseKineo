import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createRequire} from 'node:module'
import ts from 'typescript'

const require=createRequire(import.meta.url)
const directory='docs/semana-3/exemplo-toca-3012/'
const styles=['app/recreate/recreate.css','components/create/create.css','components/create/caixa-nova.css',
  'components/create/estudio-cinema.css','components/fluxoA/fluxoA.css','components/fluxoA/planos.css','components/fluxoA/studioVivo.css']

// Coordenadas da primeira tela, antes de qualquer toque ou rolagem.
function measure(){
  const find=s=>document.querySelector(s)
  const rect=el=>el.getBoundingClientRect().toJSON()
  const all=s=>Array.from(document.querySelectorAll(s),rect)
  const f=find('#cx-ideia'), v=find('.fa-carta video'), sound=find('.fa-som')
  const style=getComputedStyle(v), film=rect(v)
  const natural=film.width*v.videoHeight/v.videoWidth
  // object-position resolve a porcentagem sobre a sobra (negativa em cover).
  const [,pct,sign,px]=style.objectPosition.split(' ').slice(1).join(' ').match(/([\d.]+)%(?: ([+-]) ([\d.]+)px)?/) || []
  const top=film.top+(film.height-natural)*Number(pct)/100+(sign==='-'?-1:1)*Number(px||0)
  return {
    film,fit:style.objectFit,poster:getComputedStyle(find('.fa-carta img')).objectPosition===style.objectPosition,
    middle:top+natural*.5, subtitle:top+natural*(sound ? .72 : .85),
    sound:sound && rect(sound), hit:!!sound && document.elementFromPoint(film.x+film.width/2,film.y+film.height/2)?.closest('button')===sound,
    field:rect(f),text:f.scrollHeight-f.clientHeight, options:all('.fa-linha button'), styles:all('.sv-tipos button'),
    button:rect(find('.fa-vai')),label:find('.fa-vai').innerText,more:rect(find('.fa-mais-ideias')),
    scroll:document.documentElement.scrollWidth-innerWidth,y:scrollY,
  }
}

function check(m,width,height,audio){
  const {film,field,button,sound,options}=m
  const visible=r=>r.top>=0 && r.bottom<=height && r.left>=0 && r.right<=width && r.width>0 && r.height>0
  assert.ok(visible(film) && visible(field) && visible(button) && field.bottom<button.top,JSON.stringify(m))
  assert.equal(m.label,'First film free')
  assert.ok(m.scroll<=0 && m.y===0 && m.text<=1,JSON.stringify(m))
  assert.equal(m.styles.length,2)
  if(audio)assert.ok(sound.height>=44 && visible(sound))
  if(width>700){
    assert.ok(m.styles.every(s=>s.bottom<field.top))
    assert.ok(!m.hit && film.width<width/2)
    if(width>=861)assert.ok(film.left>field.right)
    return
  }
  assert.equal(film.left,20)
  assert.equal(film.width,width-40)
  const target=height<=660 && !audio ? 210 : Math.min(.42*height,340)
  assert.ok(Math.abs(film.height-target)<.1)
  assert.equal(m.fit,'cover')
  assert.ok(m.poster && film.bottom<field.top)
  assert.ok(m.middle>=film.top-1 && m.subtitle<=film.bottom,JSON.stringify(m))
  if(audio){
    assert.ok(m.hit && sound.right<=film.right && film.right-sound.right<=12)
    assert.ok(sound.bottom<=film.bottom && film.bottom-sound.bottom<=12 && sound.top>=m.subtitle,JSON.stringify(m))
  }
  assert.equal(options.length,2)
  assert.ok(options.every(r=>visible(r) && r.height>=44 && r.top>=field.bottom && r.bottom<button.top))
  assert.equal(options[0].top,options[1].top)
  assert.ok(m.styles.every(r=>r.top>=m.more.bottom && r.top>=button.bottom && r.height>=60 && r.left>=0 && r.right<=width))
}

const mutants=[
  '.fa-carta{width:110px!important;transition:none!important}',
  '.fa-carta video{object-fit:contain!important}',
  '.fa-carta :is(img,video){object-position:50% 50%!important}',
  '.fa-som{height:22px!important;min-height:22px!important}',
  '.fa-som{margin-bottom:70px!important}',
  '.fa-som::before{content:none!important}',
  '.sv-tipos{order:-1!important}',
  '.fa-linha button:last-child{display:none!important}',
  '.fa-vai{margin-top:200px!important}',
]

async function withoutExample(page,body,prior,css){
  await page.goto('about:blank')
  await page.setContent('<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><style>*{box-sizing:border-box;animation:none!important;transition:none!important}body{margin:0}</style><style id="rules"></style>'+body)
  const layout=rules=>page.evaluate(rules=>{
    document.getElementById('rules').textContent=rules
    return Array.from(document.querySelectorAll('.fa-baralho,.fa-carta,.sv-tipos button,#cx-ideia,.fa-linha button,.fa-pe button'),
      el=>el.getBoundingClientRect().toJSON())
  },rules)
  const original=await layout(prior)
  assert.ok(original.length>=10)
  assert.deepEqual(await layout(css),original,'sem ?example= a tela deve continuar igual à base')
}

export async function fotos({real,old,base,read,whale,moon,palco}){
  let chromium
  try { ({chromium}=require('playwright')) }
  catch { ({chromium}=require('C:/Users/josep/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')) }
  const css=styles.map(read).join('\n'),prior=styles.map(base).join('\n')
  const code=ts.transpileModule(read(palco),{fileName:palco,compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.React}}).outputText
  const browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-background-networking','--disable-gpu','--no-sandbox']})
  const html=['<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Film · Antes e depois</title><style>body{margin:3%;background:#111315;color:white;font:16px system-ui}section{display:flex;gap:20px;flex-wrap:wrap}figure{margin:0;flex:1;min-width:min(100%,350px)}img{max-width:100%;margin-top:10px}h2{color:#f2b98a}</style><h1>Film · Edge local</h1>']
  fs.mkdirSync(directory,{recursive:true})
  const select=real.m('lib/create/selectIdea').SELECT_IDEA
  const {WATCH_PUBLIC_STARTERS}=real.m('lib/home/watchStarters')
  const starters=Object.entries(WATCH_PUBLIC_STARTERS).filter(([id])=>real.m('lib/create/exampleFilm').exampleFilm(id,WATCH_PUBLIC_STARTERS[id]))
  try {
    const single=process.argv.includes('--vitrine-390')
    const sizes=[[390,844],[390,700],[360,640],[1440,900]]
    const shots=sizes.flatMap(size=>[whale,moon,'filme-mary-celeste'].map(id=>[...size,id,true]))
    for(const [width,height,id,photo] of [...shots,[320,640,moon],[1920,1080,moon],[360,640,'filme-veteranos'],[390,700,'filme-veteranos'],[700,900,moon],[701,900,moon]]){
      if(single && !(width===390 && height===844 && id==='filme-mary-celeste'))continue
      const ctx=await browser.newContext({viewport:{width,height},hasTouch:width<=700,isMobile:width<=700,offline:true,serviceWorkers:'block',deviceScaleFactor:1})
      const files=[], errors=[]
      await ctx.route('**/*',async r=>{
        const path=new URL(r.request().url()).pathname
        if(!/^\/(?:home-zero|previews|posters|fonts|images)\/[\w/.%-]+$/.test(path)||path.includes('..')||!fs.existsSync('public'+path))return r.abort()
        files.push(path)
        const body=fs.readFileSync('public'+path)
        const range=r.request().headers().range?.match(/bytes=(\d+)-(\d*)/)
        if(!range)return r.fulfill({path:'public'+path})
        const start=Number(range[1]),end=range[2]?Number(range[2]):body.length-1
        return r.fulfill({status:206,contentType:'video/mp4',body:body.subarray(start,end+1),headers:{'Accept-Ranges':'bytes','Content-Range':'bytes '+start+'-'+end+'/'+body.length}})
      })
      const page=await ctx.newPage()
      page.on('pageerror',e=>errors.push(e.message))
      if(id===whale)await withoutExample(page,await real.render({}),prior,css)
      if(photo)html.push('<h2>'+width+' × '+height+' · '+id+'</h2><section>')
      for(const before of (photo && !single?[true,false]:[false])){
        const server=before?old:real, q={example:id}
        const body=await server.render(q)
        await page.goto('about:blank')
        await page.setContent('<!doctype html><html lang="en"><head><base href="https://local.invalid/"><meta name="viewport" content="width=device-width, initial-scale=1"><style>*{box-sizing:border-box}body{margin:0;background:#050607}button,textarea{font:inherit} @font-face{font-family:Manrope;font-weight:200 800;src:url(/fonts/manrope-v23/latin.woff2)}'+(before?prior:css)+'</style></head><body>'+body+'</body></html>')
        await page.addScriptTag({content:select})
        await page.evaluate(async()=>{
          await document.fonts.ready
          const f=document.querySelector('#cx-ideia')
          f.style.height='auto'
          f.style.height=f.scrollHeight+'px'
          await Promise.all(document.getAnimations().filter(a=>a.effect.getComputedTiming().iterations===1).map(a=>a.finished))
        })
        if(!before){
          assert.equal(await page.locator('[data-exemplo-filme] figcaption').textContent(),[whale,moon].includes(id)?'This film started as one line.':'Make one like this.')
          const filme=(await real.props(q)).entry.exampleFilm
          const rect=()=>page.locator('.fa-carta').boundingBox()
          const box=await rect()
          const card=page.locator('.fa-carta img')
          assert.ok(await card.evaluate(i=>i.naturalWidth>0),'capa')
          for(const lib of ['react','react-dom'])await page.addScriptTag({path:'node_modules/'+lib+'/umd/'+lib+'.production.min.js'})
          await page.evaluate(src=>{
            window.exports={}
            const require=k=>k==='react'?React:k==='./useFluxoCopy'?{useFluxoCopy:()=>s=>s}:{}
            Function('require','exports',src)(require,window.exports)
          },code)
          await page.evaluate(filme=>{
            const fig=document.querySelector('[data-exemplo-filme]')
            const holder=document.createElement('div')
            holder.style.display='contents'
            fig.replaceWith(holder)
            holder.append(fig)
            ReactDOM.hydrateRoot(holder,React.createElement(window.exports.CartaDoExemplo,{filme,formato:'9:16',aoOuvir:()=>{}}))
          },filme)
          await page.waitForFunction(()=>{const v=document.querySelector('.fa-carta video');return v && v.currentTime>0 && v.style.opacity==='1'},{},{timeout:6000})
          assert.deepEqual(await rect(),box)
          assert.equal(files.includes(filme.full),false)
          const validate=m=>check(m,width,height,!!filme.full)
          const measured=await page.evaluate(measure)
          console.log(width,height,id,measured.film.width,measured.film.height,measured.button.bottom,measured.text)
          validate(measured)
          if(id==='filme-mary-celeste' && width<=390){
            const overflow=await page.evaluate(starters=>{
              const field=document.querySelector('#cx-ideia'), initial=field.value
              function fill(text){
                field.value=text
                field.style.height='auto'
                field.style.height=field.scrollHeight+'px'
              }
              const errors=[]
              for(const [key,text] of starters){
                fill(text)
                const bottom=document.querySelector('.fa-vai').getBoundingClientRect().bottom
                if(bottom>innerHeight || field.scrollHeight>field.clientHeight+1)errors.push([key,bottom])
              }
              fill(initial)
              return errors
            },starters)
            assert.deepEqual(overflow,[])
            console.log('PASS',starters.length,'textos da vitrine')
          }
          if(id===whale && height===700){
            const instant=await page.addStyleTag({content:'*{transition:none!important}'})
            for(const content of mutants){
              const bad=await page.addStyleTag({content})
              const broken=await page.evaluate(measure)
              assert.throws(()=>validate(broken),assert.AssertionError,content)
              await bad.evaluate(el=>el.remove())
              validate(await page.evaluate(measure))
            }
            await instant.evaluate(el=>el.remove())
            console.log('PASS',mutants.length,'mutantes de tela')
          }
        }
        if(photo){
          const suffix=id===whale?'':id===moon?(width===360?'':'-jardim'):'-mary'
          const name=(before?'antes':'depois')+'-'+width+(height===700?'x700':'')+(width===360 && id===whale?'-baleia':suffix)+'.png'
          const img=await page.screenshot({path:directory+name})
          const whole=width<=700 ? await page.screenshot({fullPage:true}) : null
          html.push('<figure><figcaption>'+(before?'Antes · 2b2208f7e':'Depois')+'</figcaption><img alt="'+name+'" src="data:image/png;base64,'+img.toString('base64')+'">'+
            (whole?'<details><summary>Ver a tela inteira com os estilos</summary><img alt="Página completa" src="data:image/png;base64,'+whole.toString('base64')+'"></details>':'')+'</figure>')
        }
        if(!before && [whale,moon].includes(id)){
          const sound=page.locator('.fa-som')
          const v=page.locator('.fa-carta video')
          const geometry=await v.boundingBox()
          const tapFilm=()=>page.touchscreen.tap(geometry.x+geometry.width/2,geometry.y+geometry.height/2)
          if(width<=700 && id===whale)await tapFilm()
          else await sound.click()
          await page.waitForFunction(()=>{const v=document.querySelector('.fa-carta video');return !v.paused && !v.muted && !v.loop && v.currentTime>0 && v.style.opacity==='1'},{},{timeout:6000})
          assert.ok(files.includes('/previews/filmes-no-link/'+id+'.mp4'))
          assert.ok(await v.evaluate(v=>v.currentTime<2 && v.playsInline && v.duration>=15))
          assert.deepEqual(await v.boundingBox(),geometry)
          check(await page.evaluate(measure),width,height,true)
          if(width<=700)await tapFilm()
          else await sound.click()
          assert.ok(await v.evaluate(v=>v.paused))
          const field=page.locator('#cx-ideia')
          if(width<=390)await field.tap()
          else await field.click()
          assert.ok(await field.evaluate(f=>f.selectionStart===0 && f.selectionEnd===f.value.length))
        }
        assert.deepEqual(errors,[])
      }
      if(photo)html.push('</section>')
      await ctx.close()
    }
    if(single){
      const path=directory+'antes-depois.html'
      const previous=fs.readFileSync(path,'utf8')
      const target=/<figure>[^\n]*alt="depois-390-mary.png"[^\n]*<\/figure>/
      assert.ok(target.test(previous))
      fs.writeFileSync(path,previous.replace(target,html.find(row=>row.includes('alt="depois-390-mary.png"'))))
    }else fs.writeFileSync(directory+'antes-depois.html',html.join('\n')+'</html>')
  }finally{await browser.close()}
}
