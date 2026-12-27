// SUBIDA-MES-NOVO-2612 — quem sobe de plano paga na hora e começa um mês novo no dia. A rota da troca, o aviso da Stripe e a conta dos créditos de verdade, com a Stripe e o banco de mentira. Sem rede.
//   1. paga hoje o plano novo cheio menos os dias do antigo que não usou, e a próxima cobrança é daqui a um mês, no preço cheio. O que a tela mostra é o que é cobrado;
//   2. o que é do plano no saldo vai à cota inteira do novo. Recarga, presente e o que mais houver ficam por cima: nunca somem, nunca são trocados, e nada entra duas vezes;
//   3. com a renovação do mês ainda entrando, a subida espera: a cota do mês e a da subida nunca se somam, em nenhuma ordem;
//   4. cartão recusado, banco caindo no meio, aviso atrasado ou repetido: nada muda pela metade, e os créditos pagos entram uma vez;
//   5. quem desce continua como estava, e voltar a um plano que já teve no mês não cobra nem dá crédito.
// Rodar uma parte só: node scripts/test-subida-mes-novo-2612.mjs <cena> [0 = sem contraprovas, ou 1/3 = o primeiro terço delas]
import assert from 'node:assert/strict'
import { COMECO, FIM, MES, MIN, ROTA, U, copia, mundo, porta, respira } from './test-support/mundo-da-troca-2612.mjs'

const CONTA = 'lib/billing/cotaDoPeriodo2612.ts', SUBIDA = 'lib/billing/trocaBusiness.ts', WEBHOOK = 'app/api/stripe/webhook/route.ts', DIA = 86_400
const fora = { message: 'timeout' }, sorteador = (s) => (n) => ((s = (s * 48271) % 2147483647) % n)
/** Põe o relógio com tantos dias pela frente no mês pago. */
const faltam = (m, dias) => { m.hora.agora = (m.sub.current_period_end - dias * DIA) * 1000 }
/** Pergunta, confere que a pergunta não mudou nada, confirma, e confere que cobrou e entregou o que ela disse. */
const sobe = async (m, tier) => {
  const antes = copia([m.perfil, m.sub, m.pedidos.length, m.avisos.length, m.linhas.stripe_events.length]), p = await m.previa(tier); assert.equal(p.status, 200, JSON.stringify(p.body)); assert.deepEqual(copia([m.perfil, m.sub, m.pedidos.length, m.avisos.length, m.linhas.stripe_events.length]), antes, 'a prévia só lê')
  const saldo = m.perfil.video_credits, r = await m.clica(tier, { from: p.body.from, credits: p.body.credits_today, charge: p.body.charge }); assert.equal(r.status, 200, JSON.stringify(r.body)); assert.deepEqual(m.fim(), [tier, saldo + p.body.credits_today, tier]); assert.equal(r.body.credits, m.perfil.video_credits)
  assert.equal(m.avisos.at(-1).total, p.body.charge.minor, 'cobrou o que mostrou'); assert.equal(new Date(m.sub.current_period_end * 1000).toISOString(), p.body.renews_at, 'e a data que mostrou'); assert.equal(m.sub.items.data[0].price.unit_amount, p.body.monthly_minor, 'e a mensalidade que mostrou'); return p.body
}

const cenas = {
  // os números combinados: Starter subindo com 15 dias e com 1 dia pela frente
  exemplos: async (troca) => {
    const m = mundo({ troca }), C = m.C, paga = {}
    for (const [de, para] of [['starter', 'basic'], ['starter', 'pro'], ['starter', 'business'], ['basic', 'pro'], ['basic', 'business'], ['pro', 'business']]) for (const dias of [15, 1]) {
      m.zera(de, C[de]); m.gasta(C[de]); faltam(m, dias); const b = await sobe(m, para); paga[`${de} ${para} ${dias}`] = b.charge.minor; assert.equal(b.charge.minor, Math.round(m.PRECO[para] - m.PRECO[de] * dias / 30), 'o novo cheio menos o que sobrou do antigo'); assert.equal(m.perfil.video_credits, C[para], 'a cota inteira')
      assert.deepEqual([m.sub.current_period_start, m.sub.current_period_end], [m.hora.agora / 1000, m.hora.agora / 1000 + MES], 'o mês novo começa hoje'); const p = m.pedidos[0]; assert.deepEqual([m.pedidos.length, p.billing_cycle_anchor, p.proration_behavior, p.payment_behavior, p.proration_date], [1, 'now', 'always_invoice', 'error_if_incomplete', b.charge.at])
      // um mês depois: a mensalidade cheia, e a cota do plano novo
      m.vira(); m.cobra(); assert.deepEqual([m.perfil.plan, m.perfil.video_credits], [para, C[para]]); assert.equal(m.sub.items.data[0].price.unit_amount, m.PRECO[para])
    }
    assert.deepEqual([paga['starter basic 15'], paga['starter pro 15'], paga['starter business 15'], paga['starter basic 1'], paga['starter pro 1'], paga['starter business 1']], [1450, 3450, 7950, 1870, 3870, 8370])
    // o registro na assinatura, que a renovação e o aviso leem, e o que já estava nela fica
    m.zera('starter', 40, { outra: 'fica', affiliate_system: 'kineo' }); await sobe(m, 'pro'); const d = m.sub.metadata; assert.deepEqual([d.tier, d.plan_credits, d.plan_changed_from, d.outra, d.affiliate_system, d.supabase_user_id], ['pro', String(C.pro), 'starter', 'fica', 'kineo', U]); assert.equal(m.L('lib/billing/cotaDaRenovacao2612.ts').cotaDaRenovacao('pro', m.sub).creditos, C.pro)
    // o desconto da pessoa continua nos outros planos, e sai no Business
    for (const [para, sem] of [['basic', undefined], ['business', '']]) { m.zera('starter', 40); await sobe(m, para); assert.deepEqual([m.pedidos[0].discounts, m.pedidos[0].items[0].discounts, m.previas[0].discounts], [sem, sem, sem], para) }
    // em reais, a conta é a da tabela em reais, no servidor
    { m.zera('starter', 40); const S = m.L('lib/settlementCurrency.ts'), brl = (t, usd) => S.planSettlementAmountMinor(t, 'monthly', 'brl', usd), preco = m.sub.items.data[0].price; Object.assign(preco, { currency: 'brl', unit_amount: brl('starter', 900) }); faltam(m, 15); const b = await sobe(m, 'basic'); assert.deepEqual([b.currency, b.monthly_minor, b.charge.minor], ['brl', brl('basic', 1900), brl('basic', 1900) - Math.round(brl('starter', 900) / 2)]) }
  },
  // só o que é do plano vai à cota. O gasto do mês sai primeiro da cota do plano; o resto do saldo fica por cima, inteiro
  creditos: async (troca) => {
    const m = mundo({ troca }), C = m.C, caso = async (nome, plano, para, faz, ficam, regra = {}) => { m.zera(plano, C[plano], {}, regra); await faz(); const saldo = m.perfil.video_credits, b = await sobe(m, para); assert.equal(m.perfil.video_credits, ficam, nome); assert.equal(b.credits_now, saldo, nome); assert.ok(b.credits_today >= 0) }
    const ganha = (n) => { m.perfil.video_credits += n }
    await caso('não gastou nada', 'starter', 'basic', () => {}, 150); await caso('gastou tudo', 'starter', 'basic', () => m.gasta(40), 150); await caso('gastou parte', 'starter', 'basic', () => m.gasta(18), 150)
    await caso('recarga de 100, sem gastar', 'starter', 'basic', () => ganha(100), 250); await caso('recarga, e gastou o plano inteiro', 'starter', 'basic', () => { ganha(100); m.gasta(40) }, 250); await caso('recarga, e gastou além do plano', 'starter', 'basic', () => { ganha(100); m.gasta(35); m.gasta(35) }, 220)
    await caso('gastou o plano e depois recarregou', 'starter', 'basic', () => { m.gasta(35); ganha(60) }, 210); await caso('presente de 9, tudo gasto', 'starter', 'business', () => { ganha(9); m.gasta(49) }, 500); await caso('recarga grande', 'pro', 'business', () => { ganha(2000); m.gasta(500) }, 500 + 1820)
    // quem assinou noutra época tem a cota daquela época, maior ou menor que a de hoje: é dela que sai o que ainda sobra, e a recarga fica inteira
    for (const [plano, preco, cota, para] of [['pro', 2900, 180, 'business'], ['pro', 3990, 300, 'business'], ['pro', 5900, 470, 'business'], ['starter', 990, 60, 'basic'], ['basic', 1990, 150, 'pro']]) for (const [gasto, recarga] of [[0, 0], [0, 100], [40, 0], [cota, 100], [cota + 30, 100]]) { m.zera(plano, cota); m.sub.items.data[0].price.unit_amount = preco; ganha(recarga); if (gasto) m.gasta(gasto); await sobe(m, para); assert.equal(m.perfil.video_credits, C[para] + recarga - Math.max(0, gasto - cota), [plano, preco, para, gasto, recarga].join(' ')) }
    // o filme que falhou voltou: não foi gasto
    await caso('estorno', 'starter', 'basic', () => { ganha(100); m.devolve(m.gasta(35)) }, 250)
    // o episódio de uma temporada saiu da reserva dela, não do saldo
    await caso('episódio de temporada', 'starter', 'basic', () => { ganha(30); m.linhas.credit_debits.push({ render_id: 'cinematic-t', user_id: U, kind: 'video', amount: 60, created_at: new Date(m.hora.agora).toISOString(), refunded_at: null, credit_rule: null }); m.linhas.season_charges.push({ render_id: 'cinematic-t', user_id: U, created_at: new Date(m.hora.agora).toISOString() }) }, 180)
    // o que foi gasto no mês passado, o de outra pessoa e o crédito de avatar não contam
    await caso('do mês passado', 'starter', 'basic', () => { ganha(30); m.gasta(0, { amount: 35, created_at: new Date((COMECO - 60) * 1000).toISOString() }) }, 180); await caso('de outra pessoa', 'starter', 'basic', () => { ganha(30); m.gasta(0, { amount: 35, user_id: 'u2' }) }, 180); await caso('avatar', 'starter', 'basic', () => { ganha(30); m.gasta(0, { amount: 35, kind: 'avatar' }) }, 180)
    // o saldo menor que a cota sem cobrança que explique: nada é tirado, e a cota fica inteira
    await caso('saldo que sumiu', 'starter', 'basic', () => { m.perfil.video_credits = 3 }, 150); await caso('saldo vazio no banco', 'starter', 'basic', () => { m.perfil.video_credits = 0 }, 150)
    // por segundo: conta e assinatura na regra nova; e a assinatura vendida por filme numa conta que passou para segundo, em que a cota do Creator vale 258 e um filme cobrado por filme vale mais
    const S = { credit_rule: 'segundo' }; m.zera('starter', 60, S, S); m.perfil.video_credits += 20; m.gasta(30); await sobe(m, 'basic'); assert.equal(m.perfil.video_credits, 170, 'por segundo'); m.zera('starter', 69, {}, S); m.perfil.video_credits += 31; m.gasta(0, { amount: 35, credit_rule: null }); m.perfil.video_credits -= 60; const b = await sobe(m, 'basic'); assert.ok(m.perfil.video_credits >= 258 + 31 && m.perfil.video_credits <= 258 + 31 + 2, 'no máximo 2 a mais, pelo arredondamento a favor da pessoa: ' + m.perfil.video_credits); assert.equal(m.perfil.credit_rule, 'segundo'); assert.equal(m.sub.metadata.credit_rule, undefined); assert.ok(b.credits_today > 0)
    // não deu para ler o que foi gasto: não pergunta e não cobra
    for (const tabela of ['credit_debits', 'season_charges']) { m.zera('starter', 40); m.semLer = tabela; for (const mais of [{ preview: true }, { charge: null }]) assert.deepEqual(await m.clica('basic', mais), { status: 503, body: { error: 'try_again' } }, tabela); m.semLer = null; assert.deepEqual([m.pedidos.length, m.fim()], [0, ['starter', 40, 'starter']]) }
    // sorteio: recargas, presentes, filmes, estornos, subidas e meses virando. Uma conta à parte segue cada crédito: o que saiu do plano e o que saiu do que é da pessoa, com o plano gasto primeiro, e o
    // estorno volta para onde estava. Depois de cada subida o saldo tem a cota nova inteira e tudo o que ainda era da pessoa, e nunca mais do que a cota nova e o que ela pôs
    const sorte = sorteador(31), PLANOS = ['starter', 'basic', 'pro', 'business']; let subidas = 0
    for (let k = 0; k < 120; k++) {
      const inicio = PLANOS[sorte(3)]; m.zera(inicio, C[inicio]); let doPlano = C[inicio], dela = 0, pos = 0, filmes = []; const hist = [inicio], diz = () => JSON.stringify([k, { doPlano, dela, pos }, m.perfil.video_credits, hist])
      for (let j = 0; j < 16; j++) {
        const op = sorte(12); m.hora.agora += 7 * MIN
        if (op < 2) { const n = 1 + sorte(300); dela += n; pos += n; ganha(n); hist.push('+' + n) }
        else if (op < 6) { const n = Math.min(1 + sorte(90), doPlano + dela); if (n) { const doP = Math.min(doPlano, n); doPlano -= doP; dela -= n - doP; filmes.push({ ref: m.gasta(n), doP, daP: n - doP }); hist.push('-' + n) } }
        else if (op === 6 && filmes.length) { const f = filmes.splice(sorte(filmes.length), 1)[0]; m.devolve(f.ref); if (f.velho) { dela += f.doP + f.daP; pos += f.doP + f.daP } else { doPlano += f.doP; dela += f.daP } hist.push('volta ' + (f.doP + f.daP)) }
        else if (op < 9) { const acima = PLANOS.slice(PLANOS.indexOf(m.perfil.plan) + 1); if (acima.length) {
          const para = acima[sorte(acima.length)], antes = m.perfil.video_credits; hist.push('sobe ' + para); await sobe(m, para); const fica = m.perfil.video_credits - C[para]; assert.ok(fica >= dela, 'nada do que é dela sumiu: ' + diz()); assert.ok(fica <= Math.min(antes, pos), 'nem entrou a mais: ' + diz()); doPlano = C[para]; dela = pos = fica; for (const f of filmes) f.velho = true; subidas++ } }
        else if (op === 9) { m.vira(); m.cobra(); hist.push('mês novo'); doPlano = C[m.perfil.plan]; dela = pos = m.perfil.video_credits - doPlano; for (const f of filmes) f.velho = true }
        assert.equal(m.perfil.video_credits, doPlano + dela, diz())
      }
    }
    assert.ok(subidas > 100, String(subidas))
  },
  // a renovação do mês e a subida, pelo aviso de verdade. Enquanto a cota do mês não entrou, a subida espera e nada é cobrado; depois, em qualquer ordem de avisos, o saldo é a cota do plano novo
  renovacao: async (troca) => {
    const espera = { status: 409, body: { error: 'renewal_in_progress' } }, ciclo = (m, f, id) => m.avisa({ id: f.id, billing_reason: 'subscription_cycle', subscription: 'sub_1', amount_paid: 900, total: 900, currency: 'usd', created: f.em }, id)
    for (const para of ['basic', 'pro', 'business']) for (const tinha of [0, 7]) {
      const m = mundo({ troca, conta: { plan: 'starter', video_credits: tinha } }), C = m.C, insiste = async (nome) => { const antes = copia([m.fim(), m.sub, m.pedidos.length, m.linhas.stripe_events]); for (const mais of [{ preview: true }, { charge: null }, { charge: { minor: 1, currency: 'usd', period_end: m.sub.current_period_end, at: m.hora.agora / 1000 } }]) assert.deepEqual(await m.clica(para, mais), espera, nome); assert.deepEqual([m.fim(), m.sub, m.pedidos.length, m.linhas.stripe_events], antes, nome); assert.deepEqual(m.reservas, []) }
      m.vira(); for (const status of ['draft', 'open']) { m.sub.latest_invoice.status = status; await insiste(status) } for (const status of ['void', 'uncollectible']) { m.sub.latest_invoice.status = status; for (const mais of [{ preview: true }, { charge: null }]) assert.deepEqual(await m.clica(para, mais), { status: 409, body: { error: 'payment_needs_support' } }, 'o mês não foi pago: ' + status) } assert.equal(m.pedidos.length, 0); m.cobra(false); const fatura = { id: m.sub.latest_invoice.id, em: m.hora.agora / 1000 }; await insiste('pago, e o aviso não chegou'); { const quando = m.sub.latest_invoice.status_transitions; m.sub.latest_invoice.status_transitions = null; await insiste('pago, sem dizer quando'); m.sub.latest_invoice.status_transitions = quando }
      assert.equal((await ciclo(m, fatura, 'evt_ciclo')).status, 200); assert.deepEqual(m.fim(), ['starter', 40, 'starter']); m.hora.agora += MIN; await sobe(m, para); assert.deepEqual(m.fim(), [para, C[para], para])
      // os avisos de novo, atrasados, com o mesmo id ou com outro, antes e depois do da subida: a soma nunca acontece (era 960 num saldo de 500)
      for (const entrega of [() => ciclo(m, fatura), () => m.avisa(m.avisos[0]), () => ciclo(m, fatura, 'evt_ciclo'), () => ciclo(m, fatura), () => m.avisa(m.avisos[0])]) { assert.equal((await entrega()).status, 200); assert.deepEqual(m.fim(), [para, C[para], para], para) }
      m.gasta(30); await ciclo(m, fatura); await m.avisa(m.avisos[0]); assert.equal(m.perfil.video_credits, C[para] - 30, 'nem depois de um filme')
    }
    // subiu na véspera: o mês velho acabou ali, o novo vai até um mês depois, e a virada seguinte é a dele
    { const m = mundo({ troca, conta: { plan: 'starter', video_credits: 0 } }); m.hora.agora = (FIM - 60) * 1000; await sobe(m, 'business'); assert.equal(m.sub.current_period_end, FIM - 60 + MES); m.vira(); assert.equal((await ciclo(m, { id: (m.cobra(false), m.sub.latest_invoice.id), em: m.hora.agora / 1000 })).status, 200); assert.deepEqual(m.fim(), ['business', 500, 'business']) }
    // a cota entrou e só a marca dela se perdeu: a subida não fica presa o mês inteiro. A Stripe repete um aviso por três dias; depois disso não vem mais nada, e se vier, não soma
    { const m = mundo({ troca, conta: { plan: 'starter', video_credits: 0 } }); m.vira(); m.cobra(false); const fatura = { id: m.sub.latest_invoice.id, em: m.hora.agora / 1000 }; m.hora.agora += 3 * DIA * 1000 - 1000; assert.deepEqual(await m.previa('business'), espera); m.hora.agora += 1000; await sobe(m, 'business'); await ciclo(m, fatura); assert.deepEqual(m.fim(), ['business', 500, 'business']) }
    // quem desce, ou volta ao plano do mês, na hora da virada: como sempre foi
    { const m = mundo({ troca, conta: { plan: 'pro', video_credits: 9 } }); m.vira(); assert.equal((await m.confirma('starter')).status, 200); assert.equal((await m.confirma('pro')).status, 200); assert.deepEqual([m.fim(), m.avisos.length], [['pro', 9, 'pro'], 0]) }
  },
  // a Stripe cobrou e o banco falhou: a resposta não é de sucesso e nada entra pela metade. O mesmo botão, a página recarregada ou o aviso da fatura terminam, uma vez só, por cima do saldo de agora
  bancoCai: async (troca) => {
    const quedas = (n, como = fora) => { let k = 0; return () => (k++ < n ? como : null) }
    for (const para of ['basic', 'pro', 'business']) for (const termina of ['botão', 'recarrega', 'aviso', 'aviso e botão', 'botão e aviso']) for (const gasto of [0, 35]) {
      const m = mundo({ troca, conta: { plan: 'starter', video_credits: 140 }, aoConceder: quedas(1) }), nome = [para, termina, gasto].join(' '), da = m.C[para] - 40; assert.deepEqual(await m.confirma(para), { status: 503, body: { error: 'account_update_pending', tier: para } }, nome); assert.deepEqual([m.fim(), m.pedidos.length, m.avisos.length, m.linhas.stripe_events.length], [['starter', 140, para], 1, 1, 0], nome); if (gasto) m.gasta(gasto); m.hora.agora += 40 * MIN
      const botao = async () => { const r = await m.clica(para, { resume: true }); assert.ok(r.status === 200 || r.body.error === 'same_plan', JSON.stringify(r.body)) }, aviso = async () => assert.equal((await m.avisa(m.avisos[0])).status, 200)
      if (termina === 'recarrega') { const p = await m.previa(para); assert.deepEqual(p.body, { ok: true, preview: true, direction: 'upgrade', from: 'starter', to: para, already_paid: true, currency: 'usd', charged_now_minor: 0, monthly_minor: m.PRECO[para], credits_today: da, credits_now: 140 - gasto }); assert.equal((await m.clica(para, { from: 'starter', credits: da, charge: undefined })).status, 200) } else for (const passo of termina.split(' e ')) await (passo === 'botão' ? botao() : aviso())
      const fim = [para, 140 - gasto + da, para]; assert.deepEqual([m.fim(), m.pedidos.length, m.avisos.length], [fim, 1, 1], nome); await aviso(); await botao(); assert.deepEqual([m.fim(), m.pedidos.length], [fim, 1], nome + ': de novo'); const registro = m.linhas.events.filter((e) => e.name === 'business_upgrade_credits_granted'); assert.deepEqual(registro.map((e) => [e.user_id, e.metadata.credits_granted, e.metadata.credits_delta, e.metadata.from, e.metadata.to]), [[U, true, da, 'starter', para]], nome)
      // enquanto a cobrada não terminou, outro plano espera
      const n = mundo({ troca, conta: { plan: 'starter', video_credits: 140 }, aoConceder: quedas(1) }); await n.confirma(para); for (const outro of ['basic', 'pro', 'business'].filter((x) => x !== para)) for (const mais of [{ preview: true }, { charge: null }, { resume: true }]) assert.deepEqual(await n.clica(outro, mais), { status: 409, body: { error: 'confirm_again' } }, outro); assert.equal(n.pedidos.length, 1); await n.clica(para, { resume: true }); assert.deepEqual(n.fim(), [para, 100 + n.C[para], para])
    }
    // o banco da pessoa ainda não confirmou a cobrança: o plano e os créditos esperam, e nada é pedido de novo
    { const m = mundo({ troca, conta: { plan: 'starter', video_credits: 40 }, aoConceder: quedas(1) }); await m.confirma('pro'); m.sub.latest_invoice.status = 'open'; for (const mais of [{ resume: true }, { preview: true }, { charge: null }]) assert.deepEqual(await m.clica('pro', mais), { status: 503, body: { error: 'account_update_pending', tier: 'pro' } }); assert.deepEqual([m.fim(), m.pedidos.length], [['starter', 40, 'pro'], 1]); m.sub.latest_invoice.status = 'paid'; assert.equal((await m.clica('pro', { resume: true })).status, 200); assert.deepEqual(m.fim(), ['pro', 320, 'pro']) }
    // a última fatura já é outra quando a pessoa volta: a assinatura ainda diz o que foi pago
    { const m = mundo({ troca, conta: { plan: 'starter', video_credits: 40 }, aoConceder: quedas(1) }); await m.confirma('pro'); m.sub.latest_invoice = { id: 'in_outra', status: 'open', billing_reason: 'manual' }; assert.equal((await m.clica('pro', { resume: true })).status, 200); assert.deepEqual(m.fim(), ['pro', 320, 'pro']) }
    // o aviso chega em qualquer ponto do clique que termina
    for (let n = 1; n <= 4; n++) { let k = 0, chegou = null, dele = null; const m = mundo({ troca, conta: { plan: 'starter', video_credits: 40 }, aoConceder: quedas(1), aoLer: () => { if (dele && ++k === n) chegou = dele.avisa(dele.avisos[0]); return null } }); await m.confirma('pro'); dele = m; await m.clica('pro', { resume: true }); await (chegou ?? m.avisa(m.avisos[0])); assert.deepEqual([m.fim(), m.pedidos.length], [['pro', 320, 'pro'], 1], `aviso na ${n}ª leitura`) }
    // gravou, e só a resposta do banco se perdeu: a conta já está certa, e nada soma de novo
    { const m = mundo({ troca, conta: { plan: 'starter', video_credits: 40 }, aoConceder: quedas(1, 'perdeu') }); assert.equal((await m.confirma('pro')).status, 503); assert.deepEqual(m.fim(), ['pro', 320, 'pro']); assert.equal((await m.clica('pro', { resume: true })).body.error, 'same_plan'); await m.avisa(m.avisos[0]); assert.deepEqual([m.fim(), m.pedidos.length], [['pro', 320, 'pro'], 1]) }
    // o aviso chega enquanto a Stripe ainda responde; e um filme cobrado ou devolvido entre a leitura e a gravação
    { const m = mundo({ troca, conta: { plan: 'starter', video_credits: 40 }, naStripe: async () => { assert.equal((await m.avisa(m.avisos[0])).status, 200) } }), r = await m.confirma('business'); assert.deepEqual([r.status, r.body.credits, m.fim()], [200, 500, ['business', 500, 'business']]) }
    for (const n of [15, -20]) { const m = mundo({ troca, conta: { plan: 'starter', video_credits: 40 }, aoConceder: (vez, p) => { if (vez <= 2) p.video_credits -= n; return null } }), r = await m.confirma('basic'); assert.deepEqual([r.status, m.perfil.video_credits], [200, 150 - 2 * n], 'duas mudanças no meio') }
    { const m = mundo({ troca, conta: { plan: 'starter', video_credits: 40 }, aoConceder: (_v, p) => { p.video_credits += 1; return null } }); assert.equal((await m.confirma('basic')).status, 503, 'a conta não para de mudar'); assert.equal(m.perfil.plan, 'starter') }
    // a conta passou para outra assinatura enquanto a Stripe cobrava: nada desta entra nela, nem pelo aviso
    { const m = mundo({ troca, conta: { plan: 'starter', video_credits: 40 }, naStripe: () => { m.entraOutra() } }); assert.deepEqual(await m.confirma('pro'), { status: 409, body: { error: 'subscription_changed' } }); assert.equal((await m.avisa(m.avisos[0])).status, 200); assert.deepEqual([m.perfil.plan, m.perfil.video_credits, m.perfil.stripe_subscription_id], ['starter', 60, 'sub_2']) }
    // o banco fora no aviso: a Stripe tenta de novo, e entra uma vez
    { let cai = true; const m = mundo({ troca, conta: { plan: 'starter', video_credits: 40 }, aoConceder: () => fora, aoGravarNoAviso: (nome) => (cai && nome === 'rpc' ? fora : null) }); await m.confirma('pro'); assert.equal((await m.avisa(m.avisos[0], 'evt_s')).status, 500); assert.equal(m.perfil.video_credits, 40); cai = false; for (let k = 0; k < 2; k++) assert.equal((await m.avisa(m.avisos[0], 'evt_s')).status, 200); assert.deepEqual(m.fim(), ['pro', 320, 'pro']) }
  },
  // sorteio: duas abas com telas velhas, o banco falhando na rota e no aviso, a resposta da Stripe perdida ou chegando depois de a reserva vencer, avisos fora de ordem e repetidos, o mês virando com a
  // cobrança e o aviso dele em horas separadas, filmes e estornos no meio, descidas, e outra assinatura entrando. Um livro à parte diz quanto o saldo tem de ser a cada passo: cada subida cobrada entra
  // uma vez, com o número que a pessoa leu, cobra o que ela leu, e nada mais mexe no saldo
  sorteio: async (troca) => {
    const sorte = sorteador(29), PLANOS = ['starter', 'basic', 'pro', 'business'], foi = {}
    for (let caso = 0; caso < 150; caso++) {
      let quedas = 0, caiAviso = 0, perde = false, espera = null, outra = false, renova = null; const inicio = PLANOS[sorte(3)], hist = [inicio], subidas = [], filmes = []
      const m = mundo({ troca, conta: { plan: inicio, video_credits: sorte(400) }, aoConceder: () => (quedas > 0 ? (quedas--, fora) : null), aoGravar: () => (quedas > 0 ? (quedas--, fora) : null), aoGravarNoAviso: (nome) => (caiAviso > 0 && nome === 'rpc' ? (caiAviso--, fora) : null), naStripe: () => { if (espera) return espera.p; if (perde) { perde = false; throw new Error('resposta perdida') } } }), C = m.C
      let livro = m.perfil.video_credits; const diz = (nome) => JSON.stringify([caso, nome, { saldo: m.perfil.video_credits, livro, plano: m.perfil.plan }, hist]), dela = () => m.subs[m.perfil.stripe_subscription_id], aberta = () => subidas.find((s) => !s.entrou), confere = (nome) => assert.equal(m.perfil.video_credits, livro, diz(nome))
      const abre = async (a) => { const e = (await m.estado()).body; Object.assign(a, { ref: e.subscription_ref, tier: e.tier, leu: {}, pendente: null }); for (const p of PLANOS) if (p !== a.tier) { const { status, body: b } = await m.pede(p, { preview: true, subscription_ref: a.ref }); if (status === 200) a.leu[p] = { from: b.from, credits: b.credits_today ?? 0, charge: b.charge, effective_at: b.effective_at } } }, abas = [{}, {}]; for (const a of abas) await abre(a)
      /** O que aconteceu na Stripe e na conta depois de um clique. */
      const depois = (n, antes, leu, { repete = false, ref = null, vale = null, atrasada = false } = {}) => {
        const novos = m.pedidos.slice(n), ganhou = m.perfil.video_credits - antes; assert.ok(novos.length <= 1, diz('um pedido por clique'))
        if (novos.length) { assert.equal(repete, false, diz('repetir não chama a Stripe')); assert.equal(ref, vale, diz('só a assinatura confirmada')); if (novos[0].billing_cycle_anchor) { const fatura = m.avisos.at(-1); assert.equal(fatura.total, leu.charge.minor, diz('cobrou o que ela leu')); subidas.push({ fatura, creditos: leu.credits, entrou: false }) } }
        const s = aberta(); if (ganhou) { assert.ok(s && ganhou === s.creditos, diz('entrou ' + ganhou)); s.entrou = true; livro += ganhou } void atrasada; confere('clique'); return novos
      }
      const clica = async (a, alvo) => {
        const n = m.pedidos.length, antes = m.perfil.video_credits, repete = a.pendente === alvo, vale = (await m.estado()).body.subscription_ref, presa = aberta(); const r = await m.pede(alvo, repete ? { subscription_ref: a.ref, resume: true } : { subscription_ref: a.ref, ...a.leu[alvo] }); quedas = 0; perde = false; const erro = r.body.error ?? 'certo'; foi[erro] = (foi[erro] ?? 0) + 1; hist.push([alvo, repete ? 'de novo' : '', erro].join(' '))
        const novos = depois(n, antes, a.leu[alvo], { repete, ref: a.ref, vale }); if (presa) assert.equal(novos.length, 0, diz('com uma cobrada por entrar, nada é pedido'))
        if (r.status === 200 && !r.body.scheduled_tier) { assert.deepEqual([m.perfil.plan, dela().metadata.tier, r.body.credits], [alvo, alvo, m.perfil.video_credits], diz('certo')); assert.ok(!aberta(), diz('sucesso com crédito por entrar')) }
        if (erro === 'account_update_pending') a.pendente = r.body.tier; else if (r.status === 200 || /changed|again|same/.test(erro)) await abre(a); m.hora.agora += 2 * MIN; assert.deepEqual(m.reservas, [])
      }
      const avisaSubida = async (s) => { const antes = m.perfil.video_credits, r = await m.avisa(s.fatura, s.id), ganhou = m.perfil.video_credits - antes; hist.push('aviso ' + r.status); assert.equal(ganhou, r.status === 200 && !s.entrou && s.fatura.subscription === m.perfil.stripe_subscription_id ? s.creditos : 0, diz('aviso')); if (r.status === 200) { s.entrou = true; livro += ganhou } else assert.equal(r.status, 500) }
      for (let k = 0; k < 16; k++) {
        const op = sorte(24), a = abas[sorte(2)]
        if (op < 10) { const alvos = PLANOS.filter((p) => p !== a.tier && a.leu[p]); if (!alvos.length) { await abre(a); continue } if (sorte(4) === 0) quedas = 5; if (sorte(6) === 0) perde = true; await clica(a, a.pendente ?? alvos[sorte(alvos.length)]) }
        else if (op < 12) { if (subidas.length) { if (sorte(3) === 0) caiAviso = 3; await avisaSubida(subidas[sorte(subidas.length)]); caiAviso = 0 } }
        else if (op < 15) { const n = Math.min(1 + sorte(90), m.perfil.video_credits); if (n > 0) { filmes.push(m.gasta(n)); livro -= n; hist.push('-' + n) } }
        else if (op === 15) { if (filmes.length) { const antes = m.perfil.video_credits; m.devolve(filmes.splice(sorte(filmes.length), 1)[0]); livro += m.perfil.video_credits - antes; hist.push('volta') } }
        else if (op < 18) { if (!outra && !renova && !aberta() && dela().metadata.tier === m.perfil.plan) { m.vira(); if (m.agendado.length && dela().metadata.tier === 'business') m.desce(); m.agendado.length = 0; renova = 'cobrar'; hist.push('virou') } }
        else if (op < 21) { if (renova === 'cobrar') { m.cobra(false); renova = 'avisar'; hist.push('cobrou o mês') } else if (renova === 'avisar') { m.daCota(); livro = Math.max(livro, C[m.perfil.plan]); renova = null; hist.push('cota de ' + m.perfil.plan) } }
        else if (op === 21) { if (!outra && !renova && !aberta() && sorte(3) === 0) { outra = true; m.entraOutra('sub_2', { plan: PLANOS[sorte(3)], video_credits: m.perfil.video_credits + 40 }); livro += 40; hist.push('outra assinatura, ' + m.perfil.plan) } }
        else if (op === 22) await abre(a)
        else { // a resposta da Stripe chega depois de a reserva vencer, com a outra aba no meio
          const alvos = PLANOS.filter((p) => p !== a.tier && a.leu[p] && !a.pendente); if (!alvos.length || aberta()) continue; const alvo = alvos[sorte(alvos.length)], n = m.pedidos.length, antes = m.perfil.video_credits, vale = (await m.estado()).body.subscription_ref; espera = porta(); const lenta = m.pede(alvo, { subscription_ref: a.ref, ...a.leu[alvo] }); await respira(); await respira(); const p = espera; espera = null; hist.push(alvo + ' demorou'); depois(n, antes, a.leu[alvo], { ref: a.ref, vale })
          if (m.pedidos.length > n) { m.hora.agora += 10 * MIN; const b = abas.find((x) => x !== a); await abre(b); for (let j = 0; j <= sorte(3); j++) { const q = PLANOS.filter((x) => x !== b.tier && b.leu[x]); if (q.length) await clica(b, b.pendente ?? q[sorte(q.length)]) } }
          const fica = m.perfil.video_credits, mandou = m.pedidos.length; p.abre(); await lenta; depois(mandou, fica, null, { atrasada: true }); assert.equal(m.pedidos.length, mandou); hist.push('chegou'); for (const x of abas) await abre(x)
        }
        confere('passo')
      }
      if (renova) { m.agendado.length = 0; if (renova === 'cobrar') m.cobra(false); m.daCota(); livro = Math.max(livro, C[m.perfil.plan]); confere('a cota do fim') }
      // no fim tudo o que falta chega: o mesmo botão termina o que parou, e cada aviso vem duas vezes. Conta e Stripe no mesmo plano, e cada subida cobrada entrou uma vez
      for (let k = 0; k < 3 && dela().metadata.tier !== m.perfil.plan; k++) { const a = abas[0]; await abre(a); await clica(a, dela().metadata.tier) } for (const s of [...subidas, ...subidas]) await avisaSubida(s); assert.deepEqual([m.perfil.plan, subidas.filter((s) => !s.entrou).length], [dela().metadata.tier, 0], diz('fim')); confere('fim')
    }
    if (!troca) for (const e of ['certo', 'account_update_pending', 'confirm_again', 'stripe_update_failed', 'subscription_changed', 'renewal_in_progress']) assert.ok(foi[e] > 10, e + ' quase não aconteceu: ' + JSON.stringify(foi))
  },
  // o que impede a cobrança deixa tudo como estava, e diz por quê
  naoMuda: async (troca) => {
    const m = mundo({ troca }), igual = async (nome, prepara, erro, status, quem = [{ preview: true }, null]) => { m.zera('starter', 25); Object.assign(m, { semPrevia: false, semMes: false, agendaAlheia: false }); m.cartao.recusa = false; const boa = await m.previa('basic'); assert.equal(boa.status, 200, nome); prepara(); const antes = copia([m.fim(), m.sub]); for (const mais of quem) { const r = await m.clica('basic', mais ?? { from: 'starter', credits: boa.body.credits_today, charge: boa.body.charge }); assert.deepEqual([r.status, r.body.error], [status, erro], nome) } assert.deepEqual([m.fim(), m.sub, m.pedidos.length, m.reservas, m.linhas.stripe_events], [...antes, 0, [], []], nome) }
    await igual('cartão recusado', () => { m.cartao.recusa = true }, 'payment_failed', 402, [null]); assert.match(m.L('lib/growth/planSwitch.ts').planSwitchErrorText('payment_failed'), /declined\. Nothing changed/); m.cartao.recusa = false; m.hora.agora += 1000; assert.equal((await m.confirma('basic')).status, 200, 'com outro cartão'); assert.equal(m.pedidos.length, 1)
    await igual('sem a prévia', () => { m.semPrevia = true }, 'preview_failed', 502); await igual('prévia sem o mês novo', () => { m.semMes = true }, 'preview_failed', 502); await igual('vai cancelar no fim do mês', () => { m.sub.cancel_at_period_end = true }, 'subscription_canceling', 409); await igual('vai cancelar num dia marcado', () => { m.sub.cancel_at = FIM }, 'subscription_canceling', 409); m.sub.cancel_at = null; await igual('cobrança em pausa', () => { m.sub.pause_collection = { behavior: 'void' } }, 'payment_needs_support', 409); await igual('não cobra sozinha', () => { m.sub.collection_method = 'send_invoice' }, 'payment_needs_support', 409); m.sub.collection_method = 'charge_automatically'
    await igual('outra moeda', () => { m.sub.items.data[0].price.currency = 'eur' }, 'currency_needs_support', 409); await igual('agenda de outra origem', () => { m.agendaAlheia = true; m.sub.schedule = 'sched_x' }, 'schedule_needs_support', 409, [null]); m.sub.schedule = null; await igual('atrasada', () => { m.sub.status = 'past_due' }, 'subscription_not_active', 409)
    // no teste nada é cobrado e o mês não recomeça
    { const t = mundo({ troca, trial: true, conta: { plan: 'starter_trial', video_credits: 80 } }), p = await t.previa('pro'); assert.deepEqual([p.body.credits_today, p.body.charge, p.body.charged_now_minor], [0, undefined, undefined]); assert.equal((await t.confirma('pro')).status, 200); assert.deepEqual([t.fim(), t.pedidos[0].proration_behavior, t.pedidos[0].billing_cycle_anchor, t.avisos.length, t.sub.current_period_end], [['pro_trial', 80, 'pro'], 'none', undefined, 0, FIM]) }
  },
  // descer continua como estava, e voltar a um plano que já teve no mês desfaz a descida: sem cobrança hoje, sem crédito, no mesmo mês. Descer e subir de novo não enche o saldo
  desce: async (troca) => {
    const m = mundo({ troca }), C = m.C, semCobrar = (nome, n) => { const p = m.pedidos.at(-1); assert.deepEqual([m.pedidos.length, m.avisos.length, p.proration_behavior, p.billing_cycle_anchor, p.proration_date, m.sub.current_period_start, m.sub.current_period_end], [n, 0, 'create_prorations', undefined, undefined, COMECO, FIM], nome) }
    for (const [de, para] of [['pro', 'basic'], ['pro', 'starter'], ['basic', 'starter']]) { m.zera(de, C[de]); m.gasta(35); const p = await m.previa(para); assert.deepEqual([p.body.direction, p.body.credits_today, p.body.charge, p.body.already_paid], ['downgrade', 0, undefined, undefined]); assert.equal((await m.confirma(para)).status, 200); assert.deepEqual(m.fim(), [para, C[de] - 35, para]); semCobrar(de + ' → ' + para, 1) }
    m.zera('pro', C.pro); m.gasta(C.pro); for (let k = 1; k <= 5; k++) { assert.equal((await m.confirma('starter')).status, 200); assert.equal((await m.previa('pro')).body.credits_today, 0); assert.equal((await m.confirma(k % 2 ? 'pro' : 'basic')).status, 200); assert.equal(m.perfil.video_credits, 0, k + 'ª volta'); semCobrar('volta ' + k, 2 * k) }
    // e do Starter para o Business depois de descer: é uma subida, com o que a descida guardou descontado, e a cota inteira
    await m.confirma('starter'); m.acerto = -2000; const b = await sobe(m, 'business'); assert.deepEqual([b.credits_today, m.perfil.video_credits], [500, 500]); assert.equal((await m.confirma('starter')).body.scheduled_tier, 'starter'); assert.deepEqual(m.fim(), ['business', 500, 'business'])
    // subiu, desceu e quer subir de novo no mês novo: já teve
    m.zera('starter', 40); await sobe(m, 'pro'); m.gasta(200); await m.confirma('starter'); const n = m.avisos.length; for (const x of ['basic', 'pro']) { assert.equal((await m.previa(x)).body.credits_today, 0, x) } await m.confirma('pro'); assert.deepEqual([m.fim(), m.avisos.length], [['pro', 120, 'pro'], n])
  },
  // a subida para o Business feita na versão de antes: a marca dela é a linha em `events`, escrita antes do saldo. O aviso que volta, ou o botão, não concede de novo, com ou sem filme no meio
  versaoDeAntes: async (troca) => {
    const at = '2026-12-26T20:30:00.000Z', antes = (marca, conta = {}, opcoes = {}) => {
      const m = mundo({ troca, conta: { plan: 'business', video_credits: 500, ...conta }, ...opcoes }), metadata = { supabase_user_id: U, tier: 'business', plan_credits: '500', plan_changed_from: 'pro', plan_changed_at: at, business_upgrade_from: 'pro', business_upgrade_at: at, business_upgrade_credits: '180' }
      Object.assign(m.sub, { metadata: copia(metadata), latest_invoice: { id: 'in_velha', status: 'paid', billing_reason: 'subscription_update' } }); if (marca) m.linhas.events.push({ id: m.L(SUBIDA).businessLedgerId(`troca_business_granted:sub_1:${at}`), name: 'business_upgrade_credits_granted', user_id: U, metadata: { credits_before: 320, credits_after: 500, credits_granted: true, ...marca } })
      return { m, volta: async () => (await m.avisa({ id: 'in_velha', status: 'paid', billing_reason: 'subscription_update', subscription: 'sub_1', currency: 'usd', amount_paid: 2250, total: 2250, created: Date.parse(at) / 1000 + 5, subscription_details: { metadata } })).status, linhas: () => m.linhas.events.filter((e) => e.name === 'business_upgrade_credits_granted').length, linha: () => m.linhas.events.find((e) => e.name === 'business_upgrade_credits_granted').metadata }
    }, meio = { credits_granted: false }, duvidas = (m) => (m.erros ?? []).filter((l) => /ambiguous — check \/admin\/people: in_velha u1/.test(l)).length
    // já tinha entrado: nada muda, também com filme no meio, e até com o saldo de volta ao número de antes da subida
    for (const gasto of [0, 35, 180, 500]) { const { m, volta, linhas } = antes({}); if (gasto) m.gasta(gasto); for (let k = 0; k < 2; k++) assert.equal(await volta(), 200); assert.deepEqual([m.fim(), linhas()], [['business', 500 - gasto, 'business'], 1], 'gastou ' + gasto) }
    // tinha parado antes de entrar: entra agora, uma vez, pelo aviso ou pelo botão, e termina a linha que estava lá. O outro não repete, nem com o saldo de volta ao número de antes
    for (const botao of [false, true]) for (const gasto of [35, 180]) { const { m, volta, linha, linhas } = antes(meio, { plan: 'pro', video_credits: 320 }), aperta = () => m.clica('business', { resume: true }); if (botao) assert.equal((await aperta()).status, 200); else assert.equal(await volta(), 200); assert.deepEqual(m.fim(), ['business', 500, 'business']); assert.deepEqual([linhas(), linha().credits_granted, linha().credits_before, linha().credits_after], [1, true, 320, 500]); m.gasta(gasto); assert.equal(await volta(), 200); assert.equal((await aperta()).status, 409); assert.deepEqual([m.fim(), m.pedidos.length], [['business', 500 - gasto, 'business'], 0]) }
    // o mesmo, com um filme cobrado entre a leitura e a gravação: entra por cima do saldo novo
    { let vez = 1; const { m, volta, linha } = antes(meio, { plan: 'pro', video_credits: 320 }, { aoGravarNoAviso: (nome) => { if (nome === 'rpc' && vez-- > 0) m.gasta(35); return null } }); assert.equal(await volta(), 200); assert.deepEqual([m.fim(), linha().credits_granted, duvidas(m)], [['business', 465, 'business'], true, 0]) }
    // tinha entrado, e só faltou marcar: não entra de novo, e a marca fica feita. A pessoa gasta os 180, e o aviso que volta outra vez encontra a marca, e não o saldo de antes
    { const { m, volta, linha } = antes(meio); assert.equal(await volta(), 200); assert.deepEqual([m.fim(), duvidas(m), linha().credits_granted], [['business', 500, 'business'], 0, true]); m.gasta(180); for (let k = 0; k < 2; k++) assert.equal(await volta(), 200); assert.deepEqual([m.fim(), duvidas(m)], [['business', 320, 'business'], 0]) }
    // o banco não deixou marcar: o aviso falha, para voltar, e nada entra
    { let falta = 1; const { m, volta, linha } = antes(meio, {}, { aoGravarNoAviso: (nome, q) => (nome === 'events' && q.op === 'update' && falta-- > 0 ? fora : null) }); assert.equal(await volta(), 500); assert.deepEqual([m.fim(), linha().credits_granted], [['business', 500, 'business'], false]); assert.equal(await volta(), 200); m.gasta(180); assert.equal(await volta(), 200); assert.deepEqual([m.fim(), linha().credits_granted], [['business', 320, 'business'], true]) }
    // parou no meio e o saldo já é outro, ou está em outra unidade: não dá para saber. Não concede, avisa no registro, e o botão não diz que terminou. Decidido uma vez, vale também quando o saldo muda
    for (const conta of [{ video_credits: 465 }, { video_credits: 285 }, { video_credits: 320, credit_rule: 'segundo' }, { video_credits: 500, credit_rule: 'segundo' }]) {
      const { m, volta, linhas, linha } = antes(meio, conta); assert.equal(await volta(), 200); assert.deepEqual([m.perfil.video_credits, linhas(), duvidas(m), linha().needs_review], [conta.video_credits, 1, 1, true], JSON.stringify(conta)); for (const saldo of [320, 500]) { Object.assign(m.perfil, { video_credits: saldo, credit_rule: null }); assert.equal(await volta(), 200); assert.equal(m.perfil.video_credits, saldo, 'o saldo mudou, a dúvida não') } Object.assign(m.perfil, { credit_rule: null, ...conta }); m.perfil.plan = 'pro'; assert.deepEqual(await m.clica('business', { resume: true }), { status: 503, body: { error: 'account_update_pending', tier: 'business' } }); assert.deepEqual([m.perfil.plan, m.perfil.video_credits, m.pedidos.length], ['pro', conta.video_credits, 0]) }
    // cobrada na versão de antes, e o aviso só chegou nesta: entra uma vez
    { const { m, volta, linhas } = antes(null, { video_credits: 320 }); for (let k = 0; k < 2; k++) assert.equal(await volta(), 200); assert.deepEqual([m.fim(), linhas()], [['business', 500, 'business'], 1]) }
    // e a subida feita nesta versão deixa a linha onde a de antes procura
    { const m = mundo({ troca, conta: { plan: 'pro', video_credits: 320 } }); await sobe(m, 'business'); const linha = m.linhas.events.find((e) => e.name === 'business_upgrade_credits_granted'); assert.equal(linha.id, m.L(SUBIDA).businessLedgerId(`troca_business_granted:sub_1:${m.sub.metadata.business_upgrade_at}`)); assert.equal(linha.metadata.credits_granted, true) }
    // a marca de outra compra na mesma assinatura não passa por esta: nada se perde calado, e quando ela sai o crédito entra
    { const m = mundo({ troca, conta: { plan: 'starter', video_credits: 40 } }); m.linhas.stripe_events.push({ id: 'checkout_granted:sub_1' }); assert.deepEqual(await m.confirma('basic'), { status: 503, body: { error: 'account_update_pending', tier: 'basic' } }); assert.equal((await m.avisa(m.avisos[0])).status, 500); assert.deepEqual([m.perfil.plan, m.perfil.video_credits], ['starter', 40]); m.linhas.stripe_events = m.linhas.stripe_events.filter((l) => l.id !== 'checkout_granted:sub_1'); assert.equal((await m.avisa(m.avisos[0])).status, 200); assert.deepEqual(m.fim(), ['basic', 150, 'basic']) }
  },
  // o aviso: só a fatura da própria subida entrega, no plano em que a assinatura está, à conta que está nela
  aviso: async (troca) => {
    const B = mundo({ troca }).L(SUBIDA), at = '2026-12-26T21:00:00.000Z', em = Date.parse(at) / 1000, marcas = (de, para, mais = {}) => ({ tier: para, plan_changed_from: de, plan_changed_at: at, business_upgrade_from: de, business_upgrade_at: at, business_upgrade_credits: '110', ...mais }), decide = (metadata, { motivo = 'subscription_update', created = em + 5, viva = { tier: 'starter' } } = {}) => { const d = B.businessUpgradeGrantDecision({ billingReason: motivo, invoice: { created, ...(metadata === undefined ? {} : { subscription_details: { metadata } }) }, subscription: { id: 's', metadata: viva } }); return d.grant ? [d.upgrade.from, d.upgrade.to, d.upgrade.credits] : d.reason }
    for (const [de, para] of [['starter', 'basic'], ['starter', 'business'], ['basic', 'pro']]) assert.deepEqual(decide(marcas(de, para)), [de, para, 110]); assert.deepEqual(decide(undefined, { viva: marcas('starter', 'pro') }), ['starter', 'pro', 110], 'sem a cópia, vale a assinatura'); assert.deepEqual(decide(marcas('starter', 'basic'), { viva: marcas('basic', 'pro', { business_upgrade_credits: '170' }) }), ['starter', 'basic', 110], 'com a cópia, vale ela')
    for (const motivo of ['subscription_cycle', 'subscription_create', 'manual', null]) assert.equal(decide(marcas('starter', 'basic'), { motivo }), 'not_subscription_update'); for (const created of [em - 3600, em + 2 * 3600, em + 40 * DIA, null]) assert.equal(decide(marcas('starter', 'basic'), { created }), 'invoice_of_another_change', String(created)); for (const created of [em - 600, em, em + 1800]) assert.ok(Array.isArray(decide(marcas('starter', 'basic'), { created })))
    for (const ruim of [{ business_upgrade_from: 'business' }, { business_upgrade_from: undefined }, { business_upgrade_at: undefined }, { business_upgrade_at: 'x', plan_changed_at: 'x' }, { tier: 'autopilot' }, { tier: undefined }, { tier: 'starter' }, { business_upgrade_from: 'pro' }, { plan_changed_at: '2026-12-26T22:00:00.000Z' }]) assert.equal(decide(marcas('starter', 'basic', ruim)), 'not_business_upgrade', JSON.stringify(ruim))
    for (const [escrito, da] of [['150', 150], ['9999', 150], ['0', 0], [undefined, 110], ['x', 110], ['-1', 110]]) assert.equal(decide(marcas('starter', 'basic', { business_upgrade_credits: escrito }))[2], da, String(escrito))
    // a troca para o anual, no mesmo mês, leva as marcas da subida na fatura dela: não é outra subida
    { const m = mundo({ troca, conta: { plan: 'starter', video_credits: 40 } }); await sobe(m, 'basic'); const saldo = m.perfil.video_credits; m.hora.agora += 3 * 3600_000; const antes = m.linhas.events.length; assert.equal((await m.avisa({ ...copia(m.avisos[0]), id: 'in_ano', created: m.hora.agora / 1000, amount_paid: 15000, total: 15000 })).status, 200); assert.equal(m.perfil.video_credits, saldo); assert.deepEqual(m.linhas.events.slice(antes).map((e) => e.name), ['subscription_update_invoice_paid']) }
    // a fatura diz por qual subida cobrou, mesmo que a assinatura já diga outra coisa
    { const m = mundo({ troca, conta: { plan: 'starter', video_credits: 40 }, aoConceder: () => fora }); await m.confirma('pro'); Object.assign(m.sub.metadata, { tier: 'starter', plan_changed_from: 'pro', plan_changed_at: new Date(m.hora.agora + MIN).toISOString() }); assert.equal((await m.avisa(m.avisos[0])).status, 200); assert.deepEqual([m.perfil.plan, m.perfil.video_credits], ['starter', 320]) }
    // a assinatura já está noutro plano quando o aviso chega e nada tinha entrado: os créditos pagos entram, e o plano não volta
    { const m = mundo({ troca, conta: { plan: 'starter', video_credits: 40 }, aoConceder: () => fora }); await m.confirma('pro'); m.sub.metadata.tier = 'starter'; assert.equal((await m.avisa(m.avisos[0])).status, 200); assert.deepEqual([m.perfil.plan, m.perfil.video_credits], ['starter', 320]) }
    // a assinatura sem dono, ou encerrada: nada
    { const m = mundo({ troca, conta: { plan: 'starter', video_credits: 40 }, aoConceder: () => fora }); await m.confirma('pro'); m.sub.status = 'canceled'; await m.avisa(m.avisos[0]); m.sub.status = 'active'; const dono = m.sub.metadata.supabase_user_id; delete m.sub.metadata.supabase_user_id; await m.avisa(m.avisos[0]); assert.deepEqual([m.perfil.plan, m.perfil.video_credits], ['starter', 40]); m.sub.metadata.supabase_user_id = dono; await m.avisa(m.avisos[0]); assert.deepEqual(m.fim(), ['pro', 320, 'pro']) }
  },
}
const contraprovas = [
  ['o mês não recomeça no dia', ROTA, ", billing_cycle_anchor: 'now' as const }", ' }', 'exemplos'],
  ['a subida volta a ser cobrada na próxima fatura', ROTA, 'const sobe = creditos > 0 && !subida', 'const sobe = (false as boolean) && !subida', 'exemplos'],
  ['a tela mostra a data de antes', ROTA, 'renewsAt = new Date(month.period.end * 1000).toISOString()', 'renewsAt = new Date(sub.current_period_end * 1000).toISOString()', 'exemplos'],
  ['a assinatura guarda a cota de antes', SUBIDA, 'plan_credits: String(creditosDoPlano(to, ', 'plan_credits: String(creditosDoPlano(from, ', 'exemplos'],
  ['o Business mantém o desconto', ROTA, 'const noPromotion = to === BUSINESS_TIER ? { discounts: BUSINESS_CLEAR_DISCOUNTS } : {}', 'const noPromotion = {}', 'exemplos'],
  ['todo mundo perde o desconto', ROTA, 'const noPromotion = to === BUSINESS_TIER ? { discounts: BUSINESS_CLEAR_DISCOUNTS } : {}', 'const noPromotion = { discounts: BUSINESS_CLEAR_DISCOUNTS }', 'exemplos'],
  ['em reais, cobra o número em dólar', ROTA, "planSettlementAmountMinor(to, 'monthly', currency, to", "planSettlementAmountMinor(to, 'monthly', 'usd', to", 'exemplos'],
  ['o saldo inteiro vai à cota, com a recarga junto', CONTA, 'input.cotaNova - Math.min(Math.max(0, input.saldo), Math.max(0, input.jaDada - gasto))', 'input.cotaNova - Math.max(0, input.saldo)', 'creditos'],
  ['a cota nova entra por cima da que sobrou', CONTA, 'input.cotaNova - Math.min(Math.max(0, input.saldo), Math.max(0, input.jaDada - gasto))', 'input.cotaNova', 'creditos'],
  ['a cota de quem assinou noutra época é a de hoje', ROTA, 'noPlano ? cotaDaRenovacao(noPlano, sub).creditos : creditosDoPlano(target, regra), creditosDoPlano(target, regra))', 'creditosDoPlano(noPlano ?? target, regra), creditosDoPlano(target, regra))', 'creditos'],
  ['o gasto do mês não conta', CONTA, 'Math.max(0, input.jaDada - gasto)', 'Math.max(0, input.jaDada - 0 * gasto)', 'creditos'],
  ['o saldo que sumiu é descontado', CONTA, 'Math.min(Math.max(0, input.saldo), Math.max(0, input.jaDada - gasto))', 'Math.max(0, input.jaDada - gasto)', 'creditos'],
  ['o filme estornado conta como gasto', CONTA, ".is('refunded_at', null)", '', 'creditos'],
  ['o episódio da temporada conta como gasto', CONTA, 'daTemporada.has(c.render_id) ? soma : ', '', 'creditos'],
  ['o gasto dos outros meses conta', CONTA, ".is('refunded_at', null).gte('created_at', desde)", ".is('refunded_at', null)", 'creditos'],
  ['o gasto de outra pessoa conta', CONTA, "credit_rule').eq('user_id', input.userId)", "credit_rule')", 'creditos'],
  ['o crédito de avatar conta', CONTA, ".eq('kind', 'video')", '', 'creditos'],
  ['a cobrança por filme conta na unidade errada', CONTA, 'creditosNaRegra(c.amount, lerRegraDoCredito(c.credit_rule), input.naConta)', 'c.amount', 'creditos'],
  ['sem ler o gasto, cobra no escuro', CONTA, '  if (cobrancas.error || episodios.error) return null\n', '', 'creditos'],
  ['sobe com a renovação por cobrar', CONTA, "    if (fatura.status !== 'paid') return fatura.status === 'draft' || fatura.status === 'open' ? 'renovando' : 'sem pagar'\n", '', 'renovacao'],
  ['desconta um mês que ninguém pagou', ROTA, "    if (lido === 'sem pagar') return NextResponse.json({ error: 'payment_needs_support' }, { status: 409 })\n", "    if (lido === 'sem pagar') return NextResponse.json({ error: 'renewal_in_progress' }, { status: 409 })\n", 'renovacao'],
  ['sobe antes de a cota do mês entrar', CONTA, "if (!entrou.data && input.agora", 'if (false && input.agora', 'renovacao'],
  ['a marca perdida prende a subida o mês todo', CONTA, ' && input.agora - (fatura.status_transitions?.paid_at ?? input.agora) < 3 * DIA_S', '', 'renovacao'],
  ['sem a data do pagamento, sobe sem esperar', CONTA, 'fatura.status_transitions?.paid_at ?? input.agora', 'fatura.status_transitions?.paid_at ?? 0', 'renovacao'],
  ['a resposta da rota não entrega', ROTA, "const answer = invoice?.status === 'paid' && upgrade ? await finishUpgrade(input.admin, userId, updated, upgrade, invoice) : notWritten('pending', to)", "const answer = invoice?.status === 'paid' && upgrade && (false as boolean) ? await finishUpgrade(input.admin, userId, updated, upgrade, invoice) : notWritten('pending', to)", 'exemplos'],
  ['o aviso da fatura não entrega', WEBHOOK, 'trocaGrant = await applyBusinessUpgradeGrant(supabase, {', "trocaGrant = (false as boolean) ? { status: 'already_granted', creditsBefore: 0, creditsAfter: 0 } : { status: 'already_granted', creditsBefore: 0, creditsAfter: 0 }; void ({", 'bancoCai'],
  ['cada pedido tem a própria marca', SUBIDA, 'p_session: upgrade.key', 'p_session: upgrade.key + volta + input.path', 'bancoCai'],
  ['o banco fora é dado como sucesso', ROTA, "    return notWritten('pending', upgrade.to)\n  }\n}", '    return NextResponse.json({ ok: true, tier: upgrade.to, plan: upgrade.to, credits: 0, trialing: false })\n  }\n}', 'bancoCai'],
  ['com uma subida por terminar, outra é pedida', ROTA, ' || (subida && parada !== target)', '', 'bancoCai'],
  ['a subida parada é cobrada de novo', ROTA, 'const subida = parada ? chargedUpgrade(sub) : null', 'const subida = null as ChargedUpgrade | null', 'bancoCai'],
  ['a página recarregada fala em cobrar de novo', ROTA, ' already_paid: true,', '', 'bancoCai'],
  ['a conta em outra assinatura recebe', SUBIDA, "if (conta.stripe_subscription_id ? conta.stripe_subscription_id !== subscription.id : conta.stripe_customer_id && conta.stripe_customer_id !== customer) return { status: 'other_subscription' }", 'if (false as boolean) return { status: \'other_subscription\' }', 'bancoCai'],
  ['um filme no meio faz desistir', SUBIDA, "    if (!recusa && feita?.state === 'changed' && volta < 5) continue\n", '', 'bancoCai'],
  ['cobra um mês de quem está saindo', ROTA, "    if (sub.cancel_at_period_end || sub.cancel_at) return NextResponse.json({ error: 'subscription_canceling' }, { status: 409 })\n    const amountMinor = planSettlementAmountMinor(to", '    const amountMinor = planSettlementAmountMinor(to', 'naoMuda'],
  ['só vê a saída no fim do mês', ROTA, 'sub.cancel_at_period_end || sub.cancel_at)', 'sub.cancel_at_period_end)', 'naoMuda'],
  ['cobra com a cobrança em pausa', ROTA, " || sub.pause_collection)", ')', 'naoMuda'],
  ['mexe numa agenda que não é nossa', ROTA, "kind === 'foreign' && (businessMove || sobe)", "kind === 'foreign' && businessMove", 'naoMuda'],
  ['mostra um valor sem a data', ROTA, "      if (!month) throw new Error('the preview has no new month')\n", "      if (!month) return NextResponse.json({ ok: true, preview: true, direction, charged_now_minor: Number(pv.amount_due ?? 0) })\n", 'naoMuda'],
  ['voltar ao plano do mês cobra e enche o saldo', ROTA, 'const sobe = creditos > 0 && !subida', "const sobe = !subida && target !== 'starter' && sub.status !== 'trialing'", 'desce'],
  ['o plano vale antes de a cobrança ser confirmada', ROTA, "    if (cobranca && cobranca.status !== 'paid') return notWritten('pending', subida.to)", '    if (false as boolean) return notWritten(\'pending\', subida.to)', 'bancoCai'],
  ['a marca da versão de antes não vale', SUBIDA, 'await grantInTheLedger(db, upgrade, conta)', "'none'", 'versaoDeAntes'],
  ['a marca do Business muda de nome', SUBIDA, "to === BUSINESS_TIER ? '' : `${to}:`", '`${to}:`', 'versaoDeAntes'],
  ['com o saldo de volta ao de antes, entra de novo', SUBIDA, "  if (marca.credits_granted === true) return 'already_granted'\n", '', 'versaoDeAntes'],
  ['a que parou no meio nunca entra', SUBIDA, "  if (saldo === marca.credits_before) return 'none'\n", '', 'versaoDeAntes'],
  ['na dúvida, entra', SUBIDA, "return entrou ? 'already_granted' : 'ambiguous'", "return entrou ? 'already_granted' : 'none'", 'versaoDeAntes'],
  ['compara saldos de unidades diferentes', SUBIDA, '(marca.credit_rule ?? null) === (conta.credit_rule ?? null) && ', '', 'versaoDeAntes'],
  ['a que tinha entrado continua sem marca', SUBIDA, 'entrou ? { credits_granted: true } : ', 'entrou ? {} : ', 'versaoDeAntes'],
  ['a dúvida não fica escrita', SUBIDA, ' : { needs_review: true })', ' : {})', 'versaoDeAntes'],
  ['sem conseguir marcar, responde que entrou', SUBIDA, '  if (semMarcar) throw new Error(`grant ledger update failed: ${semMarcar.message}`)\n', '', 'versaoDeAntes'],
  ['um filme no meio vira dúvida', SUBIDA, 'if (volta === 1) {', 'if (volta > 0) {', 'versaoDeAntes'],
  ['a linha da versão de antes fica por terminar', SUBIDA, "if (semRegistro?.code === '23505') (", 'if (false as boolean) (', 'versaoDeAntes'],
  ['na dúvida, o botão diz que terminou', ROTA, "    if (grant.status === 'ambiguous') return notWritten('pending', upgrade.to)\n", '', 'versaoDeAntes'],
  ['na dúvida, ninguém fica sabendo', WEBHOOK, "if (trocaGrant.status === 'ambiguous') console.error(", "if (trocaGrant.status === 'ambiguous') console.log(", 'versaoDeAntes'],
  ['a marca de outra compra passa por esta', SUBIDA, "      if (!marca) throw new Error('upgrade grant failed: stopped by the mark of another purchase')\n", '', 'versaoDeAntes'],
  ['o webhook não passa a cópia da fatura', WEBHOOK, ', subscription_details: invoice.subscription_details }', ' }', 'aviso'],
  ['no sorteio, a subida parada é cobrada de novo', ROTA, 'const subida = parada ? chargedUpgrade(sub) : null', 'const subida = null as ChargedUpgrade | null', 'sorteio'],
  ['no sorteio, sobe com a renovação por entrar', CONTA, "if (!entrou.data && input.agora", 'if (false && input.agora', 'sorteio'],
  ['no sorteio, cada entrega tem a própria marca', SUBIDA, 'const key = businessUpgradeGrantKey(sub.id, to, upgradeAt)', 'const key = businessUpgradeGrantKey(sub.id, to, upgradeAt) + Math.random()', 'sorteio'],
  ['no sorteio, a cobrança lida não é conferida', ROTA, '    if (dueMinor !== seen?.minor) return confirmAgain()\n', '', 'sorteio'],
  ['a fatura de outra troca vale como subida', SUBIDA, ' && elapsed <= 30 * 60 * 1000 + BUSINESS_UPGRADE_SKEW_MS', '', 'aviso'],
  ['ficar no mesmo plano, ou descer, vale como subida', SUBIDA, '  if (diferenca <= 0) return null\n', '', 'aviso'],
  ['a subida desfeita ainda vale', SUBIDA, ' || meta.plan_changed_at !== upgradeAt) return null', ') return null', 'aviso'],
  ['o número da subida não tem teto', SUBIDA, 'Math.max(0, Math.min(escrito, cota))', 'Math.max(0, escrito)', 'aviso'],
  ['o aviso atrasado devolve o plano', SUBIDA, 'const plan = subscription.metadata?.tier === upgrade.to ? upgrade.to : conta.plan', 'const plan = upgrade.to', 'aviso'],
  ['o aviso lê a assinatura e não a fatura', SUBIDA, 'chargedUpgrade({ id: input.subscription.id, metadata: input.invoice.subscription_details?.metadata }) ?? chargedUpgrade(input.subscription)', 'chargedUpgrade(input.subscription)', 'aviso'],
]
const [soCena, semContra] = process.argv.slice(2), rodar = Object.keys(cenas).filter((c) => !soCena || c === soCena); assert.ok(rodar.length, 'cena que não existe')
for (const nome of rodar) { try { await cenas[nome]() } catch (e) { e.message = `cena "${nome}": ${e.message}`; throw e } }
let vivas = 0, acusadas = 0; const calada = console.error
const [qual, de] = /^\d\/\d$/.test(semContra ?? '') ? semContra.split('/').map(Number) : [1, 1]
if (semContra !== '0') for (const c of contraprovas.filter((c) => rodar.includes(c[4])).filter((_, i) => i % de === qual - 1)) { console.error = () => {}; try { await cenas[c[4]](c); vivas++; console.log('CONTRAPROVA VIVA: ' + c[0]) } catch (e) { if (/sem âncora única/.test(e.message)) throw e; acusadas++; if (process.env.VER_CONTRAPROVAS) console.log(`· ${c[0]} → ${e.message.replace(/\s+/g, ' ').slice(0, 170)}`) } console.error = calada }
assert.equal(vivas, 0, `${vivas} contraprova(s) sem acusar`); void FIM; void ROTA; void CONTA; void SUBIDA; void WEBHOOK; void fora
console.log(`subida com mês novo: ${rodar.length} cenas certas, ${acusadas} contraprovas acusadas`)
process.exit(0)
