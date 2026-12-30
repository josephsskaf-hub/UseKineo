import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync, readFileSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { aba, servidor, VIRA, DIA, HORA } from './janeiro-50-3012.mjs'

const root = resolve('docs/semana-3/preco-igual-3012')
const old = f => execFileSync('git', ['show','f022e82d3:'+f], { encoding:'utf8' })
const staticNode = n => {
  if (Array.isArray(n)) return n.map(staticNode)
  if (!n || typeof n !== 'object') return n
  const { children, ...props } = n.props
  return React.createElement(n.type, props, staticNode(children))
}

export async function fotos({ h, naHora, conta }) {
  const dir = mkdtempSync(join(tmpdir(),'kineo-preco-'))
  mkdirSync(root,{recursive:true})
  const pages = {}
  const now = VIRA - 2*DIA + 12*HORA
  for (const version of ['antes','depois']) {
    const fontes = version === 'antes' ? Object.fromEntries(['components/FilmReadyFullVersionUpsell.tsx','lib/growth/ofertaMesmoFilme0712.ts','lib/growth/checkoutGatePlan0312.ts','lib/growth/checkoutRead1012.ts'].map(f=>[f,old(f)])) : {}
    await naHora(now, async () => {
      const srv = servidor({pessoa:conta(HORA)(now),fontes})
      const tab = await aba(srv,{fontes,caminho:'/studio/create',prepara:a=>{a.m('components/growth/ContinuacaoDoFilme').useContinuacao=()=>({state:'none',scenes:[],porta:false})}})
      await tab.monta(React.createElement(tab.m('components/FilmReadyFullVersionUpsell').default, {videoId:'11111111-2222-4333-8444-555555555555',actor:srv.user.id,umaOferta:true,freeFilmSeconds:15}))
      const html = renderToStaticMarkup(staticNode(tab.achar(p=>p['data-kineo']==='film15-full-version-upsell')[0]))
      await tab.fecha()
      pages['filme-'+version] = `<!doctype html><meta charset="utf-8"><style>
        *{box-sizing:border-box}body{margin:0;min-height:100vh;padding:16px;display:grid;place-items:center;background:#090b10;font:16px/1.5 system-ui;--text:#f7f8fa;--muted2:#c2c9d5;--accent:#82b6ff;--accent-soft:#121e31;--on-accent:#081528}
        body>div{width:min(100%,464px);padding:16px 20px;border-radius:16px}a{display:flex;justify-content:center;text-align:center;font-size:14px;font-weight:900;padding:12px 16px;border-radius:12px}
      </style>${html}`
      const u=h.ORIGIN+'/api/stripe/checkout?tier=basic&billing=monthly&intro=1'
      const env=h.makeEnv({checkoutPostMode:'release'}), b=h.newBrowser()
      const req=Object.assign(h.fakeReq(u),{method:'GET'})
      const res=version==='antes' ? srv.carrega('lib/growth/checkoutRead1012').checkoutReadResponse(req)
        : await h.requestBrowser.run(b,()=>env.checkout.GET(req))
      pages['confirmacao-'+version]=(await res.text()).replace(/<script>[\s\S]*?<\/script>/g,'')
    })
  }
  let comparison = '<!doctype html><meta charset="utf-8"><title>Preço igual</title><style>body{font:16px system-ui;background:#eee;margin:2vw}section{display:flex;gap:2vw}figure{margin:0;width:46vw}img{width:100%}figcaption{padding:8px 0}</style>'
  try {
    for(const screen of ['confirmacao','filme']) for(const width of [390,1440]) {
      comparison+='<h2>'+(screen==='filme'?'Depois do filme':'Confirmação')+' · '+width+' px</h2><section>'
      for(const version of ['antes','depois']) {
        const file=join(dir,'page.html')
        const shot=join(root,screen+'-'+version+'-'+width+'.png')
        const doc = pages[screen+'-'+version].replace(/&/g,'&amp;').replace(/"/g,'&quot;')
        writeFileSync(file, '<!doctype html><meta charset="utf-8"><body style="margin:0"><iframe style="border:0;display:block;width:'+width+'px;height:100vh" srcdoc="'+doc+'"></iframe>')
        if(width===1440 && process.argv.includes('mobile')) {
          readFileSync(shot)
        } else execFileSync('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',[
          '--headless=new','--no-sandbox','--disable-breakpad','--disable-crash-reporter','--disable-gpu','--disable-background-networking','--disable-sync','--disable-extensions','--no-first-run','--no-default-browser-check','--host-resolver-rules=MAP * ~NOTFOUND','--user-data-dir='+dir,
          '--window-size='+width+','+(width===390?844:900),'--force-device-scale-factor=1','--hide-scrollbars','--screenshot='+shot,pathToFileURL(file).href
        ],{windowsHide:true,timeout:90000,stdio:'pipe'})
        const data=readFileSync(shot)
        if(data.readUInt32BE(16)!==width) throw Error(shot)
        comparison+='<figure><figcaption>'+version+'</figcaption><img src="data:image/png;base64,'+data.toString('base64')+'"></figure>'
      }
      comparison+='</section>'
    }
    writeFileSync(join(root,'comparacao.html'),comparison)
  } finally { rmSync(dir,{recursive:true,force:true,maxRetries:3}) }
}
