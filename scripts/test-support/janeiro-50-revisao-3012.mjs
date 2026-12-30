// JANEIRO-50-3012 — os casos da revisão de dinheiro de 30/12, cada um com um defeito plantado em contraprovasDaRevisao. Quem chama: janeiro-50-prova-3012.mjs.
//   o relógio do aparelho errado · a volta para a aba e o primeiro toque · o link de volta com intro=1 · todo lugar que escreve preço mensal · uma conta só para todas as telas ·
//   os fatos com data (/api/facts e /llms.txt) · quem já pagou e comprou sem entrar · o aviso do dia seguinte e a linha do UPI
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import React from 'react'
import { ACABA, DIA, HORA, PLANOS, REGRA, TELAS, VIRA, aba, relogio, servidor, valores } from './janeiro-50-3012.mjs'
import { RASCUNHO } from './janeiro-50-telas-3012.mjs'
import { lugaresErrados } from './onde-tem-preco-3012.mjs'
const { loader } = createRequire(import.meta.url)('../../docs/recreate-0911/test-recreate.cjs')
const h = React.createElement, ler = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n'), limpo = (t) => String(t).replace(/[\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim()
const V = 'visitante sem conta', A = 'conta antiga, nunca pagou', N = 'conta de 1 h, nunca pagou', PAGOU = 'já pagou uma vez', BR = 'paga em reais (Brasil)', MEIO = VIRA + 14 * DIA
/** Preço cheio solto: o valor de lista sem "then"/"depois" antes. Em janeiro, ao lado de um botão que cobra a metade, ele é mentira. */
const cheioSolto = /(?<!(?:then|depois|sonra) )(?:\$(?:9|19|39)(?:\.00)?(?![\d.,])|R\$ ?(?:44,90|94,90|194,90))/

// ═══ o celular com a hora errada: a tela diz o mesmo que diria com ela certa, porque quem sabe a hora é o servidor ═══
export async function aparelho({ mostra, fala }, { fontes = {}, telas, casos = [[VIRA - 2 * DIA, 10 * DIA], [MEIO, -20 * DIA], [MEIO, 30 * DIA], [MEIO, -49 * DIA], [ACABA + 9 * DIA, -20 * DIA]], gente = [V, A, N, BR] } = {}) {
  let iguais = 0
  for (const [agora, erro] of casos) for (const nome of gente) {
    const [certa, errada] = [await mostra(nome, agora, { telas }), await mostra(nome, agora, { telas, fontes, aparelho: erro })], onde = nome + ' · servidor em ' + new Date(agora).toISOString().slice(0, 10) + ', aparelho em ' + new Date(agora + erro).toISOString().slice(0, 10)
    assert.deepEqual(Object.keys(errada), Object.keys(certa), onde + ': telas que aparecem')
    for (const t of Object.keys(certa)) { assert.deepEqual(errada[t], certa[t], onde + ' · ' + t); iguais++ }
  }
  fala?.('ok · o relógio do aparelho: ' + iguais + ' telas iguais com a hora do celular errada em até 49 dias, para trás e para a frente')
}

// ═══ a volta para a aba, o primeiro toque e a meia-noite, sem recarregar ═══
export async function voltou({ GENTE, fala }, { fontes = {}, so } = {}) {
  const feitas = [], antiga = GENTE[A].quem
  const cena = async (nome, quem, agora, f, o) => { if (so && so !== nome) return; const c = relogio(agora, o), srv = servidor({ pessoa: quem, fontes }); try { await f(c, srv) } finally { c.para() } feitas.push(nome) }
  const botao = async (srv) => { const a = await aba(srv, { fontes, caminho: '/text-to-video-shorts' }); await a.monta(h(a.m('components/BuyCreatorCta').default, { page: 'x' })); return { a, le: () => { const t = limpo(a.texto(a.achar((p) => p['data-kineo'] === 'buy-creator-cta')[0])), v = valores(t); return /for the first month/.test(t) ? v[1] : v[0] } } }
  const planos = async (srv) => { const { a } = await TELAS['planos (/pricing)'].le(srv, { fontes, vivo: true }), um = (id) => limpo(a.texto(a.achar((p) => p['data-testid'] === id)[0] ?? '')); return { a, le: () => ({ preco: valores(a.texto(a.achar((p, t) => t === 'article' && p['data-tier'] === 'basic')[0]))[0], fim: um('monthly-first-month-ended'), relogio: um('monthly-first-month-countdown') }) } }
  const perguntas = (srv) => srv.pedidos.filter((p) => p.startsWith('/api/offers/annual-welcome')).length

  await cena('o botão do plano vira na meia-noite', antiga(VIRA), VIRA - 5_000, async (c, srv) => {
    const { a, le } = await botao(srv); assert.equal(le(), 1330); await c.anda(8_000, a.assenta); assert.equal(le(), 950, 'quem estava com a página aberta vê a metade')
    await c.anda(ACABA - c.agora() - 2_000, async () => {}); await a.assenta(); assert.equal(le(), 950); await c.anda(5_000, a.assenta); assert.equal(le(), 1900); await a.fecha()
  })
  await cena('o botão vira também com a hora do celular errada', antiga(VIRA), VIRA - 5_000, async (c, srv) => { const { a, le } = await botao(srv); assert.equal(le(), 1330); await c.anda(8_000, a.assenta); assert.equal(le(), 950); await a.fecha() }, { aparelho: 3 * DIA })
  for (const [nome, chega] of [['voltou para a aba depois do fim de janeiro', (a) => a.volta(['visibilitychange'])], ['a página voltou do histórico', (a) => a.volta(['pageshow'])], ['a janela ganhou o foco', (a) => a.volta(['focus'])], ['encostou o dedo antes de qualquer timer', (a) => a.encosta()]]) await cena(nome, antiga(ACABA), ACABA - HORA, async (c, srv) => {
    const { a, le } = await planos(srv), b = await botao(srv); assert.deepEqual([le().preco, b.le()], [950, 950])
    window.fetch = globalThis.fetch = () => new Promise(() => {}); c.dorme(6 * HORA); await chega(a); await chega(b.a) // nenhum timer tocou, e o servidor ainda não respondeu
    assert.deepEqual([le().preco, b.le()], [1900, 1900], 'o preço que acabou já saiu'); assert.ok(!le().relogio); await a.fecha(); await b.a.fecha()
  })
  await cena('comprou em outra aba e voltou', antiga(MEIO), MEIO, async (c, srv) => {
    const { a, le } = await planos(srv); assert.equal(le().preco, 950); const antes = perguntas(srv)
    await a.volta(); assert.equal(perguntas(srv), antes, 'acabou de ler: não pergunta de novo'); srv.perfil.has_paid = true; c.dorme(2 * 60_000); await a.volta()
    assert.ok(perguntas(srv) > antes); assert.deepEqual([le().preco, le().fim, le().relogio], [1900, '', ''], 'quem pagou deixa de ver a metade, sem ler que ela acabou'); await a.fecha()
  })
  await cena('filme pronto num computador em que o performance dorme', antiga(ACABA), ACABA - HORA, async (c, srv) => {
    const { a, le } = await TELAS['porta do filme pronto'].le(srv, { fontes, vivo: true }); assert.equal(valores(le())[0], 450)
    const rede = srv.rede; window.fetch = globalThis.fetch = () => new Promise(() => {}); c.dorme(6 * HORA, { parado: true }); await a.volta() // a releitura não respondeu ainda
    assert.equal(valores(le())[0], 900, 'o preço que acabou sai antes de a resposta chegar'); window.fetch = globalThis.fetch = rede; await a.fecha()
  })
  await cena('a linha da home depois de dormir', null, ACABA - HORA, async (c, srv) => {
    const a = await aba(srv, { fontes, caminho: '/' }), L = a.m('components/growth/LinhaDeJaneiro'), le = () => limpo(a.texto(a.achar((p) => p['data-linha-janeiro'] === 'home')[0] ?? ''))
    await a.monta(h(L.JaneiroNaPagina, { valor: { percentOff: 50, msLeft: HORA } }, h(L.default, { lugar: 'home' }))); assert.match(le(), /\$4\.50 in January/)
    c.dorme(6 * HORA); await a.volta(); assert.equal(le(), '', 'janeiro acabou enquanto o computador dormia'); await a.fecha()
  })
  if (!so) fala?.('ok · a volta para a aba: ' + feitas.length + ' cenas (' + feitas.join(', ') + ')')
}

// ═══ as telas que diziam só o preço cheio em janeiro ═══
export async function telasDaRevisao({ mostra, cobra, naHora, GENTE, fala }, { fontes = {}, so } = {}) {
  const novas = Object.keys(TELAS).slice(Object.keys(TELAS).indexOf('biblioteca: depois do 1º filme')).filter((t) => !so || so === t); let vistas = 0
  for (const nome of [A, BR]) { const lidas = await mostra(nome, MEIO, { fontes, telas: novas }), falta = 'versão completa, em reais'
  if (nome === BR && novas.includes(falta)) assert.ok(lidas[falta], falta + ': sem a linha do 1º mês')
  for (const [t, r] of Object.entries(lidas)) {
    for (const p of PLANOS) if (r.textos[p]) { assert.equal(r[p], 50, t + ' · ' + nome + ': ' + r.textos[p].texto); assert.doesNotMatch(r.textos[p].todo ?? r.textos[p].texto, cheioSolto, t + ' · ' + nome + ': preço cheio solto'); assert.doesNotMatch(r.textos[p].todo ?? '', /same price every month/i, t + ': o mesmo preço todo mês deixou de ser verdade'); vistas++ }
    if (r.textos.business) assert.equal(r.textos.business.hoje, 8400, t + ': o Business não tem a metade')
    if (t === 'versão completa, em reais') assert.match(r.textos.starter.texto, /then R\$ 44,90\/month/, 'a renovação em reais junto ao preço de hoje')
  } }
  const daConta = await mostra(A, MEIO, { fontes, telas: novas }), semMetade = await mostra(PAGOU, MEIO, { fontes, telas: novas })
  assert.deepEqual(novas.filter((t) => !daConta[t] && TELAS[t].soMoeda !== 'brl'), [], 'telas que não apareceram para quem nunca pagou')
  for (const [t, r] of Object.entries(semMetade)) for (const p of PLANOS) if (r[p] !== undefined) assert.equal(r[p], 0, t + ': quem já pagou vê a mensalidade')
  if (!so) fala?.('ok · as telas da revisão: ' + novas.length + ' telas, ' + vistas + ' preços, a metade em todas e nenhum preço cheio solto; quem já pagou vê a mensalidade; o Business fica inteiro')
}

// ═══ o link de volta do pagamento traz intro=1 no Starter e no Creator: em janeiro a tela diz o que o caixa cobra ═══
export async function voltas({ cobra, naHora, GENTE, fala }, { fontes = {} } = {}) {
  const casos = [['basic', '&intro=1'], ['starter', '&intro=1'], ['basic', '&intro=1&editor_attempt=' + RASCUNHO], ['starter', '&intro=1&return=wm'], ['basic', '&intro=1&checkout_origin=plan_fit&pf_engine=cinematic_ai&pf_monthly_videos=4&pf_seconds=60&pf_tier=basic&pf_video_id=' + RASCUNHO], ['pro', '']]
  let n = 0
  for (const moeda of ['usd', 'brl']) for (const [tier, mais] of casos) for (const [agora, nome, metade] of [[MEIO, A, true], [MEIO, PAGOU, false], [ACABA + 9 * DIA, A, false]]) {
    const c = relogio(agora), srv = servidor({ pessoa: GENTE[nome].quem(agora), moeda, fontes })
    try {
      const a = await aba(srv, { fontes, caminho: '/checkout/cancelled', busca: '?tier=' + tier + '&billing=monthly' + mais + (moeda === 'brl' ? '&settle=brl' : ''), prepara: (tab) => { for (const p of ['Studio50OfferBanner', 'Offer290RescueCard', 'kidsCartoon/CartoonCheckoutBack', 'checkout/PerguntaSaidaCheckout']) tab.m('components/' + p).default = () => null; tab.m('app/checkout/cancelled/CheckoutCancelObjectionTelemetry').default = () => null } })
      await a.monta(h(a.m('app/checkout/cancelled/page').default)); await a.assenta()
      const t = limpo(a.texto(a.achar((_x, k) => k === 'main')[0])), onde = [moeda, tier + mais.slice(0, 40), nome, new Date(agora).toISOString().slice(0, 10)].join(' · ')
      const hoje = { starter: ['$4.50', 'R$ 22,45'], basic: ['$9.50', 'R$ 47,45'], pro: ['$19.50', 'R$ 97,45'] }[tier][moeda === 'brl' ? 1 : 0]
      if (metade) { assert.ok(t.includes(hoje), onde + ': a tela não diz o que o pagamento cobra hoje (' + hoje + '): ' + t.slice(0, 260)) } else assert.ok(!t.includes(hoje), onde + ': a metade apareceu fora da hora ou da pessoa')
      n++; await a.fecha()
    } finally { c.para() }
  }
  const caixa = await naHora(MEIO, () => cobra({ pessoa: GENTE[A].quem(MEIO) }, 'basic', { mais: '&intro=1' })); assert.equal(caixa.percent, 50, 'e o caixa cobra a metade nesse mesmo link')
  fala?.('ok · a volta do pagamento com intro=1: ' + n + ' voltas (rascunho, marca d’água, plano sob medida; dólar e real)')
}

// ═══ todo lugar que escreve preço mensal, e a conta única por trás deles ═══
export async function lugares({ mostra, fala }, { fontes = {}, soListas } = {}) {
  const { carrega } = servidor({ fontes }), { erros, contagem: n } = lugaresErrados({ fontes, telas: Object.keys(TELAS), valorDe: (m, k) => carrega(m)[k] })
  assert.deepEqual(erros, [], 'lugares com preço mensal')
  if (soListas) return
  // a conta do 1º mês trocada por outra (40% do cheio): todas as telas com preço mudam juntas, então nenhuma faz conta própria
  const outra = { ...fontes, [REGRA]: ler(REGRA).replace(/(export function monthlyFirstMonthMinor\([^)]*\)[^{]*\{)/, '$1 return Math.round(fullMinor * 0.4)\n ') }; assert.notEqual(outra[REGRA], ler(REGRA))
  const seguem = new Set()
  for (const nome of [V, A, BR]) for (const [t, r] of Object.entries(await mostraSemConferir(mostra, nome, outra))) for (const p of PLANOS) if (r[p]?.hoje) { assert.equal(r[p].hoje, Math.round(r[p].cheio * 0.4), t + ' · ' + nome + ' · ' + p + ' não usa a conta única: ' + r[p].texto); seguem.add(t) }
  const comPreco = Object.keys(TELAS).filter((t) => !['barra do topo', 'caixa de presente'].includes(t)); assert.deepEqual(comPreco.filter((t) => !seguem.has(t)), [], 'telas que não seguiram a conta')
  fala?.('ok · todo lugar que escreve preço mensal: ' + n.passa + ' telas passam pela regra, ' + n.fixa + ' páginas fixas dizem a mensalidade sem botão de compra, ' + n.fora + ' ficam de fora com o motivo conferido, ' + n.semUso + ' sem uso, ' + n.servidor + ' rotas; e ' + seguem.size + ' telas mudam juntas quando a conta muda')
}
/** O que cada tela mostra, sem exigir que o preço e o percentual escrito batam (aqui a conta foi trocada de propósito). */
async function mostraSemConferir(mostra, nome, fontes) {
  const fora = {}
  for (const t of Object.keys(TELAS)) { let lido; try { await mostra(nome, MEIO, { fontes, telas: [t], guarda: (_t, _srv, r) => { lido = r } }) } catch (e) { if (e.code !== 'ERR_ASSERTION') throw e } if (lido) { fora[t] = {}; for (const p of PLANOS) if (lido[p]?.hoje) fora[t][p] = { ...lido[p], cheio: (TELAS[t].so !== 'visita' && nome === BR ? { starter: 4490, basic: 9490, pro: 19490 } : { starter: 900, basic: 1900, pro: 3900 })[p] } } }
  return fora
}

// ═══ /api/facts e /llms.txt: um fato com data, verdadeiro em qualquer dia ═══
export async function fatos({ naHora, fala }, fontes = {}) {
  const le = async (f) => { const l = loader({}, f), r = {}; r.json = await l('app/api/facts/route').GET().text(); r.txt = await l('app/llms.txt/route').GET().text(); r.puro = JSON.stringify(l('lib/kineoFacts').getKineoFacts(), null, 2); return r }
  const frase = 'January 2027 offer: people who have never paid get 50% off the first month of a monthly Starter, Creator or Studio plan ($4.50, $9.50, $19.50), from January 1 to January 31, 2027, New York time. Then the regular price.'
  const dias = []; for (const agora of [VIRA - 3 * DIA, MEIO, ACABA + 9 * DIA]) dias.push(await naHora(agora, () => le(fontes)))
  const { json, txt, puro } = dias[0], corpo = JSON.parse(json), { januaryOffer: o, ...resto } = corpo
  assert.ok(dias.every((d) => d.txt.split('\n').filter((l) => /January 2027 offer/.test(l)).join() === '- ' + frase && JSON.stringify(JSON.parse(d.json).januaryOffer) === JSON.stringify(o)), 'o fato é o mesmo em dezembro, janeiro e fevereiro')
  assert.deepEqual([o.summary, o.percentOff, o.startsAt, o.endsAt, o.timeZone, o.billing], [frase, 50, '2027-01-01T05:00:00.000Z', '2027-02-01T05:00:00.000Z', 'America/New_York', 'monthly'])
  assert.deepEqual(o.plans, [{ id: 'starter', name: 'Starter', firstMonthUsd: '$4.50', thenMonthlyUsd: '$9' }, { id: 'basic', name: 'Creator', firstMonthUsd: '$9.50', thenMonthlyUsd: '$19' }, { id: 'pro', name: 'Studio', firstMonthUsd: '$19.50', thenMonthlyUsd: '$39' }]); assert.match(o.appliesTo, /never paid/)
  assert.equal(JSON.stringify(resto, null, 2), puro, 'os campos de hoje não mudam, nem a ordem'); assert.ok(corpo.plans.every((p) => p.firstMonthUsd === null || p.firstMonthUsd === p.monthlyUsd || !/4\.50|9\.50|19\.50/.test(String(p.firstMonthUsd))), 'o preço de cada plano continua o de sempre')
  const sem = await le({ ...fontes, [REGRA]: (fontes[REGRA] ?? ler(REGRA)).replace('JANUARY_2027_LIVE = true', 'JANUARY_2027_LIVE = false') }); assert.equal(sem.json, puro, 'desligado: o JSON de sempre'); assert.equal(txt.replace('- ' + frase + '\n', ''), sem.txt, 'desligado: o texto de sempre; ligado: uma linha a mais')
  for (const f of ['app/api/facts/route.ts', 'app/llms.txt/route.ts', 'lib/billing/januaryOfferFact.ts']) { const s = fontes[f] ?? ler(f); if (f.startsWith('app')) assert.match(s, /export const dynamic = 'force-static'/, f); assert.doesNotMatch(s.split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n'), /Date\.now\(\)|monthlyFirstMonthPercentAt/, f + ': texto fixo, sem hora') }
  // a mesma conta do caixa: se a regra mudar de percentual, o fato muda junto
  const outro = await le({ ...fontes, [REGRA]: (fontes[REGRA] ?? ler(REGRA)).replace('JANUARY_2027_PERCENT_OFF = 50', 'JANUARY_2027_PERCENT_OFF = 40') }), j = JSON.parse(outro.json).januaryOffer; assert.deepEqual([j.percentOff, j.plans[0].firstMonthUsd], [40, '$5.40']); assert.match(outro.txt, /get 40% off the first month[^\n]*\(\$5\.40, \$11\.40, \$23\.40\)/)
  fala?.('ok · os fatos com data: a mesma frase em qualquer dia, em /api/facts (um campo a mais) e em /llms.txt (uma linha a mais); desligado, os dois de sempre')
}

// ═══ quem já pagou e compra sem entrar na conta: leva a metade, e fica contado sem dado pessoal ═══
export async function quemJaPagou({ cobra, naHora, comFontes, h: mundo, fala }, fontes = {}) {
  await comFontes(fontes, () => naHora(MEIO, async () => {
    const compra = async (perfil, email, mexe) => {
      const c = await cobra({ pessoa: null, stripe: (env) => { if (perfil) env.db.seedUser({ email, createdAt: new Date(MEIO - 200 * DIA).toISOString(), profile: perfil }); mexe?.(env) } }, 'basic'), pago = c.env.stripe.pay(c.id, { email })
      const e = await mundo.deliver(c.env, 'checkout.session.completed', pago); return { c, pago, status: e.res.status, id: e.eventId, contados: () => c.env.db.events('guest_first_month_returning_payer'), perfil: () => c.env.db.rows('profiles').find((p) => p.email === email) }
    }
    const voltou = await compra({ has_paid: true, plan: 'free', is_pro: false, video_credits: 0 }, 'voltou@exemplo.test')
    assert.deepEqual([voltou.c.percent, voltou.status, voltou.perfil().plan, voltou.contados().length], [50, 200, 'basic', 1], 'é cliente voltando: leva a metade, recebe o plano e é contado')
    const [e] = voltou.contados(); assert.equal(e.user_id, null); assert.deepEqual(e.metadata, { source: 'stripe_webhook', tier: 'basic', currency: 'usd', amount_total: 950, plan_active: false }); assert.doesNotMatch(JSON.stringify(e), /exemplo\.test|cs_|cus_|sub_/, 'nada que diga quem é')
    await mundo.deliver(voltou.c.env, 'checkout.session.completed', voltou.pago); assert.equal(voltou.contados().length, 1, 'a reentrega não conta de novo')
    for (const [quem, perfil] of [['nova@exemplo.test', null], ['antiga@exemplo.test', { has_paid: false, plan: 'free' }]]) { const n = await compra(perfil, quem); assert.deepEqual([n.status, n.contados().length], [200, 0], quem + ': nunca tinha pago, não conta') }
    // o assinante ativo: como já é hoje, cobrado e avisado, sem mexer no plano dele; agora também contado
    const ativo = await compra({ has_paid: true, is_pro: true, plan: 'pro', stripe_subscription_id: null, video_credits: 50 }, 'ativo@exemplo.test')
    assert.deepEqual([ativo.status, ativo.perfil().plan, ativo.perfil().video_credits, ativo.contados()[0]?.metadata.plan_active, ativo.c.env.db.events('guest_checkout_conflict')[0]?.metadata.conflict], [200, 'pro', 50, true, 'manual_paid_access']); assert.ok(ativo.c.env.founderAlerts.some((a) => a.kind === 'guest_conflict'), 'o aviso à casa')
    // a contagem falha: a compra paga segue
    const semBanco = await compra({ has_paid: true, plan: 'free', is_pro: false, video_credits: 0 }, 'sem.banco@exemplo.test', (env) => env.db.fail('events', 'insert', { code: '08006', message: 'down' }, 1, (rows) => [rows].flat().some((r) => r.name === 'guest_first_month_returning_payer')))
    assert.deepEqual([semBanco.status, semBanco.perfil().plan, semBanco.contados().length], [200, 'basic', 0], 'sem a contagem, o plano entra do mesmo jeito')
  }))
  assert.ok(/'guest_first_month_returning_payer'/.test(fontes['app/api/events/route.ts'] ?? ler('app/api/events/route.ts')), 'o navegador não inventa esta contagem')
  fala?.('ok · quem já pagou e comprou sem entrar: leva a metade, recebe o plano e vira um evento sem conta, e-mail nem sessão; o assinante ativo segue como hoje')
}

// ═══ os dois detalhes: o aviso do dia seguinte e a linha do UPI ═══
export async function detalhes({ cobra, comFontes, GENTE, conta, fala }, fontes = {}) {
  await comFontes(fontes, async () => {
    // abriu a página de pagamento no fim de janeiro, não pagou, e volta de madrugada ou de tarde no dia seguinte
    for (const [quem, idade] of [['conta de 3 h na virada', 3 * HORA], ['conta de 25 dias', 25 * DIA]]) {
      const c = relogio(ACABA - 2 * HORA)
      try {
        const r = await cobra({ pessoa: conta(idade - 2 * HORA)(c.agora()) }, 'starter'); assert.equal(r.percent, 50); await c.anda(7 * HORA); await r.deNovo()
        const t = r.env.stripe.calls.filter((x) => x.op === 'checkout.sessions.create').at(-1).params.custom_text.submit.message
        assert.match(t, /^The January offer \(50% off the first month\) ended on January 31\. The regular monthly price now applies\./, quem + ': ' + t); assert.doesNotMatch(t, /3 hours/)
      } finally { c.para() }
    }
    // a conta nova de fevereiro, com as 3 h dela: o aviso de sempre
    const c = relogio(ACABA + 5 * DIA); try { const r = await cobra({ pessoa: conta(HORA)(c.agora()) }, 'starter'); assert.equal(r.percent, 30); await c.anda(6 * HORA); await r.deNovo(); assert.match(r.env.stripe.calls.filter((x) => x.op === 'checkout.sessions.create').at(-1).params.custom_text.submit.message, /^Your 30% first-month discount expired after 3 hours\./) } finally { c.para() }
  })
  const india = { campaign: 'x', endsAt: '', plans: PLANOS.map((tier) => ({ tier, sku: tier, priceLabel: '₹499', taxLabel: 'incl. GST', credits: 40 })) }
  for (const [agora, quer] of [[MEIO, 'Pay ₹499/month with UPI at the regular price →'], [ACABA + 9 * DIA, 'Pay ₹499/month with UPI →']]) {
    const c = relogio(agora)
    try { const srv = servidor({ pessoa: GENTE[A].quem(agora), upi: true, india, fontes }), { a } = await TELAS['planos (/pricing)'].le(srv, { fontes, vivo: true }); assert.equal(limpo(a.texto(a.achar((p) => p['data-testid'] === 'india-upi-starter')[0] ?? '')), quer); await a.fecha() } finally { c.para() }
  }
  fala?.('ok · os detalhes: o aviso do dia seguinte diz que janeiro acabou, e o UPI em rúpias diz que é o preço regular')
}

// ═══ o pagamento guardado: o link de dezembro não cobra o cheio de quem hoje paga a metade ═══
/** A sessão que a rota de compra acabou de abrir, com os campos que a Stripe devolve na leitura; `muda` = o que aconteceu com ela depois. */
export function guarda(c, muda = {}) {
  const s = c.env.stripe.sessionStore.get(c.id), id = 'cs_test_guardada' + String(c.id).replace(/[^A-Za-z0-9]/g, '')
  c.env.stripe.sessionStore.delete(c.id); c.env.stripe.sessionStore.set(id, Object.assign(s, { id, url: 'https://checkout.stripe.com/c/pay/' + id, created: Math.floor(Date.now() / 1000), amount_subtotal: c.cheio, expires_at: c.sessao.expires_at, success_url: c.sessao.success_url, cancel_url: c.sessao.cancel_url }, muda))
  c.navegador.cookies.kineo_checkout_session = id
  for (const x of c.env.stripe.subscriptionStore.values()) x.metadata = { supabase_user_id: c.navegador.userId, ...x.metadata } // a assinatura antiga é desta conta
  return s
}
/** O aviso "você tem um pagamento guardado" e o clique nele, pela rota de verdade. */
export async function pedeRetomada(mundo, c, caminho = '/api/stripe/checkout/resume') {
  const { GET } = c.env.world.load('app/api/stripe/checkout/resume/route.ts'), u = mundo.ORIGIN + caminho, r = await mundo.requestBrowser.run(c.navegador, () => GET(mundo.fakeReq(u, { cookies: c.navegador.cookies })))
  return caminho.includes('go=1') ? r.headers.get('location') : r.json()
}
const recuperacao = (t) => ({ status: 'expired', url: null, expires_at: Math.floor(t / 1000) - 60, after_expiration: { recovery: { enabled: true, url: 'https://checkout.stripe.com/c/pay/recuperada', expires_at: Math.floor(t / 1000) + 20 * 86400 } } })
export async function guardado({ h: mundo, cobra, comFontes, GENTE, fala }, { fontes = {}, so } = {}) {
  const semCupom = (env) => { const le = env.stripe.coupons.retrieve; env.stripe.coupons.retrieve = async (id) => { if (/HOLIDAY|MONTHLY_3H/.test(id)) throw new Error('down'); return le(id) } }, feitas = []
  const cena = async (nome, abriu, o, f) => { if (so && so !== nome) return; const c = relogio(abriu); try { const r = await cobra({ pessoa: (GENTE[o.quem ?? A].quem)(abriu), moeda: o.moeda, stripe: o.cheio ? semCupom : undefined, conta: o.conta }, o.tier ?? 'starter', o); assert.ok(r.sessao, nome + ': o pagamento não abriu'); await f(c, r) } finally { c.para() } feitas.push(nome) }
  /** O que o aviso diz e para onde o clique leva. */
  const aviso = async (r) => { const j = await pedeRetomada(mundo, r); return { ...j, leva: j.available ? await pedeRetomada(mundo, r, j.resumeUrl) : null } }
  const aosPlanos = (a, tier, nome) => { const u = new URL(a.leva); assert.deepEqual([a.destinationKind, a.directUrl, a.firstChargeAmount, u.pathname, u.searchParams.get('tier'), u.searchParams.get('billing'), u.searchParams.get('checkout_resume')], ['internal_retry', null, null, '/pricing', tier, 'monthly', 'review'], nome + ': ' + a.leva) }
  const noLink = (a, s, valor, nome) => assert.deepEqual([a.available, a.destinationKind, a.directUrl, a.leva, a.firstChargeAmount], [true, 'open_session', s.url, s.url, valor], nome)
  await comFontes(fontes, async () => {
    // aberto a preço cheio às 23:50 de 31/12 em Nova York, clicado às 00:10 de 1º/1, com o aviso na tela desde antes da virada
    for (const [moeda, valor] of [['usd', 900], ['brl', 4490]]) await cena('aberto às 23:50 e clicado às 00:10, em ' + moeda, VIRA - 10 * 60_000, { cheio: true, moeda }, async (c, r) => {
      const s = guarda(r), antes = await aviso(r); noLink(antes, s, valor, 'antes da virada, como hoje'); await c.anda(20 * 60_000)
      const clique = new URL(await pedeRetomada(mundo, r, antes.resumeUrl)); assert.deepEqual([clique.pathname, clique.searchParams.get('tier'), clique.searchParams.get('checkout_resume')], ['/pricing', 'starter', 'review'], 'o aviso velho leva aos planos, não ao preço velho nem a uma mensagem de erro')
      aosPlanos(await aviso(r), 'starter', 'o aviso novo')
    })
    await cena('aberto com os 30% e clicado depois da virada', VIRA - 10 * 60_000, {}, async (c, r) => { const s = guarda(r); assert.equal(s.amount_total, 630); await c.anda(20 * 60_000); assert.ok(s.expires_at * 1000 > c.agora()); aosPlanos(await aviso(r), 'starter', '30%') })
    await cena('a recuperação da Stripe em 5 de janeiro', Date.parse('2026-12-20T15:00:00Z'), { tier: 'basic' }, async (c, r) => {
      assert.equal(r.percent, 0, 'em 20/12 não havia oferta'); await c.anda(16 * DIA); const s = guarda(r, recuperacao(c.agora())); s.created = Math.floor((c.agora() - 16 * DIA) / 1000)
      delete r.navegador.cookies.kineo_checkout_session; r.env.db.rows('checkout_abandoned').push({ user_id: r.navegador.userId, stripe_session_id: s.id, tier: 'basic', expired_at: new Date(c.agora() - 15 * DIA).toISOString() })
      aosPlanos(await aviso(r), 'basic', 'recuperação')
    })
    await cena('já está pela metade: segue o link', MEIO, {}, async (c, r) => { const s = guarda(r); assert.equal(s.amount_total, 450); await c.anda(HORA); noLink(await aviso(r), s, 450, 'a metade') })
    await cena('quem já pagou segue o link', VIRA - 10 * 60_000, { quem: PAGOU }, async (c, r) => { const s = guarda(r); await c.anda(20 * 60_000); noLink(await aviso(r), s, 900, 'já pagou') })
    await cena('quem usou a oferta e perdeu a marca segue o link', MEIO, { quem: 'usou e perdeu a marca de pago' }, async (c, r) => { const s = guarda(r); assert.equal(s.amount_total, 900); await c.anda(HORA); noLink(await aviso(r), s, 900, 'o caixa cobra o cheio desta conta') })
    await cena('o plano anual segue o link', VIRA - 10 * 60_000, { anual: true }, async (c, r) => { const s = guarda(r); await c.anda(20 * 60_000); noLink(await aviso(r), s, s.amount_total, 'anual') })
    await cena('1º de fevereiro volta a ser como hoje', ACABA + 10 * 60_000, {}, async (c, r) => { const s = guarda(r); assert.equal(s.amount_total, 900); await c.anda(HORA); noLink(await aviso(r), s, 900, 'fevereiro') })
    // o episódio pago: a volta que já existe para sessão vencida, sem o preço cheio
    await cena('o episódio', VIRA - 10 * 60_000, { cheio: true }, async (c, r) => { const s = guarda(r); s.metadata.intent_campaign = 'library_episode2_upgrade'; s.success_url += '&m1_attempt=' + RASCUNHO; s.cancel_url += '&m1_attempt=' + RASCUNHO; await c.anda(20 * 60_000); const a = await aviso(r); aosPlanos(a, 'starter', 'episódio'); assert.equal(new URL(a.leva).searchParams.get('intent_campaign'), 'library_episode2_upgrade') })
    // o filme completo: a escolha vai junto para os planos, e o pedido refeito em janeiro cobra a metade
    const origem = '77777777-2222-4333-8444-555555555555'; let pedido
    const comPedido = (env, u) => { const S = env.world.load('lib/filmComplete/server.ts'); pedido = S.filmCompleteId(u.id, origem); env.db.rows('events').push({ id: pedido, user_id: u.id, name: 'film15_full_intent', path: '/x', created_at: new Date().toISOString(), metadata: { version: 'upsell_filme15_2610_v1', source_video_id: origem, generation_id: 'filmcomplete-' + pedido, prompt: 'A boat at night', state: 'awaiting_payment', created_at: new Date().toISOString() } }); return '&intent_campaign=film15_full_version&film_complete=' + pedido }
    await cena('o filme completo', VIRA - 10 * 60_000, { cheio: true, conta: comPedido }, async (c, r) => {
      const s = guarda(r); assert.deepEqual([s.amount_total, s.metadata.film_complete_id], [900, pedido]); await c.anda(20 * 60_000); const a = await aviso(r); aosPlanos(a, 'starter', 'filme'); assert.equal(new URL(a.leva).searchParams.get('film_complete'), pedido, 'o pedido do filme vai junto')
      const antes = r.env.stripe.sessionStore.size; await r.deNovo(); const nova = [...r.env.stripe.sessionStore.values()].at(-1); assert.deepEqual([r.env.stripe.sessionStore.size - antes, nova.amount_total, nova.metadata.film_complete_id], [1, 450, pedido], 'o pedido refeito em janeiro cobra a metade')
    })
  })
  if (!so) fala?.('ok · o pagamento guardado: ' + feitas.length + ' cenas (' + feitas.join(', ') + ')')
}

/** [nome, arquivo, de, para, exame]: um defeito por caso da revisão. */
export function contraprovasDaRevisao(ctx) {
  const GANCHO = 'components/pricing/AnnualOfferCountdown.tsx', MES = 'components/pricing/usePrimeiroMes.ts', ANTES = 'lib/billing/previousMonthlyOffer.ts', PRECO = 'lib/billing/precoDoMes3012.ts'
  const torto = (telas, casos, gente = [A]) => (fontes) => aparelho(ctx, { fontes, telas, casos, gente }), aberta = (so) => (fontes) => voltou(ctx, { fontes, so }), guardada = (so) => (fontes) => guardado(ctx, { fontes, so }), tela = (so) => (fontes) => telasDaRevisao(ctx, { fontes, so }), listas = (fontes) => lugares(ctx, { fontes, soListas: true })
  return [
    ['a hora do celular diz se é janeiro', MES, 'return descontoDe(useWelcomeOffers(ativo).monthly)\n', "return descontoDe(useWelcomeOffers(ativo && Date.now() >= Date.parse('2027-01-01T05:00:00Z') && Date.now() < Date.parse('2027-02-01T05:00:00Z')).monthly)\n", torto(['botão das páginas de resposta'], [[MEIO, 30 * DIA]])],
    ['a hora do celular diz se é Natal, nos planos', GANCHO, 'holiday2026Open(m.nowMs)', 'holiday2026Open(Date.now())', torto(['planos (/pricing)'], [[VIRA - 2 * DIA, 10 * DIA]], [V])],
    ['a hora do celular diz se é Natal, na barra', 'components/AnnualWelcomeBar.tsx', 'const holiday = holiday2026Open(m.nowMs)', 'const holiday = holiday2026Open(Date.now())', torto(['barra do topo'], [[VIRA - 2 * DIA, 10 * DIA]], [N])],
    ['a hora do celular diz se é Natal, no filme', 'components/growth/useSameFilmQuote.ts', 'holiday2026Open(serverWindow.nowMs)', 'holiday2026Open(Date.now())', torto(['versão completa'], [[VIRA - 2 * DIA, 10 * DIA]])],
    ['o botão não vira na meia-noite', GANCHO, 'if (monthlyFirstMonthChangesAt(m.endsAtMs))', 'if (false)', aberta('o botão do plano vira na meia-noite')],
    ['quem volta para a aba vê o preço que acabou', GANCHO, '    return aoVoltar(() => {\n      confereAgora()\n', '    return aoVoltar(() => {\n', aberta('voltou para a aba depois do fim de janeiro')],
    ['o histórico não confere', 'lib/ui/aoVoltar3012.ts', "  window.addEventListener('pageshow', naVolta)\n", '', aberta('a página voltou do histórico')],
    ['o foco não confere', 'lib/ui/aoVoltar3012.ts', "  window.addEventListener('focus', naVolta)\n", '', aberta('a janela ganhou o foco')],
    ['o primeiro toque pega o preço velho', 'lib/ui/aoVoltar3012.ts', "  window.addEventListener('pointerdown', toque, true)\n", '', aberta('encostou o dedo antes de qualquer timer')],
    ['quem comprou em outra aba continua vendo a metade', GANCHO, 'if (!lendo && Math.abs(Date.now() - lidaEm) >= RELE_NA_VOLTA_MS) pergunta(true)', 'void pergunta', aberta('comprou em outra aba e voltou')],
    ['o filme conta o tempo só pelo performance', 'components/growth/useSameFilmQuote.ts', 'Math.max(performance.now(), Date.now() - openedAt)', 'performance.now()', aberta('filme pronto num computador em que o performance dorme')],
    ['a biblioteca diz o preço cheio', 'app/(dashboard)/history/HistoryClient.tsx', "const starterPrice = precoDoMes('starter', metade)", "const starterPrice = precoDoMes('starter', 0)", tela('biblioteca: depois do 1º filme')],
    ['a frase ao lado do botão fica com o preço cheio', 'app/(dashboard)/history/HistoryClient.tsx', '<UiLabel> credits each month for </UiLabel>{starterPrice.label}', '<UiLabel> credits each month for </UiLabel>{starterPrice.full}', tela('biblioteca: depois do 1º filme')],
    ['o anúncio diz o preço cheio', 'app/(dashboard)/ads/v2/AdsV2Escolha.tsx', 'monthlyFirstMonthCoversTier(tier) ? percent(tier) : 0', '0', tela('anúncio: planos depois da amostra')],
    ['o Business ganha a metade no anúncio', 'app/(dashboard)/ads/v2/AdsV2Escolha.tsx', 'monthlyFirstMonthCoversTier(tier) ? percent(tier) : 0', 'percent(tier)', tela('anúncio: planos depois da amostra')],
    ['a versão completa em reais fica no preço cheio', 'components/FilmReadyFullVersionUpsell.tsx', "&& quote.currency && sameFilmSpeaks(language)", "&& quote.currency === 'usd' && sameFilmSpeaks(language)", (fontes) => telasDaRevisao(ctx, { fontes, so: 'versão completa, em reais' })],
    ['a versão completa em turco fica no preço cheio', 'components/FilmReadyFullVersionUpsell.tsx', 'quote.remaining() > 0 && !sameFilmSpeaks(language) ? quote.percentOff : 0', '0', tela('versão completa, em turco')],
    ['o botão do filme pronto diz o preço cheio', 'app/(dashboard)/generate/GenerateClient.tsx', 'postVideoCurrency && metadeDeJaneiro > 0 ?', 'postVideoCurrency && false ?', tela('filme pronto: botões do Starter')],
    ['a volta com intro=1 cala a metade', 'app/checkout/cancelled/page.tsx', 'const introAntigo = intro && !(ofertas.janeiro === true && introPrice === null)', 'const introAntigo = intro', (fontes) => voltas(ctx, { fontes })],
    ['uma tela nova escreve o preço por conta própria', 'components/SoraReplacementTable.tsx', "export default function", "'use client'\nexport const x = TIER_PRICES.starter.usd, y = '/api/stripe/checkout?tier=starter'\nexport default function", listas],
    ['uma tela da lista larga a regra', 'components/premiere/FirstFilmWaitOffer.tsx', "  const metade = useMetadeDeJaneiro()\n  const price = currency ? precoDoMes('starter', metade, currency, region) : null\n", "  const price = currency ? formatCheckoutMoney(currency, getTierPrice('starter', currency, region)) : null\n", (fontes) => listas({ ...fontes, 'components/premiere/FirstFilmWaitOffer.tsx': fontes['components/premiere/FirstFilmWaitOffer.tsx'].replace(/import \{ (useMetadeDeJaneiro|precoDoMes) \}[^\n]*\n/g, '') })],
    ['os cartões de promoção voltam sem a regra', 'lib/growth/promoCards.ts', 'PROMO_CARDS_LIVE = false', 'PROMO_CARDS_LIVE = true', listas],
    ['uma tela faz a conta sozinha', PRECO, 'monthlyFirstMonthMinor(minor, percentOff)', 'Math.round(minor * (100 - percentOff) / 100)', (fontes) => lugares(ctx, { fontes })],
    ['o fato perde as datas', 'lib/billing/januaryOfferFact.ts', ', ${dates}. Then the regular price.`', '. Then the regular price.`', (fontes) => fatos(ctx, fontes)],
    ['o fato acaba no dia 1º', 'lib/billing/januaryOfferFact.ts', 'Date.parse(JANUARY_2027_ENDS_AT) - 1, true', 'Date.parse(JANUARY_2027_ENDS_AT), true', (fontes) => fatos(ctx, fontes)],
    ['o fato troca o preço de hoje', 'app/api/facts/route.ts', '{ ...getKineoFacts(), ...(januaryOffer ? { januaryOffer } : {}) }', '{ ...getKineoFacts(), welcomeOffer: januaryOffer, ...(januaryOffer ? { januaryOffer } : {}) }', (fontes) => fatos(ctx, fontes)],
    ['a contagem leva a conta da pessoa', 'app/api/stripe/webhook/route.ts', "              name: GUEST_CHECKOUT_EVENTS.firstMonthReturningPayer,\n              user_id: null,\n", "              name: GUEST_CHECKOUT_EVENTS.firstMonthReturningPayer,\n              user_id: guestOwner.userId,\n", (fontes) => quemJaPagou(ctx, fontes)],
    ['quem nunca pagou também é contado', 'lib/stripe/guestCheckout.ts', "const firstMonthReuse = guestWelcomePromoReuse({", "const firstMonthReuse = session.metadata?.[MONTHLY_FIRST_MONTH_MARKER] === '1' ? 'paid_before' as const : guestWelcomePromoReuse({", (fontes) => quemJaPagou(ctx, fontes)],
    ['a contagem que falha segura a compra', 'app/api/stripe/webhook/route.ts', "if (returningError && returningError.code !== '23505') console.error('[stripe webhook] returning payer count not recorded:', returningError.message)", "if (returningError && returningError.code !== '23505') throw new RetryableCheckoutAnalyticsError(returningError.message)", (fontes) => quemJaPagou(ctx, fontes)],
    ['o aviso do dia seguinte fala em 3 horas', ANTES, '  if (january) switch', '  if (false) switch', (fontes) => detalhes(ctx, fontes)],
    ['a conta antiga volta sem explicação', ANTES, 'const end = january ? januaryEnd : decision.endsAtMs', 'const end = decision.endsAtMs', (fontes) => detalhes(ctx, fontes)],
    ['o aviso devolve o link aberto em dezembro', 'app/api/stripe/checkout/resume/route.ts', 'savedPaymentChargesMore({ tier, billing: billingOf(session), ...amounts }, { ...person, nowMs: Date.now() })', 'false', guardada('aberto às 23:50 e clicado às 00:10, em usd')],
    ['a recuperação da Stripe volta ao preço cheio', 'app/api/stripe/checkout/resume/route.ts', "destinationKind !== 'internal_retry' &&\n      savedPaymentChargesMore", "destinationKind === 'open_session' &&\n      savedPaymentChargesMore", guardada('a recuperação da Stripe em 5 de janeiro')],
    ['o aviso de antes da virada cai na mensagem de erro', 'app/api/stripe/checkout/resume/route.ts', 'if (choices[0] !== choice && choices[0] !== before)', 'if (choices[0] !== choice)', guardada('aberto às 23:50 e clicado às 00:10, em usd')],
    ['quem já pagou perde o link', 'app/api/stripe/checkout/resume/route.ts', 'hasPaid: (profile as { has_paid?: boolean | null }).has_paid }', 'hasPaid: false }', guardada('quem já pagou segue o link')],
    ['quem já usou a oferta perde o link', 'app/api/stripe/checkout/resume/route.ts', ' && !(await firstMonthUsedBefore(userId))', '', guardada('quem usou a oferta e perdeu a marca segue o link')],
    ['o link que já é da metade é jogado fora', 'lib/billing/pagamentoGuardado3012.ts', 'saved.firstChargeAmount > monthlyFirstMonthMinor', 'saved.firstChargeAmount >= monthlyFirstMonthMinor', guardada('já está pela metade: segue o link')],
    ['a regra do pagamento guardado vale o ano todo', 'lib/billing/pagamentoGuardado3012.ts', "!today.apply || today.campaign !== 'january' ||", 'false ||', guardada('1º de fevereiro volta a ser como hoje')],
    ['em reais, compara com o dólar', 'lib/billing/pagamentoGuardado3012.ts', "'monthly', saved.currency, getTierPrice", "'monthly', saved.currency === 'brl' ? 'brl' : 'usd', 10 * getTierPrice", guardada('aberto às 23:50 e clicado às 00:10, em usd')],
    ['o UPI não diz que é o preço regular', 'app/pricing/PricingClient.tsx', "{januaryOffer && monthlyOfferShown ? ' at the regular price' : ''}", '', (fontes) => detalhes(ctx, fontes)],
  ]
}
