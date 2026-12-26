// KINEO-CREDITO-POR-SEGUNDO-2612 — o caixa: as rotas de verdade (abrir a sessão, webhook, troca de plano) sobre o banco e a Stripe de mentira do teste da
// compra sem login. Roda por scripts/test-credito-por-segundo-2612.mjs (parte "caixa") ou direto:
//   node scripts/test-compra-sem-login-2026-10-06.mjs --credito-por-segundo-2612            (tudo)
//   acrescente --contraprovas=0 para só as cenas, ou --contraprovas=1/4 para uma fatia das contraprovas
import assert from 'node:assert/strict'
import { convertido } from './regra-no-banco-2612.mjs'

const VIRADA = Date.UTC(2027, 0, 1, 5, 0, 0), DIA = 86_400_000, HORA = 3_600_000, MIN = 60_000
const DateReal = globalThis.Date
/** Roda f com o relógio parado em `quando`. */
async function comRelogio(quando, f) {
  globalThis.Date = class extends DateReal {
    constructor(...a) { if (a.length) super(...a); else super(quando) }
    static now() { return quando }
  }
  try { return await f() } finally { globalThis.Date = DateReal }
}
/** Roda f com o relógio em `quando` e a versão do site montada em `montada`. Trocar a versão no meio da cena = publicar, ou voltar para uma de antes. */
const naVersao = async (montada, quando, f) => { globalThis.montadaDoTeste = String(montada); try { return await comRelogio(quando, f) } finally { delete globalThis.montadaDoTeste } }

const CK = 'app/api/stripe/checkout/route.ts', WH = 'app/api/stripe/webhook/route.ts', GC = 'lib/stripe/guestCheckout.ts', CV = 'lib/growth/checkoutValueContext.ts', CP = 'app/api/stripe/change-plan/route.ts', REGRA = 'lib/credits/regraDoCredito2701.ts', CONTA = 'lib/credits/regraDaConta2701.ts', LIDO = 'lib/payments/sobreOLido.ts', CONFIRMA = 'lib/growth/checkoutConta2612.ts', PORTAO = 'lib/growth/checkoutRobotGate.ts'

export async function testCreditoPorSegundo(h) {
  const { makeEnv, checkoutGet, sessionIdFromLocation, deliver, lastCreate, creates, guestPurchase, newBrowser, requestBrowser, fakeReq, ORIGIN } = h
  let serie = 0, transforms = {}
  // o que o `next build` faz com a hora da montagem, trocado por um valor que a cena muda (naVersao). Sem versão = como nos testes de sempre: vale só o instante
  const GRAVADA = { label: 'a hora da montagem', apply: (s) => s.replace('process.env.KINEO_MONTADA_EM_MS', '(globalThis as any).montadaDoTeste') }
  const novo = ({ mais = {}, ...opcoes } = {}) => { const env = makeEnv({ ...opcoes, transforms: { ...transforms, ...mais, [REGRA]: [GRAVADA, ...(transforms[REGRA] ?? [])] } }); env.stripe.products = { search: async () => ({ data: [{ id: 'prod_casa' }] }), create: async () => ({ id: 'prod_casa' }) }; return env }
  const pessoa = (env, profile = {}) => { const user = env.db.seedUser({ email: `pessoa${++serie}@exemplo.test`, createdAt: new DateReal(VIRADA - 90 * DIA).toISOString(), profile }); const browser = newBrowser(); browser.userId = user.id; return { user, browser } }
  const assinante = (env, marca, stripe = {}) => {
    const p = pessoa(env, { plan: 'starter', is_pro: true, has_paid: true, video_credits: 7, stripe_customer_id: 'cus_v', stripe_subscription_id: 'sub_v', ...marca })
    env.stripe.customerStore.set('cus_v', { id: 'cus_v', object: 'customer', email: p.user.email, metadata: { supabase_user_id: p.user.id } })
    env.stripe.subscriptionStore.set('sub_v', { id: 'sub_v', object: 'subscription', customer: 'cus_v', status: 'active', items: { data: [{ id: 'si_v', price: { id: 'price_v', currency: 'usd', unit_amount: 900, recurring: { interval: 'month' } } }] }, ...stripe, metadata: { tier: 'starter', supabase_user_id: p.user.id, plan_credits: '40', ...marca } })
    return p
  }
  /** O endereço como o botão da página o monta nesta hora (lib/growth/checkoutSubmit1012.ts): sempre com a conta de créditos que ela mostra. */
  const doBotao = (query) => `${query}&cr=${Date.now() >= VIRADA ? 'segundo' : 'filme'}`
  const abre = async (env, p, query) => sessionIdFromLocation(await checkoutGet(env, p.browser, doBotao(query)))
  /** A página de confirmação, quando o caixa não cobra: o texto dela e o endereço com que o botão segue. */
  const confirmacao = async (r) => { assert.equal(r.status, 200); const html = await r.text(); return { html, segue: /<form id="kineo-checkout-form" method="post"(?: action="([^"]*)")?>/.exec(html)[1]?.replace(/&amp;/g, '&') } }
  const LINHAS = { starter: 'Starter gives you 60 credits every month: 4 standard films of 15 seconds, or 1 of 1 minute.', basic: 'Creator gives you 150 credits every month: 10 standard films of 15 seconds, or 2 of 1 minute.', pro: 'Studio gives you 320 credits every month: 21 standard films of 15 seconds, or 5 of 1 minute.', business: 'Business gives you 500 credits every month: 33 standard films of 15 seconds, or 8 of 1 minute.' }
  const NOVA = ['segundo', '60', 'segundo', '60'], DE_ANTES = [undefined, '40', undefined, '40']
  /** O pedido como o navegador o faz pela porta de verdade: GET para ver, POST para abrir, com o cookie que a confirmação entrega. */
  const naPorta = (env) => async (b, metodo, q) => {
    const u = ORIGIN + '/api/stripe/checkout?' + q, req = Object.assign(new Request(u, { method: metodo, headers: { origin: ORIGIN, referer: ORIGIN + '/pricing', 'content-type': 'application/x-www-form-urlencoded', 'x-vercel-ip-country': 'US' }, body: metodo === 'POST' ? 'checkout_confirm=1' : undefined }), { nextUrl: new URL(u), cookies: fakeReq(u, { cookies: b.cookies }).cookies })
    const r = await requestBrowser.run(b, () => env.checkout[metodo === 'POST' ? 'POST' : 'GET'](req)), nonce = /kineo_guest_checkout=([^;]+)/.exec(r.headers.get('set-cookie') ?? ''); if (nonce) b.cookies.kineo_guest_checkout = nonce[1]; return r
  }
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
      const env = novo(); await guestPurchase(env, { query: doBotao('tier=starter&billing=monthly'), email: 'convidado@exemplo.test' })
      assert.deepEqual(doisCarimbos(env), ['segundo', '60', 'segundo', '60']); const dona = env.db.rows('profiles').find((l) => l.email === 'convidado@exemplo.test'); assert.deepEqual([dona.video_credits, dona.credit_rule], [60, 'segundo'])
    }),
    // vale o que estava na tela: caixa aberto antes da virada e pago depois é compra de hoje, também para quem já estava em 'segundo'
    naTela: async () => {
      const env = novo(), p = pessoa(env), novaConta = pessoa(env, { credit_rule: 'segundo', video_credits: 15 })
      const [s, s2] = await comRelogio(VIRADA - 60_000, async () => [await abre(env, p, 'tier=starter&billing=monthly'), await abre(env, novaConta, 'tier=starter&billing=monthly')])
      await comRelogio(VIRADA + 60_000, async () => { await paga(env, s); await paga(env, s2) })
      assert.deepEqual(conta(env, p), [40, null]); assert.deepEqual(conta(env, novaConta), [55, 'filme']); assert.deepEqual(trocas(env).map((t) => t.slice(0, 4)), [['segundo', 'filme', 15, 15]], 'de volta à conta de hoje, o crédito vale mais: nada é convertido')
    },
    // a compra carrega a conta de créditos que a página mostrou. Sem essa prova nada é cobrado: a confirmação mostra o que o plano dá hoje, e o botão dela segue
    prova: async () => {
      const casos = [[0, 'segundo', NOVA], [10 * MIN, 'segundo', NOVA], [49 * HORA, 'segundo', NOVA], [90 * DIA, 'segundo', NOVA], [0, 'filme', DE_ANTES], [10 * MIN, 'filme', DE_ANTES], [47 * HORA, 'filme', DE_ANTES], [48 * HORA - 1, 'filme', DE_ANTES],
        [48 * HORA, 'filme', null], [49 * HORA, 'filme', null], [90 * DIA, 'filme', null], ...[0, 10 * MIN, 47 * HORA, 49 * HORA].flatMap((d) => [undefined, '', 'SEGUNDO', 'filme ', 'outra'].map((cr) => [d, cr, null]))]
      for (const [depois, cr, carimbos] of casos) for (const comConta of [true, false]) await naVersao(VIRADA, VIRADA + depois, async () => {
        const env = novo(), b = comConta ? pessoa(env, { video_credits: 5 }).browser : newBrowser(), nome = JSON.stringify([depois / HORA, cr, comConta]), q = 'tier=starter&billing=monthly' + (cr === undefined ? '' : '&cr=' + encodeURIComponent(cr)), r = await checkoutGet(env, b, q)
        if (carimbos) { assert.ok(sessionIdFromLocation(r), nome); assert.deepEqual(doisCarimbos(env), carimbos, nome); return }
        const { html, segue } = await confirmacao(r); assert.equal(creates(env).length, 0, nome + ': nada foi aberto na Stripe'); assert.equal(env.db.events('checkout_attempted').length + env.db.events('checkout_started').length, 0, nome)
        assert.ok(html.includes(`<p>${LINHAS.starter}</p>`), nome); assert.equal(segue, '?tier=starter&billing=monthly&cr=segundo', nome)
        assert.ok(sessionIdFromLocation(await checkoutGet(env, b, segue.slice(1))), nome); assert.deepEqual(doisCarimbos(env), NOVA, nome)
      })
      // cada plano diz o dele, e o resto do endereço segue junto
      for (const tier of Object.keys(LINHAS)) await naVersao(VIRADA, VIRADA + DIA, async () => {
        const env = novo(), { html, segue } = await confirmacao(await checkoutGet(env, pessoa(env).browser, `tier=${tier}&billing=annual&intent_campaign=a%26b%22&promo=X`)); assert.ok(html.includes(`<p>${LINHAS[tier]}</p>`), tier); assert.equal(segue, `?tier=${tier}&billing=annual&intent_campaign=a%26b%22&promo=X&cr=segundo`)
      })
    },
    // a virada é uma publicação: na versão montada antes dela o caixa é o de sempre, com qualquer marca, mesmo com o relógio já em janeiro
    versao: async () => {
      for (const montada of [VIRADA - 3 * DIA, VIRADA - 1]) for (const agora of [VIRADA - 1, VIRADA, VIRADA + 10 * MIN, VIRADA + 3 * DIA]) await naVersao(montada, agora, async () => {
        const env = novo(), p = pessoa(env), nome = JSON.stringify([montada - VIRADA, agora - VIRADA]), sessoes = []
        for (const cr of ['', '&cr=filme', '&cr=segundo', '&cr=outra']) sessoes.push(sessionIdFromLocation(await checkoutGet(env, p.browser, 'tier=starter&billing=monthly' + cr)))
        assert.ok(sessoes[0], nome); assert.deepEqual(new Set(sessoes).size, 1, nome + ': o mesmo pedido, a mesma sessão'); assert.equal(new Set(creates(env).map((c) => JSON.stringify([c.params, c.idempotencyKey]))).size, 1, nome); assert.deepEqual(doisCarimbos(env), DE_ANTES, nome)
        const visitante = newBrowser(), convidado = []; for (const cr of ['', '&cr=segundo']) { assert.ok(sessionIdFromLocation(await checkoutGet(env, visitante, 'tier=starter&billing=monthly' + cr)), nome); convidado.push(JSON.stringify(lastCreate(env).params.metadata)) } assert.equal(convidado[0], convidado[1], nome)
      })
      for (const agora of [VIRADA - 1, VIRADA]) await naVersao(VIRADA, agora, async () => { const env = novo(); assert.ok(await abre(env, pessoa(env), 'tier=starter&billing=monthly')); assert.deepEqual(doisCarimbos(env), agora < VIRADA ? DE_ANTES : NOVA); const semMarca = await checkoutGet(env, pessoa(env).browser, 'tier=starter&billing=monthly'); assert.equal(sessionIdFromLocation(semMarca) !== null, agora < VIRADA, 'até o último milissegundo, o caixa de sempre') })
      // publicada com atraso: nada muda até a troca, e a aba que ficou aberta compra pelo que mostrou; depois disso, quem não mostra a conta lê a de hoje
      const env = novo(), a = pessoa(env), b = pessoa(env), c = pessoa(env), T0 = VIRADA + 5 * HORA
      await naVersao(VIRADA - DIA, T0 - MIN, async () => { assert.ok(sessionIdFromLocation(await checkoutGet(env, a.browser, 'tier=starter&billing=monthly' + '&cr=filme'))); assert.deepEqual(doisCarimbos(env), DE_ANTES) })
      await naVersao(T0, T0 + MIN, async () => { assert.ok(sessionIdFromLocation(await checkoutGet(env, b.browser, 'tier=starter&billing=monthly' + '&cr=filme'))); assert.deepEqual(doisCarimbos(env), DE_ANTES); assert.ok(sessionIdFromLocation(await checkoutGet(env, c.browser, 'tier=starter&billing=monthly' + '&cr=segundo'))); assert.deepEqual(doisCarimbos(env), NOVA) })
    },
    // voltar para uma versão de antes da virada: quem chega compra pela conta de antes, e quem já comprou na nova fica com a sua, na compra em aberto e na renovação
    volta: async () => {
      const env = novo(), p = pessoa(env, { video_credits: 35 }), q = pessoa(env, { video_credits: 5 }), antes = VIRADA - DIA; let aberta
      await naVersao(VIRADA + MIN, VIRADA + HORA, async () => { await paga(env, await abre(env, p, 'tier=starter&billing=monthly')); aberta = await abre(env, q, 'tier=starter&billing=monthly') }); assert.deepEqual(conta(env, p), [120, 'segundo'])
      await naVersao(antes, VIRADA + 2 * HORA, async () => {
        await paga(env, aberta); assert.deepEqual(conta(env, q), [convertido(5) + 60, 'segundo'], 'a página já aberta vale o que mostrou')
        const chega = pessoa(env); assert.ok(sessionIdFromLocation(await checkoutGet(env, chega.browser, 'tier=starter&billing=monthly' + '&cr=segundo'))); assert.deepEqual(doisCarimbos(env), DE_ANTES)
      })
      const outro = novo(), s = assinante(outro, { credit_rule: 'segundo' }); await naVersao(antes, VIRADA + 31 * DIA, () => deliver(outro, 'invoice.payment_succeeded', { id: 'in_volta', object: 'invoice', billing_reason: 'subscription_cycle', subscription: 'sub_v', amount_paid: 900, currency: 'usd', created: Math.floor(Date.now() / 1000) })); assert.deepEqual(conta(outro, s), [60, 'segundo'])
      const { creditCostForDuration, conta: regraDaConta } = { ...outro.world.load('lib/credits/engineCost.ts'), conta: outro.world.load(CONTA).regraDaConta }; await naVersao(antes, VIRADA + 31 * DIA, async () => assert.equal(creditCostForDuration('cinematic_ai', true, 60, await regraDaConta(outro.db, s.user.id)), 60))
    },
    // a sessão já criada mantém a conta com que nasceu. Pedir de novo com a outra conta abre outra, e pedir igual devolve a mesma
    outraConta: async () => {
      for (const comConta of [true, false]) await naVersao(VIRADA, VIRADA + 10 * MIN, async () => {
        const env = novo(), b = comConta ? pessoa(env).browser : newBrowser({ kineo_guest_checkout: 'n'.repeat(43) }), pede = async (cr) => { const s = sessionIdFromLocation(await checkoutGet(env, b, `${'tier=starter&billing=monthly'}&cr=${cr}`)); return [s, env.stripe.sessionStore.get(s).metadata.credit_rule] }
        const antiga = await pede('filme'), nova = await pede('segundo'), antiga2 = await pede('filme'), nova2 = await pede('segundo')
        assert.deepEqual([antiga[1], nova[1]], [undefined, 'segundo']); assert.notEqual(antiga[0], nova[0]); assert.deepEqual([antiga2, nova2], [antiga, nova])
      })
    },
    // aberta antes da troca, ou por uma aba antiga, e retomada dias depois, já na versão nova: é a mesma página da Stripe, com a conta que ela mostrava
    retomada: async () => {
      for (const [montada, quando] of [[VIRADA - DIA, VIRADA - 10 * MIN], [VIRADA, VIRADA + 47 * HORA]]) {
        const env = novo(), p = pessoa(env, { video_credits: 5 }); let s; await naVersao(montada, quando, async () => { s = sessionIdFromLocation(await checkoutGet(env, p.browser, 'tier=starter&billing=monthly' + '&cr=filme')); assert.ok(s) })
        const guardada = env.stripe.sessionStore.get(s), fim = Math.floor(quando / 1000) + 86_400; Object.assign(guardada, { amount_subtotal: guardada.amount_total, created: Math.floor(quando / 1000), expires_at: fim, success_url: guardada._params.success_url, cancel_url: guardada._params.cancel_url })
        p.browser.cookies.kineo_checkout_session = s; env.db.rows('events').forEach((e) => { e.created_at ??= new DateReal(quando).toISOString() })
        const retoma = async () => { const R = env.world.load('app/api/stripe/checkout/resume/route.ts'), vai = (u) => requestBrowser.run(p.browser, () => R.GET(fakeReq(ORIGIN + u, { cookies: p.browser.cookies }))), ficha = await (await vai('/api/stripe/checkout/resume')).json(); assert.equal(ficha.available, true, JSON.stringify(ficha)); return (await vai(ficha.resumeUrl)).headers.get('location') }
        await naVersao(VIRADA, Math.max(quando, VIRADA) + 20 * HORA, async () => assert.equal(await retoma(), guardada.url, 'ainda aberta: a mesma página'))
        // três dias depois ela expirou: a Stripe reabre uma cópia dela
        Object.assign(guardada, { status: 'expired', url: null, after_expiration: { recovery: { enabled: true, url: 'https://buy.stripe.com/r/copia', expires_at: fim + 30 * 86_400 } } })
        await naVersao(VIRADA, quando + 3 * DIA, async () => {
          assert.equal(await retoma(), 'https://buy.stripe.com/r/copia'); const copia = { ...guardada, id: 'cs_test_00000copia', status: 'open', url: 'https://checkout.stripe.com/c/pay/cs_test_00000copia', recovered_from: s }; env.stripe.sessionStore.set(copia.id, copia)
          await paga(env, copia.id); assert.deepEqual(conta(env, p), [45, null]); assert.equal(concedido(env), 40); assert.deepEqual(trocas(env), []); assert.equal(creates(env).length, 1)
        })
      }
    },
    // a porta de verdade: ver o link só mostra a confirmação, e quem abre a Stripe é o envio dela. Link de e-mail, navegador sem JavaScript, aba de antes e botão de agora
    porta: async () => {
      const env = novo({ checkoutPostMode: 'release' }), G = env.world.load(PORTAO), plano = env.world.load('lib/growth/checkoutGatePlan0312.ts').checkoutGatePlan, pede = naPorta(env)
      const deSempre = (q) => G.checkoutGateHtml('confirmation', plano(new URLSearchParams(q))), CARRINHO = 'pack=season_2612&cart=1&visto=2900&versao=1'
      // antes da virada, a página de confirmação é a de sempre, byte a byte, com ou sem marca
      await naVersao(VIRADA - DIA, VIRADA + HORA, async () => { for (const q of ['tier=starter&billing=monthly', 'tier=starter&billing=monthly' + '&cr=filme', 'tier=starter&billing=monthly' + '&cr=segundo', 'tier=basic', CARRINHO]) assert.equal(await (await pede(newBrowser(), 'GET', q)).text(), deSempre(q), q); assert.equal((await pede(newBrowser({ kineo_guest_checkout: 'n'.repeat(43) }), 'POST', 'tier=starter&billing=monthly')).status, 303) })
      const porta = (depois, f) => naVersao(VIRADA, VIRADA + depois, f), abriu = (r, carimbos, nome) => { assert.equal(r.status, 303, nome); assert.ok(sessionIdFromLocation(r), nome); assert.deepEqual(doisCarimbos(env), carimbos, nome) }
      for (const [nome, q] of [['link de e-mail', 'tier=starter&billing=monthly&utm_medium=email'], ['sem JavaScript', 'tier=starter&billing=monthly']]) for (const depois of [10 * MIN, 47 * HORA, 49 * HORA, 90 * DIA]) await porta(depois, async () => {
        const b = newBrowser(), n = creates(env).length, { html, segue } = await confirmacao(await pede(b, 'GET', q)); assert.ok(html.includes(LINHAS.starter), nome); assert.equal(segue, `?${q}&cr=segundo`); assert.equal(creates(env).length, n); abriu(await pede(b, 'POST', segue.slice(1)), NOVA, nome)
      })
      // o envio de uma aba de antes desta entrega não traz marca: vê a conta de hoje, e só então segue. O de uma aba de antes da virada traz a dela, por 48 horas
      const aba = (cr) => [newBrowser({ kineo_guest_checkout: 'v'.repeat(43) }), 'tier=starter&billing=monthly' + cr]
      for (const [depois, cr, carimbos] of [[10 * MIN, '&cr=filme', DE_ANTES], [47 * HORA, '&cr=filme', DE_ANTES], [49 * HORA, '&cr=filme', null], [10 * MIN, '', null], [49 * HORA, '', null], [10 * MIN, '&cr=segundo', NOVA]]) await porta(depois, async () => {
        const [b, q] = aba(cr), nome = JSON.stringify([depois / HORA, cr]), n = creates(env).length, r = await pede(b, 'POST', q); if (carimbos) return abriu(r, carimbos, nome)
        const { html, segue } = await confirmacao(r); assert.ok(html.includes(LINHAS.starter), nome); assert.equal(creates(env).length, n, nome); abriu(await pede(b, 'POST', segue.slice(1)), NOVA, nome)
      })
      // a página de quem ainda está no prazo mostra a conta da aba, e segue com ela
      await porta(HORA, async () => { const { html, segue } = await confirmacao(await pede(newBrowser(), 'GET', 'tier=starter&billing=monthly' + '&cr=filme')); assert.ok(html.includes('Starter gives you 40 credits every month: 4 standard films of 15 seconds, or 1 of 1 minute.')); assert.equal(segue, '?tier=starter&billing=monthly&cr=filme') })
      // a temporada não depende da conta: a mesma página, e o mesmo endereço no envio
      await porta(HORA, async () => { const html = await (await pede(newBrowser(), 'GET', CARRINHO)).text(); assert.equal(html, deSempre(CARRINHO)); assert.ok(!/ action=/.test(html)) })
    },
    // o link direto de cada carta e o do llms.txt, tirados do código que os escreve: chegam sem a marca, leem a conta de hoje, e o botão leva à Stripe. Uma confirmação só
    links: async () => {
      const abre2 = (arquivo, nomes) => ({ [arquivo]: [{ label: 'a função que monta o link', apply: (s) => `${s}\nexport const paraOTeste = { ${nomes} }\n` }] }), CARTAO = 'app/api/admin/send-card-declined/route.ts', AVULSO = 'app/api/cron/send-oneoff-unlock/route.ts'
      const env = novo({ checkoutPostMode: 'release', mais: { ...abre2(CARTAO, 'tentarDeNovoUrl, packUrl'), ...abre2(AVULSO, 'buildEmail'),
        'lib/kineoFacts.ts': [{ label: 'a oferta do 1º mês ligada: é com ela que o llms.txt escreve o link direto', apply: (s) => s.replace('  if (!WELCOME20_SITE_OFFER_LIVE) return null\n', '') }] } }), pede = naPorta(env), acha = (texto) => /https:\/\/www\.usekineo\.com\/api\/stripe\/checkout\?([^\s"<)]+)/.exec(texto.replace(/&amp;/g, '&'))[1]
      await naVersao(VIRADA, VIRADA + DIA, async () => {
        const cartao = env.world.load(CARTAO).paraOTeste, d1 = env.world.load('app/api/admin/send-card-entry-d1/route.ts').buildCardEntryD1Email({ userId: 'u', email: 'a@exemplo.test', hitPaywall: true }), quente = env.world.load('app/api/admin/send-checkout-hot-nudge/route.ts').linkBoasVindas('pro'), llms = await (await env.world.load('app/llms.txt/route.ts').GET()).text()
        const dePlano = { 'send-card-declined': [acha(cartao.tentarDeNovoUrl('starter')), 'starter'], 'send-card-entry-d1': [acha(d1.html), 'basic'], 'send-checkout-hot-nudge': [acha(quente), 'pro'], 'llms.txt': [acha(llms), 'basic'] }
        for (const [nome, [q, tier]] of Object.entries(dePlano)) for (const comConta of [true, false]) {
          assert.equal(new URLSearchParams(q).get('cr'), null, nome); assert.equal(new URLSearchParams(q).get('tier'), tier, nome); const b = comConta ? pessoa(env).browser : newBrowser(), n = creates(env).length
          const { html, segue } = await confirmacao(await pede(b, 'GET', q)); assert.ok(html.includes(`<p>${LINHAS[tier]}</p>`), nome); assert.deepEqual(new URLSearchParams(segue), new URLSearchParams(q + '&cr=segundo'), nome); assert.equal(creates(env).length, n, nome)
          const r = await pede(b, 'POST', segue.slice(1)), para = r.headers.get('location'); assert.equal(r.status, 303, nome)
          if (/^https:\/\/checkout\.stripe\.com\//.test(para)) { assert.equal(lastCreate(env).params.metadata.credit_rule, 'segundo', nome); continue }
          // oferta que pede conta: vai ao cadastro, e a volta traz a prova. A mesma confirmação, e daí a Stripe
          const volta = new URL(new URL(para).searchParams.get('redirect'), ORIGIN); assert.ok(!comConta && new URL(para).pathname === '/signup', `${nome}: ${para}`); assert.equal(volta.pathname, '/api/stripe/checkout'); assert.equal(volta.searchParams.get('cr'), 'segundo', nome)
          b.userId = pessoa(env).user.id; const denovo = await confirmacao(await pede(b, 'GET', volta.search.slice(1))); assert.ok(denovo.html.includes(`<p>${LINHAS[tier]}</p>`), nome); const fim = await pede(b, 'POST', denovo.segue.slice(1)); assert.equal(fim.status, 303, nome); assert.match(fim.headers.get('location'), /^https:\/\/checkout\.stripe\.com\//, nome); assert.equal(lastCreate(env).params.metadata.credit_rule, 'segundo', nome)
        }
        // o link de pacote avulso não é de plano: a confirmação de sempre, sem linha nem marca, e o fim é a página de planos
        for (const q of [acha(cartao.packUrl()), acha(env.world.load(AVULSO).paraOTeste.buildEmail('u', 40, 1).html)]) { assert.equal(new URLSearchParams(q).get('pack'), 'starter'); const b = pessoa(env).browser, { html, segue } = await confirmacao(await pede(b, 'GET', q)); assert.equal(segue, undefined); assert.ok(!/credits every month/.test(html)); const r = await pede(b, 'POST', q); assert.equal(r.status, 303); assert.equal(new URL(r.headers.get('location')).pathname, '/pricing') }
      })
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
    ['a virada chega cedo no caixa', 'versao', REGRA, 'quandoMs >= VIRADA_DO_CREDITO_2701_MS && !', 'quandoMs + 1 >= VIRADA_DO_CREDITO_2701_MS && !'],
    ['a versão de antes já vende pela conta nova', 'versao', REGRA, ' && !montadaAntesDaVirada()', ''],
    ['a versão de antes pede a prova', 'versao', REGRA, "  if (regraDeQuemChega(agoraMs) === 'filme') return 'filme'\n", ''],
    ['a regra não nasce no caixa', 'depois', CK, 'tier, true, regraDoCredito, billing', "tier, true, 'filme', billing"],
    ['sem a prova, o caixa cobra', 'prova', CK, '    if (!regraDoCredito) return checkoutReadResponse(req)\n    return await buildAndRedirect(req, tier, true, regraDoCredito,', "    return await buildAndRedirect(req, tier, true, regraDoCredito ?? 'segundo',"],
    ['a aba de antes compra pela conta nova', 'prova', REGRA, "  return marca === 'filme' && agoraMs < VIRADA_DO_CREDITO_2701_MS + ABA_ANTIGA_VALE_MS ? 'filme' : null", "  return marca === 'filme' ? 'segundo' : null"],
    ['a aba de antes vale para sempre', 'prova', REGRA, "marca === 'filme' && agoraMs < VIRADA_DO_CREDITO_2701_MS + ABA_ANTIGA_VALE_MS ?", "marca === 'filme' ?"],
    ['qualquer marca serve de prova', 'prova', REGRA, "  if (marca === 'segundo') return 'segundo'", "  if (marca && marca !== 'filme') return 'segundo'"],
    ['a confirmação não diz o que o plano dá', 'prova', PORTAO, "${conta ? `<p>${conta.linha}</p>\n` : ''}", ''],
    ['o botão da confirmação perde a prova', 'prova', CONFIRMA, "  destino.set('cr', regra)\n", ''],
    ['a confirmação mostra a conta de antes', 'prova', CONFIRMA, "?? 'segundo'", "?? 'filme'"],
    ['a página de antes da virada ganha a linha', 'porta', CONFIRMA, " || regraDeQuemChega(agoraMs) === 'filme'", ''],
    ['a temporada também pede a prova', 'porta', CONFIRMA, "query.get('pack') || ", ''],
    ['a volta de versão tira a conta de quem comprou', 'volta', WH, 'lerRegraDoCredito(session.metadata?.credit_rule), { source', "'filme', { source"],
    ['a volta do cadastro perde a prova', 'links', CK, '/signup?reason=checkout&redirect=${encodeURIComponent(resume)}', "/signup?reason=checkout&redirect=${encodeURIComponent(resume.replace(/&cr=[a-z]+/, ''))}"],
    ['a carta promete a conta de antes na confirmação', 'links', CONFIRMA, 'regraNoCaixa(agoraMs, query.get(\'cr\')) ??', "'filme' ??"],
    ['a retomada passa para a conta nova', 'retomada', WH, 'lerRegraDoCredito(session.metadata?.credit_rule), { source', "'segundo', { source"],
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
