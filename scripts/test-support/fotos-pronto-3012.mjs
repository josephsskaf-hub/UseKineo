// node scripts/test-janela-pronto-2512.mjs --fotos · Edge local, sem rede.
import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import assert from 'node:assert/strict'

const le = path => fs.readFileSync(path, 'utf8')
const base = path => execFileSync('git', ['show','1eb43594f:'+path], {encoding:'utf8'})
const css = ['components/fluxoA/fluxoA.css','components/library/filmDirections.css','components/library/cinema14.css',
  'components/video/film-ready-notice-1112.css','components/fluxoA/filmeReal.css']
const dados = (p,mime) => 'data:'+mime+';base64,'+fs.readFileSync(p).toString('base64')
const foto = dados('public/posters/home-clean-sep24/train-scene.webp','image/webp')
const fonte = dados('public/fonts/manrope-v23/latin.woff2','font/woff2')
const dir = 'scripts/.obra-local/acertos-3012'
export async function fotosDoPronto({tela,janela,id,EPS,React,renderToStaticMarkup}) {
  const {chromium} = createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE || 'playwright-core')
  fs.mkdirSync(dir,{recursive:true})
  const browser = await chromium.launch({channel:'msedge',headless:true,args:['--disable-background-networking','--disable-gpu']})
  const html = ['<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Filme pronto · 30/12</title><style>body{margin:4vw auto;width:92%;background:#101216;color:white;font:16px system-ui}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(380px,100%),1fr));gap:28px}figure{margin:0}img{display:block;max-width:100%;margin-top:12px}h2{margin-top:48px;color:#ffc18a}</style><h1>Próximos episódios</h1><p>Edge local · 30/12/2026 · História fictícia · Antes em 1eb43594f</p>']
  try {
    const page = await browser.newPage({reducedMotion:'reduce',deviceScaleFactor:1})
    await page.route('**/*',r=>r.abort())
    for (const width of [390,1920]) for (const aviso of [true,false]) {
      await page.setViewportSize({width,height:width===390?844:1080})
      const lugar = aviso?'aviso':'página'
      html.push('<h2>'+lugar+' · '+width+' px</h2><section>')
      for(const antes of [true,false]) {
        const ler = antes ? base : le
        const path = 'components/library/FilmDirections.tsx'
        const Peca = tela(path,()=>ler(path)).default
        const layout = async (poster,mutante='')=>{
          const episodios = EPS.slice(0,3).map((e,i)=>({...e,title:['The last passenger','A whistle in the fog','The dog finds the missing ticket'][i]}))
          const el = React.createElement(Peca,{videoId:id,title:'The Old Dog at the Station',surface:'delivery',episodios,
            onPick:aviso?()=>{}:undefined,poster,continuacao:{aguardando:false,rascunho:episodios[0].title,abrir(){},falhou:false}})
          const corpo = aviso ? janela({title:'The Old Dog at the Station',next:el,poster}) : renderToStaticMarkup(el)
          await page.setContent('<!doctype html><style>*{box-sizing:border-box}body{margin:0;background:#050607}main{padding:20px;--luz:#ffc18a} @font-face{font-family:Manrope;font-weight:200 800;src:url('+fonte+')}'+css.map(ler).join('\n')+mutante+'</style><main data-fluxo-a-filme="ready" class="fluxo-filme edition-palette site-film-edition done-workspace">'+corpo+'</main>')
          await page.evaluate(async()=>{
            document.querySelector('dialog')?.showModal()
            await document.fonts.ready
            await Promise.all([...document.images].map(i=>i.decode()))
            document.querySelector('.kd-options').scrollIntoView({block:'center'})
          })
          return page.locator('.kd-options').evaluate(o=>({
            largura:innerWidth, excesso:Math.max(o.scrollWidth-o.clientWidth,o.clientWidth-o.parentElement.clientWidth),
            cards:[...o.children].map(e=>{
              const img=e.querySelector('img'), texto=e.querySelector('strong'), r=e.getBoundingClientRect()
              return {x:r.x,y:r.y,h:r.height,w:r.width,semFoto:!e.querySelector('img,svg,.kd-frame'),
                legivel:parseFloat(getComputedStyle(texto).fontSize)>=16 && texto.scrollWidth<=texto.clientWidth+1,
                inteira:!!img && img.naturalWidth>0 && getComputedStyle(img).objectFit==='contain' &&
                  getComputedStyle(img).position==='static' && img.width>=44 && img.height>=64 &&
                  img.getBoundingClientRect().bottom<=r.bottom+1}
            })
          }))
        }
        const conferir = (m,comFoto)=>{
          assert.equal(m.largura,width)
          assert.equal(m.cards.length,3)
          assert.ok(m.excesso<=1, 'rolagem horizontal')
          for(const [i,c] of m.cards.entries()){
            assert.ok(c.h>=44 && c.w>=44 && c.legivel,'área de toque ou leitura')
            assert.ok(comFoto?c.inteira:c.semFoto,'foto ou quadrado')
            if(aviso||width===390){
              assert.ok(c.h<135,'lista compacta')
              if(i)assert.ok(c.y>=m.cards[i-1].y+m.cards[i-1].h,'cartões na mesma linha')
            }
          }
        }
        const m = await layout(foto)
        console.log(lugar,width,antes?'antes':'depois',m.excesso,m.cards.map(c=>c.h))
        if(!antes)conferir(m,true)
        else if(width===390)assert.throws(()=>conferir(m,true))
        const nome = [lugar,width,antes?'antes':'depois'].join('-')+'.png'
        const area = page.locator('.k-direction')
        const img=await area.screenshot({path:dir+'/'+nome,animations:'disabled'})
        html.push('<figure><figcaption>'+(antes?'Antes':'Depois')+'</figcaption><img alt="'+nome+'" src="data:image/png;base64,'+img.toString('base64')+'"></figure>')
        const vazio = await layout(null)
        if(!antes){
          conferir(vazio,false)
          for(const cssRuim of ['.kd-options img{object-fit:cover!important}', '.kd-options a{min-height:12px!important;height:12px!important}', '.kd-options{display:flex!important;width:200%!important;gap:500px!important}']){
            const ruim=await layout(foto,cssRuim)
            assert.throws(()=>conferir(ruim,true),cssRuim)
          }
        } else assert.throws(()=>conferir(vazio,false))
      }
      html.push('</section>')
    }
    fs.writeFileSync(dir+'/antes-depois.html',html.join('\n')+'</html>')
  } finally { await browser.close() }
}
