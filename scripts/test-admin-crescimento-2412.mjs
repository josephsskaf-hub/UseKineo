// "Are we growing?" on /admin: full weeks, buyer countries, film within 24 hours of signup as the first signal.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const FILE = 'lib/admin/painel/contas.ts'
const NOW = Date.parse('2026-12-24T15:00:00Z'), H = 3_600_000, D = 24 * H, at = (d, h = 12) => new Date(Date.parse('2026-12-24T03:00:00Z') - d * D + h * H).toISOString()
const acc = (id, d, c = 'US', h) => ({ id, created_at: at(d, h), signup_country: c }), film = (u, d, h) => ({ user_id: u, created_at: at(d, h) })
const pay = (u, d, x = {}) => ({ name: 'checkout_started', user_id: u, created_at: at(d), ...x })
const run = (over = {}) => {
  const C = createOfflineLoader({ source: (f, t) => over[f] ?? t })(FILE)
  const accounts = [acc('a', 1), acc('b', 7, 'DE', 0), acc('late', 3), acc('today', 0), acc('in', 2, 'IN'), acc('c', 8), acc('d', 14, 'US', 0), acc('e', 9)]
  const films = [film('a', 1, 13), film('a', 0), film('b', 7, 1), film('late', 0, 13), film('today', 0, 13), film('in', 2, 13), film('c', 8, 13), film('d', 14, 1), film('e', 9, 13)]
  const events = [pay('a', 1), pay('a', 0), pay('c', 8), pay('c', 1), pay('in', 1), pay('b', 6, { ua_class: 'bot' }), { name: 'pricing_view', user_id: 'late', created_at: at(2) }]
  const w = C.semanasDeCrescimento(NOW, accounts, films, events, [{ user_id: 'old', created_at: at(4) }, { user_id: 'x', created_at: at(0) }])
  assert.equal(w.length, 8)
  assert.deepEqual(JSON.parse(JSON.stringify(w.slice(-2))), [
    { de: '2026-12-10', ate: '2026-12-16', contas: 3, filme: 3, pagamento: 1, vendas: 0 },
    { de: '2026-12-17', ate: '2026-12-23', contas: 3, filme: 2, pagamento: 1, vendas: 1 }])
  const way = (x, y) => C.estamosCrescendo([{ filme: x }, { filme: y }]).rumo
  assert.deepEqual([way(51, 35), way(35, 51), way(20, 21), way(0, 0), way(0, 3)], ['desce', 'sobe', 'igual', 'igual', 'sobe'])
  assert.equal(C.estamosCrescendo([{ filme: 1 }]), null)
}
run()
const src = fs.readFileSync(FILE, 'utf8').replaceAll('\r\n', '\n')
for (const [a, b] of [
  ['< nasceu + DIA_MS', '< nasceu + 9 * DIA_MS'], ['contas.filter(c => paisQueCompra(c.signup_country)), criada', 'contas, criada'],
  ['const hoje = inicioDoDia(agora)', 'const hoje = agora'], ['&& ehPagamentoAberto(e)) abriu.set', ') abriu.set'],
  ['agora.filme < antes.filme * 0.9', 'agora.filme < 0'],
]) { assert.ok(src.split(a).length === 2, a); assert.throws(() => run({ [FILE]: src.replace(a, () => b) }), a) }
const screen = fs.readFileSync('components/admin/painel/Painel.tsx', 'utf8')
assert.ok(screen.indexOf('titulo="Estamos crescendo?"') < screen.indexOf('titulo="Onde a gente perde a venda"'))
console.log('ok · full weeks, buyer countries, first-day film · 5 mutants caught')
