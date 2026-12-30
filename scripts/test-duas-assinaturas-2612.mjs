// DUAS-ASSINATURAS-2612 — a conta com duas assinaturas cobrando aparece no /admin até uma das duas acabar. O webhook que grava o par está em test-support/caixa-credito-2612.mjs (cena
// "duasPaginas"); aqui ficam a regra da lista, a leitura do banco e a tela. Sem rede e sem dado de cliente.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { bancoFalso } from './test-support/rota-do-filme-2412.mjs'
const lf = (f) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n'), REGRA = 'lib/billing/duasAssinaturas2612.ts', LEITURA = 'lib/admin/painel/leitura.ts', TELA = 'components/admin/painel/Painel.tsx', ROTA = 'app/api/events/route.ts', puro = (x) => JSON.parse(JSON.stringify(x))
const DUAS = 'two_active_subscriptions', FIM = 'second_subscription_ended', SEM = 'guest_checkout_conflict', ACABOU = 'subscription_ended', AGORA = Date.parse('2027-01-20T12:00:00Z'), dia = (n) => `2027-01-${String(n).padStart(2, '0')}T10:00:00.000Z`

async function suite(f = {}) {
  const L = createOfflineLoader({ source: (r, t) => f[r] ?? t.replace(/\r\n/g, '\n'), mocks: { '@/lib/stripe': { stripe: {} } } }), R = L(REGRA)
  // 1. quem aparece: o par, uma vez por conta, da mais nova para a mais antiga; sai quando uma das duas acaba, ou quando a da compra sem login passa a ser a da conta
  const av = (user_id, name, d, x = {}) => ({ user_id, name, created_at: dia(d), ...x }), avisos = [
    av('a', DUAS, 3, { nova: 'a2', outra: 'a1' }), av('a', DUAS, 4, { nova: 'a1', outra: 'a2' }), av('b', DUAS, 5, { nova: 'b2', outra: 'b1' }), av('b', FIM, 9, { nova: 'b1' }), av('c', DUAS, 5, { nova: 'c2', outra: 'c1' }), av('c', ACABOU, 9, { nova: 'c2' }),
    av('d', DUAS, 6, { nova: 'd2', outra: 'd1' }), av('d', ACABOU, 2, { nova: 'd0' }), av('e', SEM, 7, { sem_login: 'e2' }), av('f', SEM, 7, { sem_login: 'f2' }), av('f', FIM, 8, { nova: 'f2' }), av('g', SEM, 7, { sem_login: 'g2' }), av(null, DUAS, 8, { nova: 'x2', outra: 'x1' }), av('h', ACABOU, 8, { nova: null }), av('i', DUAS, 1, { nova: 'i2', outra: 'i1' })]
  const contas = new Map([['a', 'a1'], ['e', 'e1'], ['g', 'g2'], ['i', null]]), certo = [['e', 7, 'e1'], ['d', 6, null], ['a', 4, 'a1'], ['i', 1, null]].map(([quem, d, vale]) => ({ quem, desde: dia(d), vale }))
  assert.deepEqual(puro(R.comDuasAssinaturas2612(avisos, contas)), certo); assert.deepEqual(puro(R.comDuasAssinaturas2612([...avisos].reverse(), contas)), certo, 'em qualquer ordem de leitura'); assert.deepEqual(puro(R.comDuasAssinaturas2612([], new Map())), [])
  // 2. a leitura: do banco para o painel, com o registro como o webhook grava
  const campos = R.COLUNAS_DE_DUAS_2612.split(',').map((x) => /^(\w+):metadata->>(\w+)$/.exec(x)).filter(Boolean), evento = (user_id, name, d, metadata) => ({ id: name + d + user_id, user_id, name, created_at: dia(d), metadata, ...Object.fromEntries(campos.map(([, nome, campo]) => [nome, metadata[campo] ?? null])) })
  const tabelas = { profiles: [{ id: 'a', email: 'a@exemplo.test', plan: 'starter', plan_expires_at: null, stripe_subscription_id: 'a2' }], events: [evento('a', DUAS, 3, { subscription_ref: 'a2', other_ref: 'a1' }), evento('b', DUAS, 4, { subscription_ref: 'b2', other_ref: 'b1' }), evento('b', FIM, 5, { subscription_ref: 'b1' }), evento('e', SEM, 7, { stripe_subscription_id: 'e2' })] }
  const lido = bancoFalso(tabelas, {}, null), de = lido.from, pedidos = []; lido.from = (x) => { const q = de(x); return new Proxy(q, { get: (o, k) => (k === 'select' ? (c, op) => { pedidos.push(c); return o.select(c, op) } : o[k]) }) }
  const dinheiro = await L(LEITURA).lerDinheiro(lido, AGORA); assert.ok(pedidos.some(c => c.startsWith(R.COLUNAS_DE_DUAS_2612)), 'a leitura pede as colunas do par'); assert.deepEqual(puro(dinheiro.duas), [{ quem: 'e', desde: dia(7), vale: null }, { quem: 'a', desde: dia(3), vale: 'a2' }]); assert.equal(dinheiro.assinantes, 1)
  assert.deepEqual(puro(dinheiro.antes), { mensal: L('app/api/admin/_shared/mrr.ts').subscriberMrr('starter').usd, assinantes: 1 }, 'sem valor pago, usa o preço do plano nos dois dias')
  assert.equal(pedidos.filter(c => c.startsWith(R.COLUNAS_DE_DUAS_2612)).length, 1, 'a comparação reaproveita os avisos já lidos, inclusive o fim da assinatura')
  // 3. a tela mostra a conta e o que fazer, e só o servidor grava os dois registros
  const tela = f[TELA] ?? lf(TELA), pedaco = tela.slice(tela.indexOf('data-duas={'), tela.indexOf('data-saindo={')); assert.match(pedaco, /Na conta só vale a indicada: cancele a outra na Stripe\./); assert.ok(pedaco.includes("{p.vale ? `vale ${p.vale}` : 'nenhuma ligada na conta'}"), 'a tela diz qual das duas vale'); assert.match(pedaco, /href=\{`\/admin\/people\/\$\{p\.quem\}`\}/); assert.match(tela, /\{Boolean\(d\?\.duas\?\.length\) && /)
  const rota = f[ROTA] ?? lf(ROTA), lista = rota.slice(rota.indexOf('const SERVER_ONLY_EVENTS = new Set(['), rota.indexOf('\n])', rota.indexOf('const SERVER_ONLY_EVENTS = new Set(['))); for (const n of [DUAS, FIM, SEM, ACABOU]) assert.ok(lista.includes(`'${n}'`), 'o navegador não grava ' + n)
}
await suite()
const muda = (x, de, para) => { const t = lf(x); assert.equal(t.split(de).length, 2, 'contraprova sem alvo único: ' + de.slice(0, 80)); return { [x]: t.replace(de, () => para) } }
const CONTRAPROVAS = [
  muda(REGRA, 'some(s => s && acabaram.has(s))', 'some(() => false)'), muda(REGRA, ' || a.name === ACABOU) && a.nova', ') && a.nova'), muda(REGRA, '(a.name === SEGUNDA_ACABOU_2612 || ', '('), muda(REGRA, ' || (a.sem_login && assinaturaDe.get(a.user_id) === a.sem_login)', ''), muda(REGRA, ' && a.name !== SEM_LOGIN', ''),
  muda(REGRA, 'if (!antes || Date.parse(a.created_at) > Date.parse(antes)) ', ''), muda(REGRA, 'Date.parse(b.desde) - Date.parse(a.desde)', 'Date.parse(a.desde) - Date.parse(b.desde)'), muda(REGRA, 'vale: assinaturaDe.get(quem) ?? null', 'vale: null'), muda(TELA, ' · {p.vale ? `vale ${p.vale}`', ' · {p.vale ? `vale`'), muda(REGRA, 'nova:metadata->>subscription_ref', 'nova:metadata->>subscription'), muda(REGRA, "[DUAS_ASSINATURAS_2612, SEM_LOGIN, SEGUNDA_ACABOU_2612, ACABOU] as const", '[DUAS_ASSINATURAS_2612, SEM_LOGIN, ACABOU] as const'),
  muda(LEITURA, 'comDuasAssinaturas2612(pares ?? [], ', 'comDuasAssinaturas2612([], '), muda(TELA, 'data-duas={', 'data-outra={'), muda(ROTA, "'two_active_subscriptions', ", ''), muda(ROTA, ", 'second_subscription_ended'", ''),
]
const vivas = []; for (const [i, m] of CONTRAPROVAS.entries()) { let caiu = null; try { await suite(m) } catch (e) { caiu = e } if (!caiu) vivas.push(i + 1); else if (process.env.VER_CONTRAPROVAS) console.log(i + 1, String(caiu.message).replace(/\s+/g, ' ').slice(0, 150)) }
assert.deepEqual(vivas, [], 'contraprovas que sobreviveram')
console.log(`ok: duas assinaturas (${CONTRAPROVAS.length}/${CONTRAPROVAS.length} contraprovas acusadas)`)
