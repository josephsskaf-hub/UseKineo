import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import React from 'react'
import { aba, servidor, VIRA, ACABA, HORA, DIA, valores } from './janeiro-50-3012.mjs'

const read = f => readFileSync(f,'utf8').replace(/\r\n/g,'\n')
const file = 'lib/billing/checkoutPlanQuote.ts'
const card = 'lib/billing/planTerms.ts'
const gate = 'lib/growth/checkoutGatePlan0312.ts'

export async function regras(ctx, preview) {
  const { h, GENTE, cobra, naHora, comFontes, fala } = ctx
  const date = VIRA - DIA
  const guest = 'visitante sem conta'
  const recent = 'conta de 1 h, nunca pagou'
  const compare = (when, name = guest, anual = false) => async () => naHora(when, async () => {
    const g = GENTE[name]
    let html
    const c = await cobra({ ...g, pessoa:g.quem(when) },'basic',{anual,antesDePagar:async (env,navegador,q)=>{
      html = await preview({env,navegador,q},g)
    }})
    assert.ok(c.sessao)
    assert.deepEqual(valores(html),[c.hoje,c.cheio],'price')
    assert.equal(html.includes('R$'),g.moeda==='brl','price currency')
    assert.ok(html.includes(anual ? '/year' : '/month'),'period')
  })
  const pack = async () => naHora(date, async () => {
    for(const suffix of ['','&credits=100','&credits=3700']) {
      const env = h.makeEnv({checkoutPostMode:'release'}), navegador = h.newBrowser()
      navegador.userId=env.db.seedUser({email:'pack@example.test',profile:{plan:'basic',is_pro:true,has_paid:true,stripe_subscription_id:'sub_pack'}}).id
      const q = 'pack=recarga_assinante_1111'+suffix, u = h.ORIGIN+'/api/stripe/checkout?'+q
      const html = await preview({env,navegador,q},{})
      assert.match(html,/one payment/)
      const headers = new Headers()
      env.world.load('lib/growth/checkoutRead1012.ts').prepareCheckoutCookie(h.fakeReq(u),headers)
      navegador.cookies.kineo_guest_checkout=headers.get('set-cookie').match(/kineo_guest_checkout=([^;]+)/)[1]
      const req = Object.assign(new Request(u, {method:'POST',headers:{origin:h.ORIGIN,'content-type':'application/x-www-form-urlencoded'},body:'checkout_confirm=1'}), {nextUrl:new URL(u),cookies:h.fakeReq(u,{cookies:navegador.cookies}).cookies})
      const res = await h.requestBrowser.run(navegador,()=>env.checkout.POST(req))
      const session = [...env.stripe.sessionStore.values()].at(-1)
      assert.ok(session, 'pack '+res.status+' '+res.headers.get('location'))
      assert.deepEqual(valores(html),[session.amount_total],'price')
    }
  })
  const fallback = async () => {
    const env = h.makeEnv({checkoutPostMode:'release'}), navegador = h.newBrowser()
    for(const q of ['tier=basic&promo=unknown','tier=pro&trial=1','pack=recarga_assinante_1111&credits=no']) {
      const html=await preview({env,navegador,q},{})
      assert.ok(html.includes('Your exact price is on the next page'),'unknown')
      assert.deepEqual(valores(html),[],'price')
    }
  }
  const wording = async () => {
    const env = h.makeEnv({checkoutPostMode:'release'})
    const {starterTerms}=env.world.load(card)
    assert.equal(starterTerms('A','B',42,13).includes,'42 credits every month. This film uses 13 of them.','terms')
    const text=starterTerms('A','B',42).line
    assert.equal(text,'Starter plan, monthly · A today, then B/month · 42 credits every month.','terms')
  }
  const episode = async () => {
    for (const when of [VIRA-2*DIA,VIRA-DIA,VIRA,ACABA]) for (const age of [HORA,4*HORA]) {
      await naHora(when+HORA,async () => {
        const pessoa = ctx.conta(age)(when+HORA)
        const srv=servidor({pessoa}), price=await cobra({pessoa},'starter')
        const terms = await srv.env(()=>srv.carrega('lib/billing/episodeStarterQuote').episodeStarterQuote(srv.cliente,srv.user,'usd','standard'))
        const rule = srv.carrega('lib/credits/regraDoCredito2701').regraDeQuemChega(when+HORA)
        const original = srv.rede
        srv.rede=async (url,...args)=>url.endsWith('?episode=1') ? {ok:true,json:async()=>terms} : original(url,...args)
        const tab=await aba(srv,{prepara:t=>{
          // The hook renderer reads the context default. Supply the same HTML mark as app/layout.
          if (rule === 'segundo') document.documentElement.dataset.creditRule = rule
          t.m('components/offers/ConversionDialog').default=({children})=>React.createElement('div',null,children)
          t.m('components/offers/EpisodeFilmPreview').default=()=>null
        }})
        assert.equal(tab.m('lib/credits/regraDaVitrine2612').REGRA_DA_VITRINE,rule)
        const cost = tab.m('lib/credits/engineCost').creditCostForDuration('cinematic_ai',true,30,rule)
        const credits = tab.m('lib/credits/regraDoCredito2701').creditosDoPlano('starter',rule)
        assert.equal(terms.renewalCredits,credits)
        const e = React.createElement
        const free = ['premiere/FirstFilmWaitOffer','premiere/FilmDeliveryPlanOffer','growth/MrrEpisodeValue']
        const props = {currency:'usd',region:'standard',canContinue:true,quality:'cinematic_ai',seconds:15,eligible:true,januaryPercent:terms.percentOff ?? 0}
        await tab.monta(e(React.Fragment,null,
          e(tab.m('components/offers/StudioEpisodePayment').default,{choice:{cost,film:{owner:srv.user.id},episode:{title:'Title',script:'Script'}}}),
          ...free.map(name=>e('section',{key:name,'data-example':name},e(tab.m('components/'+name).default,props)))))
        for (const name of free) {
          const body=tab.texto(tab.achar(p=>p['data-example']===name)[0])
          assert.ok(body.includes(credits+' credits every month.'),name+' '+body)
          assert.doesNotMatch(body,/Includes this film|This film uses/i)
        }
        const line=tab.texto(tab.achar(p=>p.className==='ep-offer')[0])
        await tab.fecha()
        assert.match(line,/Starter plan, monthly/)
        assert.ok(line.includes(credits+' credits every month. This film uses '+cost+' of them.'))
        assert.deepEqual(valores(line).slice(0,2),[price.hoje,price.cheio],'episode price')
      })
    }
  }
  const tests = [
    [file,'decision.apply ? decision.percentOff','decision.apply ? 0',compare(date)],
    [file,'decision.apply ? decision.percentOff','decision.apply ? 30',compare(VIRA+HORA)],
    [file,'accountCreatedAt: user?.created_at','accountCreatedAt: null',compare(ACABA+HORA,recent)],
    [file,'hasPaid = profile.data.has_paid','hasPaid = false',compare(VIRA+HORA,'já pagou uma vez')],
    [file,'monthlyFirstMonthUsedBy(subs.data)','false',compare(date,'usou e perdeu a marca de pago')],
    [file,'affiliatePresent: !!partner','affiliatePresent: false',compare(date,'link de parceiro')],
    [file,'const amount = annual ?','const amount = false ?',compare(date,recent,true)],
    [file,'/year.', '/month.',compare(date,guest,true)],
    [file,'money(full)','money(full+1)',compare(date)],
    [file,'settlement === \'brl\'','false',compare(date,'paga em reais (Brasil)')],
    [file,"q.get('promo') || ","",fallback],
    [gate,'sliderPriceUsdMinor(credits)','1',pack],
    [card,' plan, monthly','',wording],
    [card,'This film uses ${cost}','This film uses ${credits}',wording],
    [card,'then ${renewal}','then ${today}',wording],
  ]
  await episode()
  await pack()
  await fallback()
  await wording()
  for(const [f,before,after,check] of tests) {
    const s=read(f), changed=s.replace(before,after)
    assert.notEqual(changed,s,before)
    await assert.rejects(comFontes({[f]:changed},check),e=>e.code==='ERR_ASSERTION' && /price|period|terms|unknown/.test(e.message),before)
  }
  fala('OK · mutantes de preço e texto',tests.length)
}
