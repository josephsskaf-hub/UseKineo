// Gera HTML local a partir dos componentes da página. Sem rede, callbacks ou credenciais.
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {compile,loader}=require('./load.cjs')
const {chromium}=require(process.env.PLAYWRIGHT_PATH || 'playwright')
const read=f=>fs.readFileSync(f,'utf8')
const out=path.resolve('scratchpad/perrengue-0101')
fs.mkdirSync(out,{recursive:true})
const asset=(f,mime)=>'data:'+mime+';base64,'+fs.readFileSync(fs.existsSync('public/'+f)?'public/'+f:'C:/kineo/public/'+f).toString('base64')
const css='@font-face{font-family:Manrope;font-weight:200 800;src:url('+asset('fonts/manrope-v23/latin.woff2','font/woff2')+')}body{margin:0}'+read('app/perrengue/perrengue.css')+read('app/perrengue/offer.css')
const html=body=>'<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+css+'</style><body>'+body+'</body></html>'
const posters=s=>s.replace(/\/posters\/galeria\/([\w-]+\.webp)/g,(_,file)=>asset('posters/galeria/'+file,'image/webp'))
const load=loader(undefined,{'@/lib/perrengue/access':{access:async()=>null}})
const script=['react/umd/react.production.min.js','react-dom/umd/react-dom.production.min.js'].map(f=>read('node_modules/'+f)).join('\n;')
const src={'./Scenes':'app/perrengue/Scenes.tsx','./api':'app/perrengue/api.ts','@/components/KineoBolt':'components/KineoBolt.tsx','./Offer':'app/perrengue/Offer.tsx'}
const modules=Object.entries(src).map(([key,file])=>'mods['+JSON.stringify(key)+']=(function(exports){'+compile(file)+';return exports})({});').join('\n')
const offer=load('lib/perrengue/offer.ts')
const story='Pulei sete ondas com a chave do carro no bolso. Na oitava, o carro piscou sozinho lá no estacionamento.'
const states=['antes','chegada','escrevendo','enviado','pix-aberto','pago','filmando','falha','chegada-sem-pix','enviado-sem-pix']
;(async()=>{
  const old=await load('app/perrengue/page.tsx').default({})
  const before=require('react-dom/server').renderToStaticMarkup(old)
  const b=await chromium.launch({executablePath:process.env.EDGE_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true})
  try {
    const p=await b.newPage({viewport:{width:390,height:844}})
    p.setDefaultTimeout(5000)
    await p.route('**/*',r=>r.request().url().startsWith('file:')?r.continue():r.abort())
    p.on('pageerror',err=>console.error(err.message))
    const htmlFile=path.join(out,'local.html')
    fs.writeFileSync(htmlFile,html('<div id="app"></div><script>'+script+
      ';const mods={react:React,"@/lib/perrengue/offer":'+JSON.stringify(offer)+'};function require(k){return mods[k]||{}};'+modules+
      ';mods["@/lib/perrengue/offer"].DODO_PRODUCT_BR=localStorage.getItem("noProduct")?"":"pdt_preview";mods["@/lib/perrengue/offer"].validate='+offer.validate.toString()+';mods["./api"].call=async(a)=>{if(a==="start")return {owner:localStorage.getItem("owner")||"demo"};if(a==="status")return {text:'+JSON.stringify(story)+',url:"#pix",films:window.demo};if(a==="send"){if(window.rejectStory)throw Error("Texto recusado");return {sent:true}};return {}}; ReactDOM.createRoot(document.getElementById("app")).render(React.createElement(mods["./Offer"].default,{utms:""}));</script>'))
    const open=()=>p.goto(pathToFileURL(htmlFile).href,{waitUntil:'load',timeout:8000})
    await open()
    await p.evaluate(()=>localStorage.clear())
    await p.reload()
    const shots={}
    for(const [i,s] of states.entries()){
      if(i===1) await p.waitForSelector('.br-pix button:enabled',{timeout:4000})
      if(i===2){
        await p.fill('textarea',story);await p.fill('.br-box input','@na_virada');await p.check('input[type=checkbox]')
        await p.reload();await p.waitForFunction(()=>document.querySelector('textarea')?.value.length>20)
        assert.equal(await p.inputValue('textarea'),story)
      }
      if(i===3){
        await p.evaluate(()=>{window.rejectStory=true})
        await p.click('button[type=submit]');await p.waitForSelector('[role=alert]')
        assert.equal(await p.inputValue('textarea'),story)
        await p.evaluate(()=>localStorage.setItem('owner','another'))
        await p.reload();await p.waitForSelector('textarea:enabled')
        assert.equal(await p.inputValue('textarea'),'')
        await p.evaluate(()=>localStorage.removeItem('owner'))
        await p.reload();await p.waitForSelector('textarea:enabled')
        assert.equal(await p.inputValue('textarea'),story)
        await p.click('button[type=submit]');await p.waitForSelector('blockquote')
      }
      if(i>=8){
        await p.evaluate(sent=>{
          localStorage.setItem("noProduct","1")
          if(sent) localStorage.setItem("prg:0101:story:demo",JSON.stringify(sent))
          else localStorage.removeItem("prg:0101:story:demo")
        },i===8?null:{sent:true,text:story,name:'@na_virada'})
        await p.reload();await p.waitForSelector(i===8?'textarea:enabled':'blockquote')
        assert.equal(await p.locator('.br-pix').count(),0)
      }
      if(i>=4 && i<=7){
        await p.evaluate(()=>{localStorage.setItem('prg:0101:story:demo',JSON.stringify({text:'',order:'local'}))})
        if(i===4)await p.addInitScript(()=>{window.demo=JSON.parse(localStorage.getItem('films')||'[]')})
        await p.evaluate(data=>localStorage.setItem('films',JSON.stringify(data)),i===4?[]:[{state:i===5?'paid':i===6?'filming':'failed',generation:'test'}])
        await p.reload();await p.waitForSelector('blockquote',{timeout:4000})
        assert.equal(await p.textContent('blockquote'),story)
      }
      const markup=i===0?before:await p.locator('main').evaluate(node=>{
        const root=node.cloneNode(true)
        if(root.querySelector('textarea')){
          root.querySelector('textarea').textContent=node.querySelector('textarea').value
          if(node.querySelector('[type=checkbox]').checked)root.querySelector('[type=checkbox]').setAttribute('checked','')
        }
        return root.outerHTML
      })
      const file=path.join(out,s+'.html')
      fs.writeFileSync(file,html(posters(markup)))
      const shot=await b.newPage()
      await shot.goto(pathToFileURL(file).href)
      await shot.evaluate(()=>document.fonts.ready)
      for(const [w,h] of [[390,844],[1440,860]]){
        await shot.setViewportSize({width:w,height:h})
        const dim=await shot.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.scrollHeight])
        assert.equal(dim[0],w)
        const fileName=s+'-'+w+'.png'
        const png=await shot.screenshot({path:path.join(out,fileName),fullPage:true})
        shots[s+w]='data:image/png;base64,'+png.toString('base64')
        console.log(s,dim)
      }
      await shot.close()
    }
    const cards=states.map((s,i)=>'<section><h2>'+['Antes','Chegada','Escrevendo','Enviado','Pix aberto · retorno sem confirmação','Pago','Filmando','Falha e nova tentativa','Chegada sem produto','Enviado sem produto'][i]+'</h2><div>'+[390,1440].map(w=>'<a href="'+shots[s+w]+'" download="'+s+'-'+w+'.png"><img alt="'+s+' '+w+' px" src="'+shots[s+w]+'"></a>').join('')+'</div></section>').join('')
    fs.writeFileSync(path.join(out,'index.html'),'<!doctype html><html lang="pt-BR"><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Kineo · Réveillon</title><style>body{background:#14171d;color:#ffdab0;font:16px Arial;margin:4vw}section{border-top:1px solid #fff3;margin-top:2em}div{display:grid;grid-template-columns:23% 1fr;gap:2%}img{width:100%;border-radius:12px}@media(max-width:700px){div{display:block}}</style><h1>Réveillon · prévia interna</h1><p>390 e 1440 px · Toque na foto para baixar. O Pix só aparece com produto configurado. Pagamento e filmagem simulados. Limites e prazo provisórios.</p>'+cards+'</html>')
    fs.unlinkSync(htmlFile)
  } finally { await b.close() }
})().catch(e=>{console.error(e);process.exitCode=1})
