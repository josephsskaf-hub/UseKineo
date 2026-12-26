// KINEO-CREDITO-POR-SEGUNDO-2612 — o caixa: as rotas de verdade (abrir a sessão, webhook, troca de plano) sobre o banco e a Stripe de mentira do teste da
// compra sem login. Roda por scripts/test-credito-por-segundo-2612.mjs (parte "caixa") ou direto:
//   node scripts/test-compra-sem-login-2026-10-06.mjs --credito-por-segundo-2612            (tudo)
//   acrescente --contraprovas=0 para só as cenas, ou --contraprovas=1/4 para uma fatia das contraprovas
import assert from 'node:assert/strict'

const VIRADA = Date.UTC(2027, 0, 1, 5, 0, 0), DIA = 86_400_000
const DateReal = globalThis.Date
/** Roda f com o relógio parado em `quando`. */
async function comRelogio(quando, f) {
  globalThis.Date = class extends DateReal {
    constructor(...a) { if (a.length) super(...a); else super(quando) }
    static now() { return quando }
  }
  try { return await f() } finally { globalThis.Date = DateReal }
}

const CK = 'app/api/stripe/checkout/route.ts', WH = 'app/api/stripe/webhook/route.ts', GC = 'lib/stripe/guestCheckout.ts', CV = 'lib/growth/checkoutValueContext.ts', CP = 'app/api/stripe/change-plan/route.ts', REGRA = 'lib/credits/regraDoCredito2701.ts'

export async function testCreditoPorSegundo(h) {
  const { makeEnv, checkoutGet, sessionIdFromLocation, deliver, lastCreate, creates, guestPurchase, newBrowser, requestBrowser } = h
  let serie = 0, transforms = {}
  const novo = () => { const env = makeEnv({ transforms }); env.stripe.products = { search: async () => ({ data: [{ id: 'prod_casa' }] }), create: async () => ({ id: 'prod_casa' }) }; return env }
  const pessoa = (env, profile = {}) => { const user = env.db.seedUser({ email: `pessoa${++serie}@exemplo.test`, createdAt: new DateReal(VIRADA - 90 * DIA).toISOString(), profile }); const browser = newBrowser(); browser.userId = user.id; return { user, browser } }
  const assinante = (env, marca, stripe = {}) => {
    const p = pessoa(env, { plan: 'starter', is_pro: true, has_paid: true, video_credits: 7, stripe_customer_id: 'cus_v', stripe_subscription_id: 'sub_v', ...marca })
    env.stripe.customerStore.set('cus_v', { id: 'cus_v', object: 'customer', email: p.user.email, metadata: { supabase_user_id: p.user.id } })
    env.stripe.subscriptionStore.set('sub_v', { id: 'sub_v', object: 'subscription', customer: 'cus_v', status: 'active', items: { data: [{ id: 'si_v', price: { id: 'price_v', currency: 'usd', unit_amount: 900, recurring: { interval: 'month' } } }] }, ...stripe, metadata: { tier: 'starter', supabase_user_id: p.user.id, plan_credits: '40', ...marca } })
    return p
  }
  const abre = async (env, p, query) => sessionIdFromLocation(await checkoutGet(env, p.browser, query))
  const paga = (env, sessao) => deliver(env, 'checkout.session.completed', env.stripe.pay(sessao, { email: 'x@exemplo.test' }))
  const linha = (env) => lastCreate(env).params.line_items[0].price_data.product_data.description
  const doisCarimbos = (env) => { const p = lastCreate(env).params; return [p.metadata.credit_rule, p.metadata.plan_credits, p.subscription_data.metadata.credit_rule, p.subscription_data.metadata.plan_credits] }
  const conta = (env, p) => { const l = env.db.profile(p.user.id); return [l.video_credits, l.credit_rule] }
  const concedido = (env) => env.db.events('payment_success').at(-1)?.metadata?.credits_granted

  const cenas = {
    // antes da virada, até o último instante: nenhuma sessão leva carimbo, a cota é a de hoje e a compra não toca na coluna
    antes: async () => {
      for (const [quando, q, cota, frase] of [[VIRADA - 6 * DIA, 'tier=starter&billing=monthly', '40', 'About 4 films of 15 s a month (40 credits)'], [VIRADA - 1, 'tier=basic&billing=monthly', '150', 'About 15 films of 15 s a month (150 credits)'], [VIRADA - 1, 'tier=pro&billing=annual', '320', 'About 32 films of 15 s a month (320 credits)']]) await comRelogio(quando, async () => {
        const env = novo(), p = pessoa(env, { video_credits: 5 }), s = await abre(env, p, q)
        assert.ok(s, `sessão ${q}`); assert.deepEqual(doisCarimbos(env), [undefined, cota, undefined, cota], q); assert.ok(!JSON.stringify(lastCreate(env).params).includes('credit_rule'), 'nada novo na sessão'); assert.ok(linha(env).startsWith(frase), linha(env))
        assert.equal((await paga(env, s)).res.status, 200); assert.deepEqual(conta(env, p), [5 + Number(cota), undefined]); assert.equal(concedido(env), Number(cota))
      })
    },
    // depois da virada: a compra leva o carimbo na sessão e na assinatura, e a conta passa a 'segundo' no mesmo comando que dá os créditos
    depois: () => comRelogio(VIRADA, async () => {
      for (const [q, cota, frase] of [['tier=starter&billing=monthly', '60', 'About 4 films of 15 s a month (60 credits)'], ['tier=starter&billing=annual', '60', 'About 4 films of 15 s a month (60 credits)'], ['tier=basic&billing=monthly', '150', 'About 10 films of 15 s a month (150 credits)'], ['tier=business&billing=monthly', '500', '']]) {
        const env = novo(), p = pessoa(env, { video_credits: 5 }), s = await abre(env, p, q)
        assert.ok(s, `sessão ${q}`); assert.deepEqual(doisCarimbos(env), ['segundo', cota, 'segundo', cota], q); assert.ok(linha(env).startsWith(frase), linha(env))
        const pago = env.stripe.pay(s, { email: 'x@exemplo.test' })
        assert.equal((await deliver(env, 'checkout.session.completed', pago)).res.status, 200); assert.deepEqual(conta(env, p), [5 + Number(cota), 'segundo'], q); assert.equal(concedido(env), Number(cota))
        await deliver(env, 'checkout.session.completed', pago); assert.deepEqual(conta(env, p), [5 + Number(cota), 'segundo'], 'o mesmo aviso de novo não soma')
      }
    }),
    // compra sem login: a conta nasce da compra, já na regra dela
    semLogin: () => comRelogio(VIRADA + DIA, async () => {
      const env = novo(); await guestPurchase(env, { query: 'tier=starter&billing=monthly', email: 'convidado@exemplo.test' })
      assert.deepEqual(doisCarimbos(env), ['segundo', '60', 'segundo', '60']); const dona = env.db.rows('profiles').find((l) => l.email === 'convidado@exemplo.test'); assert.deepEqual([dona.video_credits, dona.credit_rule], [60, 'segundo'])
    }),
    // vale o que estava na tela: caixa aberto antes da virada e pago depois é compra de hoje, também para quem já estava em 'segundo'
    naTela: async () => {
      const env = novo(), p = pessoa(env), novaConta = pessoa(env, { credit_rule: 'segundo', video_credits: 15 })
      const [s, s2] = await comRelogio(VIRADA - 60_000, async () => [await abre(env, p, 'tier=starter&billing=monthly'), await abre(env, novaConta, 'tier=starter&billing=monthly')])
      await comRelogio(VIRADA + 60_000, async () => { await paga(env, s); await paga(env, s2) })
      assert.deepEqual(conta(env, p), [40, undefined]); assert.deepEqual(conta(env, novaConta), [55, 'filme'])
    },
    // quem tem assinatura ativa não abre outra: nenhuma sessão nasce e a conta fica como está
    ativa: () => comRelogio(VIRADA + DIA, async () => {
      for (const status of ['active', 'trialing', 'past_due']) {
        const env = novo(), p = assinante(env, {}, { status })
        assert.equal(await abre(env, p, 'tier=basic&billing=monthly'), null, status); assert.equal(creates(env).length, 0, status); assert.deepEqual(conta(env, p), [7, undefined], status)
      }
    }),
    // renovação depois da virada: segue a assinatura, nunca a data
    renova: () => comRelogio(VIRADA + 40 * DIA, async () => {
      for (const [marca, cota] of [[{}, 40], [{ credit_rule: 'segundo' }, 60], [{ credit_rule: 'qualquer' }, 40]]) {
        const env = novo(), p = assinante(env, marca)
        const { res } = await deliver(env, 'invoice.payment_succeeded', { id: `in_${++serie}`, object: 'invoice', billing_reason: 'subscription_cycle', subscription: 'sub_v', amount_paid: 900, currency: 'usd', created: Math.floor(Date.now() / 1000) })
        assert.equal(res.status, 200); assert.equal(env.db.profile(p.user.id).video_credits, cota, JSON.stringify(marca))
      }
    }),
    // troca de plano: a regra da assinatura fica, e a diferença sai por ela (Starter 60 → Creator 150 dá 90; na regra de hoje, 110)
    troca: () => comRelogio(VIRADA + 10 * DIA, async () => {
      for (const [marca, soma] of [[{}, 110], [{ credit_rule: 'segundo' }, 90]]) {
        const env = novo(), p = assinante(env, marca), res = await requestBrowser.run(p.browser, () => env.world.load(CP).POST({ json: async () => ({ tier: 'basic' }) }))
        assert.equal(res.status, 200); assert.equal(env.db.profile(p.user.id).video_credits, 7 + soma, JSON.stringify(marca))
        const m = env.stripe.subscriptionStore.get('sub_v').metadata; assert.deepEqual([m.tier, m.plan_credits, m.credit_rule], ['basic', '150', marca.credit_rule])
      }
    }),
    // não deu para ler a regra da conta: nada é concedido e a Stripe recebe erro; o reenvio do mesmo aviso concede uma vez
    semLer: () => comRelogio(VIRADA + DIA, async () => {
      const env = novo(), p = pessoa(env, { video_credits: 5 }), s = await abre(env, p, 'tier=starter&billing=monthly'), pago = env.stripe.pay(s, { email: 'x@exemplo.test' })
      const from = env.db.from; let falhas = 1
      env.db.from = (t) => { const q = from(t); if (t !== 'profiles') return q; const select = q.select.bind(q); q.select = (cols, o) => (cols === 'credit_rule' && falhas-- > 0 ? { eq: () => ({ maybeSingle: async () => ({ data: null, error: { code: '57014', message: 'timeout' } }) }) } : select(cols, o)); return q }
      const aviso = await deliver(env, 'checkout.session.completed', pago)
      assert.equal(aviso.res.status, 500); assert.deepEqual(conta(env, p), [5, undefined])
      assert.equal((await deliver(env, 'checkout.session.completed', pago, aviso.eventId)).res.status, 200); assert.deepEqual(conta(env, p), [65, 'segundo'])
    }),
  }

  const fatia = process.argv.find((a) => a.startsWith('--contraprovas='))?.slice(15) ?? 'tudo'
  assert.match(fatia, /^(tudo|0|[1-9]\/[1-9])$/)
  if (fatia === 'tudo' || fatia === '0') for (const [nome, cena] of Object.entries(cenas)) { try { await cena() } catch (e) { e.message = `cena "${nome}": ${e.message}`; throw e } }
  if (fatia === '0') { console.log(`caixa: ${Object.keys(cenas).length} cenas certas`); return }
  const [qual, deQuantas] = fatia === 'tudo' ? [1, 1] : fatia.split('/').map(Number)
  const COTA = 'cotaDaAssinatura(tier, session.metadata, creditosPeloValorDoPlano0812(tier, session.amount_subtotal ?? session.amount_total, session.currency))', COTA_DE_HOJE = 'creditosPeloValorDoPlano0812(tier, session.amount_subtotal ?? session.amount_total, session.currency)'
  // [o que estraga, a cena que tem de acusar, arquivo, texto certo, texto estragado]
  const contraprovas = [
    ['a virada chega cedo no caixa', 'antes', CK, 'regraDeQuemChega(Date.now())', 'regraDeQuemChega(Date.now() + 1)'],
    ['a regra não nasce no caixa', 'depois', CK, 'const regraDoCredito = regraDeQuemChega(Date.now())', "const regraDoCredito = 'filme' as const"],
    ['a cota da sessão logada fica na de hoje', 'depois', CK, 'const plan = { ...TIERS[tier], credits: creditosDoPlano(tier, regraDoCredito) }', 'const plan = TIERS[tier]'],
    ['a sessão logada sai sem carimbo', 'depois', CK, '      plan_credits: String(plan.credits),\n      ...carimboDaRegra(regraDoCredito),', '      plan_credits: String(plan.credits),'],
    ['a assinatura logada sai sem carimbo', 'depois', CK, '        plan_credits: String(plan.credits),\n        ...carimboDaRegra(regraDoCredito),', '        plan_credits: String(plan.credits),'],
    ['a página da Stripe conta filmes pela regra de hoje', 'depois', CV, 'FILME_PADRAO_15S_SEGUNDOS_0212, regra)', 'FILME_PADRAO_15S_SEGUNDOS_0212)'],
    ['a compra concede a cota de hoje', 'depois', WH, `        const planCredits = ${COTA}`, `        const planCredits = ${COTA_DE_HOJE}`],
    ['o evento da compra registra a cota de hoje', 'depois', WH, `\n  const planCredits = ${COTA}`, `\n  const planCredits = ${COTA_DE_HOJE}`],
    ['a compra não grava a regra na conta', 'depois', WH, '...(regraAtual === regraDaCompra ? {} : { credit_rule: regraDaCompra }),', ''],
    ['a compra de hoje também escreve na coluna', 'antes', WH, '...(regraAtual === regraDaCompra ? {} : { credit_rule: regraDaCompra }),', '...{ credit_rule: regraDaCompra },'],
    ['a compra grava sempre segundo', 'naTela', WH, 'const regraDaCompra = lerRegraDoCredito(session.metadata?.credit_rule)', "const regraDaCompra = 'segundo' as 'filme' | 'segundo'"],
    ['a compra segue a data do pagamento', 'naTela', WH, 'const regraDaCompra = lerRegraDoCredito(session.metadata?.credit_rule)', "const regraDaCompra = Date.now() >= Date.parse('2027-01-01T05:00:00Z') ? 'segundo' as const : 'filme' as const"],
    ['a compra sem login sai sem carimbo', 'semLogin', GC, "...(input.creditRule === 'segundo' ? { credit_rule: 'segundo' } : {}),", ''],
    ['a cota da compra sem login fica na de hoje', 'semLogin', CK, 'const plan = { ...TIERS[ctx.tier], credits: creditosDoPlano(ctx.tier, ctx.regraDoCredito) }', 'const plan = TIERS[ctx.tier]'],
    ['quem tem assinatura ativa abre outra', 'ativa', CK, '  if (existingCustomerSubscription) {', '  if (false as boolean && existingCustomerSubscription) {'],
    ['a renovação ignora o carimbo', 'renova', WH, 'cotaDaAssinatura(renewalTier, subscription.metadata, renewalCreditsForInvoice(renewalTier, invoice.amount_paid, invoice.currency))', 'renewalCreditsForInvoice(renewalTier, invoice.amount_paid, invoice.currency)'],
    ['a renovação segue a data', 'renova', REGRA, 'const regra = lerRegraDoCredito(metadata?.credit_rule)\n', 'const regra = regraDeQuemChega(Date.now())\n'],
    ['a troca de plano soma pela conta de hoje', 'troca', CP, 'const regra = lerRegraDoCredito(sub.metadata?.credit_rule) // KINEO-CREDITO-POR-SEGUNDO-2612 — trocar', "const regra = 'filme' as 'filme' | 'segundo' // trocar"],
    ['a troca de plano perde o carimbo', 'troca', CP, '        ...sub.metadata,\n        tier: target,', "        ...sub.metadata, credit_rule: '',\n        tier: target,"],
    ['sem ler a regra, a compra segue no escuro', 'semLer', WH, 'if (!regraAtual) throw new RetryableEntitlementError', 'if (false as boolean) throw new RetryableEntitlementError'],
  ].filter((_, i) => i % deQuantas === qual - 1)
  let vivas = 0
  for (const [nome, cena, arquivo, de, para] of contraprovas) {
    transforms = { [arquivo]: [{ label: nome, apply: (s) => { assert.equal(s.split(de).length, 2, `sem âncora única`); return s.replace(de, () => para) } }] }
    let acusou = null
    try { await cenas[cena]() } catch (e) { acusou = String(e?.message ?? e) }
    if (acusou === null || /sem âncora única/.test(acusou)) { vivas++; console.log(`CONTRAPROVA ${acusou === null ? 'VIVA' : 'SEM ALVO'}: ${nome}`) }
  }
  if (vivas) { console.log(`${vivas} contraprova(s) sem acusar`); process.exit(1) }
  console.log(`caixa: tudo certo, ${contraprovas.length} contraprovas acusadas`)
}
