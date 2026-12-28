// VENDA-DA-APPLE-2812 — a venda feita no app do iPhone entra no painel como venda nova, uma vez por conta; renovação, teste e valor zero não entram.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const require = createRequire(import.meta.url)
const ts = require('typescript')
const REGRA = 'lib/admin/fluxoPaisComprador.ts'

function carrega(arquivo, troca = t => t, vistos = new Map()) {
  if (vistos.has(arquivo)) return vistos.get(arquivo).exports
  const m = { exports: {} }; vistos.set(arquivo, m)
  let fonte = fs.readFileSync(path.join(raiz, arquivo), 'utf8').replace(/\r\n/g, '\n')
  if (arquivo === REGRA) { const nova = troca(fonte); if (troca.obrigatoria) assert.notEqual(nova, fonte, 'a troca não achou o trecho'); fonte = nova }
  const js = ts.transpileModule(fonte, { compilerOptions: { module: 'commonjs', target: 'es2022', esModuleInterop: true } }).outputText
  const pede = p => {
    if (!p.startsWith('.') && !p.startsWith('@/')) return require(p)
    const base = p.startsWith('@/') ? p.slice(2) : path.posix.join(path.posix.dirname(arquivo), p)
    const achado = [base, base + '.ts', base + '.tsx', base + '/index.ts'].find(x => fs.existsSync(path.join(raiz, x)) && fs.statSync(path.join(raiz, x)).isFile())
    assert.ok(achado, 'não achei ' + p); return carrega(achado, troca, vistos)
  }
  new Function('require', 'module', 'exports', js)(pede, m, m.exports)
  return m.exports
}

const apple = (user_id, dia, extra = {}) => ({ name: 'payment_success', user_id, created_at: dia + 'T12:00:00Z', metadata: { source: 'apple_webhook', rail: 'apple', environment: 'Production',
  apple_transaction_id: 't-' + user_id + dia, checkout_mode: 'subscription', renewal: false, amount_total: 1999, currency: 'usd', ...extra } })
const stripe = (user_id, dia) => ({ name: 'payment_success', user_id, created_at: dia + 'T12:00:00Z', metadata: { source: 'stripe_webhook', stripe_subscription_id: 's-' + user_id, stripe_session_id: 'c-' + user_id,
  stripe_livemode: true, checkout_mode: 'subscription', stripe_payment_status: 'paid', amount_total: 1900 } })

function prova(troca) {
  const { firstPaidSubscriptions } = carrega(REGRA, troca), dias = lista => firstPaidSubscriptions(lista).map(e => e.created_at.slice(0, 10))
  assert.deepEqual(dias([apple('a', '2027-01-05')]), ['2027-01-05'], 'a compra no app é uma venda nova')
  assert.deepEqual(dias([apple('a', '2027-01-05'), apple('a', '2027-02-05', { renewal: true })]), ['2027-01-05'], 'a renovação não é outra venda')
  assert.deepEqual(dias([apple('a', '2027-02-05', { renewal: true })]), [], 'só a renovação não vira venda nova')
  assert.deepEqual(dias([apple('a', '2027-01-05', { environment: 'Sandbox' })]), [], 'compra de teste não é venda')
  assert.deepEqual(dias([apple('a', '2027-01-05', { amount_total: 0 })]), [], 'sem cobrança não é venda')
  assert.deepEqual(dias([apple('a', '2027-01-05', { apple_transaction_id: null })]), [], 'sem o número da Apple não é venda')
  assert.deepEqual(dias([stripe('a', '2027-01-02'), apple('a', '2027-01-05')]), ['2027-01-02'], 'quem já pagava pelo site conta uma vez, na primeira data')
  assert.deepEqual(dias([apple('a', '2027-01-02'), stripe('a', '2027-01-05')]), ['2027-01-02'], 'e o contrário também')
  assert.deepEqual(dias([stripe('b', '2027-01-03')]), ['2027-01-03'], 'a venda do site segue igual')
}

prova()
const troca = (de, para) => Object.assign(t => t.replace(de, () => para), { obrigatoria: true })
const mutantes = { 'sem a Apple': troca('vendaDaApple(e) || ', ''), 'renovação vira venda': troca('m.renewal !== true && ', ''), 'teste vira venda': troca("m.environment === 'Production' && ", ''),
  'valor zero vira venda': troca("!!m.apple_transaction_id && Number(m.amount_total) > 0", '!!m.apple_transaction_id'), 'sem número da Apple': troca('!!m.apple_transaction_id && ', '') }
for (const [nome, t] of Object.entries(mutantes)) assert.throws(() => prova(t), undefined, 'o teste não pega: ' + nome)

// O crescimento por dia lê as duas origens e usa a mesma regra.
const dias = fs.readFileSync(path.join(raiz, 'lib/admin/readGrowthDays0612.ts'), 'utf8')
assert.match(dias, /source==='stripe_webhook' \|\| vendaDaApple\(e\)/)
console.log('venda da Apple no painel: 9 casos certos, ' + Object.keys(mutantes).length + ' estragos pegos')
