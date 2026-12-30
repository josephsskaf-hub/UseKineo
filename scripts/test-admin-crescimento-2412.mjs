// "Are we growing?" on /admin: full weeks, buyer countries, film within 24 hours of signup as the first signal.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as jsx from 'react/jsx-runtime'
import { renderToStaticMarkup } from 'react-dom/server'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const FILE = 'lib/admin/painel/contas.ts'
const NOW = Date.parse('2026-12-24T15:00:00Z'), H = 3_600_000, D = 24 * H, at = (d, h = 12) => new Date(Date.parse('2026-12-24T03:00:00Z') - d * D + h * H).toISOString()
const acc = (id, d, c = 'US', h) => ({ id, created_at: at(d, h), signup_country: c }), film = (u, d, h) => ({ user_id: u, created_at: at(d, h) })
const pay = (u, d, x = {}) => ({ name: 'checkout_started', user_id: u, created_at: at(d), ...x })
const run = (over = {}) => {
  const C = createOfflineLoader({ source: (f, t) => over[f] ?? t })(FILE)
  const accounts = [acc('a', 1), acc('b', 7, 'DE', 0), acc('late', 3), acc('today', 0), acc('in', 2, 'IN'), acc('c', 8), acc('d', 14, 'US', 0), acc('e', 9)]
  const films = [film('a', 1, 13), film('a', 0), film('b', 7, 1), film('late', 0, 13), film('today', 0, 13), film('in', 2, 13), film('c', 8, 13), film('d', 14, 1), film('e', 9, 13)]
  const ask = (u, d, h, name = 'studio_simple_generate_clicked') => ({ name, user_id: u, created_at: at(d, h) }), see = (u, d, h) => ({ name: 'delivery_offer_viewed', user_id: u, created_at: at(d, h) })
  const events = [see('a', 1, 14), see('a', 0), see('b', 7, 0), see('today', 0, 14), see('in', 2, 14), pay('a', 1), pay('a', 0), pay('c', 8), pay('c', 1), pay('in', 1), pay('b', 6, { ua_class: 'bot' }), { name: 'pricing_view', user_id: 'late', created_at: at(2) },
    // the second film: the first film's own click arriving late, a request before any film, a repeated request and a country that does not buy do not count
    ask('a', 1, 15), ask('b', 7, 1 + 10 / 3600), ask('c', 8, 20, 'wall_before_script'), ask('c', 2, 1), ask('e', 9, 12), ask('in', 1, 5), { name: 'video_downloaded', user_id: 'b', created_at: at(6) }]
  const w = C.semanasDeCrescimento(NOW, accounts, films, events, [{ user_id: 'old', created_at: at(4) }, { user_id: 'x', created_at: at(0) }])
  assert.equal(w.length, 8)
  assert.deepEqual(JSON.parse(JSON.stringify(w.slice(-2))), [
    { de: '2026-12-10', ate: '2026-12-16', contas: 3, filme: 3, segundo: 1, quis: 1, oferta: 0, pagamento: 1, vendas: 0 },
    { de: '2026-12-17', ate: '2026-12-23', contas: 3, filme: 2, segundo: 1, quis: 1, oferta: 1, pagamento: 1, vendas: 1 }])
  // every other number of the same weeks, for all customers
  const visits = [1, 2, 3, 4, 5, 6, 70, null]
  const g = C.semanasGerais(NOW, accounts, films, [{ quando: at(1), nota: '9' }, { quando: at(2), nota: 6 }, { quando: at(9), nota: 7 }, { quando: at(0), nota: 1 }], [{ at: at(1), usd: 19 }, { at: at(3), usd: 9.5 }, { at: at(0), usd: 99 }], visits)
  assert.deepEqual(JSON.parse(JSON.stringify(g.at(-1))), { de: '2026-12-17', ate: '2026-12-23', visitas: null, contas: 4, filmes: 3, notas: 2, soma: 15, boas: 1, entrou: 28.5 })
  assert.deepEqual([g.length, g.at(-2).visitas, g.at(-2).notas], [8, 70, 1])
  // visits carry a country only since 4 December: a week that starts earlier has no number, not a zero and not a part of a week
  assert.deepEqual([...g.map(s => s.visitas)], [null, null, null, null, null, null, 70, null])
  // the board: newest week first, both readings joined by date, a missing reading is a dash and never a zero
  const q = C.quadroDasSemanas(w, g), row = (b, name) => b.linhas.find(l => l.nome === name).valores
  assert.equal(q.semanas[0].de, '2026-12-17')
  assert.deepEqual([row(q, 'Visitas de país que compra').slice(0, 2), row(q, 'Podem comprar').slice(0, 2), row(q, 'Parte que faz filme no 1º dia').slice(0, 2), row(q, 'Nota dos filmes').slice(0, 2), row(q, 'Tentaram o 2º filme').slice(0, 2)].map(x => [...x]), [[null, 70], [3, 3], [67, 100], [7.5, 7], [1, 1]])
  const half = C.quadroDasSemanas(w, undefined)
  assert.deepEqual([row(half, 'Contas novas')[0], row(half, 'Podem comprar')[0], C.quadroDasSemanas(undefined, undefined)], [null, 3, null])
  const other = C.quadroDasSemanas(undefined, g)
  assert.deepEqual([row(other, 'Contas novas')[0], row(other, 'Podem comprar')[0]], [4, null])
  assert.deepEqual([C.mudou(33, 49, 'conta'), C.mudou(7.44, 7.41, 'nota'), C.mudou(7.45, 7.44, 'nota'), C.mudou(7.5, 6.9, 'nota'), C.mudou(null, 3, 'conta'), C.mudou(3, null, 'conta'), C.mudou(3, undefined, 'conta')], [-16, 0, .1, .6, null, null, null])
}
run()
const src = fs.readFileSync(FILE, 'utf8').replaceAll('\r\n', '\n')
for (const [a, b] of [
  ['< nasceu + DIA_MS', '< nasceu + 9 * DIA_MS'], ['contas.filter(c => paisQueCompra(c.signup_country)), criada', 'contas, criada'],
  ['const hoje = inicioDoDia(agora)', 'const hoje = agora'], ['&& ehPagamentoAberto(e)) abriu.set', ') abriu.set'],
  ['>= (primeiroFilme.get(e.user_id) ?? Infinity)', '>= 0'], ['visitaTemPais(de) ? visitas[i] ?? null : null', 'visitaTemPais(de) ? visitas[i] ?? 0 : null'], ['visitaTemPais(de) ? visitas[i] ?? null : null', 'visitas[i] ?? null'], ['2026-12-04T03:00:00Z', '2026-12-03T03:00:00Z'], ['return s ? numero(le(s)) : null }) })\n  const geral', 'return s ? numero(le(s)) : 0 }) })\n  const geral'],
  ['pronto + DEPOIS_DO_PRIMEIRO_MS', 'pronto'], ['ehPedidoDeFilme(e.name) && ms(e.created_at) >', 'ms(e.created_at) >'], ['Math.min(segundo.get(e.user_id) ?? Infinity, ms(e.created_at))', 'ms(e.created_at)'],
  ['const semanas = [...base].reverse()', 'const semanas = [...base]'], ['Math.round(v * 10) / 10 : Math.round(v)', 'v : v'],
]) { assert.ok(src.split(a).length === 2, a); assert.throws(() => run({ [FILE]: src.replace(a, () => b) }), a) }
const screen = fs.readFileSync('components/admin/painel/Painel.tsx', 'utf8')
assert.ok(screen.indexOf('id="frente"') > 0 && screen.indexOf('id="frente"') < screen.indexOf('<h2>Semana a semana</h2>') && screen.indexOf('<h2>Semana a semana</h2>') < screen.indexOf('titulo="Onde a gente perde a venda"'))
const css = fs.readFileSync('components/admin/painel/painel.css', 'utf8')
assert.ok(/\.pn-sobe \.pn-dif \{ color:var\(--bom\)/.test(css) && /\.pn-desce \.pn-dif \{ color:var\(--ruim\)/.test(css))
const file = 'components/admin/painel/Painel.tsx'
const { SemanaASemana } = createOfflineLoader({
  mocks: { 'react/jsx-runtime': jsx },
  source: (f, s) => f !== file ? s : `
    import { quadroDasSemanas } from '@/lib/admin/painel/contas'
    import { Comparacao } from './Comparacao'
    const n = (v, casas = 0) => v.toFixed(casas).replace('.', ',')
    ${s.slice(s.indexOf('const escreve'), s.indexOf('const Sinal ='))}
    export { SemanaASemana }`,
})(file)
const gerais = [
  { de: '2026-12-10', ate: '2026-12-16', contas: 80, notas: 10, soma: 80, boas: 6, entrou: 20 },
  { de: '2026-12-17', ate: '2026-12-23', contas: 100, notas: 10, soma: 72, boas: 4, entrou: 30 },
]
const rows = renderToStaticMarkup(SemanaASemana({ gerais })).split('</tr>')
const row = name => rows.find(r => r.includes('>' + name + '<'))
assert.match(row('Contas novas'), /pn-sobe.*▲ 25%/)
assert.match(row('Nota dos filmes'), /pn-desce.*▼ 10%/)
assert.match(row('Filmes com nota 8 ou mais'), /▼ 20 pontos/)
assert.match(row('Dinheiro que entrou'), /▲ 50%/)
assert.doesNotMatch(row('Visitas de país que compra'), /pn-dif/)
assert.ok(!screen.includes('Estamos crescendo?'), 'one set of signals on the page, not two')
console.log('ok · full weeks, buyer countries, first-day film, second film · 14 mutants caught')
