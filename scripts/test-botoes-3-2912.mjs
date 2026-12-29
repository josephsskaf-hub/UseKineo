// Render the actual dashboard branch, header, shortcuts and tabs without Next, SDKs or network.
import assert from 'node:assert/strict'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { readFileSync } from 'node:fs'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const roles = {
  '/referral':null, '/affiliate':null, '/my-videos':'Library', '/history':'Library',
  '/kids-cartoon':'Cartoon', '/audio':null, '/animate':null, '/avatar':'Film', '/video':'Film',
  '/thumbnail-generator':null, '/templates':null, '/viral-now':null, '/channel':null,
  '/spaces':null, '/autopilot':null, '/v2':'Film', '/ads/v2':'Ads', '/ads/new':'Ads',
  '/ads/team':'Ads', '/ads/team/join':'Ads',
}
const shell = 'app/(dashboard)/DashboardShell.tsx'
const rule = 'lib/create/molduraNova.ts'
const h = React.createElement
const text = p => readFileSync(p,'utf8').replace(/\r\n/g,'\n')
const tag = name => ({children})=>h('div',{'data-probe':name},children)
function exercise(change) {
  let path, signedIn, matched = false
  const source = (p,s) => {
    if (change?.[0] !== p) return s
    assert.equal(s.split(change[1]).length, 2, 'anchor')
    matched = true
    return s.replace(change[1],change[2])
  }
  const pure = createOfflineLoader({source})
  const mocks = {
    '@/components/Maestro2912': { useTelaCoordenada: () => false },
    react:React, 'next/link':({children,...props})=>h('a',props,children),
    'next/navigation':{usePathname:()=>path, redirect:url=>{throw Error(url)}},
    '@/components/InterfaceLanguage':{UiLabel:({children})=>children, useUiCopy:()=>s=>s},
    '@/components/AccountActorContext':{useAccountActor:()=>signedIn?'u':null},
    '@/components/AccountMenuScope':{useAccountMenuScope:()=>null},
    '@/components/KineoBolt':{KineoBrandIcon:()=>null},
    '@/lib/siteNovoContext':{useSiteNovoActive:()=>false},
    '@/lib/create/useCreateNavigationVisibility':{useCreateNavigationVisibility:()=>({showClip:false,showRecreate:false})},
    '@/lib/engineLaunch':{AVATAR_PUBLIC:true}, '@/lib/ui/libraryMedia':{},
    '@/components/billing/BuyCreditsEntry':tag('buy'),
    './CreateNavConta':tag('account'),
  }
  function mount(file) {
    const out = ts.transpileModule(source(file,text(file)),{compilerOptions:{
      module:ts.ModuleKind.CommonJS, jsx:ts.JsxEmit.React, target:ts.ScriptTarget.ES2022, esModuleInterop:true,
    }}).outputText
    const exports={}
    Function('exports','React','require',out)(exports,React,k=>{
      if (k.endsWith('.css')) return {}
      if (k in mocks) return mocks[k]
      if (k.startsWith('@/components/')) return tag(k.split('/').at(-1))
      if (k.startsWith('@/lib/')) return pure(k)
      throw Error(k)
    })
    return exports
  }
  for (const k of ['LibraryTab','CreateTabs','AtalhosDaMoldura','CreateMolduraTopo']) {
    const mod = mount('components/create/'+k+'.tsx')
    mocks[k==='CreateMolduraTopo'?'@/components/create/'+k:'./'+k] = mod
  }
  const page = mount(shell).default
  const routes = pure(rule)
  assert.throws(()=>mount('app/(dashboard)/referral/page.tsx').default(),{message:'/account?tab=earn'},'earn')
  assert.match(text('app/(dashboard)/account/page.tsx'),/!user && typeof tab[\s\S]*?'earn'[\s\S]*?encodeURIComponent\('\/account\?tab=' \+ tab\)/)
  assert.match(text('lib/supabase/middleware.ts'),/has\('tools'\)[\s\S]*?pathname \+ request.nextUrl.search/)
  for (path of Object.keys(roles)) {
    assert.ok(routes.usaMolduraNova(path),'route '+path)
    for (signedIn of [true,false]) {
      const html = renderToStaticMarkup(h(page,{isLoggedIn:signedIn,userEmail:'',isPro:false,generationsUsed:0},'Page content'))
      assert.doesNotMatch(html,/Sidebar|MobileNav|TopBar|h-screen|overflow-hidden/)
      assert.match(html,/data-dashboard-moldura="nova"/)
      const nav = html.match(/<nav class="ct-tabs"[\s\S]*?<\/nav>/)?.[0]
      assert.ok(nav)
      const active = (nav.match(/aria-current="page"[^>]*>(?:<span>)?([^<]+)/) || [])[1] || null
      assert.equal(active,!signedIn && roles[path]==='Library'?null:roles[path],'active '+path)
      assert.equal(html.includes('href="/login?redirect='+encodeURIComponent(path)+'"'),!signedIn,'login')
      for (const target of ['/library','/pricing','/spaces','/made-with-kineo']) assert.ok(html.includes('href="'+target+'"'),'shortcut '+target)
      const probe = id => html.includes('data-probe="'+id+'"')
      for (const id of ['buy','account','CaixaDePresente0511','WelcomeOfferModal','Creator30OfferModal']) assert.equal(probe(id),signedIn,id)
      for (const id of ['AnnualWelcomeBar','CreditRebaseBanner','AvatarLaunchBanner','AffiliateFirstClickNudge','BlackFridayBanner']) assert.ok(probe(id),id)
      assert.match(html,/Page content<\/main>/)
    }
  }
  for (const route of ['/ads/producao','/baby-podcast','/conferencia-receita','/audiox','/ads/team/private','/admin','/accounting']) assert.equal(routes.usaMolduraNova(route),false,'neighbor')
  if(change) assert.ok(matched,'missing anchor')
}
exercise()
for (const [file,from,to,expected] of [
  [rule,"'/affiliate', ","",/route \/affiliate/],
  [rule,"return 'cartoon'","return 'film'",/active \/kids-cartoon/],
  [shell,'signedIn={isLoggedIn} path','signedIn={true} path',/login/],
  [shell,'<AffiliateFirstClickNudge pathname={pathname} isLoggedIn={isLoggedIn} /></WorkspaceSecondaryNotice>\n        {children}', '</WorkspaceSecondaryNotice>\n        {children}',/AffiliateFirstClickNudge/],
  ['app/(dashboard)/referral/page.tsx','?tab=earn','?tab=profile',/earn/],
]) assert.throws(()=>exercise([file,from,to]),expected)
console.log('PASS 20 pages, visitor/member, current tabs, shortcuts, notices, return after login, five counterproofs')
