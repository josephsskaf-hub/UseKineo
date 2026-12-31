// AH · no network. Real server routes, tab draft, editor hooks and signup attribution.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { loader, recreateSource } from './test-support/recreate-loader-2912.mjs'
import { tela, pessoa } from './test-support/pessoa-na-tela-2712.mjs'

const page = 'app/go/[token]/page.tsx', notice = 'app/go/[token]/HandoffNotice.tsx', api = 'app/api/gpt/handoff/go/route.ts'
const token = 'fixture-link-editor-2912', origin = 'https://example.test'
const script = 'At dawn, a lighthouse keeper finds a letter.\n\n“Wait for the green light,” it says. A tiny boat appears on the horizon.'
const pt = 'Ao amanhecer, Lia achou uma carta.\n\n“Espere a luz verde”, dizia. Um barco surgiu no horizonte. Era o farol de papel.'
const tags = { chatgpt_plugin: ['chatgpt_plugin','kineo_chatgpt_plugin'], claude_connector: ['claude_connector','kineo_claude_connector'], assistant_link: ['assistant_link','kineo_assistant_link'], gpt_store: ['chatgpt_gpt','kineo_gpt_store'], paste_page: ['paste_page','kineo_paste_page'] }
const E = 'components/create/StudioNaMoldura.tsx'
const log = []
const photo = process.env.LINK_PROOF === '1'
function snapshot(name, html) {
  if (photo) fs.writeFileSync('scripts/.obra-local/link-' + name + '.html', '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{box-sizing:border-box}body{margin:0;background:#121416}button{font:inherit}</style>' + html + '</html>')
}

async function visit(c = {}, overrides = {}) {
  const row = { token, script, engine_hint: 'seedance', duration_sec: 15, aspect: '9:16', language: 'en', channel: 'chatgpt_plugin', words: 22, fit: 'ok', ...c.row }
  const user = c.account ? { id: 'u1', email: 'viewer@example.test' } : null
  const headers = new Headers({ 'user-agent': c.ua ?? 'Mozilla/5.0', 'x-vercel-ip-country':'US', ...c.headers })
  const events = [], marks = [], stack = ['/prior','/go/' + token], requests = [], memory = new Map()
  const storage = { getItem: k => memory.get(k) ?? null, setItem: (k,v) => { if (c.locked) throw Error('blocked'); memory.set(k,v) }, removeItem: k => memory.delete(k) }
  Object.assign(globalThis, { window: { location: { replace: url => stack.splice(-1, 1, url), assign: url => stack.push(url) } }, sessionStorage: storage, localStorage: {getItem:()=>null}, document: {}, fetch: (url, options) => {
    assert.equal(url, '/api/gpt/handoff/go')
    assert.equal(options.keepalive, true)
    const request = new Request(origin + url, options)
    headers.forEach((v,k) => request.headers.set(k,v))
    const result = load(api).POST(request)
    requests.push(result)
    return result
  } })
  document.prerendering = !!c.prerender
  let effect, blocked = false
  const load = loader({
    react: { ...React, useRef: current => ({ current }), useState: () => [blocked, value => { blocked = value }], useEffect: fn => { effect = fn } },
    'next/headers': { cookies: () => ({ get: () => undefined }), headers: () => headers },
    'next/navigation': { notFound: () => assert.fail('404'), redirect: path => assert.fail(path) },
    '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user } }) } }) },
    '@/lib/gptHandoffStore': {
      findHandoff: async key => key !== token ? {status:'missing'} : c.down ? {status:'unavailable'} : { status:'ok', row, expired: !!c.expired },
      isLikelyBot: loader()('lib/requestIdentity').isLikelyBot,
      markHandoffViewed: async key => marks.push(['view',key]),
      markHandoffClicked: async (r,id) => marks.push(['click',r.token,id]),
    },
    '@/lib/serverEvents': { writeServerEvent: async event => events.push(event) },
    './Editores': { StudioNaMoldura: 'editor' }, './AbaComChegada': {}, '@/components/StudioIdeaArrival': {default:()=>null,__esModule:true},
    '@/app/(dashboard)/ads/v2/AdsV2Workspace': {}, '@/lib/credits/regraNaTelaServer2701': {regrasNaTela:async()=>({})},
  }, overrides)
  const render = () => load(page).default({params:{token:c.token ?? token}, searchParams:c.search})
  if (c.missing) {
    await assert.rejects(render(), /404/)
    assert.match(renderToStaticMarkup(load('app/go/[token]/not-found').default()), /isn’t available/)
    assert.deepEqual([events,marks,requests],[[],[],[]])
    return
  }
  const node = await render()
  const html = renderToStaticMarkup(node)
  if (c.photo) snapshot(c.photo, html)
  assert.doesNotMatch(html, /credits?|\$\d|pricing|payment|\bpaid\b|\bplan(s)?\b|sign in|Gemini|Kling|Seedance|\d+ words|Shorts ·|\/signup|\/login/i)
  assert.equal((html.match(/<(?:button|a)\b/g) ?? []).length, 1)
  if (c.expired || c.down) {
    assert.match(html,c.down ? /Try again/ : /expired/)
    assert.ok(!html.includes(row.script))
    assert.deepEqual([events, marks, requests], [[],[],[]])
    return
  }
  assert.ok(html.includes(row.script))
  assert.equal(html.includes('class="go-auto"'), !c.bot && !c.long)
  const viewed = events.find(e=>e.name === 'gpt_landing_viewed')
  if (c.repeat) assert.deepEqual([events,marks],[[],[]])
  else assert.deepEqual([viewed.metadata.token, viewed.metadata.bot, viewed.metadata.channel], [token, !!c.bot, row.channel])
  if (!c.noJS) { effect(); effect() } // StrictMode
  if (c.locked) {
    if (c.manual) {
      let prevented = false
      node.type(node.props).props.children[1].props.onSubmit({preventDefault(){prevented=true}})
      assert.equal(prevented,false,'manual POST on the first tap when storage is unavailable')
    }
    assert.equal(stack.at(-1), '/go/' + token)
    assert.equal(requests.length,0)
    assert.ok(blocked)
    const fallback = renderToStaticMarkup(node)
    assert.ok(fallback.includes(row.script) && !fallback.includes('class="go-auto"'))
    assert.match(fallback,/method="post"/i)
    if (c.repeat) assert.match(fallback,/action="\/create\/film"/)
    let prevented = false
    node.type(node.props).props.children[1].props.onSubmit({preventDefault(){prevented=true}})
    assert.equal(prevented,false)
    return
  }
  if (c.bot || c.noJS || c.long || c.prerender) {
    assert.equal(stack.at(-1), '/go/' + token)
    assert.equal(requests.length, 0)
    assert.deepEqual(marks,c.bot ? [] : [['view',token]])
    if (c.bot) {
      const response = await fetch('/api/gpt/handoff/go',{method:'POST',keepalive:true,headers:{'content-type':'application/json'},body:JSON.stringify({token,automatic:true})})
      assert.equal(response.status,400)
      assert.equal(marks.length,0)
    }
    if (c.manual) {
      node.type(node.props).props.children[1].props.onSubmit({preventDefault(){}})
      const target = new URL(stack.at(-1), origin)
      assert.equal(target.pathname, '/create/film', 'manual navigation after preview')
      const restore = load('lib/create/publicEditor').restoreFilm
      assert.equal(restore(target.searchParams.get('draft'),!!user,user?.id)?.text, row.script,'manual draft owner')
      assert.equal(restore(target.searchParams.get('draft'),true,'another'),null)
      assert.ok(!target.searchParams.has('prompt') && !target.searchParams.has('script'))
      return
    }
    if (c.noJS) {
      const data = new FormData()
      for (const field of html.matchAll(/<input[^>]*name="([^"]+)"[^>]*value="([^"]*)"/g)) data.append(field[1],field[2])
      if (c.invalid) { data.set('aspect','17:1'); data.set('engine','unsupported') }
      const url = new URL(html.match(/action="([^"]+)"/)[1],origin)
      const req = new Request(url,{method:'POST',body:data,headers:{origin,host:'example.test','user-agent':'Mozilla/5.0'}})
      const response = await load(api).POST(Object.assign(req,{nextUrl:url}))
      assert.equal(response.status,307)
      assert.equal(response.headers.get('location'),origin+'/create/film')
      assert.deepEqual(marks,[['view',token],['click',token,null]])
      assert.deepEqual(events.slice(1).map(e=>[e.name,e.metadata.automatic]),[['gpt_landing_clicked',false]])
      const form = load('lib/create/filmForm')
      const forwarded = new Request(response.headers.get('location'),req)
      assert.equal(await form.acceptFilmPost(forwarded),null)
      const posted = form.postedFilm(forwarded.headers)
      assert.equal(posted.prompt,row.script)
      assert.equal(posted.script_mode,'verbatim')
      assert.equal(posted.intent_campaign,tags[row.channel][1])
      assert.equal(posted.utm_source,tags[row.channel][0])
      headers.set(form.filmFormHeader,forwarded.headers.get(form.filmFormHeader))
      const props = await filmProps(load,'/create/film')
      assert.deepEqual([props.entry.aspect,props.motor],c.invalid ? ['9:16','seedance'] : [row.aspect,row.engine_hint], 'validated HTML settings')
      assert.equal(props.entry.text,row.script)
      if (c.invalid) assert.ok(!posted.aspect && !posted.engine)
      return
    }
    if (!c.long) return
    assert.match(html, /split it into episodes/)
    node.type(node.props).props.children[1].props.onSubmit({preventDefault(){}})
  }
  if (c.repeat) assert.deepEqual([events,marks,requests],[[],[],[]])
  else {
    assert.equal(requests.length,1)
    assert.equal((await requests[0]).status,204)
    assert.deepEqual(marks,[['view',token],['click',token,user?.id ?? null]])
    assert.deepEqual(events.map(e=>e.name),['gpt_landing_viewed','gpt_landing_clicked',...c.long ? [] : ['gpt_landing_auto_forwarded']])
    for (const e of events.slice(1)) assert.deepEqual([e.metadata.token,e.metadata.automatic,e.metadata.bot],[token,!c.long,false])
  }
  const path = stack.pop()
  assert.deepEqual(stack,['/prior'])
  const url = new URL(path,origin), q = Object.fromEntries(url.searchParams)
  assert.equal(url.pathname,'/create/film')
  assert.equal(q.script_mode,'verbatim')
  assert.deepEqual([q.utm_source,q.intent_campaign],tags[row.channel])
  assert.equal(q.prompt,undefined)
  assert.equal(q.go,token)
  assert.ok(!decodeURIComponent(path.replaceAll('+',' ')).includes(row.script))
  assert.match(q.go_at,/^\d{13}$/)
  assert.equal(q.go_retry,c.search?.restore ? '1' : undefined)
  if(c.repeat && c.search.restore !== '1') assert.equal(q.go_at,c.search.restore)
  {
    assert.ok(q.draft)
    const restore = load('lib/create/publicEditor').restoreFilm
    assert.equal(restore(q.draft,true,'other'),null)
    const saved = restore(q.draft,!!user,user?.id)
    assert.equal(saved?.text,row.script)
    assert.equal(saved.verbatim,true)
    assert.equal(saved.duration,Math.min(60,row.duration_sec))
    assert.equal(saved.language,row.language.split('-')[0])
    assert.equal(saved.aspect,row.aspect)
    assert.equal(saved.look,row.look)
    assert.equal(saved.engine,row.engine_hint === 'hollywood' ? 'hollywood' : 'seedance')
  }
  const props = await filmProps(load,path)
  assert.equal(props.entry.visitor,!user)
  assert.equal(props.campanha,q.intent_campaign)
  assert.equal(props.fluxoA,true)
  return { path, memory, props, row, load, user }
}

async function filmProps(load,path) {
  const q = Object.fromEntries(new URL(path,origin).searchParams)
  const tree = await load('app/create/[tab]/page').default({ params:{tab:'film'},searchParams:q })
  // por fora do editor: a regra do crédito, o site novo, o preço de janeiro e, para quem está logado, o aviso do filme pronto
  const achar = n => Array.isArray(n) ? n.map(achar).find(Boolean) : n?.type === 'editor' ? n : n?.props ? achar(n.props.children) : undefined
  return achar(tree).props
}

async function editor(c, result) {
  const { path, memory, props, row, user, load } = result
  const paid = c.account === 'subscriber'
  const balance = paid ? 150 : c.account === 'empty' ? 0 : 10
  const account = { credits:balance, balance, plan:paid?'basic':'free', hasPaid:paid, has_paid:paid, isCreator:paid, filmsDelivered:paid?2:0, trialActive:!paid, seedance15:true, entitlementsResolved:true, entitlementTier:paid?'creator':'free' }
  const t = await tela(pessoa(balance), E, props, path, p => p.endsWith('/credits') ? [account] : p === '/api/compose/active' ? [{state:'none'}] : null, c.change, memory, {quem:user?.id ?? null})
  t.fala()
  const boxes = t.acha((_,type)=>type==='textarea')
  const buttons = () => t.acha((_,type)=>type==='button').map(x=>t.texto(x)).filter(Boolean)
  const roots = t.acha((p,type)=>type==='main')
  assert.ok(boxes.some(n=>n.props.value === row.script), 'full script in the editor')
  assert.equal(t.de('/api/generate-video-cinematic').length,0)
  assert.ok(t.botao(/Generate video/i))
  const tracking = load('lib/analytics')
  // The shared screen simulator replaces analytics. Reconnect the real URL builder here.
  t.aba.m('@/lib/analytics').publicEditorSignup = tracking.publicEditorSignup
  tracking.captureSourceOnce()
  tracking.captureUtmsOnce()
  const wanted = tags[row.channel]
  assert.ok(!t.pedidos.some(([url])=>/generate-|analyze-|checkout/.test(url)))
  tracking.trackSignupSource()
  const sign = t.de('/api/track-signup-source')[0]
  assert.deepEqual([sign?.signup_utm_source,sign?.signup_utm_campaign],wanted, 'signup attribution')
  await profileAtPayment(sign,wanted)
  if (photo && c.photoEditor) {
    const dom = n => Array.isArray(n) ? n.map(dom) : !n || typeof n !== 'object' ? n : typeof n.type !== 'string' ? dom(n.props?.children) : React.createElement(n.type, {...Object.fromEntries(Object.entries(n.props).filter(([k])=>k!=='fetchPriority')),ref:undefined,children:dom(n.props.children)})
    const css = ['app/recreate/recreate','components/create/create','components/create/caixa-nova','components/create/estudio-cinema','components/fluxoA/fluxoA','components/fluxoA/planos','components/fluxoA/studioVivo','components/fluxoA/ouveHistoria2912'].map(p=>fs.readFileSync(p+'.css','utf8')).join('\n')
    snapshot('editor','<style>'+css+'\n'+load('components/siteNovo/filmEditionStyle').FILM_EDITION_CSS+'</style>'+renderToStaticMarkup(dom(roots[0])))
  }
  const button = t.botao(/Generate video/i)
  assert.equal(Boolean(button.props.disabled),false)
  await t.clica(button)
  const next = user ? t.aba.log.pushes.at(-1) : t.idas.at(-1)
  const u = next && new URL(next,origin)
  const choices = buttons()
  assert.ok(choices.includes(props.entry.duration+' s') || choices.includes('60 s') && c.long)
  assert.ok(choices.some(s=>/word for word/i.test(s)))
  let action
  if (!user) {
    assert.equal(u?.pathname,'/signup')
    const redirect = new URL(u.searchParams.get('redirect'),origin)
    assert.equal(redirect.pathname,'/create/film')
    assert.equal(redirect.searchParams.get('go'),token)
    assert.equal(redirect.searchParams.get('go_at'),new URL(path,origin).searchParams.get('go_at'))
    assert.equal(redirect.searchParams.has('go_retry'),false)
    result.signup = u
    for (const where of [u,redirect]) assert.deepEqual(['utm_source','intent_campaign'].map(k=>where.searchParams.get(k)),wanted)
    const saved = JSON.parse(localStorage.getItem('kineo:guest-film:'+redirect.searchParams.get('draft'))).draft
    assert.equal(saved.text,row.script)
    assert.equal(saved.duration,props.entry.duration)
    assert.equal(saved.verbatim,true)
    assert.equal(saved.aspect,row.aspect)
    assert.equal(saved.language,row.language.split('-')[0])
    if(row.look) assert.equal(saved.look,row.look)
    action = 'Cadastro → /create/film'
  } else if (row.engine_hint === 'hollywood') {
    assert.ok(choices.includes('Kling 4.0'))
    assert.match(t.acha(p=>p.role==='alert').map(x=>t.texto(x)).join(' '), /Engine available/)
    action = 'Confere o motor e pede novo toque'
  } else {
    assert.equal(u?.pathname,'/studio/create')
    const pedido = load('lib/create/pedidoNaAba2912').readFilmRequest(user.id,u.searchParams.get('pedido'))
    assert.equal(pedido.query.get('prompt'),row.script)
    assert.equal(pedido.query.get('intent_campaign'),wanted[1])
    assert.equal(pedido.query.get('script_mode'),'verbatim')
    assert.equal(pedido.query.get('duration'),String(row.duration_sec))
    const cost = s => load('lib/credits/engineCost').creditCostForDuration('cinematic_ai',true,s,'filme')
    const shift = load('lib/growth/descidaFilmeGratis').decidirDescidaFilmeGratis({
      engine:pedido.query.get('engine'),requestedSeconds:Number(pedido.query.get('duration')),
      balance,paid,freeFilmEntitled:c.account==='free',shortSeconds:15,shortVisible:true,custoSeedance:cost,
    })
    const preview = load('lib/scenePreview').shouldRouteGenerateToPreview({
      profile:{plan:account.plan,trial_status:c.account==='empty'?'region_paid_only':'active',has_paid:paid,video_credits:balance},
      params:{studio:'1',autoanalyze:'1',localPromptLength:pedido.draft.text.length},
      filmCost:cost(row.duration_sec),freeShortFilmCost:cost(15),
    })
    assert.equal(shift.descer,c.account==='free' && row.duration_sec>15)
    assert.equal(preview,c.account==='empty')
    assert.equal(pedido.draft.text,row.script)
    action = preview ? 'Conta sem benefício → /studio/previa' : shift.descer ? 'Pedido integral → /studio/create · oferece 15 s' : 'Pedido guardado → /studio/create'
  }
  const friendly = path.replace(/draft=[^&]+/,'draft=UUID').replace(/prompt=[^&]+/,'prompt=TEXTO')
  if (c.name) log.push([c.name,friendly, 'Integral · '+props.entry.language+' · '+row.aspect+' · '+props.entry.duration+' s · literal',action])
  await t.aba.desmontar()
}
const cases = [
  {name:'Visitante · plugin',photoEditor:true},
  {name:'Grátis · 10 créditos',account:'free'},
  {name:'Grátis · saldo zero',account:'empty'},
  {name:'Assinante · 60 s',account:'subscriber',row:{duration_sec:60,channel:'gpt_store'}},
  {name:'Claude · português · 35 s',row:{channel:'claude_connector',language:'pt-BR',script:pt,duration_sec:35,look:'anime'}},
  {name:'Colado · 16:9',row:{aspect:'16:9',channel:'paste_page'}},
  {name:'Link direto · 60 s',row:{channel:'assistant_link',duration_sec:60}},
  {name:'Kling 4 · 35 s',account:'subscriber',row:{engine_hint:'hollywood',duration_sec:35}},
  {name:'Grátis · 35 s',account:'free',row:{duration_sec:35}},
  {name:'Grátis · 60 s',account:'free',row:{duration_sec:60}},
  {name:'Vencido',expired:true,photo:'vencido'},
  {name:'Serviço indisponível',down:true,photo:'indisponivel'},
  {name:'Longo · 90 s',long:true,photo:'longo',row:{duration_sec:90,script:Array(12).fill(script).join(' ' )}},
  {name:'Prévia WhatsApp',bot:true,ua:'WhatsApp/2.0',photo:'robo'},
  {name:'Sem JavaScript',noJS:true,photo:'sem-js'},
  {name:'Voltar · cadastro anterior',account:'subscriber',search:{signup:'1'}},
  {name:'Prévia Slack',bot:true,ua:'Slackbot-LinkExpanding'},
  {name:'Robô de busca',bot:true,ua:'Googlebot'},
  {name:'Pré-busca',bot:true,headers:{purpose:'prefetch'}},
  {name:'Texto excede 60 s',long:true,row:{duration_sec:60,script:Array(12).fill(script).join(' ' )}},
  {name:'PT · assinante · 16:9',account:'subscriber',row:{duration_sec:35,channel:'claude_connector',script:pt,language:'pt',aspect:'16:9'}},
  {name:'Armazenamento bloqueado',locked:true},
]

// Exercise the attribution endpoint with one in-memory account, before and after a paid return.
async function profileAtPayment(body,wanted) {
  const profile = {id:'u1'}
  const from = name => {
    assert.equal(name,'profiles')
    return {
      select: () => ({eq: () => ({single: async()=>({ data:{...profile} })})}),
      update: patch => ({eq: (key,id) => { assert.equal(profile[key],id); Object.assign(profile,patch) }}),
    }
  }
  const load = loader({
    '@/lib/supabase/server': {createClient:()=>({from,auth:{getUser:async()=>({data:{user:{id:'u1'}}})}})},
    '@/lib/reverseTrial': {maybeActivateReverseTrial:async()=>{}},
    '@/lib/trialFingerprint': {trialFingerprintFromHeaders:()=>null},
  })
  const post = load('app/api/track-signup-source/route').POST
  for (const paid of [false,true]) {
    profile.has_paid = paid
    const response = await post({json:async()=>paid ? {signup_utm_source:'later',signup_utm_campaign:'later'} : body, cookies:{get:()=>null},nextUrl:new URL(origin),headers:new Headers()})
    assert.ok((await response.json()).ok)
    assert.deepEqual([profile.signup_utm_source,profile.signup_utm_campaign],wanted)
  }
}

for (const c of cases) {
  const result = await visit(c)
  if (result) await editor(c,result)
  else log.push([c.name,'/go/TOKEN',c.bot||c.noJS||c.locked?'Roteiro integral no HTML':'Sem expor o roteiro',c.down?'Tentar de novo':c.expired?'Abrir editor vazio':'Sem envio automático'])
  console.log('OK',...log.at(-1))
}
const mutations = [
  ['texto cortado',page,'text: row.script','text: row.script.slice(1)'],
  ['modo reescrita',page,"script_mode: 'verbatim'","script_mode: 'ai'"],
  ['duração perdida',page,'duration: String(row.duration_sec)',"duration: '60'"],
  ['idioma perdido',page,"language: row.language?.toLowerCase().split(/[-_]/)[0]","language: 'en'",4],
  ['formato perdido',page,'aspect: row.aspect',"aspect: '9:16'",5],
  ['estilo perdido',page,'look: entry.look','look: undefined',4],
  ['origem fixa',page,'CHANNEL_TAGS[channel]','CHANNEL_TAGS.gpt_store'],
  ['voltar preso',notice,'window.location.replace','window.location.assign'],
  ['login antes do editor',notice,"'/create/film?'","'/login?'"],
  ['vazamento',notice,'new URLSearchParams(fields)','new URLSearchParams({...fields,prompt:draft.text})'],
  ['clique sem marca automática',api,'automatic: body.automatic','automatic: false'],
  ['contar WhatsApp',page,'const bot = handoffPreview(headers())','const bot = false',13],
  ['sem clique',api,'markHandoffClicked(row, userId)','Promise.resolve()'],
  ['duplo clique',notice,'sent.current || ',''],
  ['longo desviado',notice,'!bot && !long','!bot',12],
  ['promessa no plugin',notice,'Your script is ready','Your script is ready. Get 10 credits'],
  ['Kling ignorado',page,'motorDaCaixa(row.engine_hint)',"motorDaCaixa('seedance')",7],
]
for (const [name,file,a,b,index=0] of mutations) {
  const src = recreateSource({},file)
  assert.ok(src.includes(a),name)
  await assert.rejects(visit(cases[index],{[file]:src.replace(a,b)}),assert.AssertionError,name)
  console.log('Morto',name)
}
// The box already holds the script, so its title must not ask the person to paste one. Every channel, every language.
{
  const editor = 'components/fluxoA/FilmeNoFluxo.tsx'
  const titulo = (source, campaign, extra, text, firstFilmFree = false) => {
    const rule = source.match(/if \((\/\^kineo_.+?)\) setRoteiroNoLink\(true\)/)?.[1], line = source.match(/const titulo = (.+)/)?.[1]
    assert.ok(rule && line, 'title rule')
    const p = new URLSearchParams({ intent_campaign: campaign, ...extra })
    return Function('roteiroNoLink','c','isChatGpt','return ' + line)(Function('p','return ' + rule)(p), { texto: text, firstFilmFree }, campaign.includes('gpt'))
  }
  const confere = source => {
    for (const [, campaign] of Object.values(tags)) for (const extra of [{ draft: 'd1' }, { prompt: script }]) {
      assert.equal(titulo(source, campaign, extra, script, true), 'Your script is ready', campaign)
      assert.notEqual(titulo(source, campaign, extra, '  '), 'Your script is ready', 'empty box ' + campaign)
      assert.notEqual(titulo(source, campaign, {}, script), 'Your script is ready', 'no script in the link ' + campaign)
    }
    assert.equal(titulo(source, 'home_card', { draft: 'd1' }, script), 'What do you want to make?')
  }
  const source = recreateSource({}, editor)
  confere(source)
  for (const [a, b] of [['|chatgpt_plugin)$/', ')$/'], ["roteiroNoLink && c.texto.trim() ?", 'roteiroNoLink ?'], [" && (p.has('draft') || p.has('prompt'))", '']]) {
    assert.ok(source.includes(a), a)
    assert.throws(() => confere(source.replace(a, () => b)), assert.AssertionError, a)
  }
  const dictionaries = [...fs.readdirSync('lib/ui/interface').filter(f => /^[a-z]{2}\.ts$/.test(f)).map(f => 'lib/ui/interface/' + f), 'lib/ui/interfaceHindi.ts', 'lib/ui/interfaceLabels.ts']
  assert.ok(dictionaries.length >= 16)
  for (const f of dictionaries) assert.match(fs.readFileSync(f, 'utf8'), /'Your script is ready': '[^']+'/, f)
  console.log('Título de quem chega com o roteiro:', Object.keys(tags).length, 'canais,', dictionaries.length, 'línguas, 3 mutantes')
}
// AH2: rebuild each browser independently. Only the address crosses to the next one.
const film = 'lib/create/publicEditor.ts', studio = 'components/studio/StudioSimples.tsx'
async function openInBrowser(source, { path = source.path, saved = [], expected, edit, change } = {}) {
  const props = await filmProps(source.load,path)
  const t = await tela(pessoa(150),E,props,path,p => p === '/api/compose/active' ? [{state:'none'}] : null,change,saved,{quem:source.user?.id ?? null})
  t.fala()
  try {
    const field = (_,type)=>type==='textarea'
    const text = () => t.aba.um(field,'script').props.value
    if (expected !== undefined) {
      assert.equal(text(),expected,'exact script after restore')
      assert.deepEqual(t.idas,[],'an existing edit wins')
      assert.equal(new URLSearchParams(window.location.search).has('go_retry'),false,'a restored URL can be copied again')
    }
    if (edit) {
      await t.aba.escrever(field,edit,'edit my script')
      await t.assenta()
      assert.equal(text(),edit)
    }
    assert.deepEqual(t.aba.log.pushes,[],'no extra Back entry')
    assert.equal(t.de('/api/generate-video-cinematic').length,0)
    return { moves:[...t.idas], path:window.location.pathname+window.location.search, saved:[...t.aba.log.sessao] }
  } finally { await t.aba.desmontar() }
}
async function missing(source, options = {}) {
  const first = await openInBrowser(source,options)
  const address = new URL(options.path ?? source.path,origin)
  const at = address.searchParams.get('go_at') ?? '1'
  assert.deepEqual(first.moves,['/go/'+token+'?restore='+at],'one automatic recovery for this address')
  return Object.fromEntries(new URL(first.moves[0],origin).searchParams)
}

async function confirmInAnotherBrowser(signup) {
  const next = loader()('lib/authRedirect').normalizeInternalRedirect(signup.searchParams.get('redirect'))
  assert.ok(next)
  const now = new Date().toISOString()
  const user = {id:'u1',email:'fixture@example.test',created_at:now,last_sign_in_at:now}
  const load = loader({
    'next/headers': {cookies:()=>({get:()=>undefined})},
    '@/lib/supabase/server': {createClient:()=>({auth:{exchangeCodeForSession:async()=>({data:{user}})}})},
    '@/lib/serverEvents': {writeServerEvent:async()=>{}},
    '@/lib/reverseTrial': {maybeActivateReverseTrial:async()=>{}},
    '@/lib/trialFingerprint': {trialFingerprintFromHeaders:()=>null},
    '@/lib/affiliateSignupFinalization': {finalizeAffiliateSignupAttribution:async()=>({clearCookies:false})},
  })
  const link = load('lib/growth/signupLandingSession').signupLandingCallback(origin+'/auth/callback?next='+encodeURIComponent(next),'fixture')
  const response = await load('app/auth/callback/route').GET(new Request(link+'&code=fixture'))
  const dest = new URL(response.headers.get('location'))
  assert.equal(dest.pathname,'/create/film')
  assert.equal(dest.searchParams.get('signup'),'1')
  assert.equal(dest.searchParams.get('go'),token)
  for (const key of ['go_at','utm_source','intent_campaign']) assert.equal(dest.searchParams.get(key),new URL(next,origin).searchParams.get(key))
  assert.equal(dest.searchParams.get('draft'),new URL(next,origin).searchParams.get('draft'))
  return dest.pathname + dest.search
}

async function crossBrowser() {
  const source = await visit(cases[4])
  const search = await missing(source)
  const recovered = await visit({...cases[4],search,repeat:true})
  assert.notEqual(recovered.path,source.path)
  const device = await openInBrowser(recovered,{saved:recovered.memory,expected:pt})
  const computer = await missing(source,{path:device.path})
  const logged = await visit({...cases[4],account:'subscriber',search:computer,repeat:true})
  await openInBrowser(logged,{saved:logged.memory,expected:pt})
  console.log('OK aplicativo → navegador → computador, texto integral, uma única passagem')
  await visit({search,expired:true})
  await visit({search,down:true})
  await visit({search,locked:true,repeat:true})
  for(const wrong of ['../login','https://example.test','short',token+'?next=signup','a'.repeat(65),null]) {
    const bad = new URL(source.path,origin)
    if(wrong) bad.searchParams.set('go',wrong)
    else bad.searchParams.append('go',token)
    assert.deepEqual((await openInBrowser(source,{path:bad.pathname+bad.search})).moves,[])
  }
  const legacy = new URL(source.path,origin)
  legacy.searchParams.delete('go')
  assert.deepEqual((await openInBrowser(source,{path:legacy.pathname+legacy.search})).moves,[])
  const unknown = 'syntactically-valid-but-missing'
  legacy.searchParams.set('go',unknown)
  const lost = await openInBrowser(source,{path:legacy.pathname+legacy.search})
  assert.deepEqual(lost.moves,['/go/'+unknown+'?restore='+search.restore])
  await visit({token:unknown,missing:true,search})
  const again = await openInBrowser(recovered)
  assert.deepEqual(again.moves,[],'even if the new draft vanishes, never bounce')
  console.log('OK vencimento, indisponibilidade, token inválido, armazenamento indisponível e laço')
  for(const account of [undefined,'subscriber']){
    const original = await visit({account})
    const myText = 'Texto editado nesta aba.\n\nJá não é o texto do assistente!'
    const edited = await openInBrowser(original,{saved:original.memory,expected:script,edit:myText})
    await openInBrowser(original,{saved:edited.saved,expected:myText})
    const other = await visit({account,row:{script:pt,language:'pt'}})
    await openInBrowser(other,{saved:[...edited.saved,...other.memory],expected:pt})
  }
  console.log('OK edição local do visitante e do assinante, sem misturar outro roteiro')
  const guest = await visit()
  await editor({},guest)
  const callback = await confirmInAnotherBrowser(guest.signup)
  const signed = await visit({account:'free',search:await missing(logged,{path:callback}),repeat:true})
  await openInBrowser(signed,{saved:signed.memory,expected:script})
  console.log('OK cadastro por e-mail e confirmação em outro navegador')
  const late = String(Date.now()-31*60_000)
  const expiredMemory = [...guest.memory].map(([key,val])=>[key,JSON.stringify({...JSON.parse(val),at:Date.now()-72*3600_000})])
  const old = new URL(guest.path,origin)
  old.searchParams.set('go_at',late)
  const restored = await visit({search:await missing(guest,{path:old.pathname+old.search,saved:expiredMemory})})
  assert.notEqual(new URL(restored.path,origin).searchParams.get('go_at'),late)
  await openInBrowser(restored,{saved:restored.memory,expected:script})
  const recent = Date.now()-29*60_000
  await visit({search:{restore:String(recent)},repeat:true})
  await visit({search:{restore:'1'},row:{clicked_at:new Date(recent).toISOString()},repeat:true})
  console.log('OK aba de dias atrás, sem repetir aos 29 minutos, nova contagem aos 31')
  return {guest,recovered,search}
}

const {guest,recovered,search} = await crossBrowser()
const extra = [
  ['guest edit lost on reload',studio,'guestLink || (!entry.visitor && actor)','(!entry.visitor && actor)',async (_,change)=>{
    const link = await visit()
    const edited = await openInBrowser(link,{saved:link.memory,edit:pt,change})
    await openInBrowser(link,{saved:edited.saved,expected:pt,change})
  }],
  ['perde token',notice,"query.set('go', token)","query.delete('go')",overrides=>visit({},overrides)],
  ['texto no endereço',notice,'setBlocked(true)',"query.set('prompt',draft.text)",overrides=>visit({locked:true},overrides)],
  ['contagem repetida',page,'!bot && recovery && first <= now','false && recovery && first <= now',overrides=>visit({search,repeat:true},overrides)],
  ['clique repetido',notice,'if (!repeat && !bot) void fetch','void fetch',overrides=>visit({search,repeat:true},overrides)],
  ['sem origem no envio HTML','lib/create/filmForm.ts',", 'utm_source'",'',overrides=>visit({noJS:true},overrides)],
  ['não recupera',studio,'!linkSource.retried','false',(_,change)=>missing(guest,{change})],
  ['vaivém',studio,'!linkSource.retried','true',async (_,change)=>assert.deepEqual((await openInBrowser(recovered,{change})).moves,[])],
  ['perde origem no cadastro',film,"query.set('go', source.token)","query.delete('go')",(_,change)=>editor({...cases[0],change},guest)],
]
for (const change of extra) {
  const [name,file,a,b,exercise] = change
  const src = recreateSource({},file)
  assert.ok(src.includes(a),name)
  await assert.rejects(exercise({[file]:src.replace(a,b)},change),assert.AssertionError,name)
  console.log('Morto',name)
}

for (const c of [cases[13], cases[18], {prerender:true}]) {
  await visit({...c,manual:true})
  await visit({...c,manual:true,locked:true})
  await visit({...c,manual:true,account:'subscriber'})
  await visit({...c,manual:true,long:true,row:cases[12].row})
}
for (const invalid of [true,false]) await visit({noJS:true,invalid,long:true,row:{...cases[12].row,aspect:'16:9',engine_hint:'hollywood'}})
console.log('PASS manual preview and HTML editor settings')
if (photo) fs.writeFileSync('scripts/.obra-local/link-tabela.md', ['| Situação | Endereço final | Na caixa | Após Generate ou ação |','|---|---|---|---|',...log.map(parts=>'| '+parts.join(' | ')+' |')].join('\n')+'\n')
console.log('PASS',cases.length,'casos de entrada + troca de navegador,',mutations.length+extra.length,'mutantes de percurso e 3 do título')
