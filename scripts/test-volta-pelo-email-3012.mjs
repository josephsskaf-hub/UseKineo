// node scripts/test-volta-pelo-email-3012.mjs [--preview] — offline, sem conta, sem envio.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import ts from 'typescript'
import { renderToStaticMarkup as render } from 'react-dom/server'
const require = createRequire(import.meta.url)
const read = p => fs.readFileSync(p, 'utf8').replaceAll('\r\n', '\n')
const head = p => execFileSync('git', ['show', '32e6872e9fc30d0b003547b877a0f90f2c4835ca:' + p], { encoding: 'utf8' }).replaceAll('\r\n', '\n')
const id = '33333332-3333-4333-8333-333333333332', owner = '11111111-1111-4111-8111-111111111111'
const other = '44444444-4444-4444-8444-444444444444'
const base = 'https://kineo.test', storage = 'https://offline.supabase.co'
const row = { id, user_id: owner, render_id: 'render-321', status:'completed', published_via:null,
  video_url: storage + '/storage/v1/object/public/renders/' + owner + '/render-321.mp4',
  thumbnail_url: storage + '/frame.jpg', title:'The Fox Who Lit the Moon', topic:'SECRET_TOPIC', script:'SECRET_SCRIPT' }
const env = { NEXT_PUBLIC_SUPABASE_URL: storage, NEXT_PUBLIC_APP_URL: base, SUPABASE_SERVICE_ROLE_KEY:'fake-only-offline' }
const now = 1798675200000
const fixed = class extends Date { static now(){ return now } }
const none = () => null
const load = (src, deps = {}, globals = {}) => {
  const mod = { exports:{} }
  const js = ts.transpileModule(src, { fileName:'test.tsx', compilerOptions: {
    module: ts.ModuleKind.CommonJS, target:ts.ScriptTarget.ES2022, jsx:ts.JsxEmit.ReactJSX, esModuleInterop:true,
  }}).outputText
  const scope = { Date:fixed, process:{env}, fetch:()=>{throw Error('offline')}, ...globals }
  new Function('module','exports','require', ...Object.keys(scope), js)(mod,mod.exports, d => {
    if (Object.hasOwn(deps,d)) return deps[d]
    if (['react/jsx-runtime','node:crypto','react'].includes(d)) return require(d)
    throw Error('Missing dependency ' + d)
  }, ...Object.values(scope))
  return mod.exports
}
const names = load(read('lib/library/filmName2312.ts'), {'./nomeSemFalante2412':load(read('lib/library/nomeSemFalante2412.ts'))})
const links = load(read('lib/growth/emailFilmePronto.ts'))
const mailPath = 'lib/growth/emailFilmePronto2412.ts', accessPath = 'lib/growth/filmePorEmail3012.ts'
const mail = (reader = read) => load(reader(mailPath), {
  '@/lib/internalAccounts': { contaDaCasaExata:()=>false }, '@/lib/growth/emailFilmePronto':links, '@/lib/library/filmName2312':names,
})
const email = mail(), accessSrc = read(accessPath)
let account = { id:owner, email:'private@offline.test', credits:987654 }, current = row, blocked = false
const db = {
  from(table) {
    const filters = {}
    return {
      select(cols){ if(table==='videos') assert.doesNotMatch(cols,/topic|script|prompt|\*/); return this },
      eq(k,v){filters[k]=v;return this},
      maybeSingle(){ assert.equal(table,'videos'); return {data: current?.id===filters.id ? current : null} },
      limit(){assert.equal(table,'events'); assert.equal(filters['metadata->>render_id'],row.render_id)
        return {data:blocked && filters['metadata->>veredito']==='barrado' ? [{id}] : []} },
    }
  },
  auth:{admin:{getUserById:async()=>({data:{user:account}})}},
}
const security = src => load(src, {
  '@supabase/supabase-js':{ createClient:()=>db }, '@/lib/safety/accountSuspension': load(read('lib/safety/accountSuspension.ts')),
  '@/lib/library/filmName2312':names,
})
const access = security(accessSrc), key = access.chaveDoFilme(id,owner)
const day = 86400000
const bad = [undefined,'',key.slice(0,-1)+(key.endsWith('x')?'y':'x'),access.chaveDoFilme(id,other),
  access.chaveDoFilme(other,owner),access.chaveDoFilme(id,owner,now-30*day),key+'.',key.replace(/^./,'5')]
const checks = async api => {
  const issued=api.chaveDoFilme(id,owner)
  assert.equal(api.chaveValida(id,owner,issued,now+30*day-1),true)
  assert.equal(api.chaveValida(id,owner,issued,now+30*day),false)
  assert.equal(api.chaveValida(other,owner,issued),false)
  assert.equal(api.chaveValida(id,other,issued),false)
  for(const k of bad) assert.equal(await api.filmePorEmail(id,k),null)
  assert.equal((await api.filmePorEmail(id,key))?.title,row.title)
  try {
    for (const patch of [{published_via:'quarantine'},{status:'blocked'},{status:'failed'},{user_id:other},{video_url:'https://elsewhere.test/a.mp4'}]){
      current={...row,...patch}; assert.equal(await api.filmePorEmail(id,key),null)
    }
    current=null; assert.equal(await api.filmePorEmail(id,key),null)
    current=row; blocked=true; assert.equal(await api.filmePorEmail(id,key),null)
    blocked=false; account.banned_until='2099-01-01T00:00:00Z'; assert.equal(await api.filmePorEmail(id,key),null)
  } finally { current=row; blocked=false; delete account.banned_until }
}
await checks(access)
const mutate = (s,a,b) => { assert.ok(s.includes(a),a);return s.replace(a,()=>b) }
for(const [a,b] of [
  ["'kineo:film-ready:play:v1', id, owner", "'kineo:film-ready:play:v1', owner"],
  ["'kineo:film-ready:play:v1', id, owner", "'kineo:film-ready:play:v1', id"],
  ['expires > now','expires >= now'],['!chaveValida(id, film.user_id, key)','false'],
  ["'quarantine', ",""],['blocked.data.length','false'],['accountSuspended(user)','false'],
]){
  const mutant=security(mutate(accessSrc,a,b))
  await assert.rejects(checks(mutant),assert.AssertionError)
}
async function sourceCheck(src) {
  const api = security(src)
  const old = 'https://f002.backblazeb2.com/file/creatomate-demo/render-321.mp4'
  try {
    for (const [video_url, final_video_url, expected] of [
      [old, row.video_url, row.video_url], ['https://old.test/gone', row.video_url, row.video_url],
      ['broken', row.video_url, row.video_url], [old, 'broken', old],
      [old, row.video_url.replace(owner,other), old], ['broken','invalid',undefined],
    ]) {
      current = {...row,video_url,final_video_url}
      assert.equal((await api.filmePorEmail(id,key))?.url, expected)
    }
  } finally { current = row }
}
await sourceCheck(accessSrc)
await assert.rejects(sourceCheck(mutate(accessSrc,'source(film.final_video_url','source(film.video_url')),assert.AssertionError)
await assert.rejects(sourceCheck(mutate(accessSrc,'?? source(film.video_url','?? source(null')),assert.AssertionError)
let viewer = null
const redirect = load(read('lib/authRedirect.ts'))
const log = [], cookies = {get:()=>undefined}
const server = { 'next/headers':{cookies:()=>cookies}, '@/lib/growth/filmePorEmail3012':access,
  '@/lib/growth/emailFilmePronto':links, '@/lib/growth/emailFilmePronto2412':email,
  '@/lib/serverEvents':{ writeServerEvent:async e=>log.push(e) },
  'next/server':require('next/server'), '@/lib/authRedirect':redirect,
  '@/lib/supabase/server':{createClient:()=>({auth:{getUser:async()=>({data:{user:viewer}})}})},
}
const click = load(read('app/api/email/filme-pronto/route.ts'),server)
const request = k=>click.GET({nextUrl:new URL(base+'/api/email/filme-pronto?v='+id+'&to=library'+(k?'&k='+k:'')),headers:new Headers({'user-agent':'Mozilla'})})
for(const k of [...bad,key+'&k='+key]){
  const res = await request(k)
  assert.equal(res.headers.get('location'),base+'/login?redirect='+encodeURIComponent(links.emailFilmeNaLibrary(id)))
  assert.equal(res.headers.get('set-cookie'),null)
}
async function rejectedHeaders(src) {
  const route = load(src,server)
  for (const query of ['v='+id+'&k=', 'v='+id+'&k='+key+'&k='+key, 'v='+id+'&from=nudge&k='+key, 'k='+key, 'v='+id+'&k=bad']) {
    const res = await route.GET({nextUrl:new URL(base+'/?'+query),headers:new Headers()})
    assert.equal(res.status,302)
    assert.equal(res.headers.get('set-cookie'),null)
    for (const [name,value] of Object.entries(access.PRIVATE_HEADERS)) assert.equal(res.headers.get(name),value)
  }
}
const clickSource=read('app/api/email/filme-pronto/route.ts')
await rejectedHeaders(clickSource)
await assert.rejects(rejectedHeaders(mutate(clickSource,'keys.length ? await import','key ? await import')),assert.AssertionError)
assert.equal((await request(null)).headers.get('referrer-policy'),null)
const opened=await request(key)
assert.equal(opened.headers.get('location'),base+'/v/'+id+'?ready=1')
assert.equal(opened.headers.get('referrer-policy'),'no-referrer')
assert.match(opened.headers.get('cache-control'),/private.*no-store/)
assert.equal(log.at(-1).name,'video_ready_email_clicked')
assert.equal(log.at(-1).metadata.signed_in,false)
const cookie=opened.cookies.get(access.FILM_COOKIE)
assert.ok(cookie.secure && cookie.httpOnly && cookie.path==='/v/'+id && cookie.value===key)
const play=load(read('app/v/[id]/play/route.ts'),server,{fetch:async (url,init)=>{
  assert.equal(url,row.video_url);assert.equal(init.redirect,'error');assert.deepEqual(init.headers,{Range:'bytes=0-1'})
  return new Response('ab',{status:206,headers:{'content-range':'bytes 0-1/33','x-private':owner}})
}})
const context={params:{id}}, req={cookies,headers:new Headers({'Range':'bytes=0-1','X-Kineo-Watched':'3'}), nextUrl:new URL(base+'/v/'+id+'/play')}
assert.equal((await play.GET(req,context)).status,404)
cookies.get=()=>cookie
const download=await play.GET({...req,nextUrl:new URL(req.nextUrl+'?download=1')},context)
assert.match(download.headers.get('content-disposition'),/^attachment;/)
assert.equal((await play.POST({...req,headers:new Headers()},context)).status,400)
const media=await play.GET(req,context)
assert.equal(media.status,206); assert.equal(media.headers.get('content-range'),'bytes 0-1/33')
assert.equal(media.headers.get('x-private'),null); assert.match(media.headers.get('cache-control'),/private.*no-store/)
assert.equal(await media.text(),'ab')
current={...row,published_via:'quarantine'}
assert.equal((await play.GET(req,context)).status,404)
assert.equal((await play.POST(req,context)).status,404)
current=row
assert.equal((await play.POST(req,context)).status,204)
assert.equal(log.at(-1).name,'video_ready_email_watched')
assert.ok(!JSON.stringify(log).includes(key))
const playerPath = 'app/v/[id]/EmailPlayer.tsx'
const hero = load(read('components/library/CinemaHero.tsx'), {'@/components/NaLingua':{useNaLingua:()=>x=>x},'./cinema14.css':{}}).default
const episode = load(read('lib/proximoEpisodioLink.ts'),{
  '@/lib/navigation/reviewVideoRetry':{}, '@/lib/durationByEngine':{},
  '@/lib/growth/episodeInstructions':load(read('lib/growth/episodeInstructions.ts'),{'./filmDirections':load(read('lib/growth/filmDirections.ts'))}),
})
const pagePath='app/v/[id]/page.tsx'
const published = {status:'ok',video:{title:'Already public',playbackUrl:base+'/public.mp4',isIndexable:true,
  pageUrl:base+'/v/'+id,paragraphs:['Published story'],hashtags:['public'],thumbnailUrl:base+'/thumb.jpg',durationSeconds:16}}
const wrap=({children})=>children
const logoutPath = 'lib/auth/sairDaContaCliente.ts'
const playerDeps = {'@/components/library/CinemaHero':hero, '@/lib/auth/sairDaContaCliente':{}}
const player = load(read(playerPath), playerDeps).default
// Drive the actual timeupdate handler and read the re-rendered link, independently of the cursor.
const find = (node,type) => node?.type===type ? node :
  [node?.props?.children].flat().map(child=>child?.props && find(child,type)).find(Boolean)
function watchCheck(source) {
  const sent=[], ref={current:false}, doc={visibilityState:'visible'}
  let watched=false
  const react={useRef:()=>ref,useState:()=>[watched,v=>{watched=v}]}
  const component=load(source,{...playerDeps,react},{document:doc,fetch:async (...a)=>sent.push(a)}).default
  const draw=()=>component({id,title:row.title,next:'/studio',library:'/library'})
  const link=()=>find(draw(),'a').props.style
  assert.equal(link().background,'transparent')
  assert.match(link().border,/solid/)
  const update=find(draw(),'video').props.onTimeUpdate
  for (const [played,count,seeking=false,hidden=false] of [[0,0],[3,0,true],[3,0,false,true],[2.99,0],[3,1],[4,1]]) {
    doc.visibilityState=hidden?'hidden':'visible'
    update({currentTarget:{currentTime:10,seeking,played:{length:1,start:()=>0,end:()=>played}}})
    assert.equal(sent.length,count)
    assert.equal(link().background,count?'#ffb65b':'transparent')
  }
  assert.equal(sent[0][1].method,'POST')
}
watchCheck(read(playerPath))
for(const [a,b] of [['seconds < 3','seconds < 2'],['counted.current = true',''],['setWatched(true)',''],['background: watched','background: true']]){
  assert.throws(()=>watchCheck(mutate(read(playerPath),a,b)),assert.AssertionError)
}
const page = (src,component=player)=>load(src,{
  ...server,'next/navigation':{notFound:()=>{throw Error('404')},redirect:url=>{throw Error(url)}},
  'next/link':'a','@/lib/proximoEpisodioLink':episode,'@/components/library/CinemaHero':hero,'./EmailPlayer':component,
  '@/components/ReportFilm':none,'@/components/growth/MrrShareFooter':none,
  '@/components/PublicVideoCtaLink':{__esModule:true,default:wrap,PublicStory:wrap,StoryEditor:none},
  '@/lib/growth/impulsoFilmShare1112':{}, '@/lib/create/entry':{publicCreateCtaHref:()=>'/create/film?topic=public'},
  '@/lib/seo/dataDoVideo3112':load(read('lib/seo/dataDoVideo3112.ts')),
  './ShareVideoButton':none,'./PublicVideoPlayer':load(read('app/v/[id]/PublicVideoPlayer.tsx'),{'@/lib/frameFit':{}}).default,
  '@/lib/publicVideos':{getPublicVideoResult:async()=>published,metaDescriptionFor:()=> 'Public story',PUBLIC_BASE_URL:base},
  '@/lib/scriptLibrary':{getRelatedScripts:()=>({vertical:null,related:[]}),generateFromScriptHref:()=>'/generate'},
  '@/lib/freeTierOffer':{},'@/lib/credits/vitrine2701':{getFreeTierOffer:()=>({})},
  '@/lib/publicVideoRemix':{publicVideoRemixHref:()=>'/remix'},
  '@/lib/remixPaginas3110':{buildRemixHref:()=>'/remix',buildRemixStudioPath:()=>'/studio',remixEngineFromEngineUsed:()=> 'fast',remixDurationFrom:()=>15,remixEngineLabel:()=> 'Fast'},
  '@/lib/remixPaginas3110Server':{getPublicVideoEngineUsed:async()=>null},'./SharePageBeacon':none,
})
const live = page(read(pagePath))
const publicBytes=async p=>JSON.stringify(await p.generateMetadata(context))+'\n'+render(await p.default(context))
const baseline=await publicBytes(page(head(pagePath)))
assert.ok(baseline.includes('Published story') && baseline.includes('public.mp4'))
assert.equal(await publicBytes(live),baseline)
for (const ready of ['0',['1','1']]) {
  const ctx={...context,searchParams:{ready}}
  assert.equal(JSON.stringify(await live.generateMetadata(ctx))+'\n'+render(await live.default(ctx)),baseline)
}
assert.notEqual(await publicBytes(page(mutate(read(pagePath),'Full script','Full script changed').replace('The brief behind this video','Changed'))),baseline)
const privateContext={...context,searchParams:{ready:'1'}}
const meta=await live.generateMetadata(privateContext)
assert.ok(meta.robots.index===false && !meta.openGraph && !meta.twitter && meta.referrer==='no-referrer')
const privateHtml=render(await live.default(privateContext))
function safe(s) {
  for(const secret of [owner,account.email,String(account.credits),key,row.topic,row.script,row.video_url,storage,'public.mp4','Published story','application/ld+json']) assert.ok(!s.includes(secret))
  assert.ok(s.includes(row.title)&&s.includes('/v/'+id+'/play')&&s.includes('Play with sound'))
}
safe(privateHtml)
current={...row,title:account.email}
assert.ok(!render(await live.default(privateContext)).includes(account.email))
current=row
await assert.rejects(async()=>safe(render(await page(mutate(read(pagePath),'title={film.title}','title={film.url}')).default(privateContext))),assert.AssertionError)
cookies.get=()=>undefined
await assert.rejects(live.default(privateContext),/login\?redirect=/)
cookies.get=()=>cookie
const actions=[...privateHtml.matchAll(/href="(\/login\?redirect=[^"]+)"/g)].map(x=>new URL(redirect.resolveAuthRedirect(new URL(x[1],base).searchParams.get('redirect')),base))
assert.equal(actions[0].pathname,'/studio')
assert.equal(episode.filmeDeOrigemDoLink(actions[0].searchParams),id)
assert.equal(actions[0].searchParams.get('prompt'),episode.ideiaDeReserva(row.title))
assert.equal(actions[1].pathname,'/library')
assert.equal(actions[1].searchParams.get('v'),id)
const editor=load(read('lib/create/publicEditor.ts'),{
  './homeFilmSignupReceipt':{}, '@/lib/analytics':{}, './motorOpcional':{duracoesDoMotor:()=>[15]},
  '@/lib/growth/studioSimples':{motorDaCaixa:none}, '@/lib/analyzeLimits':load(read('lib/analyzeLimits.ts')),
  './validEditorFilmDraft':{}, './chegadaNaTelaNova2412':{}, './publicEditorRelease':{},
})
async function viewerCheck(src, logout=read(logoutPath)) {
  const steps=[]
  const signout=load(logout,{
    '@/lib/growth/emailFilmePronto':links,'@/lib/auth/sairDaConta':load(read('lib/auth/sairDaConta.ts')),
    '@/lib/supabase/client':{createClient:()=>({auth:{signOut:async()=>steps.push('local')}})},
    '@/lib/recreate/seuVideoDraft':{clearSeuVideoDraftsOnLogout:none}, '@/lib/recreate/flowDraft':{clearRecreateFlowDraft:none},
  },{window:{location:{replace:url=>steps.push(url)}},document:{cookie:''},setTimeout:()=>1,clearTimeout:none,
    fetch:async(url,init)=>steps.push(init.method+' '+url)})
  const component=load(read(playerPath),{...playerDeps,'@/lib/auth/sairDaContaCliente':signout}).default
  const p=page(src,component)
  try {
    viewer=account
    assert.equal(render(await p.default(privateContext)),privateHtml)
    viewer={id:other,email:'visitor@offline.test'}
    const tree=await p.default(privateContext)
    const html=render(tree)
    safe(html)
    assert.ok(html.includes('This film belongs to another account. Sign in to that one to save it.'))
    assert.doesNotMatch(html,/series_parent|Save it to your library|visitor@offline|\/login\?|\/library\?/)
    const props=find(tree,component).props
    const href=html.match(/href="([^"]+)"[^>]*>See what happens next<\/a>/)?.[1]
    assert.equal(href,props.next)
    const dest=new URL(href,base)
    assert.equal(dest.pathname,'/create/film')
    assert.deepEqual([...dest.searchParams],[['prompt',row.title]])
    assert.equal(editor.filmEntry(Object.fromEntries(dest.searchParams),false,false).text,row.title)
    const draw=load(read(playerPath),{...playerDeps,'@/lib/auth/sairDaContaCliente':signout,
      react:{useState:()=>[false,none],useRef:()=>({current:false})}}).default
    find(draw(props),'button').props.onClick()
    assert.deepEqual(steps,['POST /auth/signout'])
    await signout.sairDaConta()
    assert.deepEqual(steps,['POST /auth/signout','local','/login?redirect='+encodeURIComponent(links.emailFilmeNaLibrary(id))])
    return html
  } finally { viewer=null }
}
const otherHtml=await viewerCheck(read(pagePath))
await assert.rejects(viewerCheck(mutate(read(pagePath),'user?.id)','undefined)')),assert.AssertionError)
await assert.rejects(viewerCheck(mutate(read(pagePath),'prompt: film.title','prompt: film.title, series_parent: params.id')),assert.AssertionError)
await assert.rejects(viewerCheck(read(pagePath),mutate(read(logoutPath),'emailFilmeNaLibrary(id)',"'/library'")),assert.AssertionError)
function clarityCheck(tag,lib) {
  const rules=load(lib), path='/v/'+id
  const calls=[], stopped={current:false}
  let query='x=2&ready=1', armed=false
  const draw=load(tag,{
    'next/script':'script','@/lib/clarityTag':rules,
    'next/navigation':{usePathname:()=>path,useSearchParams:()=>new URLSearchParams(query)},
    react:{useEffect:f=>f(),useLayoutEffect:f=>f(),useRef:()=>stopped,useState:()=>[armed,x=>{armed=x}]},
  },{window:{clarity:action=>calls.push(action)}}).default
  const renderTag=()=>draw({projectId:'offline123'})
  assert.equal(renderTag(),null)
  assert.equal(armed,false)
  query=''
  renderTag()
  assert.ok(renderTag())
  query='ready=1'
  renderTag()
  assert.deepEqual(calls,['stop'])
  query='ready=0'
  renderTag()
  assert.deepEqual(calls,['stop','start'])
  assert.equal(rules.clarityAllowedPath(path+'?ready=1&ready=1'),true)
  assert.equal(rules.clarityAllowedPath('/pricing?ready=1'),true)
}
const tag=read('components/ClarityTag.tsx'), rules=read('lib/clarityTag.ts')
clarityCheck(tag,rules)
assert.throws(()=>clarityCheck(mutate(tag,'clarityAllowedPath(pathname)','clarityAllowedPath(path)'),rules),assert.AssertionError)
assert.throws(()=>clarityCheck(tag,mutate(rules,"ready[0] === '1'","ready[0] === '0'")),assert.AssertionError)
assert.throws(()=>clarityCheck(mutate(tag,"          clarity('stop')","          clarity('start')"),rules),assert.AssertionError)
const statusPath='app/api/compose/status/[renderId]/route.ts', cronPath='app/api/cron/finish-stranded-renders/route.ts'
const onceSrc=read('lib/lifecycle/sendReadyOnce1012.ts')
const fakeDB=()=>{
  const set=new Set()
  return {from:()=>({select(){return this},eq(){return this},update(){return this},in:async()=>({data:[]}),
    insert:async({id})=>set.has(id)?{error:{code:'23505'}}:(set.add(id),{})})}
}
const section=(s,start,end)=>{const i=s.indexOf(start);const j=s.indexOf(end,i);assert.ok(i>=0&&j>i,start);return s.slice(i,j)}
function senders(reader, subscriber, once=onceSrc){
  const status=reader(statusPath),cron=reader(cronPath), posts=[],m=mail(reader)
  const globals = {
    ...links,...m,...access,...load(once), user:{id:owner,email:'a@test.invalid'},readyEmailIsSubscriber:subscriber,
    topicFinal:row.topic,safeTopic:'topic',finalVideoUrl:row.video_url,safeVideoUrl:row.video_url,finalThumbUrl:row.thumbnail_url,
    shareVideoId:id,tituloDoFilme:row.title,renderId:row.render_id,APP_URL:base,FROM_EMAIL:'Service',RESEND_API_KEY:'dummy',
    readyFooter:{html:'<b>Episode 2</b>'},film15Offer:null,shareHtml:'Share',packHtml:'Posting pack',feedbackRowHtml:()=> 'Vote',regrasDoAviso:{},
    emailFooterText:()=> 'footer text',emailFooterHtml:()=> 'footer html',unsubscribeHeaders:()=>({'List-Unsubscribe':'legacy'}),
    fetch:async(_,opt)=>{posts.push(JSON.parse(opt.body));return new Response('{"id":"fake-12345"}')},
  }
  const statusFn = load('export async function status(mailDb){'+
    section(status,reader===head?'const curto2712 =':'const chave = !readyEmailIsSubscriber','const film15Offer =')+'\n'+
    section(status,'const filmeBotao = emailFilmeBotao','const mailDb = packAdmin')+
    section(status,'const emailRes = await sendReadyOnce','if (emailRes && !emailRes.ok)')+'}',{},globals).status
  const reserve=load(section(cron,'function readyMail2412(','\n}\n',).concat('\n}\n')+
    section(cron,'async function sendEmail(','\n}\n')+'\n}\nexport {readyMail2412,sendEmail}',{},globals)
  const rescue=async db=>{
    const simple=reader!==head&&!subscriber
    const mail=reserve.readyMail2412(globals.user.email,owner,row,row.video_url,globals.readyFooter,null,false,simple)
    await reserve.sendEmail(globals.user.email,owner,'fallback','text','html',{db,renderId:row.render_id},{mail,simples:simple})
  }
  const third=read('app/api/cron/send-video-ready/route.ts')
  const reminder=load('export async function reminder(admin){for(const video of videos){let skipped=0,sent=0;'+
    section(third,'const simple = Boolean(video.renderId)','const regras = regrasDe(lerRegra')+
    section(third,'const post = async (key?: string)','if (res.ok) {')+'}}',{},{
      ...globals, isSubscriberProfile:footer.isSubscriberProfile, prof:{has_paid:subscriber}, u:globals.user, email:globals.user.email,
      videos:[{...row,renderId:row.render_id,thumb:row.thumbnail_url}],
    }).reminder
  return {statusFn,rescue,reminder,posts}
}
const body=({subject,html,text})=>({subject,html,text})
async function messages(reader,subscriber){
  const run=senders(reader,subscriber)
  await run.statusFn(fakeDB()); await run.rescue(fakeDB())
  assert.equal(run.posts.length,2)
  return run.posts
}
// O terceiro envio conserva todos os helpers de texto, os links e o HTML do lembrete anterior.
const reminderPath='app/api/cron/send-video-ready/route.ts'
// Exercise the entire GET, including the delivery receipt, the six-hour gap and the outbound bytes.
const footer=load(read('lib/lifecycle/videoReadyFooter.ts'),{
  '@/lib/checkoutPricing':{}, '@/lib/lifecycle/trialEntryFee':{}, '@/lib/lifecycle/trialFilmPlans':{},
  '@/lib/seriesContinuation':load(read('lib/seriesContinuation.ts')), '@/lib/marketingPrice':{},
  '@/lib/library/filmName2312':names,'@/lib/ads/accessPublic':load(read('lib/ads/accessPublic.ts')),
  '@/lib/ads/offer':load(read('lib/ads/offer.ts')),
})
async function runNudge(src, hours=7, paid=true, withPack=false) {
  const ago=h=>new Date(now-h*3600000).toISOString()
  const delivery={user_id:owner,video_id:id,name:'video_ready_email_sent',metadata:{render_id:row.render_id},created_at:ago(hours)}
  const rows={videos:[{...row,created_at:ago(8)}],events:[delivery],
    profiles:[{id:owner,email:'film@offline.invalid',plan:paid?'creator':'free',has_paid:paid,video_credits:paid?12:null}]}
  const posts=[],events=[]
  let packs=0
  const admin={from:()=>({
    select(){return this},eq(){return this},update(){return this},in:async()=>({data:[delivery]}),
    insert:async e=>{events.push(e);return {}},
  })}
  const route=load(src,{
    ...server,'@/lib/supabase/readAll':{readAll:async(_,opts)=>({data:rows[opts.table]})},
    '@/lib/lifecycle/sendReadyOnce1012':load(onceSrc),'@supabase/supabase-js':{createClient:()=>admin},
    '@/lib/lifecycle/freshFetch':{},'@/lib/lifecycle/skipStamp':{},'@/lib/lifecycle/videoReadyFooter':paid ? footer : {...footer,videoReadyFooterFromRows:()=>({})},
    '@/lib/emailSuppression':{emailFooterHtml:()=>'<i>Footer</i>',emailFooterText:()=> 'Footer',unsubscribeHeaders:()=>({'List-Unsubscribe':'offline'})},
    '@/lib/lifecycle/suppression':{loadLifecycleSuppression:async()=>({isSuppressed:()=>false,degraded:false})},
    '@/lib/credits/filmeNaCompra2612':{numerosDoRodape:()=>({})},
    '@/lib/credits/regraDaConta2701':{regrasParaTexto:none,regrasDe:()=>({})},
    '@/lib/publishPackServer':{garantirPacote:async(_db,_user,_video,opts)=>{
      packs++
      if(withPack) return {}
      opts.onFalha('offline')
      return null
    }},
    '@/lib/publishPackEmail':{packEmailHtml:()=>'',packEmailText:()=>''},
    '@/lib/videoShareLink':{publishHref:()=>base+'/publish',unpublishHref:()=>base+'/undo'},
    '@/lib/filmFeedback':{feedbackRowHtml:()=> 'Vote',feedbackRowText:()=> 'Vote'},
    '@/lib/growth/filmReady60s':{film60UpsellEligible:()=>false},'@/lib/growth/filmCompleteCopy':{},'@/lib/growth/filmComplete':{},
  },{
    process:{env:{...env,CRON_SECRET:'offline',RESEND_API_KEY:'offline',KINEO_LIFECYCLE_EMAILS_ENABLED:'true'}},
    fetch:async(url,options)=>{posts.push({url,...options});return new Response('{}')},console:{...console,log:none},
  })
  const response=await route.GET({headers:new Headers({authorization:'Bearer offline'})})
  assert.equal(response.status,200)
  return {result:await response.json(),events,packs,posts}
}
const previous=await runNudge(head(reminderPath))
async function checkNudge(src) {
  const {result,events,packs,posts}=await runNudge(src)
  assert.equal(result.sent,1)
  assert.equal(result.skipped,0)
  assert.equal(posts.length,1)
  assert.deepEqual(posts,previous.posts)
  assert.equal(packs,1)
  assert.equal(events.find(e=>e.name==='publish_pack_unavailable')?.metadata.reason,'offline')
  const nudge=events.find(e=>e.name==='video_ready_nudge_sent')
  assert.equal(nudge?.metadata.footer,'subscriber_next')
  assert.equal(nudge?.metadata.second_touch,true)
}
const reminderSrc=read(reminderPath)
await checkNudge(reminderSrc)
assert.equal((await runNudge(reminderSrc,5)).posts.length,0)
assert.equal((await runNudge(reminderSrc,7,true,true)).events.some(e=>e.name==='publish_pack_unavailable'),false)
const free=await runNudge(reminderSrc,7,false)
assert.equal(free.packs,0)
assert.deepEqual(free.posts,[])
assert.deepEqual(free.events,[])
await assert.rejects(checkNudge(mutate(reminderSrc,'simple && video.renderId ?','video.renderId ?')),assert.AssertionError)
await assert.rejects(checkNudge(mutate(reminderSrc,'Watch &amp; download','Watch')),assert.AssertionError)
const reminderCopy=src=>section(src,'function escapeHtmlText(', 'export async function GET(')
const originalReminder=reminderCopy(head(reminderPath))
assert.equal(reminderCopy(read(reminderPath)),originalReminder)
assert.notEqual(reminderCopy(mutate(read(reminderPath),'video_ready_next','another_campaign')),originalReminder)
const subscriber=await messages(read,true)
assert.equal(JSON.stringify(subscriber),JSON.stringify(await messages(head,true)))
const changedSubscriber=await messages(p=>p===mailPath?mutate(read(p),'width="230"','width="229"'):read(p),true)
assert.notEqual(JSON.stringify(changedSubscriber),JSON.stringify(subscriber))
assert.ok(subscriber[0].html.includes('Episode 2')&&subscriber[1].headers['List-Unsubscribe'])
const simple=await messages(read,false)
assert.deepEqual(body(simple[0]),body(simple[1]))
const changedCron=await messages(p=>p===cronPath?mutate(read(p),'chave,\n    appUrl: APP_URL','chave: null,\n    appUrl: APP_URL'):read(p),false)
assert.notDeepEqual(body(changedCron[0]),body(changedCron[1]))
assert.ok(simple.every(m=>!m.headers))
const example=simple[0]
assert.equal(example.subject,'Your film is ready: '+row.title)
assert.doesNotMatch(example.html+example.text,/background|table|button|download|footer|episode 2|share|vote|posting pack|\.mp4/i)
const urls=[...example.html.matchAll(/(?:href|src)="([^"]+)"/g)].map(m=>m[1].replaceAll('&amp;','&'))
assert.deepEqual(urls,[links.emailFilmeHref(base,id,null,'library')+'&k='+key,urls[0],row.thumbnail_url])
assert.ok(example.text.includes(urls[0]) && example.text.endsWith('Kineo'))
const race=async source=>{
  const run=senders(read,false,source),store=fakeDB()
  await Promise.all([run.statusFn(store),run.rescue(store),run.rescue(store),run.reminder(store)])
  await run.reminder(store)
  assert.equal(run.posts.length,1)
}
await race(onceSrc)
const lastResort=senders(read,false)
await lastResort.reminder(fakeDB())
assert.deepEqual(body(lastResort.posts[0]),body(example))
await assert.rejects(race(mutate(onceSrc,'if (claim.error) {','if (false) {')),assert.AssertionError)
assert.equal(read(cronPath).split("if (simples) await admin.from('events').insert(readyStamps(").length,3)
const stamp=load('export '+section(read(cronPath),'function readyStamps(', 'async function sendEmail('),{},
  {STATUS_READY_STAMP:'video_ready_email_sent',VOLTA_EMAIL_3012:email.VOLTA_EMAIL_3012})
for(const name of ['stranded_ready_sent','stranded_fast_ready_sent']){
  const rows=stamp.readyStamps(name,'g',owner,id,row.render_id,'fake-12345')
  assert.equal(rows.filter(r=>r.metadata.resend_id).length,1)
  assert.equal(rows[1].name,'video_ready_email_sent')
  assert.equal(rows[1].metadata.video_id,id)
  assert.equal(rows[1].metadata.email_version,'volta_pelo_email_3012_v1')
}
assert.equal(read(cronPath).split('const simples = !readyIsSubscriber(prof)').length,3)
assert.ok(read('app/api/events/route.ts').includes("'video_ready_email_watched'"))
console.log('OK · click headers, source fallback, stream, CTA at 3s, public/private SSR, Clarity, switch account, film entry, 8h/7h subscriber bytes, sender race and mutants')

// Synthetic, local-only rendering. Remove every provider URL and all signed parameters.
if(process.argv.includes('--preview')){
  const dir='docs/semana-3/volta-pelo-email-3012'
  fs.mkdirSync(dir,{recursive:true})
  const frame='data:image/webp;base64,'+fs.readFileSync('public/posters/galeria/raposa-lanterna.webp').toString('base64')
  const html=(title,css,body)=>'<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>'+title+'</title><style>body{margin:0}'+css+'</style><body>'+body+'</body></html>'
  const save=(name,data)=>{
    for(const secret of [owner,key,id,storage,'private@offline.test','https://'])assert.ok(!data.includes(secret),secret)
    fs.writeFileSync(dir+'/'+name+'.html',data+'\n')
  }
  const letter=content=>html(example.subject,'body{max-width:680px;margin:0 auto;padding:24px 18px 44px;color:#202124;font:16px/1.48 Arial,sans-serif}h1.subject{font:normal 23px/1.35 Arial;margin:0 0 24px}a{color:#1558b0}.by{margin:0 0 22px;font-size:14px}.by span{display:block;color:#61666a;font-size:13px}img{display:block}', '<h1 class="subject">'+example.subject+'</h1><div class="by"><b>Kineo</b><span>to me</span></div>'+content.replaceAll(row.thumbnail_url,frame).replace(/href="[^"]+"/g,'href="pagina.html"'))
  const after=letter(example.html)
  const before=letter(mail(head).emailFilme2412({
    appUrl:base, videoId:id,title:row.title,frameUrl:row.thumbnail_url,rawUrl:row.video_url,
    depois:'<p>Continue the story in your next episode.</p><p>Share your film</p><p>Ready to post</p><p>One lantern, one little fox and a sky with no moon. #shortfilm #animation</p><p>Did this film match what you asked for? &nbsp; 👍 Yes &nbsp; 👎 Not really</p><p>Kineo</p>',
  }).html)
  const snapshot=markup=>html(row.title+' · Kineo',read('components/library/cinema14.css')+'body{background:#0e1013}a,button{pointer-events:none}',markup
    .replace(/<video .*?<\/video>/,'<video poster="'+frame+'" muted playsinline></video>').replaceAll(/href="[^"]*"/g,'href="#"'))
  const screen=snapshot(privateHtml)
  const otherScreen=snapshot(otherHtml)
  const prior=p=>execFileSync('git',['show','3f4b564dca65f7cd39c2cfdf6ed92ce387ebbd73:'+p],{encoding:'utf8'})
  const previousPage=page(prior(pagePath),load(prior(playerPath)).default)
  const oldScreen=snapshot(render(await previousPage.default(privateContext)))
  const viewed=load(read(playerPath),{...playerDeps,react:{...require('react'),useState:()=>[true,none]}}).default
  const watchedScreen=snapshot(render(await page(read(pagePath),viewed).default(privateContext)))
  const login=html('Kineo', 'body{background:#0e1013;color:#fff;font:16px/1.45 Arial;padding:10vw 16px}main{max-width:360px;margin:auto}p{background:#25282d;border-radius:14px;padding:15px;text-align:center}h1{font-size:28px}', '<main>Kineo<h1>Sign in to Kineo</h1><p>Continue with Google</p><p>Continue with Apple</p><p>Continue with Microsoft</p><p>Continue with email</p></main>')
  const pair=(label,a,b,w)=>'<section><h2>'+label+' · '+w+' px</h2><div>'+[a,b].map((body,i)=>'<figure><figcaption>'+(i?'Depois':'Antes')+'</figcaption><iframe sandbox width="'+w+'" height="840" title="'+label+'" srcdoc="'+body.replaceAll('&','&amp;').replaceAll('"','&quot;')+'"></iframe></figure>').join('')+'</div></section>'
  save('aviso',after)
  save('pagina',screen)
  save('pagina-antes',oldScreen)
  save('pagina-3s',watchedScreen)
  save('pagina-outra-conta',otherScreen)
  save('comparacao',html('Volta pelo e-mail · 30/12','body{background:#e7e6e2;color:#212329;font:15px/1.5 Arial;padding:24px}div{display:flex;gap:22px;overflow:auto}figure{margin:0}figcaption{font-weight:bold;padding-bottom:8px}iframe{border:0;background:white}section{padding-bottom:24px}', '<h1>Volta pelo e-mail</h1><p>Exemplo fictício sem sessão. Antes, os blocos do aviso e o login são ilustrativos. Depois, o corpo e a página vêm do código com um quadro estático.</p>'+[390,1366].map(w=>pair('Aviso',before,after,w)+pair('Ao abrir',login,screen,w)+pair('Volta 2 · primeiro toque',oldScreen,screen,w)+pair('Três segundos de filme',screen,watchedScreen,w)+pair('Outra conta',oldScreen,otherScreen,w)).join('')).replace('lang="en"','lang="pt-BR"'))
}

