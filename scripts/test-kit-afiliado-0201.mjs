// Offline: real React page, admin handlers, pagination and collector, fake clock/DB/transport.
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import { readFileSync } from 'node:fs'
import React from 'react'
import jsx from 'react/jsx-runtime'
import { renderToStaticMarkup } from 'react-dom/server'
import ts from 'typescript'

const read = file => readFileSync(file, 'utf8')
const paths = {
  kit: 'lib/affiliateKit0201.ts', card: 'components/affiliate/AffiliateKit0201.tsx',
  page: 'app/(dashboard)/affiliate/page.tsx', mail: 'lib/affiliateKitEmail0201.ts',
  route: 'app/api/admin/affiliate-kit-0201/route.ts', sink: 'app/api/events/route.ts',
  css: 'components/affiliate/affiliate-kit-0201.css', middleware: 'lib/supabase/middleware.ts',
  callback: 'app/auth/callback/route.ts',
}
const source = Object.fromEntries(Object.entries(paths).map(([key, file]) => [key, read(file)]))
const cache = new Map()
function load(code, mocks = {}, globals = {}) {
  if (!cache.has(code)) cache.set(code, ts.transpileModule(code, {
    fileName: 'test.tsx', compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText)
  const out = {}
  const scope = {
    require: id => {
      if (id.endsWith('.css')) return {}
      assert.ok(Object.hasOwn(mocks, id), 'missing stub ' + id)
      return mocks[id]
    },
    exports: out, fetch: () => assert.fail('network disabled'), process: { env: {} }, ...globals,
  }
  Function(...Object.keys(scope), cache.get(code))(...Object.values(scope))
  return out
}
const libs = { 'node:crypto': crypto, react: React, 'react/jsx-runtime': jsx, 'next/link': { default: 'a' },
  'next/server': { NextResponse: Response }, '@/lib/analytics': { trackEvent() {} } }
for (const p of ['affiliateCommission','affiliateCode','affiliateDestinations','internalAccounts','ui/affiliatePresentation',
  'growth/affiliateNextMission','growth/affiliateWidget','affiliateViewsOffer','supabase/readAll']) {
  libs['@/lib/' + p] = load(read('lib/' + p + '.ts'), { ...libs, '../serverEvents': {} })
}
libs['@/components/affiliate/PartnerOverview'] = load(read('components/affiliate/PartnerOverview.tsx'), libs)
libs['@/components/affiliate/AffiliateProgramLanding'] = { default: () => 'program' }
const postStats = load(read('lib/affiliatePostStats.ts'), libs)
const link = 'https://www.usekineo.com/a/ABCD2345'
const films = ['bears-pie','bears-snow','bear-light']
const destination = '/affiliate?kit=1'
const origin = 'https://www.usekineo.com'
function liveKit(src) {
  const kit = load(src.kit, libs)
  const folder = 'https://cqqukkvjjrguayiyjvhh.supabase.co/storage/v1/object/public/user-footage/e92d81bf-0068-46c3-8de7-1f67e2006756/clip-'
  assert.deepEqual(kit.availableKitFilms.map(f => [f.id,f.url,f.poster]), [
    ['bears-pie',folder+'1798866309521.mp4',folder+'1798866314566.jpg'],
    ['bears-snow',folder+'1798866316523.mp4',folder+'1798866320948.jpg'],
  ])
  const card = load(src.card, { ...libs, '@/lib/affiliateKit0201': kit })
  const html = renderToStaticMarkup(React.createElement(card.default, { baseLink: link, rate:'30%' }))
  assert.equal(html.split('Choose another film')[1].match(/<button/g)?.length, 1)
  assert.doesNotMatch(html, /Lantern|bear-light/)
  assert.match(src.css, /\.ak-options button:only-of-type\s*\{\s*grid-column: 1 \/ -1/)
}

function kitScroll(src) {
  for (const search of ['', '?kit=0', '?kit=1']) {
    for (const collapsed of [false,true]) {
      let calls = 0, open = !collapsed, effect
      const root = { current: { scrollIntoView: () => { calls++ } } }
      const guard = { current:false }
      const kit = load(src.kit,libs)
      const card = load(src.card, { ...libs, '@/lib/affiliateKit0201':kit, react:{
        useEffect:fn=>{effect=fn}, useRef:value=>value===null?root:guard,
        useState:value=>typeof value==='boolean'?[open,v=>{open=v}]:[value,()=>{}],
      } }, { window:{location:{search}} })
      const render = () => {
        const tree = card.default({baseLink:link,rate:'30%',collapsed})
        effect()
        effect() // Strict Mode
        return tree
      }
      render()
      const tree = render()
      assert.equal(open, !collapsed || search==='?kit=1')
      if (collapsed && open) {
        tree.props.children[0].props.onClick()
        render()
        assert.equal(open,false)
      }
      assert.equal(calls,search==='?kit=1'?1:0)
    }
  }
  assert.doesNotMatch(src.card,/\.focus\(/)
}

async function loginReturn(src) {
  // Run the page's initial fetch with and without the email query.
  let redirected
  for (const search of ['', '?kit=0', '?other=1', '?kit=1']) {
    redirected = undefined
    const effects = []
    const page = load(src.page, { ...libs, '@/components/affiliate/AffiliateKit0201': {},
      react: { ...React, useEffect: fn => effects.push(fn) } }, {
      window:{location:{search,replace:target=>{redirected=target}}},
      fetch:async()=>Response.json({offer:{}},{status:401}),
    })
    renderToStaticMarkup(React.createElement(page.default))
    effects[0]()
    await new Promise(resolve => setImmediate(resolve))
    assert.equal(redirected, search === '?kit=1' ? '/login?redirect='+encodeURIComponent(destination) : undefined)
  }
  const login = new URL(redirected, origin)
  const auth = load(read('lib/authRedirect.ts'))
  const idea = load(read('lib/growth/ideiaPousaNoStudio.ts'))
  const loginPage = read('app/(auth)/login/page.tsx')
  const getRedirect = load('export '+loginPage.match(/function getRedirect\(\): string \{[^]*?\n\}/)[0],
    {}, {window:{location:login},resolveAuthRedirect:auth.resolveAuthRedirect}).getRedirect
  assert.match(loginPage, /window\.location\.assign\(destinoDaIdeia\(destination\)\)/)
  assert.equal(idea.destinoDaIdeia(getRedirect()), destination)
  assert.match(loginPage, /<GoogleSignInButton redirectTo=\{getRedirect\(\)\}/)
  let oauth
  const google = load(read('components/GoogleSignInButton.tsx'), {
    ...libs, react:{useState:()=>[false,()=>{}]},
    '@/components/auth/LastUsed':{default:()=>null},
    '@/lib/auth/inAppBrowser':{isInAppBrowser:()=>false},
    '@/lib/auth/lastSignIn':{rememberLoginTry:()=>{}},
    '@/components/auth/useGuestReturn':{useAccountCopy:()=>({words:()=>''})},
    '@/lib/growth/signupLandingSession':load(read('lib/growth/signupLandingSession.ts'),{'./checkoutAuthSessionBridge':{}}),
    '@/lib/supabase/client':{createClient:()=>({auth:{signInWithOAuth:async args=>{oauth=args;return {}}}})},
    '@/lib/authAnalytics':{trackCheckoutAuthStep:()=>{}},
  },{window:{location:login}})
  await google.default({redirectTo:getRedirect()}).props.onClick()
  assert.equal(oauth.provider,'google')
  const googleReturn = new URL(oauth.options.redirectTo)
  assert.equal(googleReturn.pathname,'/auth/callback')
  assert.equal(googleReturn.searchParams.get('next'),destination)
  googleReturn.searchParams.set('code','fake')
  const middleware = load(src.middleware, {
    '@/lib/authRedirect':auth, 'next/server':{NextResponse:{next:()=>({}),redirect:url=>url}},
    '@supabase/ssr':{createServerClient:()=>({auth:{getUser:async()=>({data:{user:{id:'owner'}}})}})},
  })
  login.clone=()=>new URL(login)
  assert.equal((await middleware.updateSession({nextUrl:login})).href, origin+destination)

  const mocks = Object.fromEntries([...src.callback.matchAll(/from '([^']+)'/g)].map(m=>[m[1],{}]))
  for (const signup of [false,true]) {
    const user={id:'owner',created_at:'2026-12-01',last_sign_in_at:signup?'2026-12-01':'2027-01-02'}
    const callback = load(src.callback, {
      ...mocks,...libs,'@/lib/authRedirect':auth,'@/lib/growth/ideiaPousaNoStudio':idea,
      'next/headers':{cookies:()=>({get:()=>undefined})},
      '@/lib/supabase/server':{createClient:()=>({auth:{exchangeCodeForSession:async()=>({data:{user}})}})},
      '@/lib/growth/checkoutOAuthFailureHandoff':{buildCheckoutOAuthFailureHandoff:()=>({})},
      '@/lib/growth/checkoutAuthSessionBridge':{normalizeEventSessionId:()=>null},
      '@/lib/growth/landingUtmAllowlist':{removeIncompleteBusinessAgentTag:p=>p},
      '@/lib/growth/signupLandingSession':{signupLandingCookie:()=>null,signupLandingFromCookies:()=>null},
      '@/lib/serverEvents':{writeServerEvent:async()=>{}},'@/lib/siteNovoSplit0812':{siteNovoMetadata:()=>({})},
      '@/lib/reverseTrial':{maybeActivateReverseTrial:async()=>{}},'@/lib/freeFilmPolicy':{paisDoRequest:()=>null},
      '@/lib/trialFingerprint':{trialFingerprintFromHeaders:()=>null},
      '@/lib/affiliateSignupFinalization':{finalizeAffiliateSignupAttribution:async()=>({})},
      '@/lib/create/homeFilmSignupReceipt':{homeFilmDraftFromPath:()=>null},
    })
    const response=await callback.GET(new Request(googleReturn))
    const url=new URL(response.headers.get('location'))
    assert.equal(url.href,origin+destination+(signup?'&signup=1':''))
  }
}
function catalogue(src, count) {
  let i = 0
  const fixture = src.kit.replace(/_URL = (['"]).*?\1/g, () =>
    i++ < count ? `_URL = '/film-${i}.mp4'` : "_URL = ''")
  assert.equal(i, 3)
  return load(fixture, libs)
}
function panel(src) {
  for (const action of ['viewed', 'downloaded', 'copied']) {
    assert.ok(src.card.includes(`trackClosedEvent('affiliate_kit_${action}', { film_id: film.id })`))
  }
  const kit = catalogue(src, 3)
  const card = load(src.card, { ...libs, '@/lib/affiliateKit0201': kit })
  function render(rate, signups, member = true, guest = false, status = 'active') {
    const values = [{ isAffiliate: member, link, affiliate: { status, commission_rate: rate, code: 'ABCD2345' },
      stats: { clicks: 8, signups, paid: 0 } }, false, guest]
    const page = load(src.page, { ...libs, '@/components/affiliate/AffiliateKit0201': card,
      react: { ...React, useState: v => React.useState(values.length ? values.shift() : v) } })
    return renderToStaticMarkup(React.createElement(page.default))
  }
  for (const rate of [.3, .4]) {
    const html = render(rate, 0)
    assert.ok(html.includes('Your first post is ready') && html.indexOf('Your first post is ready') < html.indexOf('Affiliate dashboard'))
    assert.ok(html.includes(rate * 100 + '% recurring commission'))
    assert.match(html, /Download film/)
    assert.match(html, /Copy caption and link/)
    assert.match(html, /ABCD2345\?to=video&amp;p=bears-pie/)
  }
  const folded = render(.4, 1)
  assert.ok(folded.indexOf('Your first post is ready') > folded.indexOf('Affiliate dashboard'))
  assert.match(folded, /aria-expanded="false"/)
  assert.doesNotMatch(folded, /Download film/)
  for (const html of [render(.3,0,false), render(.3,0,false,true), render(.3,0,true,false,'pending')])
    assert.doesNotMatch(html, /affiliate-film-kit/)
  assert.equal(catalogue(src, 1).availableKitFilms.length, 1)
  assert.equal(catalogue(src, 0).availableKitFilms.length, 0)
  const emptyCard = load(src.card, { ...libs, '@/lib/affiliateKit0201': catalogue(src, 0) })
  assert.equal(renderToStaticMarkup(React.createElement(emptyCard.default, { baseLink: link })), '')
  assert.deepEqual(kit.availableKitFilms.map(f => f.id), films)
  for (const [i, film] of kit.availableKitFilms.entries()) {
    const text = kit.kitCaption(film, link)
    assert.ok(text.startsWith('Ad — I may earn a commission if you subscribe through my link.\n\n'))
    assert.ok(text.includes(['room for pie', 'snowball', 'little light'][i]))
    assert.ok(text.endsWith('An original AI cartoon by Kineo. Turn your own idea into a short film here: ' + link + '?to=video&p=' + film.id))
    const url = new URL(text.split(' ').at(-1))
    const nowMs = Date.parse('2027-01-02T00:00:00Z')
    const report = postStats.buildAffiliateLinkStats({
      affiliateId:'partner', nowMs, sources:[], referrals:[], filmUserIds:[],
      clicks:[{ affiliate_id:'partner', landing_path:url.pathname + url.search, referrer:null,
        user_agent:'Mozilla/5.0', created_at:new Date(nowMs).toISOString() }],
    })
    assert.equal(report.rows[0].post, film.id)
    assert.equal(report.rows[0].clicks, 1)
    assert.doesNotMatch(text, /made from one prompt/i)
    assert.equal(kit.kitCaption(film, 'bad'), '')
  }
}

const day = 86400000
const start = Date.parse('2027-01-02T12:00:00Z')
function fixture(src, ready = true) {
  const mail = load(src.mail, libs)
  const env = { RESEND_API_KEY: 'fake', NEXT_PUBLIC_SUPABASE_URL: 'mock', SUPABASE_SERVICE_ROLE_KEY: 'fake' }
  const state = { env, now: start, sent: [], admin: true, fail: false }
  const partners = Array.from({ length: 12 }, (_, i) => ({
    id: 'a'+i, user_id: 'u'+i, code: 'ABCD2345', status: i===5?'pending':'active',
    email: i === 6 ? 'test-internal@example.org' : 'person'+(i===9?0:i)+'@example.org',
    created_at: i%2 ? '2026-10-01' : '2026-11-01', commission_rate: .3,
  }))
  const tables = state.tables = {
    affiliates: partners, affiliate_referrals: [{id:'r',affiliate_id:'a4'}], events: [],
    profiles: partners.map((p,i)=>({id:p.user_id,email:p.email,email_opted_out:i===7||i===11})),
  }
  partners[10].status = 'suspended'
  const db = {
    auth: { admin: { getUserById: async id => ({data:{user:{id,email:partners.find(p=>p.user_id===id).email,user_metadata:{full_name:'Sam Example'}}}}) } },
    from(table) {
      let rows = tables[table]
      return {
        select(){return this}, order(){return this},
        eq(k,v){rows=rows.filter(r=>r[k]===v);return this},
        in(k,v){rows=rows.filter(r=>v.includes(r[k]));return this},
        range(a,b){return {data:rows.slice(a,b+1)}}, maybeSingle(){return {data:rows[0]??null}},
        insert(row) {
          if (row.id && rows.some(r=>r.id===row.id)) return {error:{code:'23505'}}
          rows.push({...row,created_at:new Date(state.now).toISOString()})
          return {error:null}
        },
      }
    },
  }
  const mocks = {
    ...libs, '@/lib/affiliateKit0201':catalogue(src,ready?3:0), '@/lib/affiliateKitEmail0201':mail,
    '@/lib/internalAccounts':{isConfirmedFounder:()=>state.admin}, '@supabase/supabase-js':{createClient:()=>db},
    '@/lib/supabase/server':{createClient:()=>({auth:{getUser:async()=>({data:{user:{id:'staff'}}})}})},
    '@/lib/lifecycle/suppression':{loadLifecycleSuppression:async()=>({isSuppressed:id=>id==='u8',degraded:state.degraded})},
    '@/lib/emailSuppression':{emailFooterText:id=>'\nUnsubscribe '+id,emailFooterHtml:id=>'<a>Unsubscribe '+id+'</a>',unsubscribeHeaders:id=>({'List-Unsubscribe':id})},
    '@/lib/email/quota':{claimEmailSlot:async()=>({allowed:true}),recordResendResponse:async()=>{}},
  }
  const globals = {
    process:{env}, Date:class extends Date {static now(){return state.now}}, setTimeout:fn=>fn(),
    fetch:async (url,opts)=>{
      const body=JSON.parse(opts.body)
      state.sent.push(body)
      if (state.fail) throw new Error('timeout')
      return {ok:true,status:200}
    },
  }
  const api=load(src.route,mocks,globals)
  state.get=()=>api.GET()
  state.post=(origin='https://fixture.test')=>api.POST({headers:new Headers({origin}),nextUrl:new URL('https://fixture.test/')})
  state.mail=mail
  state.collect=async(name,film_id)=>{
    const stub=Object.fromEntries([...src.sink.matchAll(/from '([^']+)'/g)].map(m=>[m[1],{}]))
    const sink=load(src.sink,{...stub,...mocks,'@/lib/internalAccounts':libs['@/lib/internalAccounts'],
      '@/lib/consent':{parseConsentCookie:()=>null}, '@/lib/requestIdentity':{clientIp(){},hashIp(){},isLikelyBot:()=>false},
      '@/lib/growth/businessAdsAttribution':{businessAdsStamp:()=>({})},'@/lib/siteNovoSplit0812':{siteNovoMetadata:()=>({})},
    },globals)
    return (await sink.POST({headers:new Headers(),nextUrl:new URL('https://www.usekineo.com'),json:async()=>({
      name,metadata:{film_id,caption:'private'},path:'/private',session_id:'private'})})).json()
  }
  return state
}
async function campaign(src) {
  const f=fixture(src)
  f.admin=false
  assert.equal((await f.get()).status,403)
  assert.equal((await f.post()).status,403)
  f.admin=true
  const preview=await (await f.get()).json()
  assert.deepEqual(Object.keys(preview).sort(),['example','later','now'])
  assert.equal(preview.now,2)
  assert.equal(preview.later,2)
  assert.match(preview.example.text,/Hi Alex,/)
  assert.doesNotMatch(JSON.stringify(preview),/@/)
  assert.equal((await f.post()).status,403)
  f.env.AFILIADO_KIT_EMAIL_0201='off'
  assert.equal((await f.post()).status,403)
  f.env.AFILIADO_KIT_EMAIL_0201='on'
  assert.equal((await f.post('https://other.test')).status,403)
  assert.equal(f.tables.events.length+f.sent.length,0)
  const blank=fixture(src,false)
  blank.env.AFILIADO_KIT_EMAIL_0201='on'
  assert.equal((await blank.post()).status,409)
  const ids=['u0','u1','u2','u3'].sort((a,b)=>f.mail.kitId(a).localeCompare(f.mail.kitId(b)))
  const odd=f.tables.affiliates.slice(0,5)
  const draw=f.mail.splitKit(odd)
  assert.deepEqual(draw,f.mail.splitKit(odd.slice().reverse()))
  assert.equal(draw.now.length,3)
  assert.equal(draw.later.length,2)
  const recipients=()=>f.sent.map(m=>m.headers['List-Unsubscribe']).sort()
  await Promise.all([f.post(),f.post()])
  assert.deepEqual(recipients(),ids.slice(0,2).sort())
  await f.post()
  f.now+=7*day-1
  await f.post()
  assert.equal(f.sent.length,2)
  f.now++
  await Promise.all([f.post(),f.post()])
  await f.post()
  assert.deepEqual(recipients(),['u0','u1','u2','u3'])
  for (const msg of f.sent) {
    assert.equal(msg.from,'joseph@usekineo.com')
    assert.equal(msg.reply_to,msg.from)
    assert.equal(msg.subject,'Your first Kineo post is ready')
    assert.match(msg.text,/Hi Sam,/)
    assert.match(msg.text,/Unsubscribe/)
    assert.ok(msg.text.includes(origin+destination))
    assert.ok(msg.html.includes('href="'+origin+destination+'"'))
    assert.match(msg.html, />Open my films<\/a>/)
    assert.ok(msg.html.includes('Unsubscribe '+msg.headers['List-Unsubscribe']))
    assert.equal(msg.html.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim(),
      msg.text.replace(origin+destination,'Open my films').replace(/\s+/g,' ').trim())
    assert.ok(msg.text.includes(['u1','u3'].includes(msg.headers['List-Unsubscribe'])?'40%':'30%'))
  }
  assert.doesNotMatch(JSON.stringify(f.tables.events),/@|Sam/)
  const changed=fixture(src)
  changed.env.AFILIADO_KIT_EMAIL_0201='on'
  await changed.post()
  changed.tables.affiliate_referrals.push({id:'late',affiliate_id:'a'+ids[2].slice(1)})
  changed.tables.profiles.find(p=>p.id===ids[3]).email_opted_out=true
  changed.now+=7*day
  await changed.post()
  assert.equal(changed.sent.length,2)
  const timeout=fixture(src)
  timeout.env.AFILIADO_KIT_EMAIL_0201='on'
  timeout.fail=true
  assert.equal((await timeout.post()).status,503)
  timeout.fail=false
  await timeout.post()
  assert.equal(timeout.sent.length,2)
  const down=fixture(src)
  down.degraded=true
  assert.equal((await down.get()).status,503)
}
async function collector(src) {
  const f=fixture(src)
  for(const name of [f.mail.KIT_CLAIM,f.mail.KIT_START])assert.equal((await f.collect(name,'bears-pie')).stored,false)
  for(const action of ['viewed','downloaded','copied']){
    const name='affiliate_kit_'+action
    assert.equal((await f.collect(name,'unknown')).stored,false)
    assert.equal((await f.collect(name,'bears-pie')).stored,true)
    assert.deepEqual(f.tables.events.at(-1).metadata,{film_id:'bears-pie'})
  }
  assert.doesNotMatch(JSON.stringify(f.tables.events),/private/)
}
panel(source)
liveKit(source)
kitScroll(source)
await loginReturn(source)
await campaign(source)
await collector(source)
const mutations=[
  ['kit',"LIGHT_URL = ''","LIGHT_URL = '/not-ready.mp4'",liveKit],
  ['kit','1798866320948.jpg','wrong.jpg',liveKit],
  ['css',':only-of-type',':only-child',liveKit],
  ['page',"encodeURIComponent('/affiliate?kit=1')","encodeURIComponent('/affiliate')",loginReturn],
  ['middleware',"safe.slice(qIdx)","''",loginReturn],
  ['callback','let destinationPath = safeNext',"let destinationPath = '/'",loginReturn],
  ['card','scrolled.current = true','scrolled.current = false',kitScroll],
  ['card',"get('kit')","get('other')",kitScroll],
  ['mail','/affiliate?kit=1','/affiliate',campaign],
  ['mail','Open my films','Open',campaign],
  ['card',"trackClosedEvent('affiliate_kit_copied'", "trackEvent('affiliate_kit_copied'",panel],
  ['kit','film.id)',"'other')",panel],
  ['kit','Ad —','Post —',panel],
  ['kit','film.url.trim()', 'true',panel],
  ['page','stats?.signups === 0','true',panel],
  ['page','!data.isAffiliate','false',panel],
  ['route',"!== 'on'","=== 'on'",campaign],
  ['route','+ KIT_WEEK','+ 1',campaign],
  ['route','due ? later : now','due ? now : later',campaign],
  ['route','id: claimId, name: KIT_CLAIM','id: undefined, name: KIT_CLAIM',campaign],
  ['mail','p.email_opted_out !== false','false',campaign],
  ['mail','referred.has(p.id)','false',campaign],
  ['mail','isInternalEmail(email)','false',campaign],
  ['mail','Math.ceil(ids.length / 2)','Math.floor(ids.length / 2)',campaign],
  ['mail','person.commission_rate, person.created_at','person.commission_rate',campaign],
  ['sink',"'affiliate_kit_claimed_0201'","'unlocked'",collector],
  ['sink','metadata: { film_id: film }','metadata',collector],
]
for (const [file,from,to,check] of mutations) {
  assert.ok(source[file].includes(from),from)
  await assert.rejects(async()=>check({...source,[file]:source[file].replace(from,to)}),assert.AssertionError,from)
}
console.log('PASS affiliate kit, lifetime referrals, 30/40%, preview, reservations, D+7, privacy and '+mutations.length+' mutants')
