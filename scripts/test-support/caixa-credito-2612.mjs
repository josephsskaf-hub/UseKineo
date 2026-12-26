// KINEO-CREDITO-POR-SEGUNDO-2612 — o caixa: as rotas de verdade (abrir a sessão, webhook, troca de plano) sobre o banco e a Stripe de mentira do teste da
// compra sem login. Roda por scripts/test-credito-por-segundo-2612.mjs (parte "caixa") ou direto:
//   node scripts/test-compra-sem-login-2026-10-06.mjs --credito-por-segundo-2612            (tudo)
//   acrescente --contraprovas=0 para só as cenas, ou --contraprovas=1/4 para uma fatia das contraprovas
import assert from 'node:assert/strict'
import { convertido } from './regra-no-banco-2612.mjs'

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

const CK = 'app/api/stripe/checkout/route.ts', WH = 'app/api/stripe/webhook/route.ts', GC = 'lib/stripe/guestCheckout.ts', CV = 'lib/growth/checkoutValueContext.ts', CP = 'app/api/stripe/change-plan/route.ts', REGRA = 'lib/credits/regraDoCredito2701.ts', CONTA = 'lib/credits/regraDaConta2701.ts', LIDO = 'lib/payments/sobreOLido.ts'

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
  /** Os registros da troca de regra: de, para, saldo antes, saldo depois, e a compra que a causou. */
  const trocas = (env) => env.db.events('credit_rule_changed').map(({ metadata: m }) => [m.from, m.to, m.before, m.after, m.source, m.reference])
  /** Alguém mexe na conta entre o aviso ler o saldo e gravar a soma (a 1ª vez que ele lê). */
  const noMeio = (env, mexe) => {
    const from = env.db.from; let vez = 1
    env.db.from = (t) => { const q = from(t); if (t !== 'profiles') return q; const select = q.select.bind(q); q.select = (cols, o) => { if (/^video_credits, stripe_subscription_id/.test(cols ?? '') && vez-- > 0) { const run = q.run.bind(q); q.run = () => { const r = run(); mexe(); return r } } return select(cols, o) }; return q }
  }
  /** A leitura da regra (ou a resposta da função que a troca) falha `vezes` vezes. */
  const falhaDaRegra = (env, resposta, vezes = 1) => { const from = env.db.from; let falta = vezes; env.db.from = (t) => { const q = from(t); if (t !== 'profiles') return q; const select = q.select.bind(q); q.select = (cols, o) => (cols === 'credit_rule' && falta-- > 0 ? { eq: () => ({ maybeSingle: async () => resposta }) } : select(cols, o)); return q } }

  const cenas = {
    // antes da virada, até o último instante: nenhuma sessão leva carimbo, a cota é a de hoje e a compra não toca na coluna
    antes: async () => {
      for (const [quando, q, cota, frase] of [[VIRADA - 6 * DIA, 'tier=starter&billing=monthly', '40', 'About 4 films of 15 s a month (40 credits)'], [VIRADA - 1, 'tier=basic&billing=monthly', '150', 'About 15 films of 15 s a month (150 credits)'], [VIRADA - 1, 'tier=pro&billing=annual', '320', 'About 32 films of 15 s a month (320 credits)']]) await comRelogio(quando, async () => {
        const env = novo(), p = pessoa(env, { video_credits: 5 }), s = await abre(env, p, q)
        assert.ok(s, `sessão ${q}`); assert.deepEqual(doisCarimbos(env), [undefined, cota, undefined, cota], q); assert.ok(!JSON.stringify(lastCreate(env).params).includes('credit_rule'), 'nada novo na sessão'); assert.ok(linha(env).startsWith(frase), linha(env))
        env.db.rpc = async () => { throw new Error('antes da virada ninguém troca de regra') }
        assert.equal((await paga(env, s)).res.status, 200); assert.deepEqual(conta(env, p), [5 + Number(cota), null]); assert.equal(concedido(env), Number(cota)); assert.deepEqual(trocas(env), [])
      })
    },
    // depois da virada: a compra leva o carimbo na sessão e na assinatura, e a conta passa a 'segundo' antes da soma, com o saldo que ela já tinha convertido
    depois: () => comRelogio(VIRADA, async () => {
      for (const [q, cota, frase, tinha] of [['tier=starter&billing=monthly', '60', 'About 4 films of 15 s a month (60 credits)', 35], ['tier=starter&billing=annual', '60', 'About 4 films of 15 s a month (60 credits)', 5], ['tier=basic&billing=monthly', '150', 'About 10 films of 15 s a month (150 credits)', 0], ['tier=business&billing=monthly', '500', '', 333]]) {
        const env = novo(), p = pessoa(env, { video_credits: tinha }), s = await abre(env, p, q), fica = convertido(tinha) + Number(cota)
        assert.ok(s, `sessão ${q}`); assert.deepEqual(doisCarimbos(env), ['segundo', cota, 'segundo', cota], q); assert.ok(linha(env).startsWith(frase), linha(env))
        const pago = env.stripe.pay(s, { email: 'x@exemplo.test' })
        assert.equal((await deliver(env, 'checkout.session.completed', pago)).res.status, 200); assert.deepEqual(conta(env, p), [fica, 'segundo'], q); assert.equal(concedido(env), Number(cota))
        const registro = [['filme', 'segundo', tinha, convertido(tinha), 'stripe', pago.id]]; assert.deepEqual(trocas(env), registro)
        await deliver(env, 'checkout.session.completed', pago); assert.deepEqual(conta(env, p), [fica, 'segundo'], 'o mesmo aviso de novo não soma nem converte'); assert.deepEqual(trocas(env), registro)
      }
      // o exemplo do dia: 35 créditos eram um filme de 60 s; com o Starter de 60, são dois
      assert.equal(Math.floor((convertido(35) + 60) / 60), 2)
      // quem já nasceu na regra nova não converte nada
      const env = novo(), p = pessoa(env, { credit_rule: 'segundo', video_credits: 15 }); await paga(env, await abre(env, p, 'tier=starter&billing=monthly')); assert.deepEqual(conta(env, p), [75, 'segundo']); assert.deepEqual(trocas(env), [])
    }),
    // o número que a página de planos mostra é o que a Stripe concede, em toda conta que o caixa aceita: grátis antiga, grátis nova e plano de cortesia (plano sem assinatura)
    tela: async () => {
      for (const quando of [VIRADA - DIA, VIRADA + DIA]) for (const perfil of [{}, { credit_rule: 'segundo' }, { plan: 'pro' }, { plan: 'creator_trial', credit_rule: 'filme' }]) {
        if (quando < VIRADA && perfil.credit_rule === 'segundo') continue // ninguém está na regra nova antes da virada
        await comRelogio(quando, async () => {
          const env = novo(), p = pessoa(env, { video_credits: 7, ...perfil }), nome = JSON.stringify([quando - VIRADA, perfil]), { compra } = await requestBrowser.run(p.browser, () => env.world.load('lib/credits/regraNaTelaServer2701.ts').regrasNaTela()), mostra = env.world.load(REGRA).creditosDosPlanos(compra).starter
          await paga(env, await abre(env, p, 'tier=starter&billing=monthly')); assert.equal(concedido(env), mostra, nome); assert.deepEqual(conta(env, p), [(trocas(env).length ? convertido(7) : 7) + mostra, compra === 'segundo' ? 'segundo' : perfil.credit_rule ?? null], nome)
        })
      }
    },
    // no mesmo instante da compra: um filme é cobrado, outro é estornado, o aviso chega em dobro. Nada se perde, nada entra duas vezes
    noMesmoInstante: () => comRelogio(VIRADA + DIA, async () => {
      for (const [nome, delta] of [['um filme cobrado', -35], ['um filme estornado', 21]]) {
        const env = novo(), p = pessoa(env, { video_credits: 100 }), s = await abre(env, p, 'tier=starter&billing=monthly'); noMeio(env, () => { env.db.profile(p.user.id).video_credits += delta })
        assert.equal((await paga(env, s)).res.status, 200); assert.deepEqual(conta(env, p), [convertido(100) + delta + 60, 'segundo'], nome)
      }
      const env = novo(), p = pessoa(env, { video_credits: 100 }), s = await abre(env, p, 'tier=starter&billing=monthly'), pago = env.stripe.pay(s, { email: 'x@exemplo.test' })
      const dois = await Promise.all([deliver(env, 'checkout.session.completed', pago), deliver(env, 'checkout.session.completed', pago)]); assert.deepEqual(dois.map((d) => d.res.status), [200, 200]); assert.deepEqual(conta(env, p), [convertido(100) + 60, 'segundo'], 'dois avisos juntos'); assert.equal(trocas(env).length, 1)
      // a pessoa gasta exatamente a cota entre os dois avisos: o saldo volta ao de antes, e a cota não entra de novo
      const e2 = novo(), p2 = pessoa(e2, { video_credits: 0 }), s2 = await abre(e2, p2, 'tier=starter&billing=monthly'), pago2 = e2.stripe.pay(s2, { email: 'x@exemplo.test' }); let outro; noMeio(e2, () => { const l = e2.db.profile(p2.user.id); outro = [l.video_credits, l.plan]; Object.assign(l, { video_credits: 0, plan: 'starter', is_pro: true, stripe_subscription_id: pago2.subscription }) })
      assert.equal((await deliver(e2, 'checkout.session.completed', pago2)).res.status, 200); assert.deepEqual([outro, conta(e2, p2)], [[0, 'free'], [0, 'segundo']])
      // caiu entre a conversão e a soma: o aviso vem de novo, a conversão não repete e a cota entra
      const e3 = novo(), p3 = pessoa(e3, { video_credits: 100 }), s3 = await abre(e3, p3, 'tier=starter&billing=monthly'), pago3 = e3.stripe.pay(s3, { email: 'x@exemplo.test' }); e3.db.fail('profiles', 'update', { code: '57014', message: 'timeout' })
      const caiu = await deliver(e3, 'checkout.session.completed', pago3); assert.equal(caiu.res.status, 500); assert.deepEqual(conta(e3, p3), [convertido(100), 'segundo'])
      assert.equal((await deliver(e3, 'checkout.session.completed', pago3, caiu.eventId)).res.status, 200); assert.deepEqual(conta(e3, p3), [convertido(100) + 60, 'segundo']); assert.equal(trocas(e3).length, 1)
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
      assert.deepEqual(conta(env, p), [40, null]); assert.deepEqual(conta(env, novaConta), [55, 'filme']); assert.deepEqual(trocas(env).map((t) => t.slice(0, 4)), [['segundo', 'filme', 15, 15]], 'de volta à conta de hoje, o crédito vale mais: nada é convertido')
    },
    // quem tem assinatura ativa não abre outra: nenhuma sessão nasce e a conta fica como está
    ativa: () => comRelogio(VIRADA + DIA, async () => {
      for (const status of ['active', 'trialing', 'past_due']) {
        const env = novo(), p = assinante(env, {}, { status })
        assert.equal(await abre(env, p, 'tier=basic&billing=monthly'), null, status); assert.equal(creates(env).length, 0, status); assert.deepEqual(conta(env, p), [7, null], status)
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
    // não deu para ler a regra da conta, ou o banco não confirmou a troca: nada é concedido e a Stripe recebe erro; o reenvio do mesmo aviso concede uma vez
    semLer: async () => {
      for (const [quando, cota, regra] of [[VIRADA + DIA, 60, 'segundo'], [VIRADA - DIA, 40, null]]) for (const resposta of [{ data: null, error: { code: '57014' } }, { data: null, error: { code: '42703' } }, { data: null, error: { code: 'PGRST204' } }, { data: null, error: null }, { data: {}, error: null }]) await comRelogio(quando, async () => {
        const env = novo(), p = pessoa(env, { video_credits: 5 }), s = await abre(env, p, 'tier=starter&billing=monthly'), pago = env.stripe.pay(s, { email: 'x@exemplo.test' }), nome = JSON.stringify([quando - VIRADA, resposta]); falhaDaRegra(env, resposta)
        const aviso = await deliver(env, 'checkout.session.completed', pago); assert.equal(aviso.res.status, 500, nome); assert.deepEqual(conta(env, p), [5, null], nome)
        assert.equal((await deliver(env, 'checkout.session.completed', pago, aviso.eventId)).res.status, 200, nome); assert.deepEqual(conta(env, p), [(regra ? convertido(5) : 5) + cota, regra], nome)
      })
      for (const resposta of [{ data: null, error: { code: 'PGRST202' } }, { data: null, error: null }, { data: { changed: false, rule: null }, error: null }]) await comRelogio(VIRADA + DIA, async () => {
        const env = novo(), p = pessoa(env, { video_credits: 5 }), s = await abre(env, p, 'tier=starter&billing=monthly'), pago = env.stripe.pay(s, { email: 'x@exemplo.test' }), rpc = env.db.rpc; let falta = 1; env.db.rpc = async (...a) => (falta-- > 0 ? resposta : rpc(...a))
        const aviso = await deliver(env, 'checkout.session.completed', pago); assert.equal(aviso.res.status, 500); assert.deepEqual(conta(env, p), [5, null]); assert.equal((await deliver(env, 'checkout.session.completed', pago, aviso.eventId)).res.status, 200); assert.deepEqual(conta(env, p), [convertido(5) + 60, 'segundo'])
      })
    },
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
    ['a compra não troca a regra da conta', 'depois', WH, 'await porContaNaRegra(supabase, userId, lerRegraDoCredito(session.metadata?.credit_rule), ', 'void porContaNaRegra; void ('],
    ['a compra de hoje também troca de regra', 'antes', CONTA, '  if (atual === regra) return\n', ''],
    ['a compra grava sempre segundo', 'naTela', WH, 'lerRegraDoCredito(session.metadata?.credit_rule), { source', "'segundo', { source"],
    ['a compra segue a data do pagamento', 'naTela', WH, 'lerRegraDoCredito(session.metadata?.credit_rule), { source', "Date.now() >= Date.parse('2027-01-01T05:00:00Z') ? 'segundo' : 'filme', { source"],
    ['a compra sem login sai sem carimbo', 'semLogin', GC, "...(input.creditRule === 'segundo' ? { credit_rule: 'segundo' } : {}),", ''],
    ['a cota da compra sem login fica na de hoje', 'semLogin', CK, 'const plan = { ...TIERS[ctx.tier], credits: creditosDoPlano(ctx.tier, ctx.regraDoCredito) }', 'const plan = TIERS[ctx.tier]'],
    ['a tela trata o plano de cortesia como assinatura', 'tela', REGRA, 'return conta.is_pro === true', "return conta.is_pro === true || !['', 'free'].includes(String((conta as { plan?: unknown }).plan ?? ''))"],
    ['quem tem assinatura ativa abre outra', 'ativa', CK, '  if (existingCustomerSubscription) {', '  if (false as boolean && existingCustomerSubscription) {'],
    ['a renovação ignora o carimbo', 'renova', WH, 'cotaDaAssinatura(renewalTier, subscription.metadata, renewalCreditsForInvoice(renewalTier, invoice.amount_paid, invoice.currency))', 'renewalCreditsForInvoice(renewalTier, invoice.amount_paid, invoice.currency)'],
    ['a renovação segue a data', 'renova', REGRA, 'const regra = lerRegraDoCredito(metadata?.credit_rule)\n', 'const regra = regraDeQuemChega(Date.now())\n'],
    ['a troca de plano soma pela conta de hoje', 'troca', CP, 'const regra = lerRegraDoCredito(sub.metadata?.credit_rule) // KINEO-CREDITO-POR-SEGUNDO-2612 — trocar', "const regra = 'filme' as 'filme' | 'segundo' // trocar"],
    ['a troca de plano perde o carimbo', 'troca', CP, '        ...sub.metadata,\n        tier: target,', "        ...sub.metadata, credit_rule: '',\n        tier: target,"],
    ['sem ler a regra, a compra segue no escuro', 'semLer', CONTA, "  if (!atual) throw new Error('credit_rule_unavailable')\n", ''],
    ['a leitura que falha vira filme', 'semLer', CONTA, 'return error || !data ? null : regraGravada(data.credit_rule)', "return error || !data ? 'filme' : regraGravada(data.credit_rule)"],
    ['resposta sem o campo vira filme', 'semLer', CONTA, "(valor === null || valor === 'filme' ?", "(valor == null || valor === 'filme' ?"],
    ['sem a confirmação do banco, a compra segue', 'semLer', CONTA, "if (error || data?.rule !== regra) throw new Error('credit_rule_unavailable')", 'void [data, error]'],
    ['a soma apaga o que aconteceu no meio', 'noMesmoInstante', LIDO, 'return Object.entries(lido).reduce(', 'return Object.entries({}).reduce('],
    ['só o saldo trava a soma', 'noMesmoInstante', WH, '            stripe_subscription_id: currentProfile?.stripe_subscription_id,\n', ''],
    ['a conta que mudou não é lida de novo', 'noMesmoInstante', WH, 'if (subUpdErr || volta >= 5) {', 'if (subUpdErr || volta >= 1) {'],
  ].filter((_, i) => i % deQuantas === qual - 1)
  let vivas = 0
  for (const [nome, cena, arquivo, de, para] of contraprovas) {
    transforms = { [arquivo]: [{ label: nome, apply: (s) => { assert.equal(s.split(de).length, 2, `sem âncora única`); return s.replace(de, () => para) } }] }
    let acusou = null
    try { await cenas[cena]() } catch (e) { acusou = String(e?.message ?? e) }
    if (process.env.VER_CONTRAPROVAS) console.log(`· ${nome} → ${String(acusou).replace(/\s+/g, ' ').slice(0, 170)}`)
    if (acusou === null || /sem âncora única/.test(acusou)) { vivas++; console.log(`CONTRAPROVA ${acusou === null ? 'VIVA' : 'SEM ALVO'}: ${nome}`) }
  }
  if (vivas) { console.log(`${vivas} contraprova(s) sem acusar`); process.exit(1) }
  console.log(`caixa: tudo certo, ${contraprovas.length} contraprovas acusadas`)
}
