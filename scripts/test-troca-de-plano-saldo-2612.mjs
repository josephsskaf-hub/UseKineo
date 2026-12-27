// TROCA-DE-PLANO-SALDO-2612 — trocar de plano mexe no saldo de agora, uma vez só, e a conta fica no plano que a Stripe tem. Roda a rota de verdade (app/api/stripe/change-plan) com a Stripe e o banco
// de mentira: um filme cobrado ou devolvido enquanto a Stripe responde não se perde; duas abas pedindo planos diferentes não se cruzam; e uma troca que parou entre a Stripe e a conta termina no clique
// seguinte, sem nova cobrança. Sem rede. Cada contraprova estraga uma linha e tem de acusar. Quanto a subida cobra e dá: scripts/test-subida-mes-novo-2612.mjs.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { LIDO, MIN, RESERVA, ROTA, TEXTOS, U, copia, mundo, porta, registro, respira } from './test-support/mundo-da-troca-2612.mjs'

const COTA = 'lib/billing/cotaDoPeriodo2612.ts', CANCELAR = 'app/api/stripe/cancel-save/route.ts'
/** Uma troca de antes de a subida cobrar no dia, parada entre a Stripe e a conta: a assinatura já está no plano novo, e os créditos dela ainda não entraram. */
const parada = (de, para, saldo, { conta = {}, marca = {}, ...mais } = {}) => mundo({ conta: { plan: de, video_credits: saldo, ...conta }, assinatura: { metadata: { supabase_user_id: U, tier: para, plan_changed_from: de, ...marca } }, ...mais })
const cenas = {
  // sem ninguém no meio: o pedido à Stripe, o saldo, a resposta e o registro de sempre, e a ordem de tudo
  sempre: async (troca) => {
    // subir: a mesma ordem, com a conta e o crédito entrando juntos
    const m = mundo({ troca }), C = m.C, soma = C.basic - C.starter, { charge } = (await m.previa('basic')).body; m.caminho.length = 0; const r = await m.clica('basic', { charge }); assert.ok(soma > 0)
    assert.deepEqual([r.status, r.body], [200, { ok: true, tier: 'basic', plan: 'basic', credits: 60 + soma, trialing: false }]); assert.deepEqual(m.fim(), ['basic', 60 + soma, 'basic']); assert.deepEqual(registro(m), ['plan_changed', true, 'starter', 'basic', 60, soma, true]); assert.equal(m.eventos.length, 1); assert.deepEqual([m.caminho, m.reservas], [['reserva', 'lê a Stripe', 'Stripe basic', 'conta basic', 'solta'], []], 'a reserva vem antes da Stripe e sai depois da conta')
    // descer: o pedido à Stripe, o saldo, a resposta e o registro de sempre. Não tira crédito
    const d = mundo({ troca, conta: { plan: 'pro', video_credits: 77 } }), rd = await d.pede('starter'); assert.deepEqual([rd.status, rd.body, d.fim(), registro(d)], [200, { ok: true, tier: 'starter', plan: 'starter', credits: 77, trialing: false }, ['starter', 77, 'starter'], ['plan_changed', true, 'pro', 'starter', 77, 0, true]])
    assert.equal(d.pedidos.length, 1); const { metadata, ...p } = d.pedidos[0]; assert.deepEqual(p, { id: 'sub_1', items: [{ id: 'si_1', price_data: { currency: 'usd', product: 'prod_starter', unit_amount: m.L('lib/checkoutPricing.ts').TIER_PRICES.starter.usd, recurring: { interval: 'month' } }, quantity: 1 }], proration_behavior: 'create_prorations' })
    assert.deepEqual([metadata.tier, metadata.plan_credits, metadata.outra, metadata.plan_changed_from], ['starter', String(C.starter), 'fica', 'pro']); assert.deepEqual([d.caminho, d.reservas], [['reserva', 'lê a Stripe', 'Stripe starter', 'conta starter', 'solta'], []])
    // no teste não entra nenhum
    const t = mundo({ troca, trial: true, conta: { plan: 'basic_trial', video_credits: 80 } }), rt = await t.clica('pro'); assert.deepEqual([rt.body.plan, rt.body.credits, t.fim()], ['pro_trial', 80, ['pro_trial', 80, 'pro']]); assert.equal(t.pedidos[0].proration_behavior, 'none')
    // conta com o saldo vazio no banco
    const v = mundo({ troca, conta: { video_credits: null } }); await v.clica('basic'); assert.deepEqual(v.fim(), ['basic', C.basic, 'basic'])
    // o que o perfil recusa sozinho não reserva nem chega à Stripe; a recusa que depende da Stripe solta a reserva
    for (const [conta, tier, erro, caminho] of [[{}, 'starter', 'same_plan', []], [{ stripe_subscription_id: null }, 'basic', 'no_subscription', []], [{ stripe_subscription_id: null, paypal_subscription_id: 'p' }, 'basic', 'paypal_subscription', []], [{}, 'basic', 'subscription_not_active', ['reserva', 'lê a Stripe', 'solta']], [{}, 'basic', 'not_owner', ['reserva', 'lê a Stripe', 'solta']], [{}, 'basic', 'annual_needs_support', ['reserva', 'lê a Stripe', 'solta']]]) {
      const o = mundo({ troca, conta, assinatura: { subscription_not_active: { status: 'past_due' }, not_owner: { metadata: { supabase_user_id: 'outra', tier: 'starter' } }, annual_needs_support: { items: { data: [{ id: 'si_1', price: { recurring: { interval: 'year' } } }] } } }[erro] ?? {} }), x = await o.pede(tier); assert.equal(x.body.error, erro); assert.deepEqual([o.caminho, o.reservas], [caminho, []], erro)
    }
    // a Stripe recusou: nada mudou, a resposta diz isso, e a reserva sai
    const s = mundo({ troca, conta: { plan: 'pro', video_credits: 60 }, naStripe: () => { s.sub.metadata.tier = 'pro'; throw new Error('fora do ar') } }), rs = await s.clica('starter'); assert.deepEqual([rs.status, rs.body.error, s.reservas], [502, 'stripe_update_failed', []]); assert.deepEqual(s.fim(), ['pro', 60, 'pro'])
  },
  // um filme cobrado ou devolvido enquanto a Stripe responde: 60, menos 15, mais a diferença
  noMeio: async (troca) => {
    for (const delta of [-15, 35]) {
      const m = mundo({ troca, naStripe: (p) => { p.video_credits += delta } }), soma = m.C.basic - m.C.starter, r = await m.clica('basic'); assert.deepEqual([m.fim(), r.body.credits], [['basic', 60 + delta + soma, 'basic'], 60 + delta + soma], `na Stripe ${delta}`)
      // e entre a leitura e a gravação de uma troca que estava parada
      const g = parada('starter', 'basic', 60, { troca, aoGravar: (vez, p) => { if (vez === 1) p.video_credits += delta } }); assert.equal((await g.clica('basic')).body.credits, 60 + delta + soma); assert.deepEqual([g.fim(), registro(g).slice(4)], [['basic', 60 + delta + soma, 'basic'], [60 + delta, soma, true]], `na gravação ${delta}`)
    }
    const d = mundo({ troca, conta: { plan: 'pro' }, naStripe: (p) => { p.video_credits -= 15 } }); assert.equal((await d.clica('starter')).body.credits, 45); assert.deepEqual(d.fim(), ['starter', 45, 'starter'], 'descer com um débito no meio')
  },
  // duas abas saindo do mesmo plano. A Stripe recebe uma troca por vez: a outra é recusada sem chegar a ela, e a conta e a Stripe terminam no mesmo plano, com a diferença uma vez
  duasAbas: async (troca) => {
    for (const [a, b] of [['pro', 'starter'], ['starter', 'pro'], ['pro', 'pro']]) {
      const volta = porta(), m = mundo({ troca, conta: { plan: 'basic', video_credits: 150 }, naStripe: (_p, n) => (n === 1 ? volta.p : null) }), nome = a + ' e ' + b, ganhou = Math.max(0, m.C[a] - m.C.basic)
      const primeira = m.clica(a); await respira(); const segunda = await m.clica(b); assert.deepEqual([segunda.status, segunda.body, m.pedidos.length], [409, { error: 'switch_in_progress' }, 1], nome); volta.abre(); assert.equal((await primeira).status, 200)
      assert.deepEqual([m.fim(), m.reservas], [[a, 150 + ganhou, a], []], nome); assert.deepEqual(m.eventos.map((e) => [e.metadata.to, e.metadata.credits_delta]), [[a, ganhou]])
      // e depois dela a segunda aba pode: parte do plano em que a conta está
      const depois = await m.clica(b); if (a === b) assert.equal(depois.body.error, 'same_plan'); else assert.deepEqual([depois.status, m.fim()], [200, [b, 150 + Math.max(0, Math.max(m.C[a], m.C[b]) - m.C.basic), b]], nome + ', depois')
    }
    // a segunda aba leu a conta antes, e a primeira terminou inteira entre a leitura e a reserva: o perfil é lido de novo
    const m = mundo({ troca, conta: { plan: 'basic', video_credits: 150 } }); let entrou = false; const antes = mundo({ troca, conta: { plan: 'basic', video_credits: 150 }, aoReservar: () => { if (!entrou) { entrou = true; Object.assign(antes.perfil, { plan: 'pro', video_credits: 320 }); antes.sub.metadata = { ...antes.sub.metadata, tier: 'pro', plan_changed_from: 'basic' } } return null } })
    assert.deepEqual((await antes.clica('pro')).body, { error: 'same_plan', tier: 'pro' }); assert.deepEqual([antes.fim(), antes.pedidos.length, antes.reservas], [['pro', 320, 'pro'], 0, []]); void m
    // de ou para o Business é a mesma reserva: enquanto uma troca corre, nada chega à Stripe; a prévia, que só lê, não reserva
    const w = porta(), n = mundo({ troca, conta: { plan: 'basic', video_credits: 150 }, naStripe: (_p, n) => (n === 1 ? w.p : null) }), p1 = n.clica('pro'); await respira(); assert.deepEqual((await n.clica('business')).body, { error: 'switch_in_progress' }); w.abre(); await p1; assert.deepEqual(n.fim(), ['pro', 320, 'pro'])
    const v = mundo({ troca, conta: { plan: 'basic' } }); await v.clica('business', { preview: true }).catch(() => null); assert.ok(!v.caminho.includes('reserva'), 'a prévia não reserva')
  },
  // a Stripe trocou e a conta não gravou (banco fora, conta que não para de mudar, servidor caído no meio): a resposta não é de sucesso, e o clique seguinte termina sem pedir nada de novo à Stripe
  parou: async (troca) => {
    const fora = { message: 'timeout' }, tentos = (n) => { let k = 0; return () => (k++ < n ? fora : null) }
    for (const [nome, o] of Object.entries({ 'sem gravar': { aoGravar: tentos(5) }, 'sem ler': { aoLer: (vez) => (vez > 2 && vez <= 7 ? fora : null) }, 'não para de mudar': { aoGravar: (vez, p) => { if (vez <= 5) p.video_credits += 1 } } })) {
      const m = parada('basic', 'pro', 150, { troca, ...o }), r = await m.pede('pro'), saldo = m.perfil.video_credits; assert.deepEqual([r.status, r.body], [503, { error: 'account_update_pending', tier: 'pro' }], nome); assert.deepEqual([m.fim(), m.reservas], [['basic', saldo, 'pro'], []], nome)
      assert.deepEqual([registro(m)[1], registro(m)[5], registro(m)[6], m.eventos.at(-1).metadata.stripe_updated], [false, 0, false, true], nome); const texto = m.L(TEXTOS).planSwitchErrorText('account_update_pending'); assert.match(texto, /was switched.*Press the same button again.*not be charged twice/); assert.doesNotMatch(texto, /Nothing was changed/)
      // o mesmo clique de novo: a Stripe já está lá
      const s = await m.pede('pro'); assert.deepEqual([s.status, s.body, m.pedidos.length], [200, { ok: true, tier: 'pro', plan: 'pro', credits: saldo + 170, trialing: false }, 0], nome); assert.deepEqual(m.fim(), ['pro', saldo + 170, 'pro']); assert.deepEqual([...registro(m), m.eventos.at(-1).metadata.resumed], ['plan_changed', true, 'basic', 'pro', saldo, 170, true, true]); assert.equal((await m.clica('pro')).body.error, 'same_plan')
    }
    // a outra tela que troca de plano usa o mesmo texto, que está em todas as línguas do menu
    { const texto = mundo({ troca }).L(TEXTOS).planSwitchErrorText('account_update_pending'), linguas = JSON.parse(fs.readFileSync('lib/ui/refinementCopy.json', 'utf8')); assert.match(fs.readFileSync('components/billing/CancelSaveFlow.tsx', 'utf8'), /data\?\.error === 'account_update_pending' \|\| stale\s+\? planSwitchErrorText\(data\?\.error \?\? ''\)/); for (const [l, frases] of Object.entries(linguas)) assert.ok(frases[texto] && (l === 'en' || frases[texto] !== texto), l); assert.ok(fs.readFileSync('lib/ui/interface/he.ts', 'utf8').includes(`'${texto}': '`)) }
    // o clique seguinte é em outro plano: a conta primeiro alcança a Stripe, com a diferença que foi paga, e só então troca
    const m = parada('basic', 'pro', 150, { troca, aoGravar: tentos(5) }); await m.pede('pro'); const r = await m.pede('starter'); assert.deepEqual([r.status, m.fim(), m.pedidos.map((p) => [p.metadata.plan_changed_from, p.metadata.tier])], [200, ['starter', 320, 'starter'], [['pro', 'starter']]]); assert.deepEqual(m.eventos.map((e) => [e.metadata.ok, e.metadata.to, e.metadata.credits_delta]), [[false, 'pro', 0], [true, 'pro', 170], [true, 'starter', 0]])
    // uma troca para baixo que parou também termina, sem crédito; no teste, também
    const d = mundo({ troca, conta: { plan: 'pro', video_credits: 90 }, aoGravar: tentos(5) }); assert.deepEqual(await d.clica('starter'), { status: 503, body: { error: 'account_update_pending', tier: 'starter' } }); assert.equal((await d.clica('starter')).status, 200); assert.deepEqual([d.fim(), d.pedidos.length], [['starter', 90, 'starter'], 1])
    const t = mundo({ troca, trial: true, conta: { plan: 'starter_trial', video_credits: 80 }, aoGravar: tentos(5) }); await t.clica('pro'); assert.deepEqual([(await t.clica('pro')).body, t.pedidos.length], [{ ok: true, tier: 'pro', plan: 'pro_trial', credits: 80, trialing: true }, 1])
    // e continua sem dar: continua sem sucesso, e nada foi somado
    const c = parada('basic', 'pro', 150, { troca, aoGravar: () => fora }); await c.pede('pro'); assert.deepEqual((await c.pede('starter')).body, { error: 'account_update_pending', tier: 'pro' }); assert.deepEqual([c.fim(), c.pedidos.length, c.reservas], [['basic', 150, 'pro'], 0, []])
    // a conta gravou e só a resposta se perdeu: é sucesso, uma vez, mesmo com um filme cobrado depois
    const g = parada('basic', 'pro', 150, { troca, aoGravar: (vez, p, patch) => { if (vez !== 1) return null; Object.assign(p, copia(patch)); p.video_credits -= 10; return fora } }), rg = await g.pede('pro'); assert.deepEqual([rg.body.credits, g.fim(), registro(g).slice(4)], [310, ['pro', 310, 'pro'], [140, 170, true]])
    // a resposta da Stripe se perdeu depois de ela trocar: o clique seguinte termina
    const s = mundo({ troca, conta: { plan: 'pro', video_credits: 150 }, naStripe: () => { throw new Error('socket hang up') } }); assert.equal((await s.clica('starter')).body.error, 'stripe_update_failed'); assert.deepEqual([(await s.clica('starter')).status, s.fim(), s.pedidos.length], [200, ['starter', 150, 'starter'], 1])
    // plano diferente do da Stripe que não veio de uma troca nossa: ninguém mexe, a troca parte do plano da conta
    for (const metadata of [{ supabase_user_id: U, tier: 'pro' }, { supabase_user_id: U, tier: 'pro', plan_changed_from: 'starter' }, { supabase_user_id: U, plan_changed_from: 'basic' }, { supabase_user_id: U, tier: 'business', plan_changed_from: 'starter' }]) { const x = mundo({ troca, conta: { plan: 'basic', video_credits: 150 }, assinatura: { metadata } }); assert.equal((await x.clica('starter')).status, 200); assert.deepEqual([x.fim(), x.eventos.length], [['starter', 150, 'starter'], 1], JSON.stringify(metadata)) }
  },
  // a reserva de quem caiu no meio vence, e mesmo que ele ainda esteja vivo e responda por último, a conta fica no plano da Stripe com a diferença uma vez só
  reserva: async (troca) => {
    const R = mundo({ troca }).L(RESERVA); assert.ok(R.RESERVA_DA_TROCA_MS >= 2 * mundo({ troca }).R.maxDuration * 1000, 'a reserva dura mais que a rota')
    const volta = porta(), m = mundo({ troca, conta: { plan: 'pro', video_credits: 320 }, naStripe: (_p, n) => (n === 1 ? volta.p : null) }), atrasada = m.clica('basic'); await respira()
    m.hora.agora += R.RESERVA_DA_TROCA_MS; assert.equal((await m.clica('starter')).status, 409, 'no último instante ela ainda vale'); m.hora.agora += 1
    assert.equal((await m.clica('starter')).status, 200); assert.deepEqual(m.fim(), ['starter', 320, 'starter'], 'terminou a parada e trocou'); m.reservas.push({ id: 'plan_switch:sub_1', received_at: new Date(m.hora.agora).toISOString() }) // e já há uma terceira troca em curso
    volta.abre(); assert.deepEqual([(await atrasada).status, m.fim()], [503, ['starter', 320, 'starter']], 'o retorno invertido não muda o plano'); assert.equal(m.reservas.length, 1, 'a atrasada não solta a reserva de outra troca')
    // sem reservar, nada é pedido à Stripe; sem soltar, a troca vale e a reserva vence sozinha
    const f = mundo({ troca, aoReservar: () => ({ code: '57014', message: 'timeout' }) }), rf = await f.pede('basic'); assert.deepEqual([rf.status, rf.body, f.caminho], [503, { error: 'try_again' }, []]); const l = mundo({ troca, aoLer: (vez) => (vez === 2 ? { message: 'timeout' } : null) }); assert.deepEqual([(await l.pede('basic')).status, l.pedidos.length, l.reservas], [503, 0, []])
    let presa = true; const s = mundo({ troca, aoSoltar: () => (presa ? { message: 'timeout' } : null) }); assert.equal((await s.clica('basic')).status, 200); assert.equal(s.reservas.length, 1); presa = false; assert.equal((await s.clica('pro')).status, 409); s.hora.agora += R.RESERVA_DA_TROCA_MS + 1; assert.equal((await s.clica('pro')).status, 200); assert.deepEqual([s.fim(), s.reservas], [['pro', 60 + s.C.pro - s.C.starter, 'pro'], []])
    // cada assinatura tem a sua
    let ids = []; const o = mundo({ troca, naStripe: () => { ids = o.reservas.map((l) => l.id) } }); o.reservas.push({ id: 'plan_switch:sub_2', received_at: new Date(o.hora.agora).toISOString() }); assert.equal((await o.clica('basic')).status, 200); assert.deepEqual([ids, o.reservas.map((l) => l.id)], [['plan_switch:sub_2', 'plan_switch:sub_1'], ['plan_switch:sub_2']])
  },
  // a conta mudou de assinatura ou de plano no meio: nada é somado, a resposta não é de sucesso, e o registro diz que o perfil não mudou. Só promete terminar no clique seguinte se a assinatura é a mesma
  outraAssinatura: async (troca) => {
    const casos = { 'outro plano, na mesma assinatura': [{ plan: 'pro', video_credits: 320 }, ['pro', 320], [503, 'account_update_pending']], 'outra assinatura': [{ stripe_subscription_id: 'sub_2', plan: 'pro', video_credits: 320 }, ['pro', 320]], 'outra, com o mesmo plano': [{ stripe_subscription_id: 'sub_2' }, ['basic', 60]], 'sem assinatura': [{ stripe_subscription_id: null, plan: 'free', is_pro: false }, ['free', 60]] }
    for (const [nome, [muda, fica, diz = [409, 'subscription_changed']]] of Object.entries(casos)) { const m = mundo({ troca, conta: { plan: 'basic' }, naStripe: (p) => { Object.assign(p, muda) } }), r = await m.clica('starter'); assert.deepEqual([r.status, r.body.error], diz, nome); assert.deepEqual(m.fim().slice(0, 2), fica, nome); assert.deepEqual([registro(m)[1], registro(m)[5], registro(m)[6]], [false, 0, false], nome) }
    const a = mundo({ troca, aoLer: (vez, p) => { if (vez === 2) p.stripe_subscription_id = 'sub_2' } }); assert.deepEqual([(await a.pede('basic')).body, a.pedidos.length, a.reservas], [{ error: 'subscription_changed' }, 0, []], 'mudou antes de a troca começar')
  },
  // KINEO-CREDITO-POR-SEGUNDO-2612 — as cotas são as da regra com que a assinatura foi vendida, na unidade da conta: na subida, na troca parada e com a conta mudando de regra no meio. O número que a
  // assinatura guarda está na regra dela, e a conta de ida e volta arredonda a favor da pessoa, em no máximo 2
  naUnidadeDaConta: async (troca) => {
    const S = { credit_rule: 'segundo' }
    for (const [marca, conta, basic, business, starter] of [[{}, {}, 150, 500, 40], [S, S, 150, 500, 60], [{}, S, 258, 858, 69]]) {
      const nome = JSON.stringify([marca, conta]), abre = (plan, video_credits, mais = {}) => mundo({ troca, conta: { plan, video_credits, ...conta }, assinatura: { metadata: { supabase_user_id: U, tier: plan, ...marca } }, ...mais }), cheia = (m, cota, extra = '') => assert.ok(m.perfil.video_credits >= cota && m.perfil.video_credits <= cota + 2, nome + extra + ': ' + m.perfil.video_credits)
      // o que a tela promete é o que entra, e o que o registro diz. O aviso da fatura não dá de novo
      for (const [para, cota] of [['basic', basic], ['business', business]]) { const m = abre('starter', 7), dito = (await m.previa(para)).body.credits_today, r = await m.confirma(para); assert.deepEqual([r.status, m.perfil.video_credits, registro(m)[5], m.pedidos[0].metadata.credit_rule], [200, 7 + dito, dito, marca.credit_rule], nome); cheia(m, cota); await m.avisa(m.avisos[0]); assert.equal(m.perfil.video_credits, 7 + dito, nome + ': o aviso') ; if (para === 'basic') { assert.equal(m.pedidos[0].metadata.plan_credits, '150'); await m.clica('starter'); assert.equal(m.pedidos[1].metadata.plan_credits, marca === S ? '60' : '40', nome) } }
      { const d = abre('business', 7), rd = await d.previa('starter'); assert.deepEqual([rd.status, rd.body.credits_per_month, d.pedidos.length], [200, starter, 0], nome); const tela = await abre('basic', 7).L(CANCELAR).GET(); assert.deepEqual([tela.status, tela.body.cheapest.creditsPerMonth], [200, starter], nome) }
      // subir e descer no mesmo mês: na volta não entra nada
      { const s = abre('starter', 0); for (const [p, da] of [['pro', true], ['starter', false], ['pro', false], ['starter', false], ['basic', false]]) { const antes = s.perfil.video_credits, dito = (await s.previa(p)).body.credits_today; assert.equal(dito > 0, da, nome + p); assert.equal((await s.confirma(p)).status, 200); assert.equal(s.perfil.video_credits - antes, dito); s.hora.agora += MIN } }
      // a troca parada de antes, e a que se pede em cima dela, cada uma convertida como entra
      { const s = parada('starter', 'basic', 0, { troca, conta, marca: { ...marca, plan_change_credits: marca === S ? '90' : '110' } }), dito = (await s.previa('pro')).body.credits_today; assert.equal((await s.confirma('pro')).status, 200, nome); assert.equal(s.perfil.video_credits, dito); cheia(s, marca === S || conta !== S ? 320 : 549, ', parada e subida') }
    }
    // outra compra muda a conta para 'segundo' enquanto a Stripe responde, ou bem na hora de gravar a parada: os créditos entram na unidade nova
    { let vez = 0; const m = mundo({ troca, conta: { plan: 'starter', video_credits: 0 }, naStripe: (p) => { if (vez++ === 0) Object.assign(p, S) } }); assert.equal((await m.confirma('basic')).status, 200); assert.deepEqual(m.fim(), ['basic', 258, 'basic']) }
    { let vez = 0; const m = parada('basic', 'pro', 0, { troca, aoGravar: (_v, p) => { if (vez++ === 0) Object.assign(p, S) } }); assert.equal((await m.pede('pro')).status, 200); assert.deepEqual(m.fim(), ['pro', 292, 'pro']) }
    // sem ler a regra da conta nada é prometido nem pedido à Stripe; se ela deixa de ser lida no meio, a resposta não é de sucesso, e o clique seguinte termina
    const m = mundo({ troca, conta: { plan: 'basic', video_credits: 150, credit_rule: 'outra' } }); for (const mais of [{}, { preview: true }]) assert.deepEqual(await m.clica('pro', mais), { status: 503, body: { error: 'try_again' } }); assert.deepEqual([m.fim(), m.pedidos.length, m.reservas], [['basic', 150, 'basic'], 0, []])
    const n = mundo({ troca, conta: { plan: 'basic', video_credits: 150 }, naStripe: (p) => { p.credit_rule = 'outra' } }); assert.equal((await n.clica('pro')).body.error, 'account_update_pending'); assert.deepEqual(n.fim(), ['basic', 150, 'pro']); n.perfil.credit_rule = null; assert.equal((await n.clica('pro', { resume: true })).status, 200); assert.deepEqual([n.fim(), n.pedidos.length], [['pro', 320, 'pro'], 1])
    { let ruim = true; const p = parada('basic', 'pro', 150, { troca, aoLer: (vez, c) => { c.credit_rule = ruim && vez > 2 ? 'outra' : null } }); assert.equal((await p.pede('pro')).body.error, 'account_update_pending'); assert.deepEqual(p.fim(), ['basic', 150, 'pro']); ruim = false; assert.equal((await p.pede('pro')).status, 200); assert.deepEqual(p.fim(), ['pro', 320, 'pro']) }
  },
}
const contraprovas = [
  ['soma ao saldo lido antes da Stripe', ROTA, '    before = Number(agora.video_credits ?? 0)\n', '', 'noMeio'],
  ['grava sem conferir o saldo', ROTA, '...(delta > 0 ? { video_credits: agora.video_credits, credit_rule: agora.credit_rule } : {}) },', '},', 'noMeio'],
  ['a gravação não confere nada', LIDO, 'return Object.entries(lido).reduce(', 'return Object.entries({}).reduce(', 'noMeio'],
  ['duas trocas ao mesmo tempo', ROTA, "  if (reserva === 'ocupada') return NextResponse.json({ error: 'switch_in_progress' }, { status: 409 })\n", "  if (reserva === 'ocupada') return runSwitch({ ...pedido, subscriptionId, profile: profile as SwitchProfile, admin })\n", 'duasAbas'],
  ['a reserva é da conta de todo mundo', RESERVA, '`plan_switch:${assinatura}`', "'plan_switch'", 'reserva'],
  ['com a reserva na mão o perfil não é lido de novo', ROTA, 'return refusedByProfile(agora, pedido) ?? (await runSwitch({ ...pedido, subscriptionId, profile: agora, admin, writeUntil: reserva.gravaAte }))', 'return await runSwitch({ ...pedido, subscriptionId, profile: profile as SwitchProfile, admin, writeUntil: reserva.gravaAte })', 'duasAbas'],
  ['a reserva não sai no fim', ROTA, '    await reserva.solta()\n', '', 'sempre'],
  ['a reserva nunca vence', RESERVA, "    if (vez === 1) {", '    if (false as boolean) {', 'reserva'],
  ['a reserva vence na hora', RESERVA, '.lt(\'received_at\', vencida)', ".lt('received_at', '9999')", 'duasAbas'],
  ['solta a reserva de outra troca', RESERVA, ".eq('id', id).eq('received_at', feita)", ".eq('id', id)", 'reserva'],
  ['sem conseguir reservar, troca assim mesmo', ROTA, "  if (reserva === 'falhou') return NextResponse.json({ error: 'try_again' }, { status: 503 })\n", "  if (reserva === 'falhou') return runSwitch({ ...pedido, subscriptionId, profile: profile as SwitchProfile, admin })\n", 'reserva'],
  ['a prévia reserva', ROTA, '  if (wantsPreview) return runSwitch(', '  if (false as boolean) return runSwitch(', 'duasAbas'],
  ['a troca parada fica parada', ROTA, 'const parada = stoppedSwitch(sub, currentTier)', 'const parada = null as CheckoutTier | null', 'parou'],
  ['qualquer plano diferente vale como troca parada', ROTA, ' && sub.metadata?.plan_changed_from === currentTier ? naStripe', ' ? naStripe', 'parou'],
  ['responde sucesso sem a conta gravada', ROTA, "  if (typeof conta === 'string') return notWritten(conta, target)\n", "  if (typeof conta === 'string') return NextResponse.json({ ok: true, tier: target, plan: target, credits: 0, trialing })\n", 'parou'],
  ['a que continua parada segue adiante', ROTA, "    if (typeof conta === 'string') return notWritten(conta, parada)\n", '    if (typeof conta === "string") return NextResponse.json({ ok: true })\n', 'parou'],
  ['a mesma troca vai duas vezes à Stripe', ROTA, "    if (parada === target) return NextResponse.json({ ok: true, tier: target, plan: conta.plan, credits: conta.credits, trialing: sub.status === 'trialing' })\n", '', 'parou'],
  ['a resposta perdida do banco vira erro', ROTA, 'if (tentou && agora.plan === plan', 'if (false && agora.plan === plan', 'parou'],
  ['o banco fora não é tentado de novo', ROTA, 'volta <= 5 && motivo; volta++', 'volta <= 9 && motivo; volta++', 'parou'],
  ['a mensagem diz que nada mudou', TEXTOS, "    case 'account_update_pending': return ", "    case 'outra_coisa': return ", 'parou'],
  ['grava por cima do plano que mudou', ROTA, "if (agora.plan !== profile.plan || agora.stripe_subscription_id !== input.subscriptionId) {", 'if (agora.stripe_subscription_id !== input.subscriptionId) {', 'outraAssinatura'],
  ['grava por cima de outra assinatura', ROTA, "if (agora.plan !== profile.plan || agora.stripe_subscription_id !== input.subscriptionId) {", 'if (agora.plan !== profile.plan) {', 'outraAssinatura'],
  ['começa a troca na assinatura de antes', ROTA, "    if (agora.stripe_subscription_id && agora.stripe_subscription_id !== subscriptionId) return NextResponse.json({ error: 'subscription_changed' }, { status: 409 })\n", '', 'outraAssinatura'],
  ['descer tira crédito', COTA, 'const creditos = Math.max(0, cotaNova - jaDada)', 'const creditos = cotaNova - jaDada', 'sempre'],
  ['o teste ganha a diferença', COTA, "  if (sub.status === 'trialing') return { creditos: 0, jaDada: cotaDeAgora, marca: { [DA_TROCA]: '0' } }\n", '', 'sempre'],
  // KINEO-CREDITO-POR-SEGUNDO-2612
  ['a diferença entra sem conversão', ROTA, 'delta = creditosNaRegra(input.credits, soldBy, naConta)', 'delta = input.credits', 'naUnidadeDaConta'],
  ['as cotas saem da tabela de hoje', ROTA, 'const regra = lerRegraDoCredito(sub.metadata?.credit_rule), naConta', "const regra = 'filme' as RegraDoCredito, naConta", 'naUnidadeDaConta'],
  ['grava por cima de outra regra', ROTA, 'video_credits: agora.video_credits, credit_rule: agora.credit_rule }', 'video_credits: agora.video_credits }', 'naUnidadeDaConta'],
  ['grava sem saber a regra da conta', ROTA, "    if (!naConta) { motivo = 'the credit rule of the account could not be read'; continue }\n    delta = creditosNaRegra(input.credits, soldBy, naConta)", "    delta = creditosNaRegra(input.credits, soldBy, naConta ?? 'filme')", 'naUnidadeDaConta'],
  ['pede à Stripe sem saber a regra da conta', ROTA, "  if (!naConta) return NextResponse.json({ error: 'try_again' }, { status: 503 })\n", '', 'naUnidadeDaConta'],
  ['a prévia promete na conta da assinatura', ROTA, 'const prometidos = porDar + creditosNaRegra(ganha, regra, naConta)', 'const prometidos = porDar + ganha', 'naUnidadeDaConta'],
  ['a troca parada é prometida na conta da assinatura', ROTA, 'const porDar = creditosNaRegra(devidos, regra, naConta)', 'const porDar = devidos', 'naUnidadeDaConta'],
  ['a assinatura guarda o número na unidade da conta', ROTA, "ganha = regra === 'filme' && naConta === 'segundo' ? Math.min(Math.ceil((lido.ganha * 35) / 60), creditosDoPlano(target, regra)) : lido.ganha", 'ganha = lido.ganha', 'naUnidadeDaConta'],
  ['a tela promete mais do que a cota inteira', ROTA, 'Math.min(Math.ceil((lido.ganha * 35) / 60), creditosDoPlano(target, regra))', 'Math.ceil((lido.ganha * 35) / 60)', 'naUnidadeDaConta'],
  ['o registro da subida diz a conta da assinatura', ROTA, 'creditosNaRegra(input.ganha, regra, input.naConta)', 'input.ganha', 'naUnidadeDaConta'],
  ['a prévia da descida do Business promete a conta da assinatura', ROTA, 'credits_per_month: creditosNaRegra(creditosDoPlano(target, regra), regra, input.naConta)', 'credits_per_month: creditosDoPlano(target, regra)', 'naUnidadeDaConta'],
  ['a tela de cancelar promete a conta da assinatura', CANCELAR, 'creditosNaRegra(creditosDoPlano(CHEAPEST_TIER, regraDaAssinatura), regraDaAssinatura, naConta)', 'creditosDoPlano(CHEAPEST_TIER, regraDaAssinatura)', 'naUnidadeDaConta'],
  ['o registro diz que gravou sem ter gravado', ROTA, 'profile_updated: !motivo', 'profile_updated: true', 'outraAssinatura'],
]
for (const [nome, cena] of Object.entries(cenas)) { try { await cena() } catch (e) { e.message = `cena "${nome}": ${e.message}`; throw e } }
let vivas = 0
for (const c of contraprovas) { try { await cenas[c[4]](c); vivas++; console.log('CONTRAPROVA VIVA: ' + c[0]) } catch (e) { if (/sem âncora única/.test(e.message)) throw e; if (process.env.VER_CONTRAPROVAS) console.log(`· ${c[0]} → ${e.message.replace(/\s+/g, ' ').slice(0, 170)}`) } }
assert.equal(vivas, 0, `${vivas} contraprova(s) sem acusar`)
console.log(`troca de plano: ${Object.keys(cenas).length} cenas certas, ${contraprovas.length} contraprovas acusadas`)
