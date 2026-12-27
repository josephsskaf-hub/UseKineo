// KINEO-COMPRA-APPLE-2712 — a compra pela Apple pronta para ligar: a regra do crédito antes e depois da virada de 01/01/2027 05:00 UTC, o que o app lê em /api/me/credits, a compra de teste do revisor
// (lista, teto e janela) e a recarga do ano. As rotas de verdade sobre as migrações de verdade, com o relógio andando nos dois lados: scripts/test-support/apple-mundo-2712.mjs.
// Uso: node scripts/test-compra-apple-2712.mjs             (tudo)      · node scripts/test-compra-apple-2712.mjs cenas        (só as cenas)
//      node scripts/test-compra-apple-2712.mjs 2/4         (só essa fatia das contraprovas)   · node scripts/test-compra-apple-2712.mjs cena vida    (só essa cena)
//      node scripts/test-compra-apple-2712.mjs duas        (só as duas conexões, num PostgreSQL de verdade; onde ele não existe, avisa)
import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { APP, APPLE_IP, CONFERIR, DESFAZER, DIA, HORA, MIN, NAVEGADOR, OUTRO_IP, PLANO, POR_FILME, POR_SEGUNDO, TESTE, VIRADA, banco, convertido, ler, mundo } from './test-support/apple-mundo-2712.mjs'
import { MIGRACAO as CREDITO, bancoDoCredito, numaTransacao } from './test-support/credito-banco-2612.mjs'

const REGRA = 'lib/credits/regraDoCredito2701.ts', APPLY = 'lib/payments/apple/apply.ts', SRV = 'lib/payments/apple/server.ts', TELA = 'lib/payments/apple/telaDoApp.ts', TESTADOR = 'lib/payments/apple/contaDeTeste.ts', VIVA = 'lib/payments/apple/viva.ts', CHAVE = 'lib/payments/apple/chave.ts', CAT = 'lib/payments/apple/catalog.ts'
const ME = 'app/api/me/credits/route.ts', PORTA = 'app/api/apple/transactions/route.ts', AVISOS = 'app/api/apple/notifications/route.ts', ANO = 'app/api/cron/apple-annual-refill/route.ts'
const COTA = { filme: { starter: 40, basic: 150, pro: 320 }, segundo: { starter: 60, basic: 150, pro: 320 } }, FILME = { filme: POR_FILME, segundo: POR_SEGUNDO }
const j = JSON.stringify, igual = (a, b, nome) => assert.deepEqual(a, b, nome), ok = (r, nome) => assert.equal(r.status, 200, nome + ' ' + j(r.body))
const numeros = (r) => ({ film_credits: r.film_credits, plan_credits: r.plan_credits, plan_film_credits: r.plan_film_credits })
const naTela = (conta, compra) => ({ film_credits: FILME[conta], plan_credits: COTA[compra], plan_film_credits: FILME[compra] })

/** Quem compra, quando, e o que tem de acontecer: [quem, perfil, hora da compra contra a virada, regra em que a conta fica]. */
const PESSOAS = [
  ['conta grátis de dezembro, quatro dias antes', {}, -4 * DIA, 'filme'],
  ['conta grátis de dezembro, um instante antes', {}, -1, 'filme'],
  ['conta grátis de dezembro, no instante da virada', {}, 0, 'filme'],
  ['conta grátis de dezembro, 47 h 59 min depois', {}, 48 * HORA - MIN, 'filme'],
  ['conta grátis de dezembro, 48 h depois', {}, 48 * HORA, 'segundo'],
  ['conta grátis de dezembro, em 20 de janeiro', {}, 20 * DIA, 'segundo'],
  ['conta nova de janeiro, na primeira hora', { credit_rule: 'segundo', video_credits: 15 }, HORA, 'segundo'],
  ['conta nova de janeiro, em 20 de janeiro', { credit_rule: 'segundo', video_credits: 15 }, 20 * DIA, 'segundo'],
  ['já assinou e saiu, com o vínculo antigo anotado', { has_paid: true, stripe_subscription_id: 'sub_velha', video_credits: 7 }, 20 * DIA, 'segundo'],
  ['cortesia de dezembro', { plan: 'creator_trial', video_credits: 100 }, 20 * DIA, 'segundo'],
  ['assina no site desde dezembro e abre o app', { plan: 'starter', is_pro: true, has_paid: true, stripe_subscription_id: 'sub_1', video_credits: 5 }, 20 * DIA, 'filme'],
  ['assina no site desde janeiro e abre o app', { plan: 'starter', is_pro: true, has_paid: true, dodo_subscription_id: 'dodo_1', credit_rule: 'segundo', video_credits: 60 }, 20 * DIA, 'segundo'],
]

const cenas = {
  // a mesma pergunta em todas as horas: quem compra leva por qual regra. A hora é a da compra, e a versão do site montada antes da virada vende por filme até sair do ar
  async regra(m) {
    const caso = (R, regra, assina, quando) => R.regraNaApple({ regra, assina }, quando)
    for (const montada of [undefined, VIRADA, VIRADA + DIA, VIRADA - 1]) {
      m.publica(montada); const R = m.L(REGRA), velha = montada === VIRADA - 1
      for (const quando of [-30 * DIA, -1, 0, 1, HORA, 48 * HORA - 1, 48 * HORA, 48 * HORA + 1, 400 * DIA]) for (const regra of ['filme', 'segundo']) {
        const depois = quando >= 0 && !velha, nome = j([montada && montada - VIRADA, quando, regra])
        assert.equal(caso(R, regra, false, VIRADA + quando), !depois || (regra === 'filme' && quando < 48 * HORA) ? 'filme' : 'segundo', nome)
        assert.equal(caso(R, regra, true, VIRADA + quando), quando < 0 ? 'filme' : regra, nome + ' já assina')
      }
    }
    m.publica(undefined)
  },

  // o que o app lê, em cada hora, para cada tipo de conta
  async tela(m) {
    const casos = [ // [perfil, regra da conta, regra da compra por hora]
      [{}, 'filme', (h) => (h >= 48 * HORA ? 'segundo' : 'filme')], [{ credit_rule: 'filme' }, 'filme', (h) => (h >= 48 * HORA ? 'segundo' : 'filme')], [{ credit_rule: 'segundo' }, 'segundo', (h) => (h >= 0 ? 'segundo' : 'filme')],
      [{ plan: 'basic', is_pro: true }, 'filme', () => 'filme'], [{ plan: 'basic', is_pro: true, credit_rule: 'segundo' }, 'segundo', (h) => (h >= 0 ? 'segundo' : 'filme')], [{ plan: 'creator_trial' }, 'filme', (h) => (h >= 48 * HORA ? 'segundo' : 'filme')],
    ]
    for (const [i, [perfil, conta, compra]] of casos.entries()) {
      await m.em(VIRADA - 6 * DIA); const id = await m.pessoa(perfil)
      for (const h of [-5 * DIA, -1, 0, HORA, 48 * HORA - 1, 48 * HORA, 40 * DIA]) { await m.em(VIRADA + h); igual(numeros(await m.tela(id)), naTela(conta, compra(h)), j([i, h])) }
    }
    // a versão de antes da virada ainda no ar: conta antiga vê e compra por filme, em qualquer hora
    const id = await m.pessoa(); m.publica(VIRADA - 1); for (const h of [0, 60 * HORA, 40 * DIA]) { await m.em(VIRADA + h); igual(numeros(await m.tela(id)), naTela('filme', 'filme'), 'versão de antes ' + h) }
    await m.em(VIRADA + 60 * HORA); ok(await m.app(m.tx(id, 'creator'), id), 'versão de antes'); igual(await m.conta(id), [185, 'filme', 'basic', true]); m.publica(undefined)
  },

  // os campos que o site já lia continuam iguais, e o que o app lê a mais nunca atrapalha
  async deSempre(m) {
    await m.em(VIRADA + 20 * DIA); const antigas = ['credits', 'h3max', 'avatar', 'seedance15', 'curtas', 'estrela', 'parceiro', 'internal', 's25Liberado', 'hasPaid', 'kineo1', 'plan'], novas = ['billing', 'film_credits', 'plan_credits', 'plan_film_credits', 'apple_sandbox']
    const so = (r, nomes) => Object.fromEntries(nomes.map((n) => [n, r[n]])), id = await m.pessoa({ plan: 'starter', is_pro: true, has_paid: true, video_credits: 33, stripe_subscription_id: 'sub_2' }), boa = await m.tela(id)
    igual(Object.keys(boa).filter((k) => ![...antigas, ...novas, 'cartoonTalk'].includes(k)), []); igual([boa.credits, boa.plan, boa.hasPaid, boa.billing, boa.apple_sandbox], [33, 'starter', true, 'site', false]); for (const n of [...antigas, ...novas]) assert.ok(n in boa, n)
    assert.equal(j(boa.film_credits), '{"15":10,"30":18,"35":21,"45":27,"60":35}'); assert.equal(j(boa.plan_credits), '{"starter":40,"basic":150,"pro":320}')
    // as leituras novas fora do ar: o saldo e as chaves de sempre saem iguais; os números, pela regra de quem chega
    const fora = { data: null, error: { code: '57014', message: 'fora' } }
    try {
      m.espia.pessoaLe = async (_t, cols) => (/credit_rule/.test(cols) ? fora : undefined); m.espia.rpc = async () => fora; m.espia.le = async () => fora
      const r = await m.tela(id); igual(so(r, antigas), so(boa, antigas)); igual(numeros(r), naTela('segundo', 'segundo')); igual([r.billing, r.apple_sandbox], ['site', false])
    } finally { Object.assign(m.espia, { pessoaLe: undefined, rpc: undefined, le: undefined }) }
  },

  // quem cobra a conta, para o app. Só muda para quem tem plano de cortesia e não paga em lugar nenhum
  async quemCobra(m) {
    await m.em(VIRADA + 20 * DIA); const cobra = async (perfil) => (await m.tela(await m.pessoa(perfil))).billing
    for (const plan of ['creator_trial', 'studio_trial']) {
      assert.equal(await cobra({ plan }), null, plan); assert.equal(await cobra({ plan, has_paid: true }), null, plan + ' que já pagou um dia')
      for (const vinculo of [{ is_pro: true }, { stripe_subscription_id: 'sub_3' }, { paypal_subscription_id: 'I-1' }, { dodo_subscription_id: 'dodo_3' }, { paddle_subscription_id: 'pad_1' }]) assert.equal(await cobra({ plan, ...vinculo }), 'site', j([plan, vinculo]))
    }
    for (const plan of ['starter', 'basic', 'pro', 'business', 'starter_trial', 'autopilot']) assert.equal(await cobra({ plan }), 'site', plan)
    igual([await cobra({}), await cobra({ plan: null }), await cobra({ plan: 'free', is_pro: true })], [null, null, null])
    // sem ler a conta, quem tem plano paga no site, como sempre
    const id = await m.pessoa({ plan: 'creator_trial' }); m.espia.pessoaLe = async (_t, cols) => (/credit_rule/.test(cols) ? { data: null, error: { code: '57014' } } : undefined); try { assert.equal((await m.tela(id)).billing, 'site') } finally { m.espia.pessoaLe = undefined }
    // comprou pela Apple: 'apple' enquanto a assinatura vive; depois, quem não paga pode comprar de novo
    const t = m.tx(id, 'creator'); ok(await m.app(t, id), 'cortesia compra'); assert.equal((await m.tela(id)).billing, 'apple'); await m.em(m.hora.agora + 31 * DIA); ok(await m.aviso('EXPIRED', t, { sub: 'VOLUNTARY' }), 'venceu'); assert.equal((await m.tela(id)).billing, null)
  },

  // a vida inteira de uma assinatura, para cada pessoa e cada plano, antes e depois da virada. O que o app mostra um instante antes é o que entra: os créditos do plano e o preço do filme
  async vida(m) {
    for (const [quem, perfil, quando, regra] of PESSOAS) for (const nome of ['starter', 'creator', 'studio']) {
      const plano = PLANO[nome], diz = (x) => `${quem}, ${nome}: ${x}`; await m.em(VIRADA + Math.min(quando, 0) - 10 * DIA); const id = await m.pessoa(perfil); await m.em(VIRADA + quando)
      const antes = await m.conta(id), tela = await m.tela(id), mudou = antes[1] === 'filme' && regra === 'segundo', doSite = antes[3]
      const compra = async (t, porta) => (porta ? m.aviso('SUBSCRIBED', t, { sub: 'INITIAL_BUY' }) : m.app(t, id))
      igual(numeros(tela), naTela(antes[1], regra), diz('a tela')); assert.equal(tela.apple_sandbox, false)
      const t = m.tx(id, nome), entra = (mudou ? convertido(antes[0]) : antes[0]) + tela.plan_credits[plano]; ok(await compra(t, plano === 'basic'), diz('compra'))
      const [saldo, naRegra, , pro] = await m.conta(id); igual([saldo, naRegra, pro], [entra, regra, true], diz('entrou o que a tela mostrou')); assert.equal(await m.marca(t), null, diz('marca'))
      igual((await m.tela(id)).film_credits, tela.plan_film_credits, diz('o filme custa o que a tela mostrou'))
      const [pago, ...mais] = await m.eventos('payment_success', id); igual([mais.length, pago.provider, pago.tier, pago.amount_total, pago.credit_rule ?? 'filme'], [0, 'apple', plano, { starter: 999, basic: 1999, pro: 3999 }[plano], regra], diz('o pagamento'))
      // de novo, pelas duas portas: nada muda
      const foto = await m.retrato(id); for (const porta of [true, false]) ok(await compra(t, porta), diz('repetida')); assert.equal(await m.retrato(id), foto, diz('repetida não soma'))
      if (doSite) { assert.equal((await m.eventos('apple_two_stores', id)).length, 1, diz('paga em dois lugares')); continue }
      // renovação: a mesma regra; a cota do mês não acumula, e o comprado à parte fica
      const cota = COTA[regra][plano]; await m.poe(id, 3); await m.em(m.hora.agora + 30 * DIA); const r1 = m.renova(t); ok(await m.aviso('DID_RENEW', r1), diz('renova')); igual((await m.conta(id)).slice(0, 2), [cota, regra], diz('renovou'))
      await m.poe(id, cota + 500); await m.em(m.hora.agora + 30 * DIA); const r2 = m.renova(r1); ok(await m.aviso('DID_RENEW', r2, { sub: 'BILLING_RECOVERY' }), diz('renova')); assert.equal(await m.saldo(id), cota + 500, diz('o comprado fica')); await m.poe(id, cota)
      // subida no meio do mês: sai o que sobrou da cota antiga, entra a nova, na mesma regra
      let viva = r2; if (nome !== 'studio') { await m.em(m.hora.agora + 5 * DIA); const mostra = (await m.tela(id)).plan_credits; igual(mostra, COTA[regra], diz('a tela na subida')); viva = m.denovo(r2, 'studio'); ok(await m.aviso('DID_CHANGE_RENEWAL_PREF', viva, { sub: 'UPGRADE' }), diz('sobe')); igual((await m.conta(id)).slice(0, 3), [mostra.pro + cota, regra, 'pro'], diz('subiu')) }
      // descida: nada muda agora; na renovação entra o plano menor, na mesma regra
      const cheio = await m.saldo(id); ok(await m.aviso('DID_CHANGE_RENEWAL_PREF', viva, { sub: 'DOWNGRADE', renovacao: { autoRenewProductId: 'com.usekineo.app.starter.monthly' } }), diz('desce')); igual((await m.conta(id)).slice(0, 3), [cheio, regra, 'pro'], diz('ainda não desceu'))
      await m.poe(id, 2); await m.em(m.hora.agora + 30 * DIA); const r3 = m.renova(viva, { productId: 'com.usekineo.app.starter.monthly' }); ok(await m.aviso('DID_RENEW', r3), diz('desceu')); igual(await m.conta(id), [COTA[regra].starter, regra, 'starter', true], diz('desceu'))
      // devolução: sai o que sobra desta compra, e desfeita volta igual; repetida não muda
      await m.gasta(id, 10); const sobra = COTA[regra].starter - 10; for (const vez of [1, 2]) { ok(await m.aviso('REFUND', { ...r3, revocationDate: m.hora.agora }, { assinado: m.hora.agora + vez }), diz('devolve')); igual(await m.conta(id), [2, regra, 'free', false], diz('devolvido ' + vez)) }
      for (const vez of [3, 4]) { ok(await m.aviso('REFUND_REVERSED', r3, { assinado: m.hora.agora + vez }), diz('desfaz')); igual(await m.conta(id), [sobra, regra, 'starter', true], diz('voltou ' + vez)) }
      // cancelou: vale até vencer; depois, grátis com o saldo e a regra de sempre
      ok(await m.aviso('DID_CHANGE_RENEWAL_STATUS', r3, { sub: 'AUTO_RENEW_DISABLED', renovacao: { autoRenewStatus: 0 }, assinado: m.hora.agora + 5 }), diz('cancela')); igual(await m.conta(id), [sobra, regra, 'starter', true], diz('cancelou e continua'))
      await m.em(m.hora.agora + 31 * DIA); ok(await m.aviso('EXPIRED', r3, { sub: 'VOLUNTARY' }), diz('vence')); igual(await m.conta(id), [sobra, regra, 'free', false], diz('venceu'))
      // volta a assinar meses depois: compra como quem chega, e a tela já mostrava isso
      await m.em(Math.max(m.hora.agora, VIRADA + 49 * HORA)); const volta = await m.tela(id), denovo = m.denovo(r3, 'creator'); igual(numeros(volta), naTela(regra, 'segundo'), diz('a tela na volta')); ok(await m.app(denovo, id), diz('volta')); igual(await m.conta(id), [(regra === 'filme' ? convertido(sobra) : sobra) + volta.plan_credits.basic, 'segundo', 'basic', true], diz('voltou por segundo'))
    }
  },

  // vale a hora da compra, não a da chegada; e a venda por filme numa conta que já mudou entra convertida, agora e em toda renovação
  async atrasada(m) {
    await m.em(VIRADA - 10 * DIA); const id = await m.pessoa({ video_credits: 0 }); await m.em(VIRADA - MIN); const t = m.tx(id, 'starter'); await m.em(VIRADA + MIN); ok(await m.app(t, id), '04:59 às 05:01'); igual((await m.conta(id)).slice(0, 2), [40, 'filme'])
    for (const porta of ['app', 'aviso']) for (const [comprada, chega, fica, marca] of [[-MIN, 5 * DIA, 69, 'filme'], [-1, 20 * DIA, 69, 'filme'], [0, 20 * DIA, 60, null], [3 * DIA, 20 * DIA, 60, null]]) {
      await m.em(VIRADA - 10 * DIA); const b = await m.pessoa({ video_credits: 0 }); await m.em(VIRADA + comprada); const x = m.tx(b, 'starter'); await m.outraCompra(b); await m.em(VIRADA + chega); const nome = j([porta, comprada, chega])
      ok(await (porta === 'app' ? m.app(x, b) : m.aviso('SUBSCRIBED', x)), nome); igual([(await m.conta(b)).slice(0, 2), await m.marca(x)], [[fica, 'segundo'], marca], nome)
      await m.poe(b, 1); await m.em(VIRADA + comprada + 30 * DIA); ok(await m.aviso('DID_RENEW', m.renova(x)), nome); igual([await m.saldo(b), await m.marca(x)], [fica, marca], nome + ' renovou')
    }
    // o aviso da compra se perdeu e o primeiro que chega é a renovação: vale a compra que começou a assinatura
    for (const [comprada, perfil, fica] of [[-5 * DIA, {}, [40, 'filme']], [10 * HORA, {}, [40, 'filme']], [5 * DIA, {}, [60, 'segundo']], [5 * DIA, { credit_rule: 'segundo' }, [60, 'segundo']]]) {
      await m.em(VIRADA - 10 * DIA); const b = await m.pessoa({ video_credits: 0, ...perfil }); await m.em(VIRADA + comprada); const x = m.tx(b, 'starter'); await m.em(VIRADA + comprada + 30 * DIA); ok(await m.aviso('DID_RENEW', m.renova(x)), 'perdeu a compra'); igual((await m.conta(b)).slice(0, 2), fica, 'perdeu a compra ' + j([comprada, perfil]))
    }
    // o comprovante da compra chega vencido e cria a assinatura sem conceder nada; a renovação que vem depois entra como a compra teria entrado, e o fim é o mesmo se ela vier primeiro
    for (const [comprada, perfil, fica] of [[5 * DIA, {}, [120, 'segundo']], [5 * DIA, { video_credits: 0 }, [60, 'segundo']], [5 * DIA, { credit_rule: 'segundo' }, [95, 'segundo']], [HORA, {}, [75, 'filme']], [-5 * DIA, {}, [75, 'filme']], [-5 * DIA, { credit_rule: 'segundo' }, [104, 'segundo']]]) for (const primeira of ['compra', 'renovação']) for (const porta of ['app', 'aviso']) {
      const nome = 'vencida ' + j([comprada, perfil, primeira, porta]); await m.em(VIRADA - 10 * DIA); const b = await m.pessoa(perfil), antes = await m.conta(b); await m.em(VIRADA + comprada); const x = m.tx(b, 'starter'); await m.em(VIRADA + comprada + 31 * DIA); const r = m.renova(x), manda = async () => { const v = await (porta === 'app' ? m.app(x, b) : m.aviso('SUBSCRIBED', x)); ok(v, nome); assert.equal(v.body.state, 'recorded', nome) }
      if (primeira === 'compra') { await manda(); igual(await m.conta(b), antes, nome + ': a vencida não mexe na conta'); assert.equal((await m.todos('select 1 from public.apple_subscriptions where user_id = $1', [b])).length, 1, nome) } assert.equal((await m.aviso('DID_RENEW', r)).body.state, 'granted', nome); if (primeira !== 'compra') await manda()
      igual((await m.conta(b)).slice(0, 2), fica, nome); await m.poe(b, 0); await m.em(m.hora.agora + 30 * DIA); ok(await m.aviso('DID_RENEW', m.renova(r)), nome); assert.equal(await m.saldo(b), fica[1] === 'filme' ? 40 : comprada < 0 ? 69 : 60, nome + ': a seguinte')
    }
    // quem voltou a assinar e cujo comprovante só chegou vencido: a renovação entrega aquela venda, e o fim é o mesmo de quem recebeu em dia. Sem o comprovante, nada se adivinha
    for (const [volta, perfil, emDia] of [[10 * DIA, {}, [120, 'segundo']], [10 * DIA, { credit_rule: 'segundo' }, [95, 'segundo']], [HORA, {}, [75, 'filme']]]) for (const chega of ['em dia', 'vencido', 'nunca']) {
      const nome = 'voltou ' + j([volta, perfil, chega]); await m.em(VIRADA - 70 * DIA); const b = await m.pessoa(perfil), x = m.tx(b, 'starter'); ok(await m.app(x, b), nome); await m.em(VIRADA - 39 * DIA); ok(await m.aviso('EXPIRED', x, { sub: 'VOLUNTARY' }), nome); await m.poe(b, 35); await m.em(VIRADA + volta); const y = m.denovo(x, 'starter'); if (chega === 'em dia') ok(await m.app(y, b), nome)
      await m.em(VIRADA + volta + 30 * DIA + HORA); const r = m.renova(y), antes = await m.conta(b); if (chega === 'vencido') for (const v of [await m.app(y, b), await m.aviso('SUBSCRIBED', y)]) { igual([v.status, v.body.state], [200, 'recorded'], nome); igual(await m.conta(b), antes, nome) } assert.equal((await m.aviso('DID_RENEW', r)).body.state, 'granted', nome)
      igual((await m.conta(b)).slice(0, 2), chega === 'nunca' ? [perfil.credit_rule ? 69 : 40, perfil.credit_rule ?? 'filme'] : emDia, nome); await m.poe(b, 10); await m.em(m.hora.agora + 30 * DIA); ok(await m.aviso('DID_RENEW', m.renova(r)), nome); if (chega !== 'nunca') assert.equal(await m.saldo(b), emDia[1] === 'filme' ? 40 : 60, nome + ': a seguinte só completa')
    }
    // o comprovante vencido entra no meio da leitura da renovação, em cada ponto dela: o fim é o mesmo
    for (const ponto of [['le', 'profiles'], ['le', 'apple_subscriptions'], ['le', 'apple_grants'], ['rpc', 'grant_apple_purchase_2612']]) {
      await m.em(VIRADA - 70 * DIA); const b = await m.pessoa(), x = m.tx(b, 'starter'); ok(await m.app(x, b), 'assina'); await m.em(VIRADA - 39 * DIA); ok(await m.aviso('EXPIRED', x, { sub: 'VOLUNTARY' }), 'vence'); await m.poe(b, 35); await m.em(VIRADA + 10 * DIA); const y = m.denovo(x, 'starter'); await m.em(VIRADA + 40 * DIA + HORA); const r = m.renova(y); let vez = 1, dentro = null
      m.espia[ponto[0]] = async (qual) => { if (qual === ponto[1] && vez-- > 0) { m.espia.le = m.espia.rpc = undefined; dentro = await m.aviso('SUBSCRIBED', y) } }; const fora = await m.aviso('DID_RENEW', r); m.espia.le = m.espia.rpc = undefined; igual([dentro.body.state, fora.body.state], ['recorded', 'granted'], j(ponto)); igual((await m.conta(b)).slice(0, 2), [120, 'segundo'], j(ponto))
    }
    // duas voltas, as duas com o comprovante vencido e em regras diferentes: vale a mais nova, em qualquer ordem de chegada
    for (const ordem of [[0, 1], [1, 0], [0, 1, 0]]) {
      await m.em(VIRADA - 70 * DIA); const b = await m.pessoa(), x = m.tx(b, 'starter'); ok(await m.app(x, b), 'assina'); await m.em(VIRADA - 39 * DIA); ok(await m.aviso('EXPIRED', x, { sub: 'VOLUNTARY' }), 'vence'); await m.poe(b, 35); await m.em(VIRADA + HORA); const y = [m.denovo(x, 'starter')]; await m.em(VIRADA + 40 * DIA); y.push(m.denovo(x, 'starter')); await m.em(VIRADA + 70 * DIA + HORA)
      for (const i of ordem) assert.equal((await m.aviso('SUBSCRIBED', y[i])).body.state, 'recorded'); assert.equal((await m.um('select undelivered_transaction_id t from public.apple_subscriptions where original_transaction_id = $1', [x.originalTransactionId])).t, y[1].transactionId, j(ordem)); ok(await m.aviso('DID_RENEW', m.renova(y[1])), 'renova'); igual((await m.conta(b)).slice(0, 2), [120, 'segundo'], j(ordem))
    }
    // a subida de plano de um assinante antigo que chega vencida não é volta: ele continua por filme
    { await m.em(VIRADA - 10 * DIA); const b = await m.pessoa({ video_credits: 0 }), x = m.tx(b, 'starter'); ok(await m.app(x, b), 'assina'); await m.em(VIRADA + 10 * DIA); const s = m.denovo(x, 'studio'); await m.em(VIRADA + 28 * DIA); await m.rotina(); assert.equal((await m.conta(b))[2], 'free'); await m.em(VIRADA + 41 * DIA); ok(await m.app(s, b), 'a subida vencida'); ok(await m.aviso('DID_RENEW', m.renova(s)), 'renova'); igual((await m.conta(b)).slice(0, 3), [320, 'filme', 'pro'], 'segue por filme') }
    // a compra por segundo que o banco recusa não muda a conta: devolvida antes de chegar, ou de um período mais velho que o de agora
    { await m.em(VIRADA + 20 * DIA); const b = await m.pessoa(), x = m.tx(b, 'starter'), antes = await m.conta(b); ok(await m.aviso('REFUND', { ...x, revocationDate: m.hora.agora }), 'devolvida antes'); for (const v of [await m.app(x, b), await m.aviso('SUBSCRIBED', x)]) igual([v.status, v.body.state], [200, 'recorded'], 'devolvida antes de chegar'); igual(await m.conta(b), antes)
      const c = await m.pessoa(), y = m.tx(c, 'starter'), antesC = await m.conta(c); await m.um("insert into public.apple_subscriptions (environment, original_transaction_id, user_id, product_id, plan, yearly, status, period_started_at, expires_at, last_transaction_id, last_signed_at) values ('Production', $1, $2, 'p', 'starter', false, 'expired', public.relogio() + interval '1 hour', public.relogio() + interval '2 hours', 'z', public.relogio()) returning 1 n", [y.originalTransactionId, c]); for (const v of [await m.app(y, c), await m.aviso('SUBSCRIBED', y)]) igual([v.status, v.body.state], [200, 'recorded'], 'de um período mais velho'); igual(await m.conta(c), antesC) }
    // o banco cai no meio da concessão: a conta não muda de regra sem receber, e no reenvio entra tudo
    { await m.em(VIRADA + 20 * DIA); const b = await m.pessoa(), x = m.tx(b, 'starter'), antes = await m.retrato(b); await m.todos("create function public.quebra() returns trigger language plpgsql as $q$ begin raise exception 'caiu'; end $q$"); await m.todos('create trigger quebra before insert on public.apple_grants for each row execute function public.quebra()')
      try { assert.equal((await m.app(x, b)).status, 500) } finally { await m.todos('drop trigger quebra on public.apple_grants'); await m.todos('drop function public.quebra()') } assert.equal(await m.retrato(b), antes, 'tudo ou nada'); igual(await m.eventos('credit_rule_changed', b), []); ok(await m.app(x, b), 'no reenvio'); igual((await m.conta(b)).slice(0, 2), [120, 'segundo']) }
    // a conta apagada, a de outra pessoa e a compra sem conta: nada entra
    await m.em(VIRADA + 20 * DIA); const outra = await m.pessoa(), eu = await m.pessoa(), antes = [await m.retrato(outra), await m.retrato(eu)]
    igual([(await m.app(m.tx(outra, 'starter'), eu)).status, (await m.app(m.tx(undefined, 'starter'), eu)).status, (await m.aviso('SUBSCRIBED', m.tx('00000000-0000-4000-8000-999999999999', 'starter'))).body.state], [403, 400, 'orphan']); igual([await m.retrato(outra), await m.retrato(eu)], antes)
    // o app antigo mandava um segundo código para a mesma pessoa: não é mais conta nenhuma
    const comOito = eu.slice(0, 14) + '8' + eu.slice(15); igual([(await m.app(m.tx(comOito, 'starter'), eu)).status, await m.retrato(eu)], [403, antes[1]])
  },

  // a conta muda de regra no meio do caminho, em qualquer ponto: entra uma vez, na unidade certa, sem esperar outro aviso
  async noMeio(m) {
    const pontos = { 'antes de ler a conta': ['le', 'profiles'], 'entre a conta e a marca': ['le', 'apple_subscriptions'], 'entre a marca e as concessões': ['le', 'apple_grants'], 'na hora de conceder': ['rpc', 'grant_apple_purchase_2612'] }; let mexeu = 0
    const arma = (id, [onde, qual]) => { let vez = 1; m.espia[onde] = async (nome) => { if (nome === qual && vez-- > 0) { mexeu++; await m.outraCompra(id) } } }, desarma = () => { m.espia.le = m.espia.rpc = undefined }
    for (const [ponto, alvo] of Object.entries(pontos)) for (const [nome, cota] of [['starter', 69], ['creator', 258], ['studio', 549]]) {
      const base = async () => { await m.em(VIRADA - 5 * DIA); const id = await m.pessoa({ video_credits: 0 }), t = m.tx(id, nome); ok(await m.app(t, id), 'compra'); await m.poe(id, 0); await m.em(VIRADA + 25 * DIA); return [id, t] }
      const [id, t] = await base(); arma(id, alvo); try { ok(await m.aviso('DID_RENEW', m.renova(t)), ponto) } finally { desarma() } igual([(await m.conta(id)).slice(0, 2), await m.marca(t)], [[cota, 'segundo'], 'filme'], `renovação, ${nome}: ${ponto}`)
      // quem assina por filme compra de novo e a conta muda ali: a venda era por filme
      if (alvo[0] === 'rpc') { const [b, x] = await base(), y = m.denovo(x, nome); arma(b, alvo); try { ok(await m.app(y, b), ponto) } finally { desarma() } igual([(await m.conta(b)).slice(0, 2), await m.marca(y)], [[cota, 'segundo'], 'filme'], `compra, ${nome}: ${ponto}`) }
    }
    assert.equal(mexeu, 15, 'a outra compra entrou em todos os pontos')
    // as duas portas com a mesma compra, juntas e uma dentro da outra, numa conta que muda com ela: as duas respondem 200 e entra uma vez
    for (const ponto of [null, ['le', 'profiles'], ['rpc', 'grant_apple_purchase_2612']]) for (const primeiro of ['app', 'aviso']) {
      await m.em(VIRADA + 20 * DIA); const id = await m.pessoa({ video_credits: 35 }), t = m.tx(id, 'starter'), portas = { app: () => m.app(t, id), aviso: () => m.aviso('SUBSCRIBED', t) }, segundo = primeiro === 'app' ? 'aviso' : 'app', nome = j([ponto, primeiro]); let outra
      if (ponto) { let vez = 1; m.espia[ponto[0]] = async (qual) => { if (qual === ponto[1] && vez-- > 0) { desarma(); outra = await portas[segundo]() } } }
      const rs = ponto ? [await portas[primeiro]().finally(desarma), outra] : await Promise.all([portas.app(), portas.aviso()]); for (const r of rs) ok(r, nome)
      igual((await m.conta(id)).slice(0, 2), [120, 'segundo'], nome); assert.equal((await m.todos('select key from public.apple_grants where user_id = $1', [id])).length, 1, nome); assert.equal((await m.eventos('payment_success', id)).length, 1, nome)
    }
  },

  // a renovação lê a assinatura antes de a compra atrasada entrar, e o período vira nesse meio-tempo: uma cota só, em qualquer ponto da leitura
  async viradaDoPeriodo(m) {
    for (const ponto of [['le', 'profiles'], ['le', 'apple_subscriptions'], ['rpc', 'grant_apple_purchase_2612']]) for (const [perfil, fica] of [[{ video_credits: 0 }, 60], [{ video_credits: 0, credit_rule: 'segundo' }, 60], [{}, 120]]) for (const passa of [0, 2 * HORA]) {
      await m.em(VIRADA + 20 * DIA); const id = await m.pessoa(perfil), x = m.tx(id, 'starter'), nome = j([ponto, perfil, passa]); await m.em(VIRADA + 50 * DIA - HORA); const r = m.renova(x); let vez = 1, dentro = null
      m.espia[ponto[0]] = async (qual) => { if (qual === ponto[1] && vez-- > 0) { m.espia.le = m.espia.rpc = undefined; dentro = await m.app(x, id); await m.em(m.hora.agora + passa) } }
      const fora = await m.aviso('DID_RENEW', r); m.espia.le = m.espia.rpc = undefined; ok(dentro, nome); ok(fora, nome); igual([(await m.conta(id)).slice(0, 2), dentro.body.state, fora.body.state], [[fica, 'segundo'], 'granted', 'granted'], nome)
      igual((await m.todos('select mode from public.apple_grants where user_id = $1 order by n', [id])).map((g) => g.mode), ['add', 'set'], nome)
    }
    // quem comprou por filme nas primeiras 48 horas, e a renovação que não diz quando a assinatura começou lê antes de a compra entrar: a regra dela não se perde, nem na conta, nem na marca
    for (const ponto of [['le', 'profiles'], ['le', 'apple_subscriptions'], ['rpc', 'grant_apple_purchase_2612']]) for (const muda of [false, true]) {
      await m.em(VIRADA + HORA); const id = await m.pessoa({ video_credits: 0 }), x = m.tx(id, 'creator'), nome = 'por filme ' + j([ponto, muda]); await m.em(VIRADA + 30 * DIA); const r = m.renova(x, { originalPurchaseDate: undefined }); let vez = 1
      m.espia[ponto[0]] = async (qual) => { if (qual === ponto[1] && vez-- > 0) { m.espia.le = m.espia.rpc = undefined; assert.equal((await m.app(x, id)).body.state, 'granted', nome); if (muda) await m.outraCompra(id); await m.poe(id, 0) } }
      const fora = await m.aviso('DID_RENEW', r); m.espia.le = m.espia.rpc = undefined; if (fora.status !== 200) ok(await m.aviso('DID_RENEW', r), nome); igual([(await m.conta(id)).slice(0, 2), await m.marca(x)], muda ? [[258, 'segundo'], 'filme'] : [[150, 'filme'], null], nome)
    }
  },

  // a compra de teste e a de verdade não se misturam: enquanto a de verdade vive, a de teste não entra, nem sobe nem desce o plano; e o teste que já existia não derruba a de verdade
  async testeEDeVerdade(m, pg) {
    const S = { environment: 'Sandbox' }, lista = (id) => m.um("insert into public.apple_sandbox_accounts (user_id, expires_at) values ($1, public.relogio() + interval '200 days') returning 1 n", [id])
    for (const [real, teste] of [['starter', 'studio'], ['studio', 'starter'], ['creator', 'creator']]) {
      await m.em(VIRADA + 20 * DIA); const id = await m.pessoa({ credit_rule: 'segundo', video_credits: 0 }), nome = j([real, teste]); await lista(id); const v = m.tx(id, real); ok(await m.app(v, id), nome); const foto = await m.retrato(id)
      igual([(await m.tela(id)).billing, (await m.tela(id)).apple_sandbox], ['apple', false], nome); for (const r of [await m.app(m.tx(id, teste, S), id), await m.aviso('SUBSCRIBED', m.tx(id, teste, S))]) igual([r.status, r.body.state], [200, 'recorded'], nome); assert.equal(await m.retrato(id), foto, nome + ': nada mudou'); igual((await m.eventos('apple_review_refused', id)).map((e) => e.reason), ['paying'])
      igual(await m.um("select public.grant_apple_purchase_2612($1, 'Sandbox', 'y', 'y', 'p', 'pro', false, 'PURCHASE', 320, public.relogio() - interval '1 minute', public.relogio() + interval '1 day', public.relogio(), 'segundo', 'segundo') r", [id]), { r: { state: 'recorded', reason: 'sandbox' } })
      // a de verdade acabou: o teste volta a valer
      await m.em(m.hora.agora + 31 * DIA); ok(await m.aviso('EXPIRED', v, { sub: 'VOLUNTARY' }), nome); assert.equal((await m.app(m.tx(id, teste, S), id)).body.state, 'granted', nome)
      // o contrário: o teste já existia e a pessoa compra de verdade. Fica o plano pago, e o fim do teste, por aviso ou pela rotina, não mexe nele nem devolve o plano de antes
      for (const fim of ['EXPIRED', 'rotina']) {
        await m.em(VIRADA + 60 * DIA); const b = await m.pessoa({ plan: 'creator_trial', credit_rule: 'segundo', video_credits: 0 }); await lista(b); const t = m.tx(b, teste, { ...S, expiresDate: m.hora.agora + 5 * MIN }); assert.equal((await m.app(t, b)).body.state, 'granted'); await m.em(m.hora.agora + MIN); const w = m.tx(b, real, { expiresDate: m.hora.agora + 30 * DIA }); ok(await m.app(w, b), nome)
        const pago = [PLANO[real], true]; igual((await m.conta(b)).slice(2), pago, nome + ': o pago'); assert.equal((await m.aviso('DID_RENEW', m.renova(t))).body.state, 'recorded', nome + ': o teste não renova por cima'); if (fim === 'rotina') { await m.em(m.hora.agora + 8 * DIA); await m.rotina() } else { await m.em(m.hora.agora + 6 * MIN); ok(await m.aviso('EXPIRED', t), nome) } igual((await m.conta(b)).slice(2), pago, nome + ': o teste acabou')
        await m.em(VIRADA + 91 * DIA); ok(await m.aviso('EXPIRED', w, { sub: 'VOLUNTARY' }), nome); igual((await m.conta(b)).slice(2), ['free', false], nome + ': e o pago acaba no grátis'); igual(await m.um('select has_paid from public.profiles where id = $1', [b]), { has_paid: true })
      }
      // o pago é devolvido com o teste ainda no prazo: não sobra plano nenhum, nem quando o teste vence
      await m.em(VIRADA + 60 * DIA); const c = await m.pessoa({ credit_rule: 'segundo', video_credits: 0 }); await lista(c); const t = m.tx(c, teste, { ...S, expiresDate: m.hora.agora + HORA }); assert.equal((await m.app(t, c)).body.state, 'granted'); await m.em(m.hora.agora + MIN); const w = m.tx(c, real); ok(await m.app(w, c), nome); ok(await m.app(w, c), nome); await m.em(m.hora.agora + MIN); ok(await m.aviso('REFUND', { ...w, revocationDate: m.hora.agora }), nome); igual((await m.conta(c)).slice(2), ['free', false], nome + ': devolvido'); await m.em(m.hora.agora + 2 * HORA); ok(await m.aviso('EXPIRED', t), nome); igual((await m.conta(c)).slice(2), ['free', false], nome + ': e o teste venceu')
    }
    // assina no site, e o teste no meio: o plano do site volta quando o teste acaba, e não volta se o site o cancelou enquanto isso
    for (const cancela of [false, true]) {
      await m.em(VIRADA + 60 * DIA); const d = await m.pessoa({ plan: 'starter', is_pro: true, has_paid: true, stripe_subscription_id: 'sub_t' + cancela }); await lista(d); const t = m.tx(d, 'studio', { ...S, expiresDate: m.hora.agora + HORA }); assert.equal((await m.app(t, d)).body.state, 'granted'); igual((await m.conta(d)).slice(2), ['pro', true])
      if (cancela) await pg.transaction(async (x) => { await x.exec('set local role service_role'); await x.query("update public.profiles set is_pro = false, plan = 'free', stripe_subscription_id = null where id = $1", [d]) }); await m.em(m.hora.agora + 2 * HORA); ok(await m.aviso('EXPIRED', t), 'o teste venceu'); igual((await m.conta(d)).slice(2), cancela ? ['free', false] : ['starter', true], 'plano do site ' + cancela)
    }
  },

  // quem pagar o ano, se um dia existir: o mês entra pela regra da venda, e a conta que muda no meio espera a próxima rodada em vez de receber a menos
  async ano(m) {
    const doAno = (id) => m.tx(id, 'starter', { productId: 'com.usekineo.app.starter.yearly', expiresDate: m.hora.agora + 365 * DIA }), meus = (r, t) => [r.refills, r.failed].map((l) => l.filter((x) => x.original === t.originalTransactionId).map((x) => [x.month ?? null, x.credits ?? x.code]))
    const pontos = { nunca: null, 'antes da conta': ['le', 'profiles'], 'entre a conta e a marca': ['le', 'apple_subscriptions', 'credit_rule'], 'entre a marca e a recarga': ['rpc', 'apple_refill_month_2712'] }
    for (const [ponto, alvo] of Object.entries(pontos)) {
      await m.em(VIRADA - 5 * DIA); const id = await m.pessoa({ video_credits: 0 }), t = doAno(id); ok(await m.app(t, id), 'compra o ano'); igual((await m.conta(id)).slice(0, 2), [40, 'filme']); await m.poe(id, 0); await m.em(VIRADA + 28 * DIA)
      let vez = 1; if (alvo) m.espia[alvo[0]] = async (qual, cols) => { if (qual === alvo[1] && (!alvo[2] || cols === alvo[2]) && vez-- > 0) await m.outraCompra(id) }
      const r = await m.rotina(); m.espia.le = m.espia.rpc = undefined; const adiou = ponto.startsWith('entre'); igual(meus(r, t), adiou ? [[], [[1, 'credit_rule_changed']]] : [[[1, alvo ? 69 : 40]], []], ponto); assert.equal(r.status, adiou ? 500 : 200, ponto); if (adiou) assert.equal(await m.saldo(id), 0, ponto)
      const s = await m.rotina(); igual(meus(s, t), [adiou ? [[1, 69]] : [], []], ponto + ', na rodada seguinte'); assert.equal(await m.saldo(id), alvo ? 69 : 40, ponto)
    }
    // sem ler a conta ou a marca, fica para depois
    await m.em(VIRADA + 40 * DIA); const id = await m.pessoa({ video_credits: 0, credit_rule: 'segundo' }), t = doAno(id); ok(await m.app(t, id), 'o ano por segundo'); await m.em(VIRADA + 72 * DIA); await m.poe(id, 0)
    for (const cols of ['credit_rule']) for (const tabela of ['profiles', 'apple_subscriptions']) { m.espia.le = async (q, c) => (q === tabela && c === cols ? { data: null, error: { code: '57014' } } : undefined); const r = await m.rotina(); m.espia.le = undefined; igual(meus(r, t), [[], [[null, 'credit_rule_unavailable']]], tabela); assert.equal(await m.saldo(id), 0) }
    igual(meus(await m.rotina(), t), [[[1, 60]], []]); assert.equal(await m.saldo(id), 60)
    // no ambiente de teste não há recarga, nem pela rotina nem chamando a função: o crédito dele só entra pela compra, com lista e teto
    await m.em(VIRADA + 80 * DIA); const s = await m.pessoa({ credit_rule: 'segundo', video_credits: 0 }); await m.um("insert into public.apple_sandbox_accounts (user_id, expires_at) values ($1, public.relogio() + interval '5 days') returning 1 n", [s]); const u = { ...doAno(s), environment: 'Sandbox', productId: 'com.usekineo.app.studio.yearly' }; ok(await m.app(u, s), 'o ano no teste'); assert.equal(await m.saldo(s), 320); await m.poe(s, 0); await m.em(VIRADA + 115 * DIA)
    igual(meus(await m.rotina(), u), [[], []], 'sem recarga no teste'); igual((await m.um("select public.apple_refill_month_2712('Sandbox', $1, 1, 320, 'segundo') r", [u.originalTransactionId])).r, { state: 'not_due' }); assert.equal(await m.saldo(s), 0)
    for (const errado of ['null', "'outra'"]) await assert.rejects(m.um(`select public.apple_refill_month_2712('Production', 'x', 1, 60, ${errado})`), /invalid input/)
  },

  // a compra de teste: fora da lista nada entra, em porta nenhuma, e a conta não muda nem de regra. Na lista, é igual à de verdade
  async teste(m) {
    for (const h of [-3 * DIA, 20 * DIA]) {
      await m.em(VIRADA + h); const id = await m.pessoa(), t = m.tx(id, 'studio', { environment: 'Sandbox' }), antes = await m.retrato(id)
      for (const ip of [OUTRO_IP, APPLE_IP]) { const r = await m.app(t, id, { ip }); igual([r.status, r.body.state, r.body.reason, r.body.plan], [200, 'recorded', 'sandbox', null], ip) }
      for (const [tipo, sub] of [['SUBSCRIBED', 'INITIAL_BUY'], ['DID_RENEW', null], ['DID_CHANGE_RENEWAL_PREF', 'UPGRADE'], ['DID_CHANGE_RENEWAL_STATUS', 'AUTO_RENEW_DISABLED'], ['EXPIRED', 'VOLUNTARY'], ['REFUND', null], ['REFUND_REVERSED', null]]) { const r = await m.aviso(tipo, t, { sub }); ok(r, tipo); assert.ok(['recorded', 'sandbox'].includes(r.body.state), tipo + r.body.state) }
      assert.equal(await m.retrato(id), antes, 'nada mudou'); igual((await m.eventos('apple_purchase_ignored', id)).map((e) => e.reason), ['sandbox_account_not_listed']); assert.equal((await m.eventos('payment_success', id)).length, 0); assert.equal((await m.tela(id)).apple_sandbox, false)
      // e nem a função do banco, chamada direto
      igual(await m.um("select public.grant_apple_purchase_2612($1, 'Sandbox', 'x1', 'x1', 'p', 'pro', false, 'PURCHASE', 320, public.relogio() - interval '1 minute', public.relogio() + interval '1 day', public.relogio(), 'filme', 'filme') r", [id]), { r: { state: 'recorded', reason: 'sandbox' } }); assert.equal(await m.retrato(id), antes)
      // na lista: compra, renova, vence, e volta a poder comprar. Pagamento de mentira não entra nas contas da casa
      await m.um('insert into public.apple_sandbox_accounts (user_id, expires_at) values ($1, public.relogio() + interval \'60 days\') returning user_id', [id]); const tela = await m.tela(id), regra = h < 0 ? 'filme' : 'segundo'; assert.equal(tela.apple_sandbox, true)
      const u = m.tx(id, 'starter', { environment: 'Sandbox' }); ok(await m.app(u, id), 'na lista'); igual((await m.conta(id)).slice(0, 3), [(h < 0 ? 35 : 60) + tela.plan_credits.starter, regra, 'starter']); assert.equal((await m.eventos('payment_success', id)).length, 0); igual([(await m.tela(id)).billing, (await m.tela(id)).apple_sandbox], ['apple', true])
      await m.em(m.hora.agora + 5 * MIN); ok(await m.aviso('DID_RENEW', m.renova(u, { expiresDate: m.hora.agora + 5 * MIN })), 'renova no teste'); await m.em(m.hora.agora + 6 * MIN); ok(await m.aviso('EXPIRED', u, { sub: 'VOLUNTARY' }), 'vence no teste'); igual((await m.conta(id)).slice(2), ['free', false]); igual([(await m.tela(id)).billing, (await m.tela(id)).apple_sandbox], [null, true])
      // a validade acabou
      await m.em(m.hora.agora + 61 * DIA); const depois = await m.retrato(id); assert.equal((await m.app(m.tx(id, 'starter', { environment: 'Sandbox' }), id)).body.reason, 'sandbox'); assert.equal(await m.retrato(id), depois); assert.equal((await m.tela(id)).apple_sandbox, false); igual((await m.eventos('apple_review_refused', id)).map((e) => [e.reason, e.listed]), [['expired', true]])
      // ninguém pagou: a conta não vira pagante com a compra de teste, só com a de verdade
      igual(await m.um('select has_paid from public.profiles where id = $1', [id]), { has_paid: false })
      // a compra de verdade na mesma conta não olha lista nenhuma
      ok(await m.app(m.tx(id, 'starter'), id), 'de verdade'); assert.equal((await m.conta(id))[2], 'starter'); igual(await m.um('select has_paid from public.profiles where id = $1', [id]), { has_paid: true })
    }
    // acabou o teste, a conta volta ao que era: a cortesia do revisor, um plano dado à mão, a conta grátis. Vencida, devolvida ou encerrada pela rotina do dia; e o histórico de pagamento fica como estava
    for (const [perfil, volta] of [[{ plan: 'creator_trial', video_credits: 100 }, ['creator_trial', false]], [{ plan: 'pro', is_pro: true, has_paid: true }, ['pro', true]], [{}, ['free', false]], [{ has_paid: true }, ['free', false]]]) for (const fim of ['EXPIRED', 'REFUND', 'rotina', 'banco']) {
      await m.em(VIRADA + 40 * DIA); const id = await m.pessoa(perfil), nome = j([perfil, fim]); await m.um("insert into public.apple_sandbox_accounts (user_id, expires_at) values ($1, public.relogio() + interval '90 days') returning 1 n", [id]); const t = m.tx(id, 'starter', { environment: 'Sandbox', expiresDate: m.hora.agora + 5 * MIN }), pagou = async () => (await m.um('select has_paid from public.profiles where id = $1', [id])).has_paid
      ok(await m.app(t, id), nome); igual([(await m.conta(id)).slice(2), await pagou()], [['starter', true], perfil.has_paid ?? false], nome + ': no teste'); await m.em(m.hora.agora + MIN); const s = m.denovo(t, 'studio', { expiresDate: m.hora.agora + 5 * MIN }); ok(await m.aviso('DID_CHANGE_RENEWAL_PREF', s, { sub: 'UPGRADE' }), nome); igual((await m.conta(id)).slice(2), ['pro', true], nome + ': subiu')
      if (fim === 'rotina') { await m.em(m.hora.agora + 8 * DIA); await m.rotina() } else if (fim === 'banco') { await m.em(m.hora.agora + 8 * DIA); igual((await m.um("select public.apple_expire_due('Sandbox', $1) r", [t.originalTransactionId])).r, { state: 'expired', dropped: true }) } else { await m.em(m.hora.agora + 6 * MIN); ok(await m.aviso(fim, fim === 'REFUND' ? { ...s, revocationDate: m.hora.agora } : s), nome) } igual([(await m.conta(id)).slice(2), await pagou()], [volta, perfil.has_paid ?? false], nome + ': voltou')
      // e de novo: a memória é a da vez
      if (fim === 'EXPIRED') { await m.em(m.hora.agora + MIN); const u = m.tx(id, 'starter', { environment: 'Sandbox', expiresDate: m.hora.agora + 5 * MIN }); ok(await m.app(u, id), nome); await m.em(m.hora.agora + 6 * MIN); ok(await m.aviso('EXPIRED', u), nome); igual((await m.conta(id)).slice(2), volta, nome + ': outra vez') }
    }
  },

  // o teto: 530 créditos por conta, somando só o que entrou a mais. Passou, a concessão inteira se desfaz
  async teto(m) {
    await m.em(VIRADA + 20 * DIA); const lista = async (perfil) => { const id = await m.pessoa(perfil); await m.um("insert into public.apple_sandbox_accounts (user_id, expires_at) values ($1, public.relogio() + interval '400 days') returning user_id", [id]); return id }, S = { environment: 'Sandbox' }
    const id = await lista({ credit_rule: 'segundo', video_credits: 0 }), usado = async (q = id) => (await m.um("select public.apple_sandbox_used_2712($1, '-infinity') n", [q])).n
    // cada plano uma vez, gastando tudo no meio: 60 + 150 + 320 = 530, e cabe
    const a = m.tx(id, 'starter', S); ok(await m.app(a, id), 'starter'); await m.poe(id, 0); await m.em(m.hora.agora + MIN); const b = m.denovo(a, 'creator'); ok(await m.app(b, id), 'creator'); await m.poe(id, 0); await m.em(m.hora.agora + MIN); const c = m.denovo(b, 'studio'); ok(await m.app(c, id), 'studio'); igual([await m.conta(id), await usado()], [[320, 'segundo', 'pro', true], 530])
    // a renovação que não põe nada a mais entra; a que poria um crédito, não, e nada dela fica
    await m.em(m.hora.agora + MIN); const r = m.renova(c); assert.equal((await m.aviso('DID_RENEW', r)).body.state, 'granted'); assert.equal(await usado(), 530); await m.gasta(id, 1); await m.em(m.hora.agora + MIN); const antes = await m.retrato(id), x = m.renova(r); igual((({ state, reason }) => [state, reason])((await m.app(x, id)).body), ['recorded', 'sandbox_cap']); assert.equal((await m.aviso('DID_RENEW', x)).body.state, 'recorded'); assert.equal(await m.retrato(id), antes, 'desfez tudo'); igual((await m.eventos('apple_purchase_ignored', id)).map((e) => e.reason), ['sandbox_cap'])
    // o reembolso não devolve teto; e quem ainda assina pela Apple continua vendo o plano; vencido, a compra some da tela e fica anotado
    assert.equal((await m.tela(id)).apple_sandbox, true); await m.aviso('REFUND', { ...r, revocationDate: m.hora.agora }); assert.equal(await usado(), 530); assert.equal((await m.conta(id))[2], 'free'); assert.equal((await m.tela(id)).apple_sandbox, false); igual((await m.eventos('apple_review_refused', id)).map((e) => [e.reason, e.door]), [['cap', 'credits']])
    assert.equal((await m.app(m.tx(id, 'starter', S), id)).body.reason, 'sandbox_cap'); const real = m.tx(id, 'starter'); ok(await m.app(real, id), 'a de verdade entra sem teto'); assert.equal((await m.conta(id))[2], 'starter')
    // recusada pelo teto numa conta que ainda é por filme: nada muda, nem a regra, nem o saldo, nem o que ela já tinha da Apple
    { const f = await lista({ video_credits: 35 }); await m.um('update public.apple_sandbox_accounts set credit_cap = 59 where user_id = $1 returning 1 n', [f]); const foto = await m.retrato(f); for (const v of [await m.app(m.tx(f, 'starter', S), f), await m.aviso('SUBSCRIBED', m.tx(f, 'starter', S))]) igual([v.status, v.body.state], [200, 'recorded'], 'teto na conta por filme'); assert.equal(await m.retrato(f), foto, 'recusa não deixa rastro'); igual(await m.eventos('credit_rule_changed', f), []); await m.um('update public.apple_sandbox_accounts set credit_cap = 60 where user_id = $1 returning 1 n', [f]); ok(await m.app(m.tx(f, 'starter', S), f), 'com o teto certo'); igual((await m.conta(f)).slice(0, 2), [120, 'segundo']) }
    // a tela só mostra a compra se o maior plano couber; numa conta por filme o teto também vale em créditos dela
    const d = await lista({ video_credits: 0, plan: 'starter', is_pro: true, stripe_subscription_id: 'sub_9' }); for (const [cap, mostra] of [[530, true], [320, true], [319, false], [0, false]]) { await m.um('update public.apple_sandbox_accounts set credit_cap = $2 where user_id = $1 returning user_id', [d, cap]); assert.equal((await m.tela(d)).apple_sandbox, mostra, 'teto ' + cap) }
    for (const cap of [-1, 531]) await assert.rejects(m.um('update public.apple_sandbox_accounts set credit_cap = $2 where user_id = $1', [d, cap]), /check/)
    // abrir a janela para um novo envio recomeça a conta do teto de quem está na lista
    await m.em(m.hora.agora + 31 * DIA); ok(await m.aviso('EXPIRED', real, { sub: 'VOLUNTARY' }), 'a de verdade acabou'); await m.um('select public.apple_review_open_2712(10, 0) r'); const novo = m.tx(id, 'studio', S); await m.poe(id, 0); assert.equal((await m.app(novo, id)).body.state, 'granted'); assert.equal(await m.saldo(id), 320); await m.todos('delete from public.apple_review_window')
  },

  // a janela do revisor: fechada até abrir, três vagas, conta criada depois, rede da Apple, e fecha sozinha
  async janela(m) {
    await m.em(VIRADA + 30 * DIA); await m.todos('delete from public.apple_review_window'); const S = { environment: 'Sandbox' }, ip = APPLE_IP, compra = async (id, o = { ip }) => { const r = await m.app(m.tx(id, 'starter', S), id, o); ok(r, 'compra'); return r.body.state }, recusas = async (id) => (await m.eventos('apple_review_refused', id)).map((e) => [e.reason, e.door])
    const velha = await m.pessoa(); assert.equal(await compra(velha), 'recorded'); igual([(await m.tela(velha, { ip })).apple_sandbox, await recusas(velha)], [false, []], 'fechada, ninguém bate')
    await m.em(m.hora.agora + HORA); const { r: aberta } = await m.um('select public.apple_review_open_2712(7) r'); igual([aberta.seats, Date.parse(aberta.closes_at) - Date.parse(aberta.opened_at)], [3, 7 * DIA]); await m.em(m.hora.agora + HORA)
    // conta de antes não entra; na tela ela nem bate, na compra fica anotado
    igual([(await m.tela(velha, { ip })).apple_sandbox, await recusas(velha)], [false, []]); assert.equal(await compra(velha), 'recorded'); igual(await recusas(velha), [['older_account', 'purchase']])
    // de fora da rede da Apple não entra. No app fica anotado, uma vez; no navegador, não
    const fora = await m.pessoa(); igual([(await m.tela(fora, { ua: NAVEGADOR })).apple_sandbox, await recusas(fora)], [false, []]); for (const vez of [1, 2]) igual([(await m.tela(fora)).apple_sandbox, await recusas(fora)], [false, [['other_network', 'credits']]], 'vez ' + vez); const antes = await m.retrato(fora); assert.equal(await compra(fora, {}), 'recorded'); assert.equal(await m.retrato(fora), antes); assert.equal((await recusas(fora)).length, 1)
    // o aviso da Apple chega antes do app: sozinho não ocupa vaga; o app chega e ocupa
    const vagas = async () => (await m.um('select count(*)::int n from public.apple_sandbox_accounts where by_window')).n, rev = [await m.pessoa(), await m.pessoa(), await m.pessoa(), await m.pessoa()], t = m.tx(rev[0], 'starter', S)
    for (const vez of [1, 2]) { assert.equal((await m.tela(rev[0], { ip })).apple_sandbox, true); assert.equal(await vagas(), 0, 'olhar não ocupa ' + vez) } assert.equal((await m.aviso('SUBSCRIBED', t)).body.state, 'recorded'); assert.equal(await vagas(), 0)
    ok(await m.app(t, rev[0], { ip }), 'o app'); igual([await vagas(), (await m.conta(rev[0])).slice(0, 3)], [1, [120, 'segundo', 'starter']]); igual((({ via, cap }) => [via, cap])(await m.um('select by_window via, credit_cap cap from public.apple_sandbox_accounts where user_id = $1', [rev[0]])), [true, 530])
    // dali em diante está na lista: outra rede, outra compra e os avisos valem; e continua sendo uma vaga
    assert.equal((await m.tela(rev[0])).apple_sandbox, true); await m.em(m.hora.agora + MIN); assert.equal((await m.aviso('DID_CHANGE_RENEWAL_PREF', m.denovo(t, 'studio'), { sub: 'UPGRADE' })).body.state, 'granted'); assert.equal(await vagas(), 1)
    // quem já paga de verdade pela Apple não gasta vaga
    { const paga = await m.pessoa(); ok(await m.app(m.tx(paga, 'starter'), paga), 'de verdade'); const antes = await vagas(); igual([(await m.tela(paga, { ip })).apple_sandbox, await compra(paga), await vagas()], [false, 'recorded', antes]); igual(await recusas(paga), [['paying', 'credits']]) }
    igual([await compra(rev[1]), await compra(rev[2]), await vagas()], ['granted', 'granted', 3]); igual([(await m.tela(rev[3], { ip })).apple_sandbox, await compra(rev[3]), await vagas(), await recusas(rev[3])], [false, 'recorded', 3, [['no_seats', 'credits']]])
    // fechou sozinha: ninguém novo, e quem ocupou vaga também para
    await m.em(Date.parse(aberta.closes_at)); const nova = await m.pessoa(); igual([(await m.tela(nova, { ip })).apple_sandbox, await compra(nova), await recusas(nova)], [false, 'recorded', []]); const fim = await m.retrato(rev[1]); assert.equal(await compra(rev[1]), 'recorded'); assert.equal(await m.retrato(rev[1]), fim); assert.equal((await m.tela(rev[1], { ip })).apple_sandbox, false)
    // outra abertura: três vagas novas; quem ocupou na anterior não volta, e a conta da equipe na lista ganha validade até ela fechar
    const casa = await m.pessoa({ plan: 'creator_trial', video_credits: 100 }); await m.um('insert into public.apple_sandbox_accounts (user_id, expires_at) values ($1, public.relogio() - interval \'1 day\') returning user_id', [casa]); assert.equal((await m.tela(casa)).apple_sandbox, false)
    await m.em(m.hora.agora + DIA); const { r: dois } = await m.um('select public.apple_review_open_2712(10, 1) r'); assert.equal(dois.seats, 1); igual([(await m.tela(casa)).apple_sandbox, (await m.tela(casa)).billing, (await m.tela(rev[1], { ip })).apple_sandbox], [true, null, false]); await m.em(m.hora.agora + MIN); const a = await m.pessoa(), b = await m.pessoa(); igual([await compra(a), await compra(a), await compra(b)], ['granted', 'granted', 'recorded'])
    for (const errado of ['0', '31', 'null', '5, 4', '5, -1', '5, null']) await assert.rejects(m.um(`select public.apple_review_open_2712(${errado})`), /1 to 30 days/, errado); await m.todos('delete from public.apple_review_window'); assert.equal((await m.tela(await m.pessoa(), { ip })).apple_sandbox, false)
  },

  // a rede da Apple: as quatro faixas que ela publica, e nenhuma outra
  async rede(m) {
    const { daRedeDaApple } = m.L(TESTADOR), de = (ip, h = 'x-forwarded-for') => daRedeDaApple(new Headers({ [h]: ip }))
    for (const ip of ['17.0.0.0', '17.58.101.20', '17.255.255.255', '::ffff:17.5.6.7', '::FFFF:17.5.6.7', '2620:149::1', '2620:0149:a:b::1', '2620:149:ffff:ffff:ffff:ffff:ffff:ffff', '2403:300:a42:1::5', '2403:0300::', '2a01:b740:a09:1000::17', '2A01:B740::1', '17.1.2.3, 10.0.0.1']) assert.equal(de(ip), true, ip)
    for (const ip of ['16.255.255.255', '18.0.0.0', '117.1.2.3', '170.1.2.3', '1.17.2.3', '10.0.0.1, 17.1.2.3', '2620:14a::1', '2620::149', '2620:1490::1', '2403:3000::1', '2403::300', '2a01:b741::1', '2a01:b74::1', '::2620:149', 'fe80::17', '::ffff:18.1.1.1', '17', '17.1.2', '17.1.2.3.4', '17.a.b.c', '', 'unknown', '2620:149x::1']) assert.equal(de(ip), false, ip)
    igual([de('17.1.2.3', 'x-real-ip'), daRedeDaApple(null), daRedeDaApple(undefined), daRedeDaApple(new Headers())], [true, false, false, false])
  },

  // o site no ar antes da migração, ou a lista fora do ar: a compra de verdade entra, a tela sai, e a de teste espera em vez de se perder
  async listaForaDoAr(m) {
    await m.em(VIRADA + 20 * DIA); const id = await m.pessoa(); m.espia.rpc = async (nome) => (/_2712$/.test(nome) ? { data: null, error: { code: 'PGRST202', message: 'Could not find the function' } } : undefined)
    try { assert.equal((await m.tela(id)).apple_sandbox, false); for (const r of [await m.app(m.tx(id, 'starter', { environment: 'Sandbox' }), id), await m.aviso('SUBSCRIBED', m.tx(id, 'starter', { environment: 'Sandbox' }))]) assert.equal(r.status, 500); assert.equal((await m.conta(id))[2], 'free'); ok(await m.app(m.tx(id, 'starter'), id), 'de verdade'); assert.equal((await m.conta(id))[2], 'starter') } finally { m.espia.rpc = undefined }
  },

  // só o servidor lê a lista e a janela, e só a equipe abre a janela; a conferência e o desfazer
  async banco(m) {
    const papel = async (p, sql) => { await m.todos('begin'); try { await m.todos(`set local role ${p}`); return await m.todos(sql) } finally { await m.todos('rollback') } }, id = await m.pessoa()
    for (const p of ['anon', 'authenticated']) for (const sql of ['select 1 from public.apple_sandbox_accounts', 'select 1 from public.apple_review_window', "insert into public.apple_review_window values (true, now(), now() + interval '1 day', 3)", `select public.apple_sandbox_account_2712('${id}', true, true)`, 'select public.apple_review_open_2712(1)', `select public.apple_sandbox_used_2712('${id}', now())`, "select public.apple_refill_month_2712('Production', 'x', 1, 60, 'filme')", `select public.grant_apple_purchase_2612('${id}', 'Production', 'x', 'x', 'p', 'pro', false, 'PURCHASE', 1, now(), now(), now(), 'filme')`]) await assert.rejects(papel(p, sql), /permission denied/, p + ': ' + sql)
    for (const sql of ['select public.apple_review_open_2712(1)', `select public.apple_sandbox_used_2712('${id}', now())`, ...['apple_sandbox_accounts', 'apple_review_window'].flatMap((t) => [`select 1 from public.${t}`, `delete from public.${t}`]), "insert into public.apple_review_window values (true, now(), now() + interval '1 day', 3)", `insert into public.apple_sandbox_accounts (user_id, expires_at) values ('${id}', now() + interval '1 day')`, 'update public.apple_sandbox_accounts set credit_cap = 530']) await assert.rejects(papel('service_role', sql), /permission denied/, sql); assert.equal((await papel('service_role', `select public.apple_sandbox_account_2712('${id}') r`))[0].r.reason, 'not_listed')
    await assert.rejects(m.todos("insert into public.apple_review_window values (false, now(), now() + interval '1 day', 3)"), /check/); await assert.rejects(m.todos("insert into public.apple_review_window values (true, now(), now() + interval '31 days', 3)"), /curta/)
    // a venda pendente: os três campos juntos, ou nenhum
    { const c = await m.pessoa(), t = m.tx(c, 'starter'); ok(await m.app(t, c), 'assina'); const poe = (regra, transacao, inicio) => m.todos('update public.apple_subscriptions set undelivered_rule = $2, undelivered_transaction_id = $3, undelivered_started_at = $4 where original_transaction_id = $1', [t.originalTransactionId, regra, transacao, inicio]), agora = new Date(m.hora.agora).toISOString()
      for (const torta of [[null, 'x', agora], ['filme', null, agora], ['filme', 'x', null], ['filme', null, null], [null, 'x', null], [null, null, agora], ['outra', 'x', agora]]) await assert.rejects(poe(...torta), /undelivered_2712/, j(torta)); for (const certa of [['filme', 'x', agora], ['segundo', 'x', agora], [null, null, null]]) await poe(...certa) }
    // conta apagada sai da lista sozinha
    await m.todos("insert into public.apple_sandbox_accounts (user_id, expires_at) values ($1, now() + interval '1 day')", [id]); await m.todos('delete from auth.users where id = $1', [id]); assert.equal((await m.todos('select 1 from public.apple_sandbox_accounts where user_id = $1', [id])).length, 0)
  },

  // a compra desligada no código: portas fechadas, rotina parada, nenhuma leitura, e a renovação do site sem o recado
  async desligada(m, pg) {
    const d = mundo(pg, { muda: [[CHAVE, 'COMPRA_PELA_APPLE_LIGADA: boolean = true', 'COMPRA_PELA_APPLE_LIGADA: boolean = false']] }); await d.em(VIRADA + 20 * DIA); const id = await d.pessoa({ plan: 'creator_trial' })
    d.espia.rpc = d.espia.le = async (nome) => { throw new Error('leu ' + nome) }; const t = d.tx(id, 'starter')
    igual([(await d.app(t, id)).status, (await d.aviso('SUBSCRIBED', t)).status, (await d.rotina()).skipped], [404, 404, 'disabled']); const r = await d.tela(id); igual([r.billing, r.apple_sandbox, numeros(r)], [null, false, naTela('filme', 'segundo')]); igual({ ...d.L('lib/credits/renewalBalance.ts').siteRenewalMark(60) }, {})
    // e ligada, que é como está no código: a renovação do site avisa o banco. Quem nunca comprou pela Apple recebe exatamente o que receberia com ela desligada
    igual({ ...m.L('lib/credits/renewalBalance.ts').siteRenewalMark(60) }, { apple_site_quota: 60 }); await m.em(VIRADA + 20 * DIA)
    const renova = async (w, credit_rule, saldo, cota, modo) => {
      const id = await m.pessoa({ plan: 'starter', is_pro: true, stripe_subscription_id: 'sub_' + saldo + modo, credit_rule, video_credits: saldo }), R = w.L('lib/credits/renewalBalance.ts'), patch = { video_credits: modo === 'zera' ? cota : R.renewalBalance(saldo, cota).balance, is_pro: true, plan: 'starter', ...R.siteRenewalMark(cota, modo) }, ks = Object.keys(patch)
      await pg.transaction(async (t) => { await t.exec('set local role service_role'); await t.query(`update public.profiles set ${ks.map((k, i) => `${k} = $${i + 2}`).join(', ')} where id = $1`, [id, ...Object.values(patch)]) }); return m.um('select video_credits, plan, is_pro, credit_rule, apple_site_quota from public.profiles where id = $1', [id])
    }
    for (const regra of [null, 'segundo']) for (const saldo of [0, 3, 39, 40, 41, 60, 61, 149, 150, 151, 2000]) for (const [cota, modo] of [[40, 'preserva'], [60, 'preserva'], [69, 'preserva'], [150, 'preserva'], [320, 'zera'], [40, 'zera']]) igual(await renova(m, regra, saldo, cota, modo), await renova(d, regra, saldo, cota, modo), 'renovação do site ' + j([regra, saldo, cota, modo]))
  },

  // à venda só os três por mês, com o preço da Apple; sem o anual no catálogo, tudo acima continua de pé
  async catalogo(m, pg) {
    const { appleProduct, applePaymentAmount } = m.L(CAT); for (const [nome, preco] of [['starter', 999], ['creator', 1999], ['studio', 3999]]) { const p = appleProduct(`com.usekineo.app.${nome}.monthly`); igual([p.tier, p.listUsdMinor, p.yearly], [PLANO[nome], preco, false]); igual({ ...applePaymentAmount(p, 1500000, 'JPY') }, { amount_total: preco, currency: 'usd', amount_source: 'list_price_usd', charged_amount: 1500, charged_currency: 'jpy' }); igual({ ...applePaymentAmount(p, 5990, 'BRL') }, { amount_total: 599, currency: 'brl' }) }
    for (const ruim of ['com.usekineo.app.business.monthly', 'com.usekineo.app.starter', 'com.usekineo.app.starter.weekly', 'x', '', null, undefined, 7]) assert.equal(appleProduct(ruim), null, String(ruim))
    const s = mundo(pg, { muda: [[CAT, '[false, true].map((yearly) => {', '[false].map((yearly) => {']] }); assert.equal(s.L(CAT).APPLE_PRODUCT_IDS.length, 3); await cenas.tela(s); await cenas.quemCobra(s); await cenas.atrasada(s); await cenas.teste(s); const r = await s.rotina(); igual([r.status, r.refills], [200, []])
    // e um produto que não existe no catálogo não é aceito nem se perde calado
    const id = await s.pessoa(), t = s.tx(id, 'starter', { productId: 'com.usekineo.app.starter.yearly' }); igual([(await s.app(t, id)).status, (await s.aviso('SUBSCRIBED', t)).body.state], [400, 'ignored'])
  },
}

// ── contraprovas: cada mudança no código tem de derrubar a cena dela ────────────────────────────────────────────────────────────
const CONTRAPROVAS = [
  ['a virada não vale para a Apple', REGRA, "return regraNaCompra(conta, regraNoCaixa(compradaEmMs, conta.regra) ?? 'segundo')", "return 'filme'", 'regra'],
  ['quem compra na véspera leva pela conta', REGRA, "  if (compradaEmMs < VIRADA_DO_CREDITO_2701_MS) return 'filme'\n  return regraNaCompra", '  return regraNaCompra', 'regra'],
  ['as 48 horas somem', REGRA, "regraNoCaixa(compradaEmMs, conta.regra) ?? 'segundo'", "regraNoCaixa(compradaEmMs, 'segundo') ?? 'segundo'", 'regra'],
  ['depois das 48 horas continua por filme', REGRA, "regraNoCaixa(compradaEmMs, conta.regra) ?? 'segundo'", "regraNoCaixa(compradaEmMs, conta.regra) ?? 'filme'", 'regra'],
  ['quem já assina muda de regra comprando pela Apple', REGRA, "return regraNaCompra(conta, regraNoCaixa(compradaEmMs, conta.regra) ?? 'segundo')", "return regraNoCaixa(compradaEmMs, conta.regra) ?? 'segundo'", 'regra'],
  ['vale a hora em que o aviso chega', SRV, 'regraNaApple(conta, Date.parse(t.soldAt))', 'regraNaApple(conta, Date.now())', 'atrasada'],
  ['a renovação sem a compra conta pela hora dela', APPLY, "tx.transactionReason === 'RENEWAL' ? iso(tx.originalPurchaseDate) ?? started : started", 'started', 'atrasada'],
  ['a compra não leva a conta para a regra dela', TESTE, "      perform public.set_credit_rule_2612(p_user, 'segundo', jsonb_build_object('source', 'apple', 'reference', p_environment || '/' || p_transaction_id));\n", '      null;\n', 'atrasada'],
  ['a compra vencida muda a conta', TESTE, "  v_entra := p_expires > now()\n", "  v_entra := true\n", 'atrasada'],
  ['a compra já devolvida muda a conta', TESTE, "    and not exists (select 1 from public.apple_grants where key = p_environment || '/' || p_transaction_id || '/0')\n", '', 'atrasada'],
  ['a compra de um período mais velho muda a conta', TESTE, ' or p_started < s.period_started_at)', ')', 'atrasada'],
  ['a linha sem concessão conta como assinatura que renova', SRV, 'if (linha && dadas?.length && !volta) {', 'if (linha && !volta) {', 'atrasada'],
  ['a renovação de quem nunca recebeu só completa o saldo', TESTE, "case when p_sold_by is not null then 'PURCHASE' else p_reason end", 'p_reason', 'atrasada'],
  ['a renovação não confere com a trava o que o servidor leu', TESTE, "  if found and p_reason = 'RENEWAL' and (case when v_pendente", '  if false and (case when v_pendente', 'viradaDoPeriodo'],
  ['a renovação não confere a venda pendente', TESTE, 'case when v_pendente is not null then p_sold_by is distinct from v_pendente else', 'case when v_pendente is not null then false else', 'atrasada'],
  ['na releitura vale a regra de antes, e não a pendente', SRV, 'volta ?? decidida ?? regraNaApple', 'decidida ?? volta ?? regraNaApple', 'atrasada'],
  ['o comprovante velho passa por cima do novo', TESTE, '\n         and (undelivered_started_at is null or p_started >= undelivered_started_at);', ';', 'atrasada'],
  ['a venda pendente aceita faltar a regra', TESTE, 'or (undelivered_rule is not null and undelivered_rule in', 'or (undelivered_rule in', 'banco'],
  ['quem paga de verdade gasta uma vaga da janela', TESTE, "    when paga then 'paying'\n", '', 'janela'],
  ['a volta de quem recebeu vencido não fica anotada', TESTE, "    elsif v_feita->>'reason' = 'late' and v_entregou", "    elsif v_feita->>'reason' = 'nunca' and v_entregou", 'atrasada'],
  ['a subida atrasada de quem já assina conta como volta', TESTE, ' and user_id = p_user and p_started >= expires_at\n', ' and user_id = p_user\n', 'atrasada'],
  ['a venda anotada se entrega duas vezes', TESTE, 'set undelivered_rule = null, undelivered_transaction_id = null, undelivered_started_at = null where', 'set updated_at = now() where', 'atrasada'],
  ['o servidor não lê a venda anotada', SRV, 'volta ?? decidida ?? regraNaApple', 'decidida ?? regraNaApple', 'atrasada'],
  ['a compra de verdade deixa o teste vivo', TESTE, "  if p_environment = 'Production' and v_entra then", '  if false then', 'testeEDeVerdade'],
  ['a compra de verdade repetida encerra o teste', TESTE, "  if p_environment = 'Production' and v_entra then", "  if p_environment = 'Production' then", 'repetidaDeVerdade'],
  ['o plano do site ressurge depois de cancelado', TESTE, "plan_before = case when v_pro and (select public.apple_other_links(p) from public.profiles p where p.id = p_user) <> '' then null else v_plano end", 'plan_before = v_plano', 'testeEDeVerdade'],
  ['a compra de teste entra em conta que paga de verdade', TESTE, "    if not found or exists (select 1 from public.apple_subscriptions s where s.user_id = p_user and s.environment = 'Production' and public.apple_sub_alive(s.status, s.expires_at, s.grace_until)) then", '    if not found then', 'testeEDeVerdade'],
  ['a tela mostra a compra de teste a quem paga de verdade', TESTE, "      when paga then 'paying' end;", '      end;', 'testeEDeVerdade'],
  ['a compra de teste marca a conta como pagante', TESTE, '        update public.profiles set has_paid = v_pagou where id = p_user;\n', '', 'teste'],
  ['o teste esquece o plano de antes', TESTE, "<> '' then null else v_plano end", "<> '' then null else null end", 'teste'],
  ['a subida no teste apaga a memória do plano', TESTE, '        if v_primeira then\n', '        if true then\n', 'teste'],
  ['acabou o teste e a conta não volta', TESTE, "when (new.environment = 'Sandbox' and new.status in", "when (new.environment = 'nunca' and new.status in", 'teste'],
  ['a volta do plano corre antes de a conta cair', TESTE, 'create constraint trigger apple_sandbox_back_2712 after update of status on public.apple_subscriptions deferrable initially deferred for each row', 'create trigger apple_sandbox_back_2712 after update of status on public.apple_subscriptions for each row', 'teste'],
  ['o servidor escreve direto na lista', TESTE, 'public.apple_review_window from public, anon, authenticated, service_role;', 'public.apple_review_window from public, anon, authenticated;', 'banco'],
  ['a tela mostra o plano pela regra da conta', TELA, 'const { starter, basic, pro } = creditosDosPlanos(daCompra)', 'const { starter, basic, pro } = creditosDosPlanos(daConta)', 'tela'],
  ['a tela mostra o filme do plano pela regra da conta', TELA, 'plan_film_credits: tabelaDoFilme(daCompra)', 'plan_film_credits: tabelaDoFilme(daConta)', 'tela'],
  ['a tela mostra o filme de hoje pela regra da compra', TELA, 'film_credits: tabelaDoFilme(daConta), plan', 'film_credits: tabelaDoFilme(daCompra), plan', 'tela'],
  ['a tela não sabe quem já assina', TELA, 'assina: conta !== null && jaAssina(conta)', 'assina: false', 'tela'],
  ['a tela segue a data seca, e a compra não', TELA, 'const daCompra = regraNaApple({ regra: daConta, assina: conta !== null && jaAssina(conta) }, agoraMs)', 'const daCompra = regraDeQuemChega(agoraMs)', 'tela'],
  ['sem ler a conta, o preço de hoje', TELA, ': regraDeQuemChega(agoraMs)\n', ": 'filme'\n", 'deSempre'],
  ['falta o filme de 35 s', TELA, 'STANDARD_DURATIONS.map((s) =>', 'STANDARD_DURATIONS.filter((s) => s !== 35).map((s) =>', 'tela'],
  ['a leitura nova derruba o saldo', TELA, "    return error ? null : ((data as Conta | null) ?? null)\n  } catch {\n    return null\n  }\n", "    if (error) throw new Error('fora')\n    return data as Conta | null\n  } finally { void 0 }\n", 'deSempre'],
  ['a cortesia conta como quem paga', VIVA, '&& !soCortesia(plan, await conta)', '', 'quemCobra'],
  ['quem paga com vínculo aparece como quem não paga', VIVA, ' && !conta.stripe_subscription_id', '', 'quemCobra'],
  ['o vínculo da Dodo não conta', VIVA, ' && !conta.dodo_subscription_id', '', 'quemCobra'],
  ['todo plano sem is_pro vira quem não paga', VIVA, 'isCourtesyLevel(plan) && !!conta', '!!conta', 'quemCobra'],
  ['sem ler a conta, quem tem cortesia aparece como quem não paga', VIVA, '&& !soCortesia(plan, await conta)', '&& !(isCourtesyLevel(plan) && !(await conta)) && !soCortesia(plan, await conta)', 'quemCobra'],
  ['a marca lida antes da conta', SRV, "  const conta = await contaNaCompra(admin, userId)\n  if (!conta) throw new Error('credit_rule_unavailable')\n  if (conta === 'ausente')", "  const cedo = await admin.from('apple_subscriptions').select('user_id, credit_rule, period_started_at').eq('environment', t.environment).eq('original_transaction_id', t.originalId).maybeSingle()\n  const conta = await contaNaCompra(admin, userId)\n  if (!conta) throw new Error('credit_rule_unavailable')\n  if (cedo.data && t.reason === 'RENEWAL' && conta !== 'ausente') return { creditos: cotaVendida(product, vendidaPor(cedo.data.credit_rule, conta.regra), conta.regra), regra: conta.regra, noBanco: { p_unit: conta.regra, p_sold_by: null } }\n  if (conta === 'ausente')", 'noMeio'],
  ['a conta que mudou no meio espera outro aviso', SRV, "      if (feita.state !== 'changed') return feita\n", '      if (feita) return feita\n', 'noMeio'],
  ['a venda por filme vira por segundo no meio', SRV, 'cota = await contar(cota.regra)', 'cota = await contar()', 'noMeio'],
  ['o ano lê a marca antes da conta', ANO, 'cotaDaRenovacaoApple(admin, row.user_id, product, ref)', "admin.from('apple_subscriptions').select('credit_rule').eq('original_transaction_id', ref.original).maybeSingle().then(async (l: { data: { credit_rule: string | null } | null }) => { const c = await cotaDaRenovacaoApple(admin, row.user_id as string, product, ref); return l.data?.credit_rule ? c : { ...c, creditos: c.unidade === 'segundo' ? 60 : 40 } })", 'ano'],
  ['o ano não diz a unidade certa', ANO, 'p_unit: cota.unidade', "p_unit: 'segundo'", 'ano'],
  ['o ano chama a recarga sem conferir', ANO, "call('apple_refill_month_2712', { ...args, p_month: month, p_credits: cota.creditos, p_unit: cota.unidade })", "call('apple_refill_month', { ...args, p_month: month, p_credits: cota.creditos })", 'ano'],
  ['o banco recarrega o ano no ambiente de teste', TESTE, "  if p_environment is distinct from 'Production' then return jsonb_build_object('state', 'not_due'); end if;\n", '', 'ano'],
  ['a rotina tenta recarregar o ano do ambiente de teste', ANO, "row.environment !== 'Production' || ", '', 'ano'],
  ['a conta que mudou no ano passa por feita', ANO, "if (r.state === 'changed') failed.push", "if (r.state === 'nunca') failed.push", 'ano'],
  ['o banco não confere a regra na recarga', TESTE, "if found and regra <> p_unit then return jsonb_build_object('state', 'changed'); end if;", '', 'ano'],
  ['o teste vale para qualquer conta', APPLY, "p.environment === 'Sandbox' && !(p.userId && (await deps.sandboxAllowed(p.userId)))", 'false', 'teste'],
  ['o banco concede teste a quem não está na lista', TESTE, '    if not found or exists (select 1 from public.apple_subscriptions s where s.user_id = p_user and s.environment', '    if exists (select 1 from public.apple_subscriptions s where s.user_id = p_user and s.environment', 'teste'],
  ['a validade da lista não conta na concessão', TESTE, 'where user_id = p_user and expires_at > now() for update;', 'where user_id = p_user for update;', 'validade'],
  ['a validade da lista não conta na tela', TESTE, "motivo := case when conta.expires_at <= now() then 'expired'", "motivo := case when false then 'expired'", 'teste'],
  ['o teto não é conferido', TESTE, "> v_teste.credit_cap then", '> 1000000 then', 'teto'],
  ['o teto recusa o último plano que cabe', TESTE, "> v_teste.credit_cap then", '>= v_teste.credit_cap then', 'teto'],
  ['o teto soma a cota inteira da renovação', TESTE, 'sum(greatest(balance_after - balance_before, 0))', 'sum(credits)', 'teto'],
  ['o teto soma a compra de verdade', TESTE, "where user_id = p_user and environment = 'Sandbox' and created_at >= p_since", 'where user_id = p_user and created_at >= p_since', 'tetoSeparado'],
  ['passar do teto deixa o plano', TESTE, "          raise exception 'sandbox credit cap' using errcode = 'KNCAP';", "          return jsonb_build_object('state', 'recorded', 'reason', 'sandbox_cap');", 'teto'],
  ['a tela mostra a compra que não cabe', TESTADOR, 'teste.allowed && (assinaPelaApple || teste.left >= maiorCota)', 'teste.allowed', 'teto'],
  ['quem assina no teste perde a tela do plano', TESTADOR, '(assinaPelaApple || teste.left >= maiorCota)', '(teste.left >= maiorCota)', 'teto'],
  ['abrir a janela não recomeça o teto', TESTE, 'set counted_from = now(), expires_at', 'set expires_at', 'teto'],
  ['a janela entra de qualquer rede', TESTE, "    when p_apple_network is not true then 'other_network'\n", '', 'janela'],
  ['a janela aceita conta antiga', TESTE, 'nasceu is null or nasceu < janela.opened_at', 'nasceu is null', 'janela'],
  ['a janela não conta as vagas', TESTE, '>= janela.seats then', '>= 1000 then', 'janela'],
  ['a janela não fecha', TESTE, "    select * into janela from public.apple_review_window where opened_at <= now() and closes_at > now() for update;", '    select * into janela from public.apple_review_window for update;', 'janela'],
  ['quem ocupou a vaga fica para sempre', TESTE, 'values (p_user, janela.closes_at, true)', "values (p_user, janela.closes_at + interval '900 days', true)", 'janela'],
  ['a vaga antiga conta na janela nova', TESTE, 'where by_window and created_at >= janela.opened_at', 'where by_window', 'janela'],
  ['olhar a tela ocupa a vaga', TELA, 'redeDaApple: daRedeDaApple(headers), ocupa: false', 'redeDaApple: daRedeDaApple(headers), ocupa: true', 'janela'],
  ['o aviso da Apple ocupa a vaga', AVISOS, "appleDeps(admin, '/api/apple/notifications')", "appleDeps(admin, '/api/apple/notifications', { redeDaApple: true })", 'janela'],
  ['a porta do app não diz a rede', PORTA, 'redeDaApple: daRedeDaApple(req.headers)', 'redeDaApple: false', 'janela'],
  ['a porta do app diz sempre que é a Apple', PORTA, 'redeDaApple: daRedeDaApple(req.headers)', 'redeDaApple: true', 'janela'],
  ['a recusa da janela não fica anotada', TESTADOR, "  await gravaEventoApple(banco, path, 'apple_review_refused'", "  if (banco) return\n  await gravaEventoApple(banco, path, 'apple_review_refused'", 'janela'],
  ['o navegador de todo mundo bate na janela', TESTADOR, "teste.reason !== 'older_account' && !deNavegador(headers)", "teste.reason !== 'older_account'", 'janela'],
  ['todo mundo do TestFlight bate na janela', TESTADOR, "teste.reason !== 'older_account' && ", '', 'janela'],
  ['a rede da Apple aceita 170.x', TESTADOR, '/^17(?:\\.\\d{1,3}){3}$/', '/^17/', 'rede'],
  ['a faixa de IPv6 olha só o começo', TESTADOR, 'a === x && b === y', 'a === x', 'rede'],
  ['a lista fora do ar recusa a compra de teste para sempre', SRV, "if (!teste) throw new Error('apple_sandbox_unavailable')", 'if (!teste) return false', 'listaForaDoAr'],
  ['o anual volta a ter o preço do site por mês', CAT, 'APPLE_MONTHLY_PRICES_USD_MINOR[tier]', "({ starter: 900, basic: 1900, pro: 3900 })[tier]", 'catalogo'],
  ['o app volta a mandar dois códigos', APPLY, "return UUID.test(lido) ? lido : null", "return UUID.test(lido) ? lido.slice(0, 14) + '4' + lido.slice(15) : null", 'atrasada'],
]
// duas cenas curtas, só para as contraprovas que as inteiras não alcançam
const extras = {
  // a validade que acaba entre a porta e a concessão: quem decide é o banco
  async validade(m) { await m.em(VIRADA + 20 * DIA); const id = await m.pessoa({ credit_rule: 'segundo' }); await m.um("insert into public.apple_sandbox_accounts (user_id, expires_at) values ($1, public.relogio() - interval '1 second') returning user_id", [id]); igual(await m.um("select public.grant_apple_purchase_2612($1, 'Sandbox', 'v1', 'v1', 'p', 'pro', false, 'PURCHASE', 320, public.relogio() - interval '1 minute', public.relogio() + interval '1 day', public.relogio(), 'segundo', 'segundo') r", [id]), { r: { state: 'recorded', reason: 'sandbox' } }) },
  // o aviso repetido de uma compra de verdade que já acabou não encerra o teste de agora
  async repetidaDeVerdade(m) { await m.em(VIRADA + 20 * DIA); const id = await m.pessoa({ credit_rule: 'segundo' }), real = m.tx(id, 'starter'); ok(await m.app(real, id), 'de verdade'); await m.em(m.hora.agora + 31 * DIA); ok(await m.aviso('EXPIRED', real, { sub: 'VOLUNTARY' }), 'acabou'); await m.um("insert into public.apple_sandbox_accounts (user_id, expires_at) values ($1, public.relogio() + interval '90 days') returning 1 n", [id]); assert.equal((await m.app(m.tx(id, 'studio', { environment: 'Sandbox' }), id)).body.state, 'granted'); for (const r of [await m.app(real, id), await m.aviso('SUBSCRIBED', real)]) ok(r, 'repetida'); igual((await m.conta(id)).slice(2), ['pro', true], 'o teste segue') },
  // quem já comprou de verdade tem o teto do teste inteiro
  async tetoSeparado(m) { await m.em(VIRADA + 20 * DIA); const id = await m.pessoa({ credit_rule: 'segundo', video_credits: 0 }), real = m.tx(id, 'studio'); ok(await m.app(real, id), 'de verdade'); await m.um("insert into public.apple_sandbox_accounts (user_id, counted_from, expires_at) values ($1, public.relogio() - interval '1 day', public.relogio() + interval '90 days') returning user_id", [id]); await m.em(m.hora.agora + 31 * DIA); ok(await m.aviso('EXPIRED', real, { sub: 'VOLUNTARY' }), 'acabou'); assert.equal((await m.app(m.tx(id, 'studio', { environment: 'Sandbox' }), id)).body.state, 'granted') },
}

/** O banco de antes da migração, a conferência e o desfazer: só leitura antes e depois, e a volta é exata. */
async function arquivos() {
  const pg = await banco({ semTeste: true, cru: true }), le = async () => Object.fromEntries((await pg.query(ler(CONFERIR))).rows.map((r) => [r.item.slice(0, 2), r.estado])), funcoes = async () => j((await pg.query("select proname, md5(prosrc) m, proacl::text a from pg_proc where pronamespace = 'public'::regnamespace and proname <> 'relogio' order by 1, 2")).rows)
  const antes = await le(), f0 = await funcoes(); igual(['01', '02', '03', '04', '05', '06'].map((k) => antes[k]), ['falta', 'falta', 'falta', 'falta', 'certo', 'certo'], j(antes)); for (const vez of [1, 2]) await pg.exec(numaTransacao(ler(TESTE))).catch((e) => { throw new Error('vez ' + vez + ': ' + e.message) }); const f1 = await funcoes()
  const depois = await le(); igual(['01', '02', '03', '04', '05', '06'].map((k) => depois[k]), Array(6).fill('certo'), j(depois)); igual(['07', '08', '09', '10', '11'].map((k) => depois[k]), ['0', 'fechada', '0', '0', '0'], j(depois))
  await pg.exec(numaTransacao(ler(DESFAZER))); assert.equal(await funcoes(), f0, 'desfazer volta à função de antes'); igual(await le(), antes); assert.notEqual(f1, f0); await pg.close()
  // sem a migração da Apple, ou com um gatilho dela desligado, ou com outra versão da função: não entra nada
  for (const [estraga, recusa] of [['alter table public.profiles disable trigger zz_apple_site_renewal', /not in place/], ['alter table public.profiles drop column apple_site_quota cascade', /not in place/], ["create or replace function public.grant_apple_purchase_2612(p_user uuid, p_environment text, p_transaction_id text, p_original_id text, p_product_id text, p_plan text, p_yearly boolean, p_reason text, p_credits integer, p_started timestamptz, p_expires timestamptz, p_signed timestamptz, p_unit text, p_sold_by text default null) returns jsonb language sql as $$ select '{}'::jsonb $$", /changed since/]]) {
    const b = await banco({ semTeste: true, cru: true }); await b.exec(estraga); await assert.rejects(b.exec(numaTransacao(ler(TESTE))), recusa); await b.exec('rollback'); assert.equal((await b.query("select to_regclass('public.apple_sandbox_accounts') t")).rows[0].t, null); await b.close()
  }
}

/** Duas conexões de um PostgreSQL de verdade: a última vaga e o teto, disputados ao mesmo tempo. */
async function duas() {
  const casas = existsSync('/usr/lib/postgresql') ? readdirSync('/usr/lib/postgresql').map((v) => `/usr/lib/postgresql/${v}/bin`).filter((b) => existsSync(`${b}/initdb`) && existsSync(`${b}/psql`)) : [], bin = process.env.KINEO_PG_BIN ?? casas.at(-1)
  if (!bin) { assert.ok(!process.env.GITHUB_ACTIONS, 'sem initdb e psql em /usr/lib/postgresql: a prova de duas conexões não rodou'); console.log('  AVISO: sem PostgreSQL nesta máquina; a prova de duas conexões não rodou aqui.'); return false }
  const pasta = mkdtempSync(join(tmpdir(), 'apple-2712-')), dados = join(pasta, 'pg'), base = ['-h', pasta, '-p', '55434', '-U', 'postgres', '-v', 'ON_ERROR_STOP=1', '-qAt', 'postgres']
  const psql = (sql) => new Promise((sim, nao) => { const p = spawn(`${bin}/psql`, base); let saiu = '', ruim = ''; p.stdout.on('data', (d) => { saiu += d }); p.stderr.on('data', (d) => { ruim += d }); p.on('error', nao); p.on('close', (c) => (c === 0 ? sim(saiu.trim()) : nao(new Error(ruim)))); p.stdin.end(sql) })
  execFileSync(`${bin}/initdb`, ['-D', dados, '-U', 'postgres', '-A', 'trust', '--no-sync'], { stdio: 'ignore' }); execFileSync(`${bin}/pg_ctl`, ['-D', dados, '-w', '-o', `-p 55434 -k ${pasta} -c listen_addresses=''`, '-l', join(pasta, 'pg.log'), 'start'], { stdio: 'ignore' })
  try {
    for (const p of bancoDoCredito()) await psql(p); await psql('alter table auth.users add column if not exists created_at timestamptz default now()'); for (const a of [CREDITO, TESTE]) await psql(numaTransacao(ler(a)))
    const u = (n) => `00000000-0000-4000-8000-0000000007${String(n).padStart(2, '0')}`, cria = (n) => psql(`insert into auth.users (id, email) values ('${u(n)}', 'd${n}@exemplo.test'); update public.profiles set video_credits = 0, credit_rule = 'segundo' where id = '${u(n)}'`), espera = (ms) => new Promise((s) => setTimeout(s, ms)), primeira = (t) => JSON.parse(t.split('\n').find((l) => l.startsWith('{')))
    const vaga = (n, extra = '') => `begin; select public.apple_sandbox_account_2712('${u(n)}', true, true); ${extra} commit;`
    // uma vaga só e três pedidos juntos, dois da mesma pessoa: ela entra nas duas vezes, a outra não
    await psql('select public.apple_review_open_2712(5, 1)'); for (const n of [1, 2]) await cria(n); const a = psql(vaga(1, 'select pg_sleep(2);')); await espera(600); const [r1, r2, r3] = (await Promise.all([a, psql(vaga(1)), psql(vaga(2))])).map(primeira); igual([r1.reason, r2.reason, r3.reason, await psql('select count(*) from public.apple_sandbox_accounts')], ['seat', 'listed', 'no_seats', '1'])
    // o teto: duas compras de teste juntas, cada uma cabe sozinha e as duas não
    const compra = (n, t, extra = '') => `begin; select public.grant_apple_purchase_2612('${u(n)}', 'Sandbox', '${t}', '${t}', 'p', 'pro', false, 'PURCHASE', 320, now() - interval '1 minute', now() + interval '1 day', now(), 'segundo', 'segundo'); ${extra} commit;`
    const b = psql(compra(1, 'T1', 'select pg_sleep(2);')); await espera(600); const [c1, c2] = (await Promise.all([b, psql(compra(1, 'T2'))])).map(primeira); igual([c1.state, c2.reason, await psql(`select video_credits from public.profiles where id = '${u(1)}'`)], ['granted', 'sandbox_cap', '320'])
    // a compra atrasada segura o commit, o período vira, e a renovação que a tinha lido como "nunca recebeu" espera: uma cota só.
    await cria(5); const venda = (t, motivo, de, ate, vendida, extra = '') => `begin; select public.grant_apple_purchase_2612('${u(5)}', 'Production', '${t}', 'O5', 'p', 'starter', false, '${motivo}', 60, ${de}, ${ate}, now(), 'segundo', ${vendida}); ${extra} commit;`, saldo5 = () => psql(`select video_credits from public.profiles where id = '${u(5)}'`)
    const v = psql(venda('V1', 'PURCHASE', "now() - interval '30 days'", "now() + interval '1 second'", "'segundo'", 'select pg_sleep(4);')); await espera(2000); const [v1, v2] = (await Promise.all([v, psql(venda('V2', 'RENEWAL', "now() - interval '1 second'", "now() + interval '30 days'", "'segundo'"))])).map(primeira); igual([v1.state, v2.state, await saldo5()], ['granted', 'changed', '60']); const v3 = primeira(await psql(venda('V2', 'RENEWAL', "now() - interval '1 second'", "now() + interval '30 days'", 'null'))); igual([v3.state, v3.mode, await saldo5()], ['granted', 'set', '60'])
    // a vaga e a compra de verdade da mesma conta. A compra segura o commit: o pedido de vaga espera, já a encontra paga e não gasta vaga. E o contrário, com outra conexão segurando a janela: o pedido
    // chegou primeiro e espera por ela, e a compra espera por ele, em vez de entrar no meio
    const RELOGIO = "select 'hora ' || extract(epoch from clock_timestamp());", hora = (x) => Number(x.split('\n').find((l) => l.startsWith('hora ')).slice(5)), vagas = () => psql('select count(*) from public.apple_sandbox_accounts'), abre = (n) => psql(`delete from public.apple_sandbox_accounts; select public.apple_review_open_2712(5, ${n})`)
    const real = (n, extra = '') => `begin; select public.grant_apple_purchase_2612('${u(n)}', 'Production', 'R${n}', 'R${n}', 'p', 'starter', false, 'PURCHASE', 60, now() - interval '1 minute', now() + interval '30 days', now(), 'segundo', 'segundo'); ${RELOGIO} ${extra} commit;`
    const pagando = async (n) => { await cria(n); const p = psql(real(n, 'select pg_sleep(2);')); await espera(600); const q = await psql(vaga(n)); assert.equal(primeira(await p).state, 'granted'); return [primeira(q).reason, await vagas()] }
    await abre(1); igual(await pagando(6), ['paying', '0'], 'a compra primeiro'); await cria(7); const presa = psql('begin; select 1 from public.apple_review_window for update; select pg_sleep(3); commit;'); await espera(600); const q7 = psql(vaga(7, RELOGIO)); await espera(600); const [p7, v7] = await Promise.all([psql(real(7)), q7, presa]); igual([primeira(v7).reason, primeira(p7).state, hora(p7) > hora(v7), await vagas()], ['seat', 'granted', true, '1'], 'a vaga primeiro')
    const t = ler(TESTE), solta = t.slice(t.indexOf('create or replace function public.apple_sandbox_account_2712('), t.indexOf('-- 5) A compra pela Apple')), TRAVA = '    perform public.apple_lock_user(p_user);\n', le = /  paga := (exists \(.+\));\n/.exec(solta); assert.equal(solta.split(TRAVA).length, 2); assert.equal(solta.split('  paga boolean;\n').length, 2)
    // contraprovas: sem a trava da pessoa, ou lendo antes dela, a conta que paga gasta uma vaga
    for (const [n, torta] of [[8, solta.replace(TRAVA, '')], [9, solta.replace(le[0], '').replace('  paga boolean;\n', `  paga boolean := ${le[1]};\n`)]]) { await psql(torta); await abre(1); igual(await pagando(n), ['seat', '1'], 'a contraprova da trava da pessoa ' + n) }
    // contraprova: sem travar a janela, a última vaga sai duas vezes
    await abre(1); for (const n of [3, 4]) await cria(n); assert.equal(solta.split(' for update;').length, 2); await psql(solta.replace(' for update;', ';'))
    const d = psql(vaga(3, 'select pg_sleep(2);')); await espera(600); igual((await Promise.all([d, psql(vaga(4))])).map((x) => primeira(x).allowed), [true, true], 'a contraprova da trava'); return true
  } finally { execFileSync(`${bin}/pg_ctl`, ['-D', dados, '-m', 'immediate', 'stop'], { stdio: 'ignore' }); rmSync(pasta, { recursive: true, force: true }) }
}

const [pedido = 'tudo', qual] = process.argv.slice(2); assert.match(pedido, /^(tudo|cenas|cena|duas|arquivos|[1-9]\/[1-9])$/); const fatia = /^(\d)\/(\d)$/.exec(pedido)?.slice(1).map(Number)
let passou = 0; const erros = []
async function caso(nome, f) { const t = Date.now(); try { await f(); passou++; console.log(`  ok  ${nome} (${((Date.now() - t) / 1000).toFixed(1)} s)`) } catch (e) { erros.push(nome); console.log(`  FALHOU  ${nome}: ${String(e.stack ?? e).split('\n').slice(0, 12).join(' | ')}`) } }
const pg = await banco()
if (['tudo', 'cenas', 'cena'].includes(pedido)) for (const [nome, f] of Object.entries({ ...cenas, ...extras })) if (!qual || qual === nome) await caso(nome, () => f(mundo(pg), pg))
if (['tudo', 'cenas', 'arquivos'].includes(pedido)) await caso('a migração, a conferência e o desfazer', arquivos)
if (['tudo', 'duas'].includes(pedido)) await caso('duas conexões', duas)
// nas cenas de cima, promessa solta derruba o teste; daqui em diante o código está estragado de propósito
if (pedido === 'tudo' || fatia) process.on('unhandledRejection', () => {})
if (pedido === 'tudo' || fatia) for (const [i, [nome, arquivo, de, para, cena]] of CONTRAPROVAS.entries()) if (!fatia || i % fatia[1] === fatia[0] - 1) await caso(`contraprova: ${nome}`, async () => {
  const noBanco = /\.sql$/.test(arquivo), b = noBanco ? await banco({ troca: [arquivo, de, para] }) : pg, m = mundo(b, noBanco ? {} : { troca: [arquivo, de, para] }); let acusou = null
  try { await ({ ...cenas, ...extras })[cena](m, b) } catch (e) { acusou = e; if (/sem âncora única/.test(e.message)) throw e } finally { if (noBanco) await b.close(); else await pg.query('delete from public.apple_review_window') }
  assert.ok(acusou, `a cena "${cena}" não percebeu`); if (process.env.VER_CONTRAPROVAS) console.log('      ' + String(acusou.message).split('\n').slice(0, 3).join(' | ').slice(0, 260))
})
console.log(`\n${passou} ok, ${erros.length} falhas`); if (erros.length) { for (const e of erros) console.log('FALHOU: ' + e); process.exit(1) } process.exit(0)
