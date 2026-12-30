import assert from 'node:assert/strict'
import { servidor, relogio, PLANOS, VIRA, ACABA, DIA, HORA, valores, TELAS } from './janeiro-50-3012.mjs'

export async function prova(ctx, args) {
  const { h, GENTE, mostra, fala, cobra, naHora } = ctx
  if (args.includes('fotos')) return (await import('./preco-igual-fotos-3012.mjs')).fotos(ctx)
  const erros = new Set()
  let total = 0
  async function gate(c, g) {
    const url = h.ORIGIN + '/api/stripe/checkout?' + c.q
    const req = h.fakeReq(url, { cookies: c.navegador.cookies, headers: { 'x-vercel-ip-country': g.moeda === 'brl' ? 'BR' : 'US' } })
    req.method = 'GET'
    const size = c.env.stripe.sessionStore.size
    const res = await h.requestBrowser.run(c.navegador, () => c.env.checkout.GET(req))
    const html = await res.text()
    assert.equal(res.status, 200)
    assert.match(res.headers.get('x-robots-tag'), /noindex/)
    assert.match(res.headers.get('cache-control'), /no-store/)
    assert.equal(c.env.stripe.sessionStore.size, size)
    return html.split('<main>')[1].split('</main>')[0]
  }
  if (args.includes('regras')) return (await import('./preco-igual-regras-3012.mjs')).regras(ctx,gate)
  const dias = [VIRA-2*DIA,VIRA-DIA,VIRA,ACABA].map(t => t+12*HORA)
  for (const dia of dias) for (const [nome,g] of Object.entries(GENTE)) {
    const pessoa = g.quem(dia)
    const vistas = await mostra(nome,dia)
    const c = relogio(dia)
    let pricing
    try {
      const srv = servidor({ pessoa, parceiro:g.parceiro, moeda:g.moeda })
      pricing = await TELAS['planos (/pricing)'].le(srv,{fontes:{},anual:true})
    } finally { c.para() }
    for (const tier of PLANOS) for (const anual of [false,true]) {
      await naHora(dia, async () => {
        let html
        const c = await cobra({ ...g, pessoa }, tier, { anual, antesDePagar: async (env,navegador,q) => { html = await gate({env,navegador,q},g) } })
        const onde = [new Date(dia).toISOString(),nome,tier,anual].join(' ')
        assert.ok(c.sessao, onde + ' ' + c.vai)
        assert.deepEqual(valores(html),[c.hoje,c.cheio],onde + ' ' + html.slice(340,550))
        total++
        if (anual) {
          const text = pricing[tier].texto
          const charge = g.moeda === 'brl' ? /R\$\s?[\d.,]+\/yr/.exec(text) : /\$[\d.,]+ billed yearly/.exec(text)
          assert.equal(valores(charge?.[0])[0],c.hoje,onde+' '+text)
          total++
          return
        }
        for (const [t,r] of Object.entries(vistas)) {
          if (g.parceiro && t === 'resposta do Claude e do ChatGPT') continue // public facts have no browser attribution
          const v = r.textos[tier]
          if (v?.hoje == null) continue
          if (v.hoje !== c.hoje) erros.add(t+' '+tier+' '+v.hoje+' vs '+c.hoje)
          total++
        }
      })
    }
    if (g.moeda === 'brl') fala(new Date(dia).toISOString(),total,[...erros])

  }
  fala([...erros])
  assert.equal(erros.size,0)
  fala('OK',total)
}
