import { createRequire } from 'node:module'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import ts from 'typescript'

const require = createRequire(import.meta.url)
const le = p => fs.readFileSync(p, 'utf8')
const dados = (p,t) => 'data:'+t+';base64,'+fs.readFileSync(p).toString('base64')
const dir = 'scripts/.obra-local/'
const css = ['app/recreate/recreate.css','components/create/create.css','components/create/caixa-nova.css','components/create/estudio-cinema.css',
  'components/fluxoA/fluxoA.css','components/fluxoA/filmeReal.css','components/fluxoA/ouveHistoria2912.css'].map(le).join('\n')
const font = dados('public/fonts/manrope-v23/latin.woff2','font/woff2')
const fotos = ['train','lighthouse'].map((nome,i)=>({ cena:i+1, url:dados('public/posters/home-clean-sep24/'+nome+'-scene.webp','image/webp') }))
const modulos = {
  '@/lib/growth/fotosDaEspera2712':'lib/growth/fotosDaEspera2712.ts', '@/lib/renderWaitCopy':'lib/renderWaitCopy.ts',
  '@/lib/growth/filmeProntoAviso0912':'lib/growth/filmeProntoAviso0912.ts', '@/components/KineoBolt':'components/KineoBolt.tsx',
  './useFluxoCopy':'components/fluxoA/useFluxoCopy.ts','./Palco':'components/fluxoA/Palco.tsx',
  '@/components/fluxoA/Espera':'components/fluxoA/Espera.tsx', real:'components/fluxoA/FilmeReal.tsx',
  premiere:'components/premiere/Premiere.tsx', ouve:'components/fluxoA/OuveHistoria2912.tsx',
}
const js = (s,p) => ts.transpileModule(s,{fileName:p,compilerOptions:{jsx:ts.JsxEmit.React, target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText
function pacote(ler, antiga=false) {
  return Object.entries(modulos).filter(([k])=>k!=='ouve'||!antiga).map(([k,p]) =>
    'M['+JSON.stringify(k)+']={};((exports,require)=>{'+js(ler(p),p)+'\n})(M['+JSON.stringify(k)+'],req);').join('\n')
}

// Relógio de mídia manual e política do iPhone simulada. O clique chega ao
// botão por toque ou teclado do navegador, e só o gesto pode chamar play.
function instalar() {
  window.erros = []
  window.addEventListener('error',e=>erros.push(e.message))
  window.eventos = []
  window.plays = 0
  window.sons = new Set()
  window.oculta = false
  Object.defineProperty(document,'hidden',{get:()=>oculta})
  Object.defineProperties(HTMLMediaElement.prototype,{
    paused:{get(){return !sons.has(this)}},ended:{get(){return !!this.fim}},
    currentTime:{get(){return this.tempo||0},set(v){this.tempo=v;this.fim=false}},
    play:{value:function(){
      if(!window.event?.isTrusted || window.event.type!=='click'){erros.push('fora do gesto');return Promise.reject(Error('gesture'))}
      window.plays++;sons.add(this)
      if(sons.size>1)erros.push('dois sons')
      this.dispatchEvent(new Event('play'));this.dispatchEvent(new Event('playing'))
      return Promise.resolve()
    }},
    pause:{value:function(){if(sons.delete(this))this.dispatchEvent(new Event('pause'))}}
  })
  window.M={'@/lib/ui/useTextosCriacao':{useTextosCriacao:()=>null},react:React,'react-dom':ReactDOM,'next/link':'a','@/components/NaLingua':{useNaLingua:()=>x=>x},
    '@/components/homeZero/emCena':{useMovimento:()=>false},
    '@/lib/analytics':{trackEvent:async()=>{},trackClosedEvent:async(n,d)=>eventos.push([n,d])},
    '@/components/InterfaceLanguage':{useInterfaceLanguage:()=>window.lang||'en',useUiCopy:()=>s=>s},
    './EsperaPerguntas0511':()=>null,'./luz':{useLuzDoFilme:()=>'#f2b98a'}}
  window.req = k=>M[k]||{}
}
function montar({voz,fotos,antes,off}) {
  const {useState,useEffect,createElement:h}=React
  const {TopoDoFilme,SalaDoFilme}=M.real
  if(off)M['@/lib/growth/fotosDaEspera2712'].OUVE_A_HISTORIA_2912='off'
  window.tempo = n=>{document.querySelector('audio').currentTime=n}
  window.fim = ()=>{const a=document.querySelector('audio');a.fim=true;sons.delete(a);a.dispatchEvent(new Event('ended'))}
  function Tela() {
    const [pronto,concluir]=useState(false),[pedido,mudar]=useState(voz.geracao),[lista,imagens]=useState(fotos)
    window.pronto=()=>concluir(true);window.mudar=mudar;window.imagens=imagens
    const historia=antes?null:M.ouve.useHistoria2912(pedido,pronto,true)
    window.chegou=()=>historia?.recebe?.(voz)
    const itens=[1,2].map(n=>({key:'c'+n,label:'Scene '+n,status:'working'}))
    if(pronto&&!historia?.aguarda)return h('video',{controls:true})
    return h('main',{'data-fluxo-a-filme':'filming',className:'fluxo-filme render-workspace'},
      h(TopoDoFilme,{passo:'Filming'}),h('section',{className:'gv-card render-workspace-primary'},
        h(SalaDoFilme,{capa:lista[0]?.url},h(M.premiere.PremiereStage,{
          surface:'film',pronto,layout:'fluxo',desfocarPrevia:true,title:'The last train to the coast',status:pronto?'Your film is ready':'Filming your scenes',
          wait:'Usually ready in 3–5 minutes.',canLeave:!pronto,notify:false,items:itens,fotos:lista,historia:historia?.painel(lista,itens)
        }))))
  }
  ReactDOM.flushSync(()=>ReactDOM.createRoot(document.getElementById('app')).render(h(Tela)))
}
export async function provaNaTela(voz,base) {
  const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core')
  const browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-background-networking','--disable-gpu','--no-sandbox']})
  const imagens=[]
  try {
    const atual=pacote(le), anterior=pacote(base,true)
    const tamanhos=[[390,664],[390,844],[1920,1080]]
    for(const [width,height] of tamanhos){
      const ctx=await browser.newContext({viewport:{width,height},hasTouch:width===390,isMobile:width===390,deviceScaleFactor:1,serviceWorkers:'block'})
      await ctx.route('**/*',r=>r.abort())
      const page=await ctx.newPage()
      const falhas=[]
      page.on('pageerror',e=>falhas.push(e.message))
      const abrir = async (antes=false,off=false,mutante=null)=>{
        await page.goto('about:blank')
        await page.setContent('<meta name="viewport" content="width=device-width,initial-scale=1"><style>*{box-sizing:border-box}body{margin:0;background:#08080a} @font-face{font-family:Manrope;font-weight:200 800;src:url('+font+')}\n'+css+'</style><div id="app"></div>')
        for(const lib of ['react','react-dom'])await page.addScriptTag({path:'node_modules/'+lib+'/umd/'+lib+'.production.min.js'})
        await page.evaluate(instalar)
        await page.evaluate(d=>{M['@/lib/ui/fluxoACopy.json']=d},JSON.parse(le('lib/ui/fluxoACopy.json')))
        await page.addScriptTag({content:antes?anterior:mutante||atual})
        await page.evaluate(montar,{voz,fotos,antes,off})
        await page.evaluate(()=>document.fonts.ready)
        if(!antes)await page.evaluate(()=>chegou())
        await page.waitForTimeout(80)
        assert.deepEqual(falhas,[])
        return page.locator('#app').innerHTML()
      }
      const foto=async estado=>{
        const nome='ouve-'+width+'x'+height+'-'+estado+'.png'
        await page.screenshot({path:dir+nome,animations:'disabled'})
        imagens.push([width,height,estado,nome])
      }
      const velho=await abrir(true)
      await foto('antes')
      assert.equal(await abrir(false,true),velho,'off idêntico ao HTML da base')
      const botao=page.locator('.fa-ouve-tocar'), estado=async s=>{await page.waitForSelector('.fa-ouve[data-estado="'+s+'"]',{timeout:2000})}
      const ativos=()=>page.evaluate(()=>sons.size)
      await abrir()
      await estado('convite')
      const box=await botao.boundingBox()
      assert.ok(box.height>=44&&box.width>=44&&box.y>=0&&box.y+box.height<=height)
      assert.equal(await page.evaluate(()=>plays),0)
      await foto('convite')
      if(width===390)await botao.tap()
      else await botao.press('Enter')
      await estado('tocando')
      await page.evaluate(()=>tempo(2.1))
      await page.waitForTimeout(100)
      assert.equal(await page.locator('.fa-ouve img').getAttribute('src'),fotos[0].url)
      await page.evaluate(()=>tempo(5.6))
      await page.waitForTimeout(100)
      assert.equal(await page.locator('.fa-ouve img').getAttribute('src'),fotos[1].url)
      assert.equal((await page.locator('[data-agora]').innerText()).trim(),voz.palavras[11].word)
      await foto('tocando')
      await page.evaluate(()=>fim())
      await estado('fim')
      await foto('terminou')
      assert.deepEqual(await page.evaluate(()=>eventos.map(e=>e[0])),['story_preview_shown','story_preview_played','story_preview_finished'])
      for(const [,d] of await page.evaluate(()=>eventos)){
        assert.deepEqual(Object.keys(d).sort(),['duration','has_photo','seconds'])
        assert.equal(d.has_photo,true);assert.equal(d.duration,voz.duracao);assert.ok(d.seconds>=0)
      }
      await botao.click()
      await estado('tocando')
      await page.evaluate(()=>{window.oculta=true;document.dispatchEvent(new Event('visibilitychange'))})
      await estado('pausa')
      await page.evaluate(()=>{window.oculta=false;document.dispatchEvent(new Event('visibilitychange'))})
      assert.equal(await ativos(),0)
      await botao.press('Space')
      await page.evaluate(()=>pronto())
      await page.getByText('Watch it',{exact:true}).waitFor({timeout:2000})
      assert.equal(await ativos(),1)
      assert.equal(await page.locator('video').count(),0)
      await page.getByText('Watch it',{exact:true}).click()
      await page.waitForSelector('video',{state:'attached',timeout:2000})
      assert.equal(await ativos(),0)
      assert.deepEqual(await page.evaluate(()=>erros),[])
      await abrir()
      assert.equal(await ativos(),0)
      await botao.dblclick()
      assert.ok(await ativos()<=1)
      await page.emulateMedia({reducedMotion:'reduce'})
      if(!await ativos())await botao.click()
      assert.equal(await page.locator('.fa-ouve img').evaluate(e=>getComputedStyle(e).animationName),'none')
      await page.evaluate(()=>imagens([]))
      await page.evaluate(()=>tempo(2))
      await page.waitForTimeout(100)
      assert.equal(await page.locator('.fa-ouve img').count(),0)
      assert.ok(await page.locator('.fa-ouve-texto').innerText())
      await page.evaluate(()=>{const v=document.createElement('video');document.body.append(v);v.dispatchEvent(new Event('play'))})
      assert.equal(await ativos(),0)
      await botao.click()
      await page.evaluate(()=>mudar('outro'))
      await page.waitForTimeout(120)
      assert.equal(await ativos(),0)
      assert.equal(await page.locator('audio').count(),0)
      assert.deepEqual(await page.evaluate(()=>erros),[])
      if(height===664){
        const liberar = async motivo => {
          await botao.click()
          await estado('tocando')
          await page.evaluate(m => {
            const a=document.querySelector('audio')
            if(m==='aba'){window.oculta=true;document.dispatchEvent(new Event('visibilitychange'))}
            else if(m==='pausa')a.pause()
            else if(m==='fim')fim()
            else a.dispatchEvent(new Event(m))
            pronto()
          },motivo)
          await page.waitForTimeout(100)
          assert.equal(await page.locator('#app video').count(),1,motivo)
          assert.equal(await page.locator('audio').count(),0,motivo)
        }
        for(const motivo of ['pausa','aba','fim','error','waiting']){
          await abrir()
          await liberar(motivo)
        }
        await abrir()
        await botao.click()
        await estado('tocando')
        await page.evaluate(()=>pronto())
        await page.waitForTimeout(100)
        assert.equal(await page.getByText('Your film is ready',{exact:true}).count(),1)
        await page.evaluate(()=>fim())
        await page.getByText('Watch it',{exact:true}).waitFor({timeout:2000})
        for(const [de,para,prova] of [
          ["!e.currentTarget.ended) {\n                mudar('pausa');\n                aoOuvir(null);", "!e.currentTarget.ended) { mudar('pausa');",()=>liberar('pausa')],
          ["onWaiting: () => aoOuvir(null)", "onWaiting: () => {}",()=>liberar('waiting')],
          ["registrar('story_preview_shown')","void 0",async()=>assert.equal(await page.evaluate(()=>eventos.length),1)],
          ["a.play().catch","new Promise(resolve => setTimeout(resolve, 0)).then(() => a.play()).catch",async()=>{await botao.click(); await page.waitForTimeout(80); assert.deepEqual(await page.evaluate(()=>erros),[])}],
          ['voz.geracao === geracao','true',async()=>{await page.evaluate(()=>mudar('outra'));await page.waitForTimeout(100);assert.equal(await page.locator('audio').count(),0)}]
        ]) {
          assert.ok(atual.includes(de),de)
          await abrir(false,false,atual.replace(de,para))
          await assert.rejects(prova,{name:'AssertionError'},de)
        }
      }
      assert.deepEqual(falhas,[])
      console.log(width,height,'OK')
      await ctx.close()
    }
  }finally{await browser.close()}
  const html='<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Ouvir a história · 29/12</title><style>body{margin:4vw;background:#08080a;color:white;font:16px system-ui}h2{color:#f2b98a}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(280px,100%),1fr));gap:16px}figure{margin:0}img{width:100%;margin:12px 0;border:1px solid #393332}figcaption{text-transform:capitalize}</style><h1>Ouvir a história</h1><p>Simulador local · A última viagem de trem até o farol · 29/12/2026</p>'+
    [664,844,1080].map(h=>'<h2>'+ (h===1080?1920:390)+' × '+h+'</h2><section>'+imagens.filter(a=>a[1]===h).map(([, ,s,n])=>'<figure><figcaption>'+s+'</figcaption><img alt="'+s+'" src="'+dados(dir+n,'image/png')+'"></figure>').join('')+'</section>').join('')+'</html>'
  fs.writeFileSync(dir+'ouve-2912.html',html)
}
