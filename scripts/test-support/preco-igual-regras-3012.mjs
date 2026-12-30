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
    const text=starterTerms('A','B',42).line
    assert.equal(text,'Starter plan, monthly · A today, then B/month · Includes this film and 42 credits every month.','terms')
  }
  const episode = async () => {
    for (const when of [VIRA-2*DIA,VIRA-DIA,VIRA,ACABA]) for (const age of [HORA,4*HORA]) {
      await naHora(when+HORA,async () => {
        const pessoa = ctx.conta(age)(when+HORA)
        const srv=servidor({pessoa}), price=await cobra({pessoa},'starter')
        const terms = await srv.env(()=>srv.carrega('lib/billing/episodeStarterQuote').episodeStarterQuote(srv.cliente,srv.user,'usd','standard'))
        srv.rede=async url=>({ok:true,json:async()=>url.endsWith('?episode=1') ? terms : {}})
        const tab=await aba(srv,{prepara:t=>{
          t.m('components/offers/ConversionDialog').default=({children})=>React.createElement('div',null,children)
          t.m('components/offers/EpisodeFilmPreview').default=()=>null
        }})
        await tab.monta(React.createElement(tab.m('components/offers/StudioEpisodePayment').default,{choice:{film:{owner:srv.user.id},episode:{title:'Title',script:'Script'}}}))
        const line=tab.texto(tab.achar(p=>p.className==='ep-offer')[0])
        await tab.fecha()
        assert.match(line,/Starter plan, monthly/)
        assert.match(line,/Includes this film and \d+ credits every month/)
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
    [card,'Includes this film and','',wording],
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
