// Imagens locais das árvores da tela viva. O navegador recebe só HTML estático.
import assert from 'node:assert/strict'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'

function elemento(n, key=0) {
  if (Array.isArray(n)) return n.map(elemento)
  if (!n || typeof n !== 'object') return n
  const { children, ref, ...props } = n.props ?? {}
  const tag = typeof n.type === 'string' ? n.type : React.Fragment
  return React.createElement(tag,tag===React.Fragment?{key}:{...props,key},elemento(children))
}
const foto = t => renderToStaticMarkup(elemento(t.acha((_,tag)=>tag==='main')[0]))
async function capturas(abrir, troca, texto) {
  let t = await abrir({troca})
  try {
    await t.confirmar()
    const pedido = foto(t)
    const id = await t.enviar()
    const outros = foto(t)
    await t.aceitar(id,texto)
    const historia = foto(t)
    t = await t.voltar()
    return [pedido,outros,historia,foto(t)]
  } finally { await t.aba.desmontar(); t.fala() }
}
export async function comparar(abrir, troca, texto) {
  const antes = await capturas(abrir,troca,texto)
  const depois = await capturas(abrir,null,texto)
  const folhas = ['app/recreate/recreate.css','components/create/fluxo-filme.css','components/fluxoA/fluxoA.css','components/fluxoA/filmeReal.css']
  const estilo = base => folhas.map(f=>base && f.endsWith('/filmeReal.css') ? execFileSync('git',['show','2b2208f7e:'+f],{encoding:'utf8'}) : readFileSync(f,'utf8')).join('\n')
  const inicial=estilo(true), atual=estilo(false)
  const font = execFileSync('git',['show','HEAD:public/fonts/manrope-v23/latin.woff2']).toString('base64')
  const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE || 'playwright-core')
  const browser = await chromium.launch({channel:'msedge',headless:true,args:['--disable-background-networking','--disable-gpu','--no-sandbox']})
  const nomes=['Após confirmar','Enquanto o servidor responde','Trecho da história','Após recarregar']
  const imagens=[]
  try {
    const ctx=await browser.newContext({offline:true,serviceWorkers:'block',javaScriptEnabled:false})
    await ctx.route('**/*',r=>r.abort())
    const page=await ctx.newPage()
    for (const width of [320,390,768,1024,1440,1920]) {
      await page.setViewportSize({width,height:width<768?740:1080})
      for (const [idx,nome] of nomes.entries()) {
        for(const etapa of width===320||width===1920?['Antes','Depois']:['Depois']) {
          const html=(etapa==='Antes'?antes:depois)[idx]
          await page.setContent(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><style>
            @font-face{font-family:Manrope;src:url(data:font/woff2;base64,${font})}body{margin:0;background:#050607;color:white}*{box-sizing:border-box;animation:none!important}
            ${etapa==='Antes'?inicial:atual}</style><body>${html}</body></html>`)
          await page.evaluate(()=>document.fonts.ready)
          if(etapa==='Depois') {
            const erros=await page.evaluate(()=>[...document.querySelectorAll('.ff-cortina .ff-titulo,.ff-cortina .ff-linha,.fa-dele,.fa-passo')].filter(e=>{
              const r=e.getBoundingClientRect()
              return r.width===0||r.height===0||r.left< -1||r.right>innerWidth+1||e.scrollWidth>e.clientWidth+1
            }).map(e=>e.className))
            assert.deepEqual(erros,[],nome+' '+width+'px '+erros)
            assert.ok(await page.locator(idx===0?'.ff-titulo':'.fa-dele').isVisible())
            if(idx===0) {
              const titulo=await page.locator('.ff-titulo').boundingBox()
              const passo=await page.locator('.fa-passo').boundingBox()
              assert.ok(titulo.y >= passo.y + passo.height && titulo.y + titulo.height <= page.viewportSize().height,'título visível abaixo do menu')
            }
          }
          if(width===320||width===1920) {
            const jpg=await page.screenshot({type:'jpeg',quality:78,fullPage:true})
            imagens.push(`<figure><figcaption>${etapa} · ${width}px</figcaption><img alt="${nome} · ${etapa}" src="data:image/jpeg;base64,${jpg.toString('base64')}"></figure>`)
          }
        }
      }
      console.log(width,'px ok')
    }
  } finally { await browser.close() }
  const paineis = nomes.map((nome,i)=>`<h2>${nome}</h2>`+[0,8].map(o=>`<section>${imagens.slice(o+i*2,o+i*2+2).join('')}</section>`).join('')).join('')
  mkdirSync('scripts/.obra-local',{recursive:true})
  writeFileSync('scripts/.obra-local/espera-honesta-3012.html',`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Espera do filme</title><meta name="viewport" content="width=device-width"><style>body{margin:4vw;background:#101417;color:white;font:16px system-ui}figure{margin:0}section{display:grid;grid-template-columns:1fr 1fr;gap:1vw;margin-bottom:2vw}img{max-width:100%;border:1px solid #333}figcaption{margin:8px 0;color:#a7dfdc}h2{margin-top:3em}</style><h1>Espera do filme</h1><p>TESTADO LOCALMENTE · 30/12/2026 · Tela montada com respostas simuladas. Base 2b2208f7e e árvore local.</p>${paineis}</html>`)
}
