import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'

const start = performance.now()
const edge = [process.env.EDGE_PATH, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find(p => p && existsSync(p))
if (!edge) { console.log('SKIP cards: no Chromium browser on this machine'); process.exit(0) }
const fotos = process.argv.includes('--fotos')
const widths = [320,390,768,1024,1280,1440,1920]
const telas = ['pronto','r5','larga','aviso','sala','convite']
const titulos = {
  curto:'The missing ticket',
  longo:'O último trem da noite leva Bento de volta à estação onde o dono deixou a mala com as cartas da família de Lisboa',
  de:'Das Geheimnis des verschwundenen Bahnhofsvorstehers',
  ar:'يعود الكلب إلى المحطة القديمة بحثًا عن تذكرة القطار الأخيرة'
}
assert.equal(titulos.longo.match(/\p{L}/gu).length,90)
const root = 'scripts/.obra-local'
if(fotos) mkdirSync(root,{recursive:true})
const photo = 'data:image/webp;base64,' + readFileSync('public/posters/home-clean-sep24/train-scene.webp').toString('base64')
const font = 'data:font/woff2;base64,' + readFileSync('public/fonts/manrope-v23/latin.woff2').toString('base64')
const base = '*{box-sizing:border-box}body{margin:0;background:#050607;--luz:#ffc18a} @font-face{font-family:Manrope;font-weight:200 800;src:url('+font+')}'
const files = ['fluxoA/fluxoA','library/filmDirections','library/cinema14','video/film-ready-notice-1112','fluxoA/filmeReal','library/libraryCinema0912','library/libraryA']
function styles(before=false) {
  return files.map(f => {
    const file = 'components/'+f+'.css'
    return before ? execFileSync('git',['show','HEAD:'+file],{encoding:'utf8'}) : readFileSync(file,'utf8')
  })
}
const css = styles(), rows = [], shots = []
const dir = mkdtempSync(join(process.cwd(),'scripts','kineo-cartoes-'))
const child = spawn(edge,['--headless=new',...(process.argv.includes('--isolado')||process.platform==='linux'?['--no-sandbox']:[]),'--disable-gpu','--disable-background-networking','--disable-sync','--no-first-run',
  '--disable-extensions','--user-data-dir='+dir,'--remote-debugging-port=0','about:blank'],{windowsHide:true,stdio:'ignore'})
let socket
const ready = [0,1,2,3,4], library = [2,1,5,6]
function render(tela,ratio,tipo) {
  const [formato,frame] = {'9:16':['empe','portrait'],'1:1':['quadrado','square'],'16:9':['deitado','landscape']}[ratio]
  const lib = tela==='sala'||tela==='convite'
  const titles = tipo ? Array(3).fill(window.titles[tipo]) : ['The dog finds the missing ticket','A whistle in the fog at midnight','The last passenger on platform two']
  const tag = i => i===0 && !lib ? 'button' : 'a'
  const cards = '<section class="k-direction kc-story"><div class="kd-heading"><h3>What happens next?</h3></div><div class="kd-options">'+
    titles.map((t,i)=>'<'+tag(i)+' data-episodio-pronto="'+(i+2)+'"><img alt=""><span><strong dir="auto">'+t+'</strong><small>Episode '+(i+2)+'</small></span></'+tag(i)+'>').join('')+
    '</div><a class="kc-custom">Write my own</a></section>'
  const hero = '<div class="kc-hero"><div class="kc-media"><div data-kineo-frame-ratio="'+frame+'" style="height:100%;background:center/cover url('+window.photo+')"></div></div><div class="kc-overlay"><h1 class="kc-name">The Old Dog</h1></div></div>'
  const content = {
    r5:'<main data-um-quadro data-fluxo-a-filme="ready" class="fluxo-filme edition-palette site-film-edition done-workspace"><div class="done-result"><div class="kc-delivery">'+hero+cards+'</div></div></main>',
    larga:cards,
    aviso:'<dialog class="film-ready-notice" open '+(frame==='landscape'?'data-wide':'')+'><div class="film-ready-notice-preview"></div><div class="film-ready-notice-content"><div class="film-ready-next">'+cards+'</div></div></dialog>',
    sala:'<div class="klib0912 la edition-palette"><div class="la-sala"><div class="la-sessao" data-formato="'+formato+'">'+hero+'<div class="la-depois">'+cards+'</div></div></div></div>',
    convite:'<div class="klib0912 la edition-palette"><div class="la-convite">'+cards+'</div></div>'
  }
  content.pronto=content.r5.replace('<div class="done-result">','<section class="gv-card done-result"><div class="done-result-heading" data-cinema-delivery>').replace('</main>','</section></main>')
  document.documentElement.dir = tipo==='ar'?'rtl':'ltr'
  document.body.innerHTML=content[tela]
  for (const img of document.images) img.src=window.photo
}
function measure(tela,ratio,tipo) {
  window.render(tela,ratio,tipo)
  const opts=document.querySelector('.kd-options')
  const box=opts.getBoundingClientRect()
  return [...opts.children].map(card=>{
    const img=card.querySelector('img'), title=card.querySelector('strong')
    const r=card.getBoundingClientRect(), t=title.getBoundingClientRect(), i=img.getBoundingClientRect()
    const inside=x=>x.left>=r.left-.5 && x.right<=r.right+.5 && x.top>=r.top-.5 && x.bottom<=r.bottom+.5
    const cs=getComputedStyle(img)
    return {tela,ratio,tipo,ep:card.dataset.episodioPronto,bloco:Math.round(box.width),colunas:getComputedStyle(opts).gridTemplateColumns.split(' ').length,
      titulo:Math.round(t.width),altura:Math.round(r.height),linhas:Math.round(t.height/parseFloat(getComputedStyle(title).lineHeight)),
      corte:!inside(t)||title.scrollHeight>title.clientHeight+1||title.scrollWidth>title.clientWidth+1||t.width<1,
      rolagem:[opts,card,opts.parentElement,opts.closest('.la-sala,dialog')||document.documentElement].some(el=>el.scrollWidth>el.clientWidth+1)||r.left<-.5||r.right>innerWidth+.5,
      inteira:i.width===72&&i.height===72&&cs.maskImage==='none'&&cs.objectFit==='contain'&&inside(i)&&cs.visibility==='visible'&&cs.opacity!=='0'}
  })
}
// Navegador sem :has() e sem @container: a regra some inteira e a lista tolerante fica vazia.
function antigo() {
  const limpar=dono=>{for(let i=dono.cssRules.length; i--;) {
    const r=dono.cssRules[i]
    if(r.selectorText) r.selectorText=r.selectorText.replaceAll(':where(:not(:has([data-episodio-pronto])))','.nunca')
    if(r instanceof CSSContainerRule || /:has\(/.test(r.selectorText)) {dono.deleteRule(i);continue}
    for(const p of [...r.style??[]]) if(/\dcq/.test(r.style.getPropertyValue(p))) r.style.removeProperty(p)
    if(r.cssRules) limpar(r)
  }}
  limpar(document.querySelectorAll('style')[1].sheet)
}
// Sem foto, o número do episódio fica embaixo do título, na mesma borda.
function semFoto(tela,tipo) {
  window.render(tela,'9:16',tipo)
  for(const img of document.querySelectorAll('.kd-options img')) img.remove()
  const lado=document.documentElement.dir==='rtl'?'right':'left'
  return [...document.querySelector('.kd-options').children].every(card=>{
    const [c,t,s]=[card,...card.querySelectorAll('strong,small')].map(el=>el.getBoundingClientRect())
    return Math.abs(t[lado]-s[lado])<1 && Math.abs(t[lado]-c[lado])<20 && t.width>c.width*.8 && s.top>=t.bottom && s.bottom<c.bottom
  })
}
function ok(r) {
  return !r.rolagem && !r.corte && r.inteira && r.linhas<=3 && r.linhas>0 && r.colunas===(r.bloco>=1240?3:1)
}
try {
  const dev=join(dir,'DevToolsActivePort')
  for(let i=0; i<120&&!existsSync(dev); i++) await wait(100)
  const port=parseInt(readFileSync(dev,'utf8'))
  const tabs=await fetch('http://127.0.0.1:'+port+'/json/list').then(r=>r.json())
  socket=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl)
  await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject})
  let id=0
  const pending=new Map()
  socket.onclose=()=>{for(const resolve of pending.values()) resolve({error:{message:'Edge closed'}})}
  socket.onmessage=e=>{const m=JSON.parse(e.data); pending.get(m.id)?.(m); pending.delete(m.id)}
  async function cdp(method,params={}) {
    const res=await new Promise(resolve=>{pending.set(++id,resolve);socket.send(JSON.stringify({id,method,params}))})
    if(res.error) throw Error(res.error.message)
    return res.result
  }
  async function run(expression) {
    const res=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true})
    if(res.exceptionDetails) throw Error(res.exceptionDetails.exception.description)
    return res.result.value
  }
  console.log((await cdp('Browser.getVersion')).product)
  await cdp('Network.enable')
  await cdp('Network.setBlockedURLs',{urls:['http://*','https://*']})
  await cdp('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]})
  await run('document.open();document.write(\'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style></style><style></style><body></body>\');document.close()')
  await run('document.querySelector("style").textContent='+JSON.stringify(base)+'; window.photo='+JSON.stringify(photo)+'; window.titles='+JSON.stringify(titulos)+'; window.render='+render+'; window.measure='+measure+'; window.antigo='+antigo+'; window.semFoto='+semFoto+'; window.im=new Image(); im.src=photo; Promise.all([im.decode(),document.fonts.load("600 16px Manrope")]).then(()=>true)')
  const size=width=>cdp('Emulation.setDeviceMetricsOverride',{width,height:({320:640,390:844,768:1024,1024:768,1280:800,1440:900,1920:1080})[width],deviceScaleFactor:1,mobile:width<500})
  const style=(parts,ids)=>run('document.querySelectorAll("style")[1].textContent='+JSON.stringify(ids.map(i=>parts[i]).join('\n'))+';true')
  for(const grupo of [ready,library]) for(const ordem of ['real','inversa']) {
    await style(css,ordem==='real'?grupo:[...grupo.filter(i=>i!==1),1])
    const subset=grupo===ready?telas.slice(0,4):telas.slice(4)
    for(const width of widths) {
      await size(width)
      const results=await run(JSON.stringify(subset)+'.flatMap(t=>["9:16","1:1","16:9"].flatMap(r=>Object.keys(titles).flatMap(k=>measure(t,r,k))))')
      rows.push(...results.map(r=>({width,ordem,...r})))
    }
  }
  assert.equal(rows.length,widths.length*2*telas.length*3*4*3)
  for(const width of widths) {
    const rr=rows.filter(r=>r.width===width)
    const range=k=>[Math.min(...rr.map(r=>r[k])),Math.max(...rr.map(r=>r[k]))].join('–')
    console.log(width,range('titulo'),range('altura'),range('linhas'),rr.filter(r=>!ok(r)).length)
  }
  console.log('Medição em segundos',((performance.now()-start)/1000).toFixed(2))
  if(fotos) writeFileSync(join(root,'medidas-r5.json'),JSON.stringify(rows,null,2))
  const bad=rows.filter(r=>!ok(r))
  console.log([...new Set(bad.map(r=>[r.width,r.tela,r.tipo,r.bloco,r.linhas,r.rolagem,r.corte,r.inteira].join(' ')))].slice(0,30))
  await size(1920)
  await style([...css,'*{container-type:normal!important}'],[...ready,css.length])
  const lista=await run('measure("larga","16:9","longo")')
  assert.ok(lista.every(r=>r.colunas===1 && r.inteira && !r.corte && !r.rolagem))
  await size(1280)
  await style(css.map(s=>s.replace('@container (min-width:1240px)','@container (min-width:200px)')),ready)
  assert.ok(!(await run('measure("pronto","16:9","longo")')).every(ok))
  await style(css.map(s=>s.replace('width:72px; height:72px','width:104px; height:132px')),ready)
  assert.ok(!(await run('measure("pronto","16:9","curto")')).every(ok))
  const naLista=async parts=>{
    for(const grupo of [ready,library]) for(const ids of [grupo,[...grupo.filter(i=>i!==1),1]]) for(const width of [320,390,1280]) {
      await size(width)
      await style(parts,ids)
      const m=await run('antigo();'+JSON.stringify(grupo===ready?telas.slice(0,4):telas.slice(4))+'.flatMap(t=>["curto","longo"].flatMap(k=>measure(t,"9:16",k)))')
      if(!m.every(r=>r.colunas===1 && r.inteira && !r.corte && !r.rolagem && r.linhas<=8)) return false
    }
    return true
  }
  assert.ok(await naLista(css))
  assert.ok(!await naLista(css.map(s=>s.replace('.k-direction.kc-story .kd-options {','.k-direction.kc-story .kd-options:has([data-episodio-pronto]) {'))))
  const alinhados=async parts=>{
    await size(320)
    await style(parts,ready)
    return run('["pronto","aviso"].every(t=>["longo","ar"].every(k=>semFoto(t,k)))')
  }
  assert.ok(await alinhados(css))
  for(const [de,para] of [['auto minmax(0,1fr)','72px minmax(0,1fr)'],['>:is(img,svg)+span','>span']])
    assert.ok(!await alinhados(css.map(s=>s.replaceAll(de,para))),de)
  if(fotos) {
    const old=styles(true)
    for(const width of [390,1280,1920]) for(const tela of ['pronto','sala']) {
      await size(width)
      const ratio=width===1920?'9:16':'16:9'
      for(const [label,parts] of [['Antes',old],['Depois',css]]) {
        await style(parts,tela==='sala'?library:ready)
        await run('render("'+tela+'","'+ratio+'"); Promise.all([...document.images].map(i=>i.decode())).then(()=>document.fonts.ready).then(()=>{document.querySelector(".kd-options").scrollIntoView({block:"center"});return true})')
        const {data}=await cdp('Page.captureScreenshot',{format:'jpeg',quality:90})
        shots.push('<figure><figcaption>'+label+'</figcaption><img alt="'+label+' '+width+'" src="data:image/jpeg;base64,'+data+'"></figure>')
      }
      shots.splice(-2,2,'<section><h2>'+(tela==='sala'?'Library · filme aberto':'Filme pronto')+' · '+width+' px · '+ratio+'</h2>'+shots.slice(-2).join('')+'</section>')
    }
    writeFileSync(join(root,'antes-depois-r5.html'),'<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Cartões de episódios · R5</title><style>body{font:16px system-ui;background:#101317;color:#eee;margin:3vw}section{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-bottom:50px}h2{grid-column:1/-1}figure{margin:0;text-align:center}figcaption{color:#ffd198;margin-bottom:10px}img{max-width:100%} @media(max-width:650px){section{grid-template-columns:1fr}}</style><h1>Cartões de episódios</h1><p>Edge local · CSS da base e da obra com a mesma cena de teste. A página está posicionada nos cartões.</p>'+shots.join('')+'</html>')
  }
  assert.equal(bad.length,0,JSON.stringify(bad[0]))
} finally {
  if(socket?.readyState===1) socket.send(JSON.stringify({id:999999,method:'Browser.close'}))
  for(let i=0; i<40&&child.exitCode===null; i++) await wait(100)
  socket?.close()
  if(child.exitCode===null) child.kill()
  for(let i=0; ; i++) try { rmSync(dir,{recursive:true,force:true}); break } catch(e) { if(i===40) throw e; await wait(250) }
}
