// TROCA-BONITA-2712 — a caixa da troca de plano, no lugar da caixa do navegador. A caixa, as telas e a rota de verdade, com a Stripe, o banco e o navegador de mentira. Sem rede.
//   1. a caixa diz os mesmos números da pergunta em texto, que continua existindo, em cada caso. Toda subida mostra a conta, e só quando ela fecha; senão, vale o texto;
//   2. desistir (Escape, clique fora, o segundo botão) não pede nada à rota; pagar pede uma vez só, e a caixa fica aberta até a resposta;
//   3. depois ela diz como acabou: o plano e o saldo, ou a frase do erro. O aviso da página continua lá para quem não vê a caixa;
//   4. toda língua que tem a pergunta tem todos os textos da caixa, com os mesmos números;
//   5. quem sai da tela enquanto a conta carrega não recebe pergunta nenhuma, e nada é pedido;
//   6. se o dia vira com a pergunta aberta, a próxima cobrança já não cai na data que ela leu: nada é cobrado, e ela lê a data nova antes de pagar.
// Como a caixa fica na tela (celular baixo, alemão, russo, hebraico, árabe), quem confere é o navegador de verdade, nas fotos.
// Rodar uma parte só: node scripts/test-troca-bonita-2712.mjs <cena> [0 = sem contraprovas, ou 1/3 = o primeiro terço delas]
import assert from 'node:assert/strict'
import fs from 'node:fs'
import React from 'react'
import { MIN, copia, mundo, porta, respira } from './test-support/mundo-da-troca-2612.mjs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { abrir } from './test-support/tela-viva-2312.mjs'

const ROTA = 'app/api/stripe/change-plan/route.ts', TEXTOS = 'lib/growth/planSwitch.ts', CONTA = 'lib/growth/caixaDaTroca2712.ts', CAIXA = 'components/pricing/TrocaDePlano2712.tsx', CSS = 'components/pricing/trocaDePlano2712.css', PLANOS = 'app/pricing/PricingClient.tsx', AVISO = 'components/billing/SubscriberUpgradeNudge.tsx', CARTOES = 'components/PricingCards.tsx', LINGUAS = 'lib/ui/refinementCopy.json', HEBRAICO = 'lib/ui/interface/he.ts', DIA = 86_400
const le = (arquivo, troca) => { const t = fs.readFileSync(arquivo, 'utf8').replace(/\r\n/g, '\n'); if (troca?.[1] !== arquivo) return t; assert.equal(t.split(troca[2]).length, 2, `contraprova "${troca[0]}" sem âncora única`); return t.replace(troca[2], () => troca[3]) }
/** Tudo o que é número num texto: dinheiro, data e quantidade. */
const numeros = (t) => (t.match(/(?:R\$ ?|\$)\d+[.,]\d\d|[A-Z][a-z]+ \d{1,2}, \d{4}|\d+/g) ?? []), conjunto = (t) => [...new Set(numeros(t))].sort()
/** O que um leitor de tela lê: sem o que é só desenho. */
const lido = (no) => (no == null || typeof no === 'boolean' ? '' : Array.isArray(no) ? no.map(lido).join('') : typeof no === 'object' ? (no.props?.['aria-hidden'] ? '' : lido(no.props?.children) + (['p', 'div', 'dt', 'dd', 'h2', 'button', 'a', 'em', 'small', 'span', 'strong'].includes(no.type) ? '\n' : '')) : String(no))

/** Uma tela montada sobre a rota de verdade. `dialogo: false` = um navegador sem <dialog>, onde a pergunta é a de sempre. `calmo` = a pessoa pediu menos movimento. */
async function abre(m, arquivo, props, { troca, dialogo = true, calmo = false } = {}) {
  const fontes = troca && /\.tsx?$/.test(troca[1]) ? { [troca[1]]: le(troca[1], troca) } : {}, focos = [], janelas = [], perguntas = [], pedidos = [], avisos = []; let resposta = false
  const elemento = (tipo) => { const el = { tipo, open: false, showModal() { assert.equal(el.open, false); el.open = true; janelas.push('abriu') }, close() { if (el.open) janelas.push('fechou'); el.open = false }, focus() { focos.push(el) }, scrollTo() {} }; return el }
  const aba = abrir({ fontes, elemento }); globalThis.HTMLDialogElement = dialogo ? class { showModal() {} } : undefined
  Object.assign(globalThis.document, { documentElement: { dataset: {}, style: {}, setAttribute() {}, getAttribute: () => null, classList: { add() {}, remove() {}, contains: () => false } }, createElement: () => ({ style: {}, setAttribute() {}, appendChild() {} }), head: { appendChild() {} }, getElementById: () => null })
  Object.assign(globalThis.window, { confirm: (t) => { perguntas.push(t); return resposta }, dispatchEvent: (e) => { avisos.push(e.type); return true }, matchMedia: () => ({ matches: calmo, addEventListener() {}, removeEventListener() {} }) })
  const sb = aba.m('@/lib/supabase/client'), cria = sb.createClient; sb.createClient = () => { const c = cria(); Object.assign(c.auth, { getSession: async () => ({ data: { session: { user: { id: 'u1' } } } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }) }); return c }
  globalThis.fetch = async (url, init = {}) => {
    if (String(url).split('?')[0] !== '/api/stripe/change-plan') return { ok: false, status: 404, json: async () => ({}) }
    const corpo = init.body ? JSON.parse(init.body) : null; if (corpo && !corpo.preview) pedidos.push(corpo); if (corpo?.preview && t.segura) await t.segura.p; const r = init.method === 'POST' ? await m.R.POST({ json: async () => corpo }) : await m.R.GET(); return { ok: r.status < 400, status: r.status, json: async () => copia(r.body) }
  }
  const assenta = async () => { for (let i = 0; i < 5; i++) { await respira(); await aba.assentar() } }, ehCaixa = (p, tipo) => tipo === 'dialog', acha = (classe) => aba.achar((p) => p.className === classe)
  const t = {
    m, aba, focos, janelas, perguntas, pedidos, avisos, assenta, responde: (r) => { resposta = r }, aberta: () => aba.achar(ehCaixa).length === 1, caixa: () => aba.um(ehCaixa, 'a caixa'), acha, lê: (classe) => acha(classe).map((n) => lido(n).replace(/\s+/g, ' ').trim()).join(' '), lida: () => lido(t.caixa()),
    pagina: () => aba.achar((p) => p['data-testid'] === 'plan-switch-notice' || p.role === 'alert' || p.role === 'status').filter((n) => !/td-/.test(n.props.className ?? '')).map((n) => aba.texto(n)).join('\n'),
    botao: (texto) => { const [b] = aba.achar((p, tipo) => (tipo === 'button' || tipo === 'a') && texto.test(aba.texto({ props: p }).trim())); assert.ok(b, 'o botão está na tela: ' + texto); return b },
    clica: async (no) => { const alvo = {}; no.props.onClick({ preventDefault() {}, stopPropagation() {}, currentTarget: alvo, target: alvo }); await assenta() },
    /** Aperta em `onde` e solta em `ate`: o fundo é a própria janela; dentro, o alvo é outro. */
    aperta: async (onde, ate = onde) => { const j = t.caixa().props, alvo = { fundo: {} }, e = (qual) => ({ target: qual === 'fundo' ? alvo.fundo : {}, currentTarget: alvo.fundo, stopPropagation() {} }); j.onPointerDown(e(onde)); j.onClick(e(ate)); await assenta() },
    escape: async () => { let segurou = false; t.caixa().props.onCancel({ preventDefault() { segurou = true } }); assert.ok(segurou, 'quem fecha é a caixa, e não o navegador sozinho'); await assenta() },
  }
  const erros = console.error; console.error = () => {}; console.warn = () => {}; await aba.montar(React.createElement(aba.m(arquivo.replace(/\.tsx$/, '')).default, props)); await assenta(); console.error = erros; return t
}
/** Só a caixa, com a pergunta que as telas fazem à rota. `perguntou` = o que ela recebeu, e `acabou` = como a troca acabou até agora. */
async function soCaixa(m, para, opcoes = {}) {
  const chave = { current: null }, t = await abre(m, CAIXA, { porta: chave }, opcoes), T = t.aba.m('lib/growth/planSwitch'), state = await T.fetchPlanSwitchState(), planName = t.aba.m('lib/pricing').PLANS[para].name, monthlyUsd = '$' + { starter: 9, basic: 19, pro: 39, business: 84 }[para], ui = (x) => x
  const confirm = (texto, pedido) => { t.perguntou = { texto, pedido }; return chave.current.pergunta(texto, pedido) }
  t.porta = chave; const fim = (state.tier === 'business' || para === 'business' ? T.confirmAndSwitchBusiness({ tier: para, planName, ref: state.ref, ui, confirm }) : T.confirmAndSwitchPlan({ state, tier: para, planName, monthlyUsd, unfinished: null, ui, confirm })).then(async (r) => { t.lendo = chave.current.termina(r).then(() => { t.leu = true }); return r })
  t.acabou = async () => (await Promise.race([fim, respira()]))?.status ?? 'esperando'; await t.assenta(); return t
}

/** Os sete casos, e o Business também para quem sai do Studio. Quem está no meio do mês tem `dias` pela frente e usou `usou` créditos do plano. `mensal` = o preço do plano novo. */
const noMes = (m, dias, usou) => { m.hora.agora = (m.sub.current_period_end - dias * DIA) * 1000; if (usou) m.gasta(usou) }, creator = { plan: 'basic', video_credits: 150 }
const CASOS = {
  'usou parte dos créditos': { jeito: 'conta', conta: creator, para: 'pro', antes: (m) => noMes(m, 20, 75), hoje: 2950, sai: 950, porque: 'You used 75 of 150 credits this month', tinha: 75 },
  'usou tudo': { jeito: 'conta', conta: creator, para: 'pro', antes: (m) => noMes(m, 20, 150), hoje: 3900, sai: 0, tinha: 0 },
  'desconto pelos dias': { jeito: 'conta', conta: creator, para: 'pro', antes: (m) => noMes(m, 15, 30), hoje: 2950, sai: 950, porque: 'The days left in your current month', tinha: 120 },
  'já foi pago e só falta terminar': { jeito: 'paga', conta: creator, para: 'pro', cai: true, antes: async (m) => { noMes(m, 20, 75); assert.equal((await m.confirma('pro')).status, 502); m.hora.agora += 3 * MIN }, hoje: 0, sai: 0, tinha: 75 },
  'do Creator para o Business': { jeito: 'conta', conta: creator, para: 'business', mensal: 8400, antes: (m) => noMes(m, 20, 75), hoje: 7450, sai: 950, porque: 'You used 75 of 150 credits this month', tinha: 75 },
  'do Studio para o Business': { jeito: 'conta', conta: { plan: 'pro', video_credits: 320 }, para: 'business', mensal: 8400, antes: (m) => noMes(m, 20, 208), hoje: 7035, sai: 1365, porque: 'You used 208 of 320 credits this month', tinha: 112 },
  'descer de plano': { jeito: 'texto', conta: { plan: 'pro', video_credits: 320 }, para: 'basic', botao: 'Switch to Creator', fica: 'Keep Studio' },
  'teste em andamento': { jeito: 'texto', trial: true, conta: { plan: 'basic_trial', video_credits: 80 }, para: 'pro', botao: 'Switch to Studio' },
}
/** Cada botão que pergunta: a tela, o que ela recebe, o botão e a conta de quem aperta. */
const PORTAS = [[PLANOS, { contaAberta: true }, /^Switch to Studio$/, CASOS['usou parte dos créditos']], [PLANOS, { contaAberta: true }, /^Switch to Business$/, CASOS['do Creator para o Business']], [AVISO, { surface: 'teste', topup: true, onDone: () => assert.fail('a tela que já saiu') }, /^Switch to Studio now/, CASOS['usou parte dos créditos']], [CARTOES, {}, /^Switch to Studio$/, CASOS['usou parte dos créditos']], [CARTOES, {}, /^Switch to Studio$/, { conta: { plan: 'business', video_credits: 90 } }]]
const mundoDe = async (c, troca) => { let vez = 0; const m = mundo({ conta: c.conta, trial: c.trial, troca: troca && /^app\/api|^lib\/billing/.test(troca[1]) ? troca : undefined, naStripe: () => { if (c.cai && vez++ === 0) throw new Error('resposta perdida') } }); await c.antes?.(m); return m }, dolar = (n) => '$' + (n / 100).toFixed(2)

const cenas = {
  numeros: async (troca) => {
    for (const [nome, c] of Object.entries(CASOS)) {
      // a pergunta em texto, num navegador sem a caixa; e a caixa, na mesma conta
      const m = await mundoDe(c, troca), velha = await soCaixa(m, c.para, { troca, dialogo: false }), [frase] = velha.perguntas; assert.equal(velha.perguntas.length, 1, nome); assert.equal(velha.aberta(), false); assert.equal(await velha.acabou(), 'cancelled')
      const t = await soCaixa(m, c.para, { troca }), P = t.perguntou.pedido.preview, visto = t.lida(); assert.deepEqual([t.aberta(), t.perguntas.length, t.perguntou.texto, t.caixa().props['data-jeito']], [true, 0, frase, c.jeito], nome)
      assert.deepEqual([t.perguntou.pedido.from, t.perguntou.pedido.to], [m.perfil.plan.replace('_trial', ''), c.para], nome); const [de, para] = [m.perfil.plan.replace('_trial', ''), c.para].map((p) => ({ starter: 'Starter', basic: 'Creator', pro: 'Studio', business: 'Business' })[p]); assert.equal(t.acha('td-rota')[0].props['aria-label'], 'Switch to ' + para, nome); assert.equal(t.lê('td-rota'), `${de} ${para}`, nome)
      if (c.jeito === 'texto') { assert.equal(t.lê('td-texto'), frase.replace(/\s+/g, ' '), nome + ': o texto de hoje, inteiro'); for (const so of ['td-hoje', 'td-conta', 'td-creditos', 'td-depois']) assert.equal(t.acha(so).length, 0, nome + ': sem a conta') ; assert.deepEqual([t.lê('td-paga'), t.lê('td-fica')], [c.botao, c.fica ?? 'Keep Creator'], nome); assert.deepEqual(conjunto(t.lê('td-paga')).filter((n) => !frase.includes(n)), [], nome); continue }
      // os números da caixa são os da frase. A mais, só o saldo que ela já tinha, que é o total menos o que entra; e o zero de quem já pagou
      const sobra = conjunto(visto).filter((n) => !conjunto(frase).includes(n)), falta = conjunto(frase).filter((n) => !conjunto(visto).includes(n)), tem = String(c.tinha), total = String(c.tinha + P.creditsAfterPayment)
      assert.deepEqual(sobra, c.jeito === 'paga' ? ['$0.00', total, tem].sort() : conjunto(frase).includes(tem) ? [] : [tem], nome + ': a caixa não inventa número'); assert.deepEqual(falta, [], nome + ': a caixa não esconde número')
      assert.equal(m.perfil.video_credits, c.tinha, nome); assert.deepEqual([t.lê('td-escala'), numeros(t.lê('td-creditos')).slice(0, 1)], [`You have ${tem} ${total} in total`, [String(P.creditsAfterPayment)]], nome)
      assert.equal(t.acha('td-creditos')[0].props.style['--ja'], `${c.tinha / Number(total) * 100}%`); assert.equal(t.aba.achar((p, tipo) => tipo === 'i' && !p.children).length, c.tinha ? 2 : 1, 'a barra branca é o que ela já tem')
      // o valor grande é o de hoje, escrito em partes, e a conta fecha com ele
      assert.equal(P.chargedNowMinor, c.hoje, nome); const [grande] = t.aba.achar((p, tipo) => tipo === 'strong'); assert.equal(t.aba.texto(grande), dolar(c.hoje).replace('.', ''), nome); assert.ok(t.lê('td-hoje').startsWith(dolar(c.hoje)), nome)
      const mensal = c.mensal ?? 3900, linhas = t.aba.achar((p, tipo) => tipo === 'dd').map(lido).map((x) => x.trim()), conta = c.jeito === 'paga' ? ['Already paid'] : c.sai ? [dolar(mensal), '−' + dolar(c.sai)] : [dolar(mensal)]; assert.deepEqual(linhas, conta, nome); if (c.jeito === 'conta') assert.equal(mensal - c.sai, c.hoje, nome + ': a conta fecha')
      const nada = 'You used all 150 credits this month, so there is nothing to take off.'; assert.deepEqual([visto.includes(nada), visto.includes('take off'), visto.includes('Unused part of ' + de)], [nome === 'usou tudo', nome === 'usou tudo', c.sai > 0], nome); if (c.porque) assert.ok(visto.includes(c.porque), nome)
      if (c.jeito === 'paga') { assert.deepEqual([t.lê('td-paga'), t.lê('td-fica'), t.acha('td-depois').length], ['Finish the switch', 'Not now', 0], nome); assert.ok(visto.includes('Nothing is charged now')); assert.doesNotMatch(visto, /Pay \$/) } else { assert.deepEqual([t.lê('td-paga'), t.lê('td-fica')], [`Pay ${dolar(c.hoje)} and switch`, 'Keep ' + de], nome); assert.match(t.lê('td-depois'), new RegExp(`^Next payment: \\${dolar(mensal)} on [A-Z][a-z]+ \\d+, 2027\\. Cancel anytime\\.$`)) }
    }
    // a conta que não fecha não aparece: um cupom que ainda vale, ou outra coisa esperando a fatura. Vale o texto, com o que será cobrado no botão
    const comCupom = (m) => { noMes(m, 20, 150); m.F.cupomDoMes = 30; m.sub.cupom = 30 }
    for (const [nome, mexe, para, hoje] of [['cupom que ainda vale', comCupom, 'pro', 2730], ...[['pro', 2750], ['business', 7250]].map((x) => ['uma cortesia à espera', (m) => { noMes(m, 20, 75); m.F.deixa(m.sub, [{ type: 'invoiceitem', proration: false, amount: -200, discount_amounts: [], period: { start: 0, end: 0 }, price: { unit_amount: -200, product: 'prod_cortesia' } }]) }, ...x])]) { const m = await mundoDe({ conta: creator, antes: mexe }, troca), t = await soCaixa(m, para, { troca }); assert.deepEqual([t.perguntou.pedido.preview.chargedNowMinor, t.caixa().props['data-jeito'], t.lê('td-paga')], [hoje, 'texto', `Pay ${dolar(hoje)} and switch`], nome); assert.ok(t.lida().includes(`You pay ${dolar(hoje)} today`), nome); assert.equal(t.lê('td-texto'), t.perguntou.texto.replace(/\s+/g, ' '), nome + ': o texto de hoje, inteiro') }
    // o Business não leva o cupom de outro plano: a conta fecha, pelo preço cheio
    { const t = await soCaixa(await mundoDe({ conta: creator, antes: comCupom }, troca), 'business', { troca }); assert.deepEqual([t.perguntou.pedido.preview.chargedNowMinor, t.caixa().props['data-jeito'], t.lê('td-paga')], [8400, 'conta', 'Pay $84.00 and switch']) }
    // o mês saiu de graça: só o preço, sem linha de zero e sem dizer que usou tudo
    { const m = await mundoDe({ conta: creator, antes: (m) => { m.F.cupomDoMes = 100; noMes(m, 20, 75) } }, troca), t = await soCaixa(m, 'pro', { troca }); assert.deepEqual(t.aba.achar((p, tipo) => tipo === 'dd').map((n) => lido(n).trim()), ['$39.00']); assert.doesNotMatch(t.lida(), /\$0\.00|take off|You used|Unused/) }
    // em reais, tudo em reais
    { const m = await mundoDe({ conta: { plan: 'starter', video_credits: 40 }, antes: (m) => { const S = m.L('lib/settlementCurrency.ts'); Object.assign(m.sub.items.data[0].price, { currency: 'brl', unit_amount: S.planSettlementAmountMinor('starter', 'monthly', 'brl', 900) }); noMes(m, 20, 20) } }, troca), t = await soCaixa(m, 'basic', { troca }), frase = t.perguntou.texto; assert.equal(t.caixa().props['data-jeito'], 'conta'); assert.doesNotMatch(t.lida(), /(^|[^R])\$/m); assert.deepEqual(conjunto(t.lida()), conjunto(frase)); const [grande] = t.aba.achar((p, tipo) => tipo === 'strong'); assert.equal(t.aba.texto(grande), numeros(frase)[0].replace(/[ ,]/g, '')) }
  },
  // Escape, clique fora e o segundo botão: nada é pedido, e a página volta ao que era. O foco nunca começa no botão de pagar
  desistir: async (troca) => {
    for (const [nome, faz] of [['Escape', (t) => t.escape()], ['clique fora', (t) => t.aperta('fundo')], ['Keep Creator', (t) => t.clica(t.botao(/^Keep Creator$/))]]) {
      const m = await mundoDe(CASOS['usou parte dos créditos'], troca), antes = copia([m.perfil, m.sub]), t = await soCaixa(m, 'pro', { troca }); assert.deepEqual([t.focos.map((e) => e.tipo), t.janelas], [['h2'], ['abriu']], nome + ': o foco é do título'); assert.equal(t.acha('td-rota')[0].props.tabIndex, -1)
      // clicar dentro não é desistir, nem arrastar de dentro para fora
      await t.aperta('dentro'); await t.aperta('dentro', 'fundo'); assert.equal(t.aberta(), true, nome); await faz(t); assert.equal(await t.acabou(), 'cancelled', nome); assert.deepEqual([t.aberta(), t.janelas, t.pedidos.length, m.pedidos.length, t.perguntas.length], [false, ['abriu', 'fechou'], 0, 0, 0], nome); assert.deepEqual(copia([m.perfil, m.sub]), antes, nome + ': nada mudou')
    }
    // o que acontece na caixa não chega à janela que está por baixo, que também fecha com clique e com Escape
    { const t = await soCaixa(await mundoDe(CASOS['usou parte dos créditos'], troca), 'pro', { troca }), ouviu = []; for (const nome of ['onClick', 'onKeyDown']) { let parou = false; t.caixa().props[nome]({ target: {}, currentTarget: {}, stopPropagation() { parou = true } }); ouviu.push(parou) } assert.deepEqual(ouviu, [true, true]) }
    // a pergunta que ficou sem resposta quando outra chegou vale como não
    { const m = await mundoDe(CASOS['usou parte dos créditos'], troca), t = await soCaixa(m, 'pro', { troca }); assert.equal(await t.acabou(), 'esperando'); const outra = t.porta.current.pergunta(t.perguntou.texto, t.perguntou.pedido); await t.assenta(); assert.deepEqual([await t.acabou(), t.aberta()], ['cancelled', true]); await t.escape(); assert.deepEqual([await outra, t.aberta(), t.pedidos.length], [false, false, 0]) }
  },
  // pagar pede uma vez, e a caixa fica: "Switching…", sem fechar por engano, e depois o fim
  pagar: async (troca) => {
    const espera = porta(), base = CASOS['usou parte dos créditos'], cria = async (o = {}) => { const m = mundo({ conta: base.conta, ...o }); base.antes(m); return m }
    { const m = await cria({ naStripe: () => espera.p }), t = await soCaixa(m, 'pro', { troca }), pagar = t.acha('td-paga')[0]; for (let i = 0; i < 3; i++) await t.clica(pagar); assert.deepEqual([t.aberta(), t.pedidos.length, m.pedidos.length, t.lê('td-paga'), t.acha('td-paga')[0].props['aria-busy'], t.acha('td-fica')[0].props.disabled], [true, 1, 1, 'Switching…', true, true])
      await t.escape(); await t.aperta('fundo'); await t.clica(t.acha('td-fica')[0]); await t.clica(t.acha('td-paga')[0]); assert.deepEqual([t.aberta(), t.pedidos.length, t.leu], [true, 1, undefined], 'com o pagamento em curso a caixa não sai'); assert.deepEqual([t.pedidos[0].charge.minor, t.pedidos[0].credits, t.pedidos[0].from], [2950, 245, 'basic'], 'vai o que ela leu')
      espera.abre(); await t.assenta(); assert.deepEqual(m.fim(), ['pro', 320, 'pro']); assert.deepEqual([t.lê('td-feito'), t.lê('td-hoje td-saldo'), t.lê('td-paga'), t.acha('td-paga')[0].props.href, t.lê('td-fica')], ['You’re on Studio', '320 credits ready to use', 'Make a film', '/create/film', 'Close']); assert.equal(t.acha('td-rota').length + t.acha('td-conta').length, 0); assert.deepEqual(t.focos.map((e) => e.tipo), ['h2', 'h2'], 'e o foco vai para o título do fim'); assert.notEqual(t.focos[0], t.focos[1])
      assert.equal(t.leu, undefined); await t.escape(); assert.deepEqual([t.aberta(), t.leu, t.pedidos.length, m.pedidos.length, m.avisos.length], [false, true, 1, 1, 1]) }
    // o navegador fechou a caixa à força no meio do pagamento: a troca segue, a caixa não volta, e quem diz como acabou é a página
    { const outra = porta(), m = await cria({ naStripe: () => outra.p }), t = await soCaixa(m, 'pro', { troca }); await t.clica(t.acha('td-paga')[0]); t.caixa().props.onClose({}); await t.assenta(); assert.equal(t.aberta(), false); outra.abre(); await t.assenta(); assert.deepEqual([await t.acabou(), t.aberta(), t.leu, m.perfil.plan], ['done', false, true, 'pro']) }
    // o cartão recusou: a frase de hoje, dentro da caixa, e um botão só
    { const m = await cria(); m.cartao.recusa = true; const t = await soCaixa(m, 'pro', { troca }); await t.clica(t.acha('td-paga')[0]); assert.deepEqual([t.lê('td-texto'), t.acha('td-texto')[0].props.role, t.acha('td-paga').length, t.lê('td-fica')], ['Your card was declined. Nothing changed — update your card in Manage billing and try again.', 'alert', 0, 'Close']); assert.equal(t.acha('td-hoje').length, 0, 'sem preço ao lado do erro'); await t.clica(t.botao(/^Close$/)); assert.deepEqual([t.aberta(), t.leu, m.perfil.plan], [false, true, 'basic']) }
    // a descida do Business fica marcada para a renovação: o fim diz até quando, e não que ela já mudou
    { const m = mundo({ conta: { plan: 'business', video_credits: 90 } }), t = await soCaixa(m, 'pro', { troca }), frase = t.perguntou.texto; assert.ok(t.lida().includes(frase)); await t.clica(t.acha('td-paga')[0]); assert.equal(m.agendado.length, 1); assert.deepEqual([t.lê('td-texto'), t.acha('td-feito').length, t.lê('td-rota')], ['Done — you move to Studio on January 22, 2027. Until then you keep Business.', 0, 'Business Studio']) }
    // no teste, o plano muda e o saldo é o do teste
    { const m = await mundoDe(CASOS['teste em andamento'], troca), t = await soCaixa(m, 'pro', { troca }); await t.clica(t.acha('td-paga')[0]); assert.deepEqual([t.lê('td-feito'), t.lê('td-hoje td-saldo'), m.perfil.plan], ['You’re on Studio', '80 credits ready to use', 'pro_trial']) }
  },
  // as telas de verdade: a página de planos e o aviso de sem crédito abrem a caixa, contam como acabou e continuam com o aviso delas
  telas: async (troca) => {
    const base = CASOS['usou parte dos créditos'], vê = (arquivo) => !troca || troca[1] === arquivo || ![PLANOS, AVISO, CARTOES].includes(troca[1])
    if (vê(PLANOS)) {
      { const m = await mundoDe(base, troca), t = await abre(m, PLANOS, { contaAberta: true }, { troca }), sobe = () => t.botao(/^Switch to Studio$/); await t.clica(sobe()); assert.deepEqual([t.aberta(), t.perguntas.length, t.lê('td-paga')], [true, 0, 'Pay $29.50 and switch']); await t.escape(); assert.deepEqual([t.aberta(), t.pedidos.length, t.pagina(), t.avisos.includes('creditsChanged')], [false, 0, '', false]); await t.clica(sobe()); await t.clica(t.acha('td-paga')[0]); assert.deepEqual([t.lê('td-feito'), t.pedidos.length, m.fim()], ['You’re on Studio', 1, ['pro', 320, 'pro']]); assert.equal(t.pagina(), 'Done — you are now on Studio. Credits: 320.', 'o aviso da página continua'); assert.equal(t.avisos.filter((a) => a === 'creditsChanged').length, 1, 'o alto da página lê o saldo e o plano novos'); await t.clica(t.botao(/^Close$/)); assert.equal(t.aberta(), false) }
      // a conta não gravou: a frase na caixa e na página, e o mesmo botão termina sem outra pergunta
      { let cai = true; const m = mundo({ conta: base.conta, aoConceder: () => (cai ? { message: 'timeout' } : null) }); base.antes(m); const t = await abre(m, PLANOS, { contaAberta: true }, { troca }); await t.clica(t.botao(/^Switch to Studio$/)); await t.clica(t.acha('td-paga')[0]); const frase = 'Your subscription was switched, but your account has not updated yet. Press the same button again to finish it. You will not be charged twice.'; assert.deepEqual([t.lê('td-texto'), t.pagina()], [frase, frase]); await t.clica(t.botao(/^Close$/)); cai = false; await t.clica(t.botao(/^Switch to Studio$/)); assert.deepEqual([t.aberta(), m.pedidos.length, t.pedidos.at(-1).resume, m.fim()], [false, 1, true, ['pro', 320, 'pro']]) }
      // para o Business, a mesma caixa, com a conta
      { const m = await mundoDe(CASOS['do Creator para o Business'], troca), t = await abre(m, PLANOS, { contaAberta: true }, { troca }); await t.clica(t.botao(/^Switch to Business$/)); assert.deepEqual([t.caixa().props['data-jeito'], t.perguntas.length, t.lê('td-paga')], ['conta', 0, 'Pay $74.50 and switch']); await t.clica(t.acha('td-paga')[0]); assert.deepEqual([t.lê('td-feito'), t.lê('td-hoje td-saldo'), m.fim()], ['You’re on Business', '500 credits ready to use', ['business', 500, 'business']]) }
    }
    if (vê(AVISO)) {
      const props = { surface: 'teste', topup: true, onDone: (saldo) => globalThis.window.dispatchEvent({ type: 'saldo ' + saldo }) }, botao = (t) => t.aba.um((p) => p['data-kineo'] === 'subscriber-upgrade-switch', 'o botão do aviso')
      // o fim é "Continue my film", que só fecha a caixa. Saber do saldo pode tirar o aviso da tela, e a caixa com ele: a tela o recebe quando a pessoa fecha, uma vez, e só então relê
      { const m = await mundoDe(base, troca), t = await abre(m, AVISO, props, { troca }); await t.clica(botao(t)); assert.deepEqual([t.aberta(), t.perguntas.length], [true, 0]); await t.clica(t.acha('td-paga')[0]); assert.deepEqual([t.lê('td-feito'), t.avisos, t.acha('td-paga')[0].type, t.lê('td-paga'), t.acha('td-fica').length], ['You’re on Studio', [], 'button', 'Continue my film', 0]); assert.match(t.pagina(), /^Done — you are now on Studio\. Balance: 320 credits\./); await t.clica(t.acha('td-paga')[0]); assert.deepEqual([t.aberta(), t.avisos, m.pedidos.length], [false, ['saldo 320', 'creditsChanged'], 1]) }
      for (const [nome, faz] of [['Escape', (t) => t.escape()], ['clique fora', (t) => t.aperta('fundo')]]) { const m = await mundoDe(base, troca), t = await abre(m, AVISO, props, { troca }); await t.clica(botao(t)); await t.clica(t.acha('td-paga')[0]); await faz(t); assert.deepEqual([t.aberta(), t.avisos], [false, ['saldo 320', 'creditsChanged']], nome + ': fechar de outro jeito dá no mesmo') }
      // a conta mudou noutra aba: a frase fica na caixa até a pessoa fechar, e só então o aviso lê de novo
      { const m = await mundoDe(base, troca), t = await abre(m, AVISO, props, { troca }); await t.clica(botao(t)); m.entraOutra('sub_2', { plan: 'pro', video_credits: 320 }); await t.clica(t.acha('td-paga')[0]); assert.ok(t.lê('td-texto').startsWith('The subscription on your account changed')); assert.equal(t.aba.achar((p) => p['data-kind'] === 'switch').length, 1, 'o aviso ainda não leu de novo'); await t.clica(t.botao(/^Close$/)); assert.equal(t.aba.achar((p) => p['data-kind'] === 'switch').length, 0, 'e agora leu: no Studio não há degrau acima'); assert.equal(m.pedidos.length, 0) }
      // sem a caixa, tudo como antes: quem diz como acabou é o aviso, e a tela só segue no botão dele
      { const m = await mundoDe(base, troca), t = await abre(m, AVISO, props, { troca, dialogo: false }); t.responde(true); await t.clica(botao(t)); assert.deepEqual([t.perguntas.length, t.aberta(), m.fim(), t.avisos], [1, false, ['pro', 320, 'pro'], ['creditsChanged']]); await t.clica(t.botao(/^Keep creating →$/)); assert.deepEqual(t.avisos, ['creditsChanged', 'saldo 320']) }
    }
    if (vê(CARTOES)) {
      // os cartões embaixo da caixa em que a pessoa escreve: a mesma pergunta, a tela lê o saldo novo na hora, e o fim só fecha a caixa
      { const m = await mundoDe(base, troca), t = await abre(m, CARTOES, {}, { troca }), sobe = () => t.botao(/^Switch to Studio$/); await t.clica(sobe()); assert.deepEqual([t.aberta(), t.perguntas.length, t.lê('td-paga')], [true, 0, 'Pay $29.50 and switch']); await t.escape(); assert.deepEqual([t.aberta(), t.pedidos.length, t.pagina()], [false, 0, '']); await t.clica(sobe()); await t.clica(t.acha('td-paga')[0]); assert.deepEqual([t.lê('td-feito'), t.pedidos.length, m.fim(), t.pagina(), t.avisos], ['You’re on Studio', 1, ['pro', 320, 'pro'], 'Done — you are now on Studio. Credits: 320.', ['creditsChanged']]); assert.deepEqual([t.acha('td-paga')[0].type, t.lê('td-paga'), t.acha('td-fica').length], ['button', 'Continue my film', 0]); await t.clica(t.acha('td-paga')[0]); assert.deepEqual([t.aberta(), t.avisos.length], [false, 1]) }
      // o cartão recusou: a frase, o saldo de antes, e nada para reler
      { const m = await mundoDe(base, troca); m.cartao.recusa = true; const t = await abre(m, CARTOES, {}, { troca }); await t.clica(t.botao(/^Switch to Studio$/)); await t.clica(t.acha('td-paga')[0]); assert.ok(t.lê('td-texto').startsWith('Your card was declined')); assert.deepEqual([t.lê('td-fica'), t.avisos, m.perfil.plan], ['Close', [], 'basic']); await t.clica(t.botao(/^Close$/)); assert.equal(t.aberta(), false) }
      // descer do Business fica para a renovação
      { const m = mundo({ conta: { plan: 'business', video_credits: 90 } }), t = await abre(m, CARTOES, {}, { troca }); await t.clica(t.botao(/^Switch to Studio$/)); assert.deepEqual([t.perguntas.length, t.caixa().props['data-jeito']], [0, 'texto']); await t.clica(t.acha('td-paga')[0]); assert.deepEqual([t.lê('td-texto'), t.lê('td-paga'), m.agendado.length], ['Done — you move to Studio on January 22, 2027. Until then you keep Business.', 'Continue my film', 1]); await t.clica(t.acha('td-paga')[0]); assert.equal(t.aberta(), false) }
    }
  },
  // toda língua tem todos os textos, e em cada uma a caixa diz os números da pergunta daquela língua
  // a pessoa sai da tela enquanto a conta carrega, e a resposta chega depois: nenhuma pergunta, nem a do navegador, e nada é pedido
  saiu: async (troca) => {
    for (const [arquivo, props, qual, c] of PORTAS) { if (troca && [PLANOS, AVISO, CARTOES].includes(troca[1]) && troca[1] !== arquivo) continue
      const nome = `${arquivo}, ${c.conta.plan} ${qual}`, m = await mundoDe(c, troca), t = await abre(m, arquivo, props, { troca }), espera = porta(); t.responde(true); t.segura = espera; await t.clica(t.botao(qual)); assert.deepEqual([t.aberta(), t.perguntas.length], [false, 0], nome + ': a conta ainda carrega')
      await t.aba.desmontar(); espera.abre(); await t.assenta(); assert.deepEqual([t.perguntas.length, t.pedidos.length, m.pedidos.length, m.perfil.plan], [0, 0, 0, c.conta.plan], nome + ': quem saiu não é perguntado')
      // e quem ficou é
      t.segura = null; const fica = await abre(m, arquivo, props, { troca }); await fica.clica(fica.botao(qual)); assert.deepEqual([fica.aberta(), fica.perguntas.length], [true, 0], nome) }
  },
  // a pergunta aberta às 23:59 e o sim às 00:01, na hora de Londres, que é a da data mostrada
  virada: async (troca) => {
    for (const para of ['pro', 'business']) {
      const c = CASOS[para === 'pro' ? 'usou parte dos créditos' : 'do Creator para o Business'], DO_DIA = 86_400_000, meiaNoite = (m) => Math.ceil(m.hora.agora / DO_DIA) * DO_DIA, dia = (ms) => new Date(ms + 30 * DO_DIA).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
      const m = await mundoDe(c, troca), virou = meiaNoite(m); m.hora.agora = virou - MIN; const t = await soCaixa(m, para, { troca }); assert.ok(t.lê('td-depois').includes(dia(virou - MIN)), para + ': a data que ela lê'); m.hora.agora = virou + MIN
      await t.clica(t.acha('td-paga')[0]); assert.deepEqual([t.pedidos.length, m.pedidos.length, m.avisos.length, m.perfil.plan, m.perfil.video_credits, t.lê('td-texto'), t.acha('td-paga').length], [1, 0, 0, 'basic', c.tinha, 'Your plan changed after this page was opened, so nothing was done now. Check the plan and confirm again.', 0], para + ': o dia virou, e nada foi cobrado'); await t.clica(t.botao(/^Close$/))
      // de novo: a data nova, o mesmo valor, e o sim dela cobra uma vez, na data que ela leu
      const de = await soCaixa(m, para, { troca }); assert.ok(de.lê('td-depois').includes(dia(virou + MIN)) && !de.lê('td-depois').includes(dia(virou - MIN)), para + ': a data nova'); assert.equal(de.lê('td-paga'), `Pay ${dolar(c.hoje)} and switch`); m.hora.agora += 20 * MIN; await de.clica(de.acha('td-paga')[0]); assert.deepEqual([m.pedidos.length, m.avisos.map((f) => f.amount_paid), m.perfil.plan], [1, [c.hoje], para], para + ': no mesmo dia, o sim vale'); assert.equal(dia((m.sub.current_period_end - 30 * DIA) * 1000), dia(virou + MIN), para + ': e o mês acaba no dia que ela leu')
    }
  },
  linguas: async (troca) => {
    const L = (lang) => createOfflineLoader({ source: (a, f) => (troca?.[1] === a ? le(a, troca) : f), globals: { document: { documentElement: { lang } } } }), C = L('en')(CONTA), T = L('en')(TEXTOS), tabela = JSON.parse(le(LINGUAS, troca)), he = {}; new Function('exports', le(HEBRAICO, troca).replace(/^export const DICT[^=]*=/m, 'exports.DICT ='))(he)
    const tem = Object.entries(tabela).filter(([, f]) => f[T.PLAN_SWITCH_COPY.offPart]).map(([l]) => l), series = JSON.parse(fs.readFileSync('lib/ui/seriesCopy.json', 'utf8')), marcas = (s) => (s.match(/\{[a-z]+\}/g) ?? []).sort().join(); assert.equal(tem.length, 16); assert.ok(he.DICT[T.PLAN_SWITCH_COPY.offPart]); const novas = Object.values(C.CAIXA_DA_TROCA_COPY); assert.equal(novas.length, 19); assert.equal(new Set(novas).size, 19)
    const dicionario = (l) => (l === 'he' ? he.DICT : tabela[l]); for (const l of [...tem, 'he']) for (const f of novas) { const d = dicionario(l)[f]; assert.ok(d, l + ': ' + f); assert.equal(marcas(d), marcas(f), l + ': ' + f); assert.equal(d === f, l === 'en', l + ': ' + f) }
    for (const l of [...tem, 'he']) for (const f of Object.values(C.CAIXA_DA_TROCA_DE_SEMPRE)) assert.ok(l === 'en' || dicionario(l)[f] || series[l]?.[f], l + ': ' + f)
    const previa = { direction: 'upgrade', from: 'basic', currency: 'usd', chargedNowMinor: 2950, monthlyMinor: 3900, creditsAfterPayment: 245, creditsTotal: 320, renewsAt: '2027-01-26T21:00:00.000Z', off: { minor: 950, by: 'credits', used: 75, quota: 150 }, creditsPerMonth: 0, effectiveAt: null }, soNumeros = (t) => [...new Set(t.match(/(?:R\$ ?|\$)\d+[.,]\d\d|\d+/g))].sort()
    for (const l of [...tem, 'he']) for (const [nome, p] of [['parte', previa], ['tudo', { ...previa, chargedNowMinor: 3900, off: { minor: 0, by: 'credits', used: 150, quota: 150 } }], ['dias', { ...previa, off: { ...previa.off, by: 'days' } }], ['paga', { ...previa, alreadyPaid: true, chargedNowMinor: 0, renewsAt: null, off: null }]]) {
      const M = L(l), K = M(CONTA), S = M(TEXTOS), ui = (f) => (l === 'en' ? f : dicionario(l)[f] ?? f), frase = S.businessSwitchConfirmText(p, 'Studio', ui), c = copia(K.caixaDaTroca({ from: 'basic', to: 'pro', planName: 'Studio', preview: p }, frase, ui)), data = S.switchDateLabel(p.renewsAt), proxima = c.proxima?.map((x) => x.texto).join('') ?? ''
      const escrito = [c.titulo, c.hoje.valor, c.hoje.aoLado, ...c.linhas.flatMap((x) => [x.nome, x.porque ?? '', x.valor]), c.nada ?? '', String(c.creditos.mais), String(c.creditos.total), proxima, c.sim.map((x) => x.texto).join(''), c.nao].join(' | ')
      if (nome === 'paga') assert.deepEqual(soNumeros(escrito), ['$0.00', '245', '320'], l + ' ' + nome); else { assert.deepEqual(soNumeros(escrito), soNumeros(frase), l + ' ' + nome); assert.ok(proxima.includes(data) && frase.includes(data), l + ': a data da pergunta'); assert.doesNotMatch(proxima, /\.\./, l); assert.deepEqual(c.proxima.filter((x) => x.forte).map((x) => x.texto).sort(), ['$39.00', data].sort(), l + ': o preço e a data em destaque') }
      assert.doesNotMatch(escrito, /\{|\}/, l); assert.ok(escrito.includes('Studio') && (nome === 'paga' || escrito.includes('Creator')), l + ': nome de plano não se traduz'); if (l !== 'en') for (const f of novas) assert.equal(escrito.split(' | ').includes(f), false, l + ' em inglês: ' + f)
    }
  },
  // as cartas e a folha de estilo
  desenho: async (troca) => {
    const K = createOfflineLoader({ source: (a, f) => (troca?.[1] === a ? le(a, troca) : f) }), C = K(CONTA), cartas = K('lib/cartasDosPlanos.ts').CARTAS, ordem = ['starter', 'basic', 'pro', 'business'], doPlano = (t) => cartas[t === 'business' ? 'pro' : t].filmes
    for (const de of [null, ...ordem]) for (const para of ordem) if (de !== para) {
      const l = copia(C.lequeDaTroca(de, para)), nome = `${de} → ${para}`, desce = de && ordem.indexOf(para) < ordem.indexOf(de), ficam = l.filter((c) => c.chega === null), chegam = l.filter((c) => c.chega !== null); assert.equal(new Set(l.map((c) => c.filme)).size, l.length, nome); for (const { filme } of l) for (const f of ['webp', 'mp4']) assert.ok(fs.existsSync(`public/home-zero/ideias/${filme}.${f}`), filme + '.' + f); assert.ok(doPlano(para).includes(l[0].filme), nome + ': a da frente é do plano novo')
      if (desce) { assert.equal(chegam.length, 0, nome + ': descer não ganha carta'); assert.ok(l.every((c) => doPlano(para).includes(c.filme))); continue }
      assert.equal(ficam.length, de ? 3 : 0, nome); assert.ok(ficam.every((c) => doPlano(de).includes(c.filme)), nome + ': as que ficam são as que ela já tinha'); assert.ok(chegam.every((c) => doPlano(para).includes(c.filme)), nome); assert.equal(l[0].chega, Math.max(...chegam.map((c) => c.chega)), nome + ': a da frente chega por último')
    }
    assert.deepEqual(copia(C.lequeDaTroca('basic', 'pro')).map((c) => [c.filme, c.chega]), [['farol', 6], ['raposinha', null], ['neve', null], ['manta', null], ['vulcao', 0], ['robo', 1], ['aguia', 2], ['mergulho', 3], ['penhasco', 4]], 'o desenho aprovado, com as três do Creator que ficam')
    // só a da frente mostra o filme, e só para quem deixa o movimento ligado
    for (const calmo of [false, true]) { const t = await soCaixa(await mundoDe(CASOS['usou parte dos créditos'], troca), 'pro', { troca, calmo }), filmes = t.aba.achar((p, tipo) => tipo === 'video').map((n) => n.props.src); assert.deepEqual(filmes, calmo ? [] : ['/home-zero/ideias/farol.mp4']); const fotos = t.aba.achar((p) => p.className === 'td-carta'); assert.deepEqual([fotos.length, fotos.filter((c) => c.props['data-nova'] === '').length, fotos[0].props.style.zIndex], [9, 6, 9]) }
    const css = le(CSS, troca), celular = css.slice(css.indexOf('@media (max-width:760px)'), css.indexOf('/* Da direita para a esquerda')); for (const [nome, regra] of [['o botão fica preso embaixo', /\.td-acoes \{ position:sticky;[^}]*bottom:0;/], ['menos movimento', /@media \(prefers-reduced-motion:reduce\) \{ \.td-carta\[data-nova\], \.td-barra i \{ animation:none; \} \}/], ['a seta vira', /html\[dir=rtl\] \.td-rota svg \{ transform:scaleX\(-1\); \}/], ['o lado da conta rola', /\.td-lado \{[^}]*overflow-x:hidden; overflow-y:auto;/], ['a página não rola por baixo', /html:has\(\.td\[open\]\), html:has\(\.td\[open\]\) body \{ overflow:hidden; \}/], ['fechada, a caixa não aparece', /\.td\[open\] \{ display:grid;/]]) assert.match(css, regra, nome)
    assert.match(celular, /\.td \{[^}]*max-height:96dvh;[^}]*overflow-x:hidden; overflow-y:auto;/, 'no celular ela rola inteira'); assert.doesNotMatch(css.replace(/\.td\[open\] \{[^}]*\}/g, ''), /^\s*\.td \{[^}]*display:/m, 'display só com a caixa aberta'); for (const [, px] of css.matchAll(/font-size:(\d+)px/g)) assert.ok(Number(px) >= 14, 'letra de ' + px + ' px'); assert.doesNotMatch(le(CAIXA, troca) + le(CONTA, troca), /[$€£]\s?\d|R\$/, 'nenhum preço escrito à mão')
  },
}

const contraprovas = [
  ['o valor grande é a mensalidade', CONTA, 'hoje = numeros ? dinheiro(numeros.chargedNowMinor) : null', 'hoje = numeros ? dinheiro(numeros.monthlyMinor) : null', 'numeros'],
  ['a conta aparece sem fechar', CONTA, 'p.chargedNowMinor === p.monthlyMinor - (sai?.minor ?? 0)', '(true as boolean)', 'numeros'],
  ['quem usou tudo lê um desconto de zero', CONTA, 'porque && porque !== PLAN_SWITCH_COPY.offNone && p?.off', 'porque && p?.off', 'numeros'],
  ['quem usou tudo não lê por quê', CONTA, 'numeros?.off && porque === PLAN_SWITCH_COPY.offNone ?', '(false as boolean) && numeros?.off && porque ?', 'numeros'],
  ['os dias viram créditos usados', CONTA, "sai.by === 'days' ? ui(C.daysLeft) : ", '', 'numeros'],
  ['o total esquece o que ela já tinha', CONTA, 'numeros.creditsTotal ?? numeros.creditsAfterPayment : 0', 'numeros.creditsAfterPayment : 0', 'numeros'],
  ['quem já pagou lê que vai pagar', CONTA, "p?.alreadyPaid ? 'paga' : ", '', 'numeros'],
  ['o Business volta a ter só o texto', CONTA, "fecha ? 'conta'", "fecha && to !== 'business' ? 'conta'", 'numeros'],
  ['o texto perde o motivo', CONTA, 'texto.split(/\\n{2,}/)', 'texto.split(/\\n{2,}/).slice(0, 1)', 'numeros'],
  ['o segundo botão promete o plano novo', CONTA, 'diz(C.keep, { plan: de })', 'diz(C.keep)', 'numeros'],
  ['a pergunta não leva a prévia', TEXTOS, 'planName: input.planName, preview: preview?.upgrade ?? null }', 'planName: input.planName, preview: null }', 'numeros'],
  ['a troca não espera a resposta', TEXTOS, 'if (!(await input.confirm(planSwitchConfirmText(', 'if (!(input.confirm(planSwitchConfirmText(', 'desistir'],
  ['a do Business não espera a resposta', TEXTOS, 'if (!(await input.confirm(businessSwitchConfirmText(', 'if (!(input.confirm(businessSwitchConfirmText(', 'telas'],
  ['Escape paga', CAIXA, 'onCancel={(e) => { e.preventDefault(); sai() }}', 'onCancel={(e) => { e.preventDefault(); paga() }}', 'desistir'],
  ['clicar fora não fecha', CAIXA, 'if (e.target === e.currentTarget && foraDaCaixa.current) sai()', '', 'desistir'],
  ['arrastar para fora fecha', CAIXA, ' && foraDaCaixa.current) sai()', ') sai()', 'desistir'],
  ['a janela de baixo ouve o Escape', CAIXA, 'onKeyDown={(e) => e.stopPropagation()}', 'onKeyDown={() => {}}', 'desistir'],
  ['o foco não vai para o título', CAIXA, '    titulo.current?.focus({ preventScroll: true })\n', '', 'desistir'],
  ['a caixa sai no meio do pagamento', CAIXA, "if (agora.current?.fase === 'trocando') return; janela", 'janela', 'pagar'],
  ['a caixa fecha depois do clique', CAIXA, "poe({ ...agora.current, fase: 'trocando' }); responde(true)", 'poe(null); responde(true)', 'pagar'],
  ['o erro não aparece na caixa', CAIXA, "fase: 'erro', texto: ui(planSwitchErrorText(fim.error))", "fase: 'erro', texto: ''", 'pagar'],
  ['a descida marcada diz que já mudou', CAIXA, "fim.tier !== a.pedido.to && 'notice' in fim ? fim.notice : ''", "''", 'pagar'],
  ['o fim não diz o saldo', CAIXA, "feito && typeof aberta.saldo === 'number' && ", 'false && ', 'pagar'],
  ['a página de planos não conta como acabou', PLANOS, "    setSwitching(null)\n    mostraComoAcabou(result)\n    if (result.status === 'cancelled') return\n    setUnfinishedSwitch", "    setSwitching(null)\n    if (result.status === 'cancelled') return\n    setUnfinishedSwitch", 'telas'],
  ['o Business não conta como acabou', PLANOS, "    mostraComoAcabou(result)\n    if (result.status === 'cancelled') return\n    if (result.status === 'done') setPlanSwitch", "    if (result.status === 'cancelled') return\n    if (result.status === 'done') setPlanSwitch", 'telas'],
  ['o alto da página de planos fica com o plano velho', PLANOS, "    if (result.status === 'done') window.dispatchEvent(new Event('creditsChanged'))\n", '', 'telas'],
  ['a página de planos volta à caixa do navegador', PLANOS, 'ui: pricingText,\n      confirm: (text, asked) => caixaDaTroca.current?.pergunta(text, asked) ?? false,', 'ui: pricingText,\n      confirm: (text) => window.confirm(text),', 'telas'],
  ['a tela recebe o saldo antes de a pessoa ver', AVISO, 'if (await caixaDaTroca.current?.termina(result)) onDone?.(result.credits)', 'void caixaDaTroca.current?.termina(result); onDone?.(result.credits)', 'telas'],
  ['a tela não recebe o saldo', AVISO, 'if (await caixaDaTroca.current?.termina(result)) onDone?.(result.credits)', 'await caixaDaTroca.current?.termina(result)', 'telas'],
  ['sem a caixa, a tela segue sem dizer como acabou', AVISO, 'if (await caixaDaTroca.current?.termina(result)) onDone', 'await caixaDaTroca.current?.termina(result); onDone', 'telas'],
  ['o fim do aviso leva para outra página', AVISO, 'porta={caixaDaTroca} noMeioDoFilme />', 'porta={caixaDaTroca} />', 'telas'],
  ['o fim dos cartões leva para outra página', CARTOES, 'porta={caixaDaTroca} noMeioDoFilme />', 'porta={caixaDaTroca} />', 'telas'],
  ['os cartões não avisam o saldo novo', CARTOES, "    if (result.status === 'done') window.dispatchEvent(new Event('creditsChanged'))\n", '', 'telas'],
  ['os cartões voltam à caixa do navegador', CARTOES, 'ui: ui,\n      confirm: (text, asked) => caixaDaTroca.current?.pergunta(text, asked) ?? false,', 'ui: ui,\n      confirm: (text) => window.confirm(text),', 'telas'],
  ['nos cartões, a descida do Business volta à caixa do navegador', CARTOES, 'ref: planSwitch.ref, ui, confirm: (text, asked) => caixaDaTroca.current?.pergunta(text, asked) ?? false })', 'ref: planSwitch.ref, ui, confirm: (text) => window.confirm(text) })', 'telas'],
  ['o aviso lê de novo por cima do erro', AVISO, '    await caixaDaTroca.current?.termina(result)\n    if (planSwitchNeedsRefresh', '    void caixaDaTroca.current?.termina(result)\n    if (planSwitchNeedsRefresh', 'telas'],
  ['a página de planos pergunta a quem já saiu', PLANOS, 'ui: pricingText,\n      confirm: (text, asked) => caixaDaTroca.current?.pergunta(text, asked) ?? false,', 'ui: pricingText,\n      confirm: (text, asked) => caixaDaTroca.current?.pergunta(text, asked) ?? window.confirm(text),', 'saiu'],
  ['o Business pergunta a quem já saiu', PLANOS, 'ui: pricingText, confirm: (text, asked) => caixaDaTroca.current?.pergunta(text, asked) ?? false })', 'ui: pricingText, confirm: (text, asked) => caixaDaTroca.current?.pergunta(text, asked) ?? window.confirm(text) })', 'saiu'],
  ['o aviso pergunta a quem já saiu', AVISO, 'confirm: (text, asked) => caixaDaTroca.current?.pergunta(text, asked) ?? false,', 'confirm: (text, asked) => caixaDaTroca.current?.pergunta(text, asked) ?? window.confirm(text),', 'saiu'],
  ['os cartões perguntam a quem já saiu', CARTOES, 'ui: ui,\n      confirm: (text, asked) => caixaDaTroca.current?.pergunta(text, asked) ?? false,', 'ui: ui,\n      confirm: (text, asked) => caixaDaTroca.current?.pergunta(text, asked) ?? window.confirm(text),', 'saiu'],
  ['nos cartões, o Business pergunta a quem já saiu', CARTOES, 'ref: planSwitch.ref, ui, confirm: (text, asked) => caixaDaTroca.current?.pergunta(text, asked) ?? false })', 'ref: planSwitch.ref, ui, confirm: (text, asked) => caixaDaTroca.current?.pergunta(text, asked) ?? window.confirm(text) })', 'saiu'],
  ['o servidor cobra mesmo com a data virada', ROTA, ' || renewsAt.slice(0, 10) !== seen?.renews) return confirmAgain()', ') return confirmAgain()', 'virada'],
  ['o servidor compara a hora, e não o dia', ROTA, 'balance: input.balanceRead, renews: renewsAt.slice(0, 10) }', 'balance: input.balanceRead, renews: renewsAt }', 'virada'],
  ['falta um texto em alemão', LINGUAS, '"Neue Credits sofort"', '""', 'linguas'],
  ['um texto perde o valor em russo', LINGUAS, '"Заплатить {today} и перейти"', '"Заплатить и перейти"', 'linguas'],
  ['falta um texto em hebraico', HEBRAICO, "  'Credits added now': 'קרדיטים שנוספים עכשיו',\n", '', 'linguas'],
  ['a próxima cobrança sai em inglês para todos', CONTA, 'emPedacos(ui(C.next), {', 'emPedacos(C.next, {', 'linguas'],
  ['o porquê sai em inglês para todos', CONTA, 'const dinheiro = ', "const semLingua = ui; ui = (f) => (f === C.daysLeft ? f : semLingua(f)); const dinheiro = ", 'linguas'],
  ['todas as cartas mostram filme', CAIXA, 'i === 0 && movimento && ', 'movimento && ', 'desenho'],
  ['o filme roda para quem pediu menos movimento', CAIXA, 'i === 0 && movimento && ', 'i === 0 && ', 'desenho'],
  ['quem desce ganha cartas', CONTA, 'if (from && ESCADA.indexOf(to) < ESCADA.indexOf(from)) return', 'if (from && ESCADA.indexOf(to) < 0) return', 'desenho'],
  ['as cartas que ela tinha somem', CONTA, 'doPlano(from).filter((f) => f !== frente).slice(0, FICAM)', '[]', 'desenho'],
  ['o botão de pagar rola para fora da tela', CSS, '.td-acoes { position:sticky;', '.td-acoes { position:static;', 'desenho'],
  ['quem pediu menos movimento vê as cartas voarem', CSS, '.td-carta[data-nova], .td-barra i { animation:none; }', '.td-barra i { animation:none; }', 'desenho'],
]
const [soCena, semContra] = process.argv.slice(2), rodar = Object.keys(cenas).filter((c) => !soCena || c === soCena); assert.ok(rodar.length, 'cena que não existe')
for (const nome of rodar) { try { await cenas[nome]() } catch (e) { e.message = `cena "${nome}": ${e.message}`; throw e } }
let vivas = 0, acusadas = 0; const calada = console.error
const [qual, de] = /^\d\/\d$/.test(semContra ?? '') ? semContra.split('/').map(Number) : [1, 1]
if (semContra !== '0') for (const c of contraprovas.filter((c) => rodar.includes(c[4])).filter((_, i) => i % de === qual - 1)) { console.error = () => {}; try { await cenas[c[4]](c); vivas++; console.log('CONTRAPROVA VIVA: ' + c[0]) } catch (e) { if (/sem âncora única/.test(e.message)) throw e; acusadas++; if (process.env.VER_CONTRAPROVAS) console.log(`· ${c[0]} → ${e.message.replace(/\s+/g, ' ').slice(0, 170)}`) } console.error = calada }
assert.equal(vivas, 0, `${vivas} contraprova(s) sem acusar`)
console.log(`a caixa da troca de plano: ${rodar.length} cenas certas, ${acusadas} contraprovas acusadas`)
process.exit(0)
