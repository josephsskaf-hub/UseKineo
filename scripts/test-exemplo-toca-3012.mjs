// node scripts/test-exemplo-toca-3012.mjs [--fotos | --vitrine-390]
import assert from 'node:assert/strict'
import { loader } from './test-support/recreate-loader-2912.mjs'
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { abrir } from './test-support/tela-viva-2312.mjs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { dynamicSources } from './test-support/dynamic-offline.mjs'

const read = p => readFileSync(p, 'utf8').replaceAll('\r','')
const page = 'app/create/[tab]/page.tsx', palco = 'components/fluxoA/Palco.tsx'
const film = 'components/fluxoA/FilmeNoFluxo.tsx', box = 'components/create/CaixaNovaDoFilme.tsx'
const resolver = 'lib/create/exampleFilm.ts', reference = 'lib/create/filmReference.ts'
const base = p => execFileSync('git', ['show','2b2208f7e:'+p], { encoding:'utf8' })
const before = Object.fromEntries([page, palco, film, box, reference, 'lib/create/publicEditor.ts', 'lib/create/tabs.ts'].map(p=>[p,base(p)]))
const whale = 'baleia-que-salta', moon = 'jardim-na-lua'
const line = 'How does a whale jump?', caption = 'This film started as one line.'
const studio = 'components/create/StudioNaMoldura'
const tab = { tab:'film' }
const ignore = () => null
const header = new Headers({'x-vercel-ip-country':'US'})
const stubs = {
  'next/headers': { headers:()=>header, cookies:()=>new Map() },
  'next/navigation': { redirect:assert.fail, notFound:assert.fail, usePathname:()=>'/create/film', useSearchParams:()=>new URLSearchParams(), useRouter:()=>({}) },
  '@/lib/supabase/server': { createClient:()=>({auth:{ getUser:async()=>({data:{user:null}}) }}) },
  '@/app/(dashboard)/ads/v2/AdsV2Workspace': {}, './AbaComChegada': {}, '@/components/StudioIdeaArrival': ignore,
  '@/components/AccountActorContext': { useAccountActor:()=>null },
  'next/link': { __esModule:true, default:({href,children,...p})=>React.createElement('a',{href,...p}, children) },
  '@/lib/supabase/client': { createClient:assert.fail },
}
function server(fontes = {}) {
  const Studio = props => React.createElement(m(studio).default,props)
  const m = loader({
    ...stubs,
    './Editores': { StudioNaMoldura:Studio },
    '@/lib/credits/regraNaTelaServer2701': { async regrasNaTela() {
      const conta = m('lib/credits/regraDaVitrine2612').REGRA_DA_VITRINE
      return {conta,compra:conta}
    } },
  }, dynamicSources(fontes,[
    'components/fluxoA/DepoisDoToque.tsx','components/billing/RecargaSobDemanda.tsx','components/pricing/ExtrasDosPlanos.tsx',
  ]))
  const Page = m(page).default
  async function props(query) {
    const tree = await Page({params:tab, searchParams:query})
    function find(el) {
      if (!el) return
      if (el.type === Studio) return el.props
      return React.Children.toArray(el.props?.children).map(find).find(Boolean)
    }
    const result = find(tree)
    assert.ok(result?.fluxoA && result.caixaNova && result.entry.visitor)
    return result
  }
  async function render(q) {
    const win = globalThis.window, doc = globalThis.document
    delete globalThis.window
    delete globalThis.document
    try {
      return renderToStaticMarkup(await Page({params:tab,searchParams:q}))
    } finally {
      globalThis.window=win
      globalThis.document=doc
    }
  }
  return {props,render,m}
}
const real = server(), old = server(before)
for (const q of [{},{example:'missing'},{example:'raposa-lanterna'},{example:'constructor'},{prompt:'My script'},{example:whale,prompt:'My script'}]) {
  assert.equal(await real.render(q),await old.render(q),JSON.stringify(q))
}
const html = await real.render({example:whale})
assert.ok(html.includes(whale+'.jpg') && html.includes(line) && html.includes(caption) && !html.includes('.mp4" preload="none"') && !html.includes(whale+'.mp4'))
const suggestion='Make one like this.'
assert.ok((await real.render({example:moon})).includes(caption))
const copy=JSON.parse(read('lib/ui/fluxoACopy.json'))
for(const lang of ['de','es','fr','he','it','nl','pl','ru']){
  assert.notEqual(copy[lang][caption],copy[lang][suggestion])
  for(const key of [caption,suggestion]){
    const translated=copy[lang][key]
    assert.ok(translated && translated!==key && !translated.includes('?'),lang)
    assert.equal(JSON.parse(read('lib/ui/criacao/'+lang+'.json')).fluxo[key],translated,lang)
  }
}
console.log('PASS SSR base, capa, frase e legenda')
if (process.argv.includes('--fotos') || process.argv.includes('--vitrine-390')) {
  const { fotos } = await import('./test-support/exemplo-toca-edge-3012.mjs')
  await fotos({real,old,base,read,whale,moon,palco})
}
const field = p => p.id === 'cx-ideia'
const video = (p,tag) => tag === 'video' && p.preload === 'none'
const control = p => p.className === 'fa-som'
const card = p => p['data-exemplo-filme'] !== undefined
const flags = {utm_source:'chatgpt',utm_campaign:'sample',gclid:'g',fbclid:'f'}
const eventNames = ['example_film_shown','example_film_sound']
async function live(q, fontes={}, opts={}) {
  const listeners = new Set(), loads=[]
  const media = {paused:true, play() {
    if (opts.block) return Promise.reject(new Error('blocked'))
    this.paused=false
    return Promise.resolve()
  },pause(){this.paused=true},removeAttribute(){this.src=undefined},
  set src(v){this.url=v; if(v) loads.push(v)},get src(){return this.url} }
  const props = await (fontes[page] || fontes[resolver] ? server(fontes) : real).props(q)
  // A bancada registra trackEvent. O transporte fechado é exercitado abaixo.
  const caixa = (fontes[box] ?? read(box)).replace('import { trackClosedEvent, trackEvent }','import { trackEvent as trackClosedEvent, trackEvent }')
  const t = abrir({ comoNoNavegador:true, soQuandoMuda:true, conta:()=>null, fontes:{...fontes,[box]:caixa},
    elemento:tag=>tag==='video'?media:tag==='dialog'?{showModal(){}}:tag==='textarea'?{style:{},focus(){},scrollHeight:70}:null })
  window.location.search='?'+new URLSearchParams(q)
  window.requestIdleCallback=f=>{f();return 1}
  window.cancelIdleCallback=()=>{}
  document.addEventListener=(n,f)=>{if(n==='visibilitychange')listeners.add(f)}
  document.removeEventListener=(n,f)=>listeners.delete(f)
  window.matchMedia=s=>({matches:!!opts.reduce && s.includes('reduced-motion'),addEventListener(){},removeEventListener(){}})
  Object.defineProperty(navigator,'connection',{configurable:true,value:{saveData:!!opts.save}})
  document.hidden=!!opts.hidden
  await t.montar(React.createElement(t.m(studio).default,props))
  return {...t,media,loads, events:()=>t.log.events.filter(([n])=>eventNames.includes(n)),
    v:()=>t.um(video,'video').props,
    sound:()=>t.clicar(control,'sound'),
    async emit(name){t.um(video,'video').props[name]({currentTarget:media}); await t.assentar()},
    async hide(hidden){document.hidden=hidden; for(const f of listeners)f();await t.assentar()} }
}
async function verify(fontes={}, only=0) {
  const run=n=>!only||only===n
  if(run(1)||run(2)||run(7)){
    const t=await live({example:whale},fontes)
    const {media}=t
    assert.equal(t.achar(card).length,1)
    assert.deepEqual(t.loads,['/previews/filmes-no-link/'+whale+'-trecho.mp4'])
    assert.ok(media.muted && media.loop && t.v().playsInline && !media.paused)
    assert.equal(t.v().style.opacity,0)
    assert.equal(t.v().poster,'/previews/filmes-no-link/'+whale+'.jpg')
    assert.equal(t.texto(t.um(control)), 'Tap for sound')
    assert.equal(t.um(field).props.value,line)
    assert.equal(t.um(field).props['data-idea-sample'],'')
    assert.equal(t.texto(t.um((p,k)=>k==='figcaption')),caption)
    assert.equal(t.texto(t.um(p=>p['data-testid']==='studio-simple-generate')),'First film free')
    await t.emit('onPlaying')
    assert.equal(t.v().style.opacity,1)
    assert.deepEqual(t.events(),[[eventNames[0],{example:whale}]])
    await t.sound()
    assert.equal(media.src,'/previews/filmes-no-link/'+whale+'.mp4')
    assert.ok(!media.muted && !media.loop && !media.paused)
    assert.equal(t.v().style.opacity,0)
    await t.emit('onPlaying')
    assert.equal(t.texto(t.um(control)),'Pause')
    await t.sound()
    assert.ok(media.paused)
    await t.sound()
    await t.emit('onPlaying')
    await t.hide(true)
    assert.ok(media.paused)
    await t.hide(false)
    assert.ok(media.paused)
    await t.escrever(field,'','clear')
    await t.escrever(field,line,'restore')
    await t.sound()
    await t.emit('onPlaying')
    assert.deepEqual(t.events(),eventNames.map(n=>[n,{example:whale}]))
    await t.desmontar()
    assert.ok(media.paused)
  }
  if(run(3)){
    const t=await live({example:moon},fontes)
    const original='A tiny astronaut who finds a garden on the moon'
    assert.equal(t.um(field).props.value,original)
    const ordinary=()=>{
      assert.equal(t.achar(card).length,0)
      assert.equal(t.texto(t.um((p,k)=>k==='figcaption')),'Example images. Your film gets its own.')
      assert.equal(t.achar(p=>p.className==='fa-carta').length,4)
    }
    for(const value of [original+' ','', 'Something else']){
      await t.escrever(field,value,'edit')
      ordinary()
      await t.escrever(field,original,'undo')
      assert.equal(t.achar(card).length,1)
    }
    await t.clicar(p=>p['data-sv-tipo']==='animated3d','Cartoon')
    ordinary()
    await t.clicar(p=>p['data-sv-tipo']==='photoreal','Film')
    assert.equal(t.achar(card).length,1)
    await t.clicar(p=>p.className==='fa-mais-ideias','More ideas')
    const pick=p=>p['data-cx-ideia']==='leao'
    await t.clicar(pick,'idea')
    if(t.achar(pick).length) await t.clicar(pick,'confirm')
    ordinary()
    assert.notEqual(t.um(field).props.value,original)
    await t.desmontar()
  }
  if(run(4)){
    const { CLIPES_NOVOS }=real.m('lib/clipesNos2Lugares')
    const { WATCH_FEATURED_FILMS }=real.m('lib/home/watchEntry')
    const { WATCH_PUBLIC_STARTERS }=real.m('lib/home/watchStarters')
    const examples=[
      ...CLIPES_NOVOS.filter(c=>c.produto==='film').map(c=>[c.id,'/previews/galeria/'+c.id+'.mp4','/posters/galeria/'+c.id+'.webp']),
      ...WATCH_FEATURED_FILMS.map(c=>['home-'+c.id,real.m('lib/home/watchMedia').watchPreviewSrc(c.previewUrl),c.posterUrl])]
    for(const [id,src,poster] of examples){
      const t=await live({example:id,intent_campaign:'home_card'},fontes)
      assert.equal(t.um(field).props.value,WATCH_PUBLIC_STARTERS[id])
      assert.equal(t.texto(t.um((p,k)=>k==='figcaption')),suggestion,id)
      assert.deepEqual(t.loads,[src],id)
      assert.equal(t.v().poster,poster)
      assert.ok(!readFileSync('public'+src).includes('soun'))
      assert.ok(readFileSync('public'+poster).length)
      assert.equal(t.achar(control).length,0)
      await t.desmontar()
    }
    for(const id of [whale,moon]){
      assert.ok(!CLIPES_NOVOS.some(c=>c.id===id) && !Object.hasOwn(WATCH_PUBLIC_STARTERS,id))
      const prefix='public/previews/filmes-no-link/'+id
      assert.ok(readFileSync(prefix+'.jpg').length)
      assert.ok(readFileSync(prefix+'.mp4').includes('soun') && !readFileSync(prefix+'-trecho.mp4').includes('soun'))
      assert.ok(!read('app/sitemap.ts').includes(id))
    }
  }
  if(run(5)){
    const s=server(fontes)
    for(const q of [{},{example:'missing'},flags,{example:'dragaozinho'},{example:'../'+moon}]){
      assert.equal(await s.render(q),await old.render(q))
      const t=await live(q,fontes)
      assert.equal(t.achar(card).length,0)
      assert.deepEqual(t.events(),[])
      await t.desmontar()
    }
    for(const ua of ['Googlebot','Mozilla/5.0 (iPhone) AppleWebKit/605.1.15','Mozilla/5.0 Chrome/120']){
      header.set('user-agent',ua)
      assert.equal(await s.render({example:whale,...flags}),html)
      assert.equal(await s.render({}),await old.render({}))
    }
    header.delete('user-agent')
    const t=await live({example:whale,...flags},fontes)
    assert.equal(t.um(card).props['data-exemplo-filme'],whale)
    assert.equal(t.texto(t.um(p=>p.id==='fa-titulo')),'What do you want to make?')
    await t.desmontar()
  }
  if(run(6)||run(7)){
    for (const opts of [{save:true},{reduce:true},{block:true},{hidden:true},{}]) {
      const t=await live({example:moon},fontes,opts)
      if(opts.save || opts.reduce || opts.hidden)assert.deepEqual(t.loads,[])
      if(opts.hidden)assert.deepEqual(t.events(),[])
      if(!Object.keys(opts).length){
        await t.emit('onPlaying')
        await t.hide(true)
        assert.ok(t.media.paused)
        await t.hide(false)
        await t.emit('onPlaying')
        await t.emit('onError')
      }
      assert.ok(t.media.paused)
      assert.equal(t.v().style.opacity,0)
      assert.equal(t.achar(control).length,1)
      opts.block=false
      if(opts.hidden)await t.hide(false)
      await t.sound()
      assert.ok(!t.media.paused && !t.media.muted)
      await t.emit('onError')
      assert.equal(t.v().style.opacity,0)
      assert.equal(t.texto(t.um(control)),'Tap for sound')
      await t.desmontar()
    }
  }
}
await verify()
console.log('PASS tela viva')
const mutants=[
  [1,palco,'poster={filme.poster}',"poster={undefined}"],
  [1,palco,'el.loop = mudo','el.loop = false'],
  [1,palco,'el.muted = mudo','el.muted = false'],
  [1,palco,'loop={!manual.current} playsInline','loop={!manual.current}'],
  [1,palco,'el.src = src','el.src = filme.full'],
  [1,palco,'if (som) pausar(el)','if (som) return'],
  [4,resolver,'originalPrompt: false, poster: clipeNovoPoster','originalPrompt: true, poster: clipeNovoPoster'],
  [2,palco,caption,'This film started as the line below.'],
  [2,page,'entry.initialSample = true\n          entry.text','entry.initialSample = false\n          entry.text'],
  [3,reference,'text !== entry.text','text.trim() !== entry.text'],
  [3,film,'!desenho && !pronto','!pronto'],
  [4,resolver,"watchExample(id, 'film')","watchExample(id, 'cartoon')"],
  [4,resolver,'watchPreviewSrc(film.previewUrl)','film.previewUrl'],
  [5,film,'!veioDeExemplo.current && ',''],
  [5,page,'exampleFilm(searchParams.example, initialText)','exampleFilm(searchParams.gclid ? undefined : searchParams.example, initialText)'],
  [5,resolver,"if (typeof id !== 'string') return","if (typeof id !== 'string') return exampleFilm('baleia-que-salta', '')"],
  [6,palco,'void el.play().catch(falhou)','void el.play().catch(() => mostrar(true))'],
  [6,palco,'calmo?.matches || ',''],
  [6,palco,' || rede?.saveData',''],
  [6,palco,'document.hidden) { pausar(el)','document.hidden) { void 0'],
  [6,palco,'pausar(e.currentTarget); mostrar(false)','pausar(e.currentTarget)'],
  [7,film,'if (!document.hidden && idExemplo)','if (idExemplo)'],
  [7,box,'if (vistos.has(chave)) return',''],
  [7,palco,'if (!el.muted) aoOuvir()','aoOuvir()'],
]
for(const [n,p,from,to] of mutants){
  assert.equal(read(p).split(from).length,2,from)
  await assert.rejects(verify({[p]:read(p).replace(from,to)},n),assert.AssertionError,from)
}
console.log('PASS',mutants.length,'mutantes detectados')
const sent=[], id=crypto.randomUUID()
const a=createOfflineLoader({globals:{
  window:{crypto:{randomUUID:()=>id},location:{protocol:'https:'}},document:{},sessionStorage:{getItem:()=>'tab'},
  fetch:async(url,init)=>{assert.equal(url,'/api/events');sent.push(JSON.parse(init.body));return {ok:true,json:async()=>({stored:true})}}
}})('lib/analytics')
a.observeVisitDocument(true,'actor')
for(const name of eventNames){
  assert.equal(await a.trackClosedEvent(name,{example:moon},'/create/film'),'stored')
  const row=sent.at(-1)
  assert.equal(row.name,name)
  assert.equal(row.session_id,'tab')
  assert.deepEqual(row.metadata,{example:moon,visit_document:id})
  assert.ok(!read('app/api/events/route.ts').split('async function POST')[0].includes("'"+name+"'"))
  const visit=real.m('lib/admin/visitJourney').visitJourney([{...row,user_id:'actor',is_bot:false,created_at:'2026-12-30T00:00:00Z'}],'actor')
  assert.match(visit.steps.at(-1).action,/filme de exemplo/)
}
console.log('PASS transporte e visita')
