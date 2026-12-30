// ADMIN-7-DIAS-B. Dados fictícios, relógio fixo e módulos reais, sem rede.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { bancoFalso } from './test-support/rota-do-filme-2412.mjs'

const SALDO = 'lib/admin/painel/dinheiro.ts', LEITURA = 'lib/admin/painel/leitura.ts'
const agora = Date.parse('2026-12-29T20:00:00Z')
const em = dias => new Date(agora - dias * 86400000).toISOString()
const perfil = (id, plan = 'starter') => ({ id, email: id + '@example.test', plan, plan_expires_at: null })
const evento = (user_id, dias, name, metadata = {}) => ({ user_id, name, created_at: em(dias), metadata })
const pagou = (id, dias, amount_total, extra) => evento(id, dias, 'payment_success',
  { checkout_mode: 'subscription', tier: 'starter', amount_total, currency: 'usd', ...extra })
const fim = (id, dias) => evento(id, dias, 'subscription_ended')
const recusa = (id, dias) => evento(id, dias, 'subscription_access_held_during_dunning')
const carregar = source => createOfflineLoader({ source, mocks: { '@/lib/stripe': { stripe: {} } } })
const vazio = { mensal: 0, assinantes: 0 }

function provar(L) {
  const { dinheiroHa7Dias, dinheiroNoCorte } = L(SALDO)
  const preco = L('app/api/admin/_shared/mrr.ts').subscriberMrr('starter').usd
  const saldo = (pagos, saidas = [], recusas = [], assinantes = [perfil('a')], excluidos = []) => ({
    ...dinheiroHa7Dias(agora, { assinantes, pagos, recusas, saidas, excluidos: new Set(excluidos) }),
  })
  const um = mensal => ({ mensal, assinantes: 1 })
  const compra = pagou('a', 20, 900), volta = pagou('a', 3, 2100, { tier: 'basic' })
  assert.deepEqual(saldo([volta, compra], [fim('a', 9)]), vazio, 'saiu e voltou depois do corte')
  assert.deepEqual(saldo([volta, pagou('a', 49, 900)]), vazio, 'ciclo anterior vencido mesmo sem evento de saída')
  assert.deepEqual(saldo([volta, compra], [], [], [perfil('a', 'basic')]), um(9), 'o preço novo não muda o mês passado')
  assert.deepEqual(saldo([compra], [], [], [perfil('a'), perfil('b')]), { mensal: 9 + preco, assinantes: 2 }, 'sem evento usa tabela')
  assert.deepEqual(saldo([pagou('a', 10, undefined)]), um(preco), 'pagamento sem preço')
  assert.deepEqual(saldo([compra], [fim('a', 1)], [recusa('a', 2)], [], ['a']), vazio, 'excluído mesmo com saída e recusa')
  assert.deepEqual(saldo([compra], [fim('a', 1), fim('a', 3)], [recusa('a', 5)], []), um(9), 'saída depois do corte, uma vez')
  assert.deepEqual(saldo([compra], [fim('a', 7)]), vazio)
  assert.deepEqual(saldo([], [fim('a', 8)]), vazio, 'saída sem pagamento não vira mensalidade')
  assert.deepEqual(saldo([], [], [recusa('a', 2)]), vazio, 'recusa sem pagamento não cria um assinante')
  assert.deepEqual(saldo([compra], [evento('a', 9, 'second_subscription_ended')]), um(9))
  assert.deepEqual(saldo([pagou('a', 16, 900, { stripe_subscription_id: 'nova' })], [{ ...fim('a', 8), nova: 'outra' }]), um(9))
  assert.deepEqual(saldo([pagou('a', 5, 800)], [fim('a', 1)], [], []), vazio, 'entrou e saiu depois do corte')
  assert.deepEqual(saldo([pagou('a', 8, 700, { tier: 'autopilot_pilot' })], [fim('a', 1)], [], []), vazio)
  assert.deepEqual(saldo([pagou('a', 22, 1100), evento('a', 3, 'plan_switched_to_annual', { annual_minor: 9000 })]), um(11))
  assert.deepEqual(saldo([pagou('a', 400, 12000, { billing: 'annual' }), evento('a', 40, 'subscription_invoice_paid', { amount_paid: 10800 })]), um(9))
  assert.deepEqual(saldo([compra], [fim('a', 23)]), um(9))
  assert.deepEqual(saldo([compra, volta], [], [recusa('a', 8)]), vazio, 'regularização ainda não ocorreu')
  assert.deepEqual(saldo([compra, pagou('a', 7, 850)], [], [recusa('a', 8)]), um(8.5), 'pagou exatamente no corte')
  assert.deepEqual(saldo([compra], [], [recusa('a', 5), recusa('a', 2)]), um(9))
  assert.deepEqual(saldo([pagou('a', 350, 12000, { billing: 'annual' })]), um(10))
  assert.deepEqual(saldo([pagou('a', 380, 12000, { billing: 'annual' })]), vazio)
  const janeiro = { ...compra, created_at: '2026-01-31T12:00:00Z' }
  const fevereiro = hora => ({ ...dinheiroNoCorte(Date.parse('2026-02-28T' + hora + 'Z'),
    { assinantes: [perfil('a')], pagos: [janeiro], saidas: [], recusas: [], excluidos: new Set() }) })
  assert.deepEqual(fevereiro('11:59'), um(9))
  assert.deepEqual(fevereiro('12:00'), vazio)
  const apple = pagou('a', 11, 1200, { apple_transaction_id: 'T' })
  const reembolso = { ...evento('a', 4, 'apple_refund'), environment: 'Production', plan_dropped: 'true' }
  assert.deepEqual(saldo([apple], [reembolso], [], []), um(12))
  assert.deepEqual(saldo([apple], [{ ...reembolso, plan_dropped: 'false' }], [], []), vazio)
  assert.deepEqual(saldo([apple], [{ ...reembolso, environment: 'Sandbox' }], [], []), vazio)
  const paypal = pagou('a', 11, 1500, { paypal_subscription_id: 'I-1' })
  const reversao = { ...evento(null, 3, 'alternative_payment_reversed'), payment_id: 'subscription:I-1' }
  assert.deepEqual(saldo([paypal], [reversao], [], []), um(15))
  assert.deepEqual(saldo([paypal], [{ ...reversao, payment_id: 'subscription:I-2' }], [], []), vazio)
}

// A tela continua usando a soma original. Aplicamos a reconstrução também a hoje, com as mesmas entradas.
async function compararComPainel(profiles, events, esperado, antes, courtesy_grants = []) {
  const L = carregar()
  const mod = L(SALDO)
  const original = mod.dinheiroHa7Dias
  let hoje
  mod.dinheiroHa7Dias = (instante, dados) => {
    hoje = { ...mod.dinheiroNoCorte(instante, dados) }
    return original(instante, dados)
  }
  // O banco em memória filtra linhas, mas não projeta os campos metadata->> do PostgREST.
  const linhas = events.map(e => ({ ...e, payment_id: e.metadata.payment_id,
    environment: e.metadata.environment, plan_dropped: String(e.metadata.plan_dropped) }))
  const banco = bancoFalso({ profiles, events: linhas, courtesy_grants }, {
    apple_sandbox_account_2712: ({ p_user }) => ({ data: { allowed: false, listed: p_user === 'teste' } }),
  })
  const leituras = [], colunas = [], ler = banco.from
  banco.from = tabela => {
    leituras.push(tabela)
    const consulta = ler(tabela)
    return new Proxy(consulta, { get: (q, chave) => chave === 'select'
      ? (campos, opcoes) => { colunas.push(campos); return q.select(campos, opcoes) }
      : q[chave] })
  }
  const d = await L(LEITURA).lerDinheiro(banco, agora)
  assert.deepEqual({ mensal: d.mensal, assinantes: d.assinantes }, esperado)
  assert.deepEqual(hoje, esperado, 'a mesma função no instante atual bate com a soma independente do painel')
  assert.deepEqual({ ...d.antes }, antes)
  assert.ok(colunas.some(c => ['payment_id', 'plan_dropped', 'environment'].every(k => c.includes(k + ':metadata->>' + k))))
  assert.deepEqual(leituras.sort(), ['courtesy_grants', 'events', 'events', 'events', 'events', 'profiles', 'profiles'])
}

provar(carregar())
const contas = Array.from({ length: 14 }, (_, i) => perfil('p' + i))
await compararComPainel(contas, contas.map(({ id }, i) => pagou(id, i < 10 ? 13 : 2, i < 9 ? 1400 : i === 9 ? 1500 : 800)),
  { mensal: 173, assinantes: 14 }, { mensal: 141, assinantes: 10 })
const fora = [perfil('teste'), perfil('piloto', 'autopilot_pilot'), perfil('cortesia', 'creator_trial'),
  { ...perfil('vencido'), plan_expires_at: em(1) }, { ...perfil('casa'), email: 'josephskaf@hotmail.com' }]
const tabela = carregar()('app/api/admin/_shared/mrr.ts').subscriberMrr('starter').usd
await compararComPainel([...fora, perfil('sem'), perfil('voltou'), perfil('mudou', 'basic'), perfil('recusado')], [
  ...fora.flatMap(({ id }) => [pagou(id, 14, id === 'teste' ? undefined : 900), recusa(id, 2), fim(id, 1)]),
  pagou('voltou', 22, 700), fim('voltou', 10), pagou('voltou', 3, 1100),
  pagou('mudou', 21, 800), pagou('mudou', 2, 1700, { tier: 'basic' }),
  pagou('recusado', 20, 1200), recusa('recusado', 2),
], { mensal: 28 + tabela, assinantes: 3 }, { mensal: 20 + tabela, assinantes: 3 },
[{ user_id: 'cortesia', status: 'active', level: 'creator_trial', previous_plan: 'free' }])

await compararComPainel([perfil('a', 'free'), perfil('b', 'free')], [
  pagou('a', 15, 1200, { apple_transaction_id: 'T' }),
  evento('a', 5, 'apple_refund', { environment: 'Production', plan_dropped: true }),
  pagou('b', 12, 1500, { paypal_subscription_id: 'I-1' }),
  evento(null, 2, 'alternative_payment_reversed', { payment_id: 'subscription:I-1' }),
], vazio, { mensal: 27, assinantes: 2 })

const mutantes = [
  ['quando > corte', 'false'],
  ['Date.parse(fim.created_at) <= corte', 'false'],
  ['fimDoCiclo(Date.parse(e.created_at), anual) <= corte', 'false'],
  ['subscriberMrr(plano, undefined).usd', '0'],
  ['excluidos.has(e.user_id)', 'false'],
  ['if (recusados.has(id)) continue', ''],
  ["s.plan_dropped === 'true'", 'true'],
  ["paypal.get('subscription:' + m.paypal_subscription_id)", 'undefined'],
  ['agora - 7 * DIA_MS', 'agora'],
  ["!normalizePlan(plano).endsWith('_pilot')", 'true'],
  ['s.nova !== m.stripe_subscription_id', 'false'],
]
const original = readFileSync(SALDO, 'utf8').replaceAll('\r\n', '\n')
for (const [de, para] of mutantes) {
  assert.equal(original.split(de).length, 2, de)
  assert.throws(() => provar(carregar((nome, fonte) => nome === SALDO ? original.replace(de, para) : fonte)), assert.AssertionError, de)
}
console.log('ok · saldo no corte e no painel, quatro desvios, Apple e PayPal · ' + mutantes.length + ' mutantes reprovados')
