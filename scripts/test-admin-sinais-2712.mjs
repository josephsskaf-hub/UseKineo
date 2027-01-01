// "What is coming" on /admin: six numbers on the way to a purchase, chosen person by person, first thing on every screen.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const CONTAS = 'lib/admin/painel/contas.ts', SINAIS = 'lib/admin/painel/sinais2712.ts'
const NOW = Date.parse('2026-12-24T15:00:00Z'), H = 3_600_000, D = 24 * H, at = (d, h = 12) => new Date(Date.parse('2026-12-24T03:00:00Z') - d * D + h * H).toISOString()
const acc = (id, d, c = 'US') => ({ id, created_at: at(d, 1), signup_country: c }), film = (u, d, h = 2) => ({ user_id: u, created_at: at(d, h) })
const ev = (name, u, d, h, x = {}) => ({ name, user_id: u, created_at: at(d, h), ...x }), paid = (u, d, h) => ({ user_id: u, created_at: at(d, h) })
const plain = v => JSON.parse(JSON.stringify(v))
const run = (over = {}) => {
  const load = createOfflineLoader({ source: (f, t) => over[f] ?? t }), C = load(CONTAS), S = load(SINAIS)
  // wanted to go on: another film, the plans or the payment, always after the first film, one time per person
  const accounts = [acc('plans', 2), acc('early', 2), acc('next', 3), acc('bot', 3), acc('pay', 4), acc('quiet', 4), acc('india', 2, 'IN'), acc('today', 0)]
  const films = accounts.map(a => film(a.id, a.id === 'today' ? 0 : Math.round((Date.parse('2026-12-24T04:00:00Z') - Date.parse(a.created_at)) / D)))
  const events = [ev('pricing_view', 'plans', 2, 5), ev('pricing_view', 'plans', 1, 5), ev('pricing_view', 'early', 2, 1.5), ev('next_episode_button_clicked', 'next', 3, 6), ev('checkout_started', 'bot', 3, 6, { ua_class: 'bot' }),
    ev('checkout_started', 'pay', 4, 6), ev('delivery_offer_viewed', 'quiet', 4, 6), ev('pricing_view', 'india', 2, 6), ev('library_ep2_hero_clicked', 'today', 0, 3)]
  const weeks = C.semanasDeCrescimento(NOW, accounts, films, events, [])
  assert.deepEqual([weeks.at(-1).quis, weeks.at(-1).segundo, weeks.at(-1).pagamento, weeks.at(-2).quis], [3, 1, 1, 0])
  // the last 24 hours follow the clock: last night still counts after midnight, yesterday morning does not
  const night = acc('night', 1), morning = acc('morning', 1); night.created_at = at(1, 20); morning.created_at = at(1, 8)
  const day = C.caminhoDas24h(NOW, [...accounts, night, morning], [...films, film('night', 1, 20.1), film('morning', 1, 8.1)], [...events, ev('pricing_view', 'night', 1, 21), ev('checkout_started', 'night', 1, 22), ev('pricing_view', 'morning', 1, 9), ev('checkout_started', 'morning', 1, 11)], [])
  assert.deepEqual([day.contas, day.filme, day.quis, day.pagamento], [2, 2, 2, 1])
  assert.deepEqual(plain(C.notasDas24h(NOW, [{ link: 'a', quando: at(1, 20), nota: '9' }, { link: 'b', quando: at(0, 3), nota: 8 }, { link: 'c', quando: at(1, 8), nota: 2 }, { link: 'd', quando: at(0, 13), nota: 1 }])), { soma: 17, notas: 2 })
  const seen = C.visitasPorOrigem([[1, 20, 'US'], [0, 2, 'DE'], [1, 8, 'US'], [0, 2, 'CA'], [5, 2, 'GB']].map(([d, h, country]) => ({ created_at: at(d, h), path: '/', country, source: 'direct' })), 1, 3)
  assert.deepEqual([seen.total, seen.ultimas24h, seen.semToque], [5, 3, 1])
  // since the first film started: asking for another one during the wait counts; the click of the first film itself does not
  { const m = min => 2 + min / 60, wait = [acc('waiting', 3), acc('own', 3), acc('later', 3)], made = [film('waiting', 3, m(4)), film('own', 3, m(4)), film('later', 3, m(4))], started = ['waiting', 'own'].map(u => ev('cinematic_submission_claim', u, 3, 2))
    const w = C.semanasDeCrescimento(NOW, wait, made, [...started, ev('wall_before_script', 'waiting', 3, m(1)), ev('studio_simple_generate_clicked', 'own', 3, m(-1)), ev('studio_simple_generate_clicked', 'own', 3, m(.3)), ev('wall_before_script', 'later', 3, m(1))], []).at(-1)
    assert.deepEqual([w.quis, w.segundo], [1, 1]) }
  // how strong a signal is: the sale has to come after it, and the ones who did not give it are counted apart
  const strength = C.forcaDosSinais(accounts, films, events, [paid('pay', 4, 7), paid('quiet', 4, 1.2), paid('next', 3, 5), paid('india', 2, 9)])
  assert.deepEqual(plain(strength), { contas: { pessoas: 7, assinaram: 3 }, pagamento: { pessoas: 1, assinaram: 1 }, quis: { pessoas: 3, assinaram: 1 }, naoQuis: { pessoas: 3, assinaram: 1 } })
  // the cards
  const week = (de, ate, x) => ({ de, ate, contas: 0, filme: 0, segundo: 0, quis: 0, oferta: 0, pagamento: 0, vendas: 0, ...x }), all = (de, ate, x) => ({ de, ate, visitas: null, contas: 0, filmes: 0, notas: 0, soma: 0, boas: 0, entrou: 0, ...x })
  const f = (pessoas, assinaram) => ({ pessoas, assinaram }), W = [['2026-12-13', '2026-12-19'], ['2026-12-20', '2026-12-26']]
  const caminho = { semanas: [week(...W[0], { contas: 100, filme: 80, quis: 40, pagamento: 10 }), week(...W[1], { contas: 105, filme: 70, quis: 21, pagamento: 14 })], ultimas24h: { contas: 20, filme: 18, quis: 4, pagamento: 0 }, forcas: { contas: f(1000, 30), quis: f(200, 12), naoQuis: f(400, 0), pagamento: f(100, 25) } }
  const gerais = [all(...W[0], { visitas: 1000, contas: 250, notas: 100, soma: 700, boas: 40 }), all(...W[1], { visitas: 1050, contas: 300, notas: 50, soma: 360, boas: 30 })], visitas24h = 160, notas24h = { notas: 10, soma: 85 }
  const cards = S.montarSinais({ caminho, gerais, visitas24h, notas24h }), show = s => [s.id, s.nome, s.valor === null ? null : Math.round(s.valor * 10) / 10, s.dif, s.forte, s.frase, s.ultimas24h, s.melhor]
  assert.deepEqual(plain(cards.map(show)), [
    ['visitas', 'Pessoas de país que compra', 1050, 50, false, '10% criam conta, há 7 dias 10%', 'últimas 24 h: 160, média 150 por dia', false],
    ['contas', 'Contas novas', 105, 5, false, '3% assinam', 'últimas 24 h: 20, média 15 por dia', false],
    ['filme', 'Filme no 1º dia', 70, -10, false, '67% das contas, há 7 dias 80%', 'últimas 24 h: 18, média 10 por dia', false],
    ['nota', 'Nota dos filmes', 7.2, .2, false, '60% com 8 ou mais, há 7 dias 40%', 'últimas 24 h: 8,5 em 10 filmes', true],
    ['quis', 'Quiseram continuar', 21, -19, true, '6% assinam, dos outros ninguém', 'últimas 24 h: 4, média 3 por dia', false],
    ['pagamento', 'Abriram o pagamento', 14, 4, true, '25% assinam', 'últimas 24 h: 0, média 2 por dia', false]])
  // the last 24 hours of the score stand out only when they read higher than the big number, and no score is no line
  const score = notas24h => { const s = S.montarSinais({ caminho, gerais, notas24h })[3]; return [s.ultimas24h, s.melhor] }
  assert.deepEqual(plain([score({ notas: 1, soma: 7.24 }), score({ notas: 2, soma: 14.6 }), score({ notas: 0, soma: 0 }), score(undefined)]), [['últimas 24 h: 7,2 em 1 filme', false], ['últimas 24 h: 7,3 em 2 filmes', true], [null, false], [null, false]])
  assert.deepEqual([cards[0].dias.join(' | '), cards[0].serie.join()], ['13/12 a 19/12 | 20/12 a 26/12', '1000,1050'])
  const quase = cards.map(s => ({ ...s, antes: 1000, valor: 1001, dif: 1 }))
  assert.equal(S.oQueVem(quase).subiram, 0, 'mudança que o selo arredonda para igual não conta como alta')
  const verdict = S.oQueVem(cards)
  assert.deepEqual(plain(verdict), { rumo: 'misto', frase: 'Sinal misto: mais gente abriu o pagamento, mas menos gente quis continuar.', subiram: 4, lidos: 6 })
  // a reading that is missing is a dash, never a zero, and there is no verdict without the two strongest signals
  const half = S.montarSinais({ caminho, gerais: null, visitas24h, notas24h: null })
  assert.deepEqual(plain(half.map(s => s.valor)), [null, 105, 70, null, 21, 14]); assert.equal(half[0].ultimas24h, 'últimas 24 h: 160'); assert.equal(S.oQueVem(half).lidos, 4)
  const other = S.montarSinais({ caminho: null, gerais, visitas24h, notas24h })
  assert.deepEqual(plain(other.map(s => s.valor === null)), [false, true, true, false, true, true]); assert.equal(S.oQueVem(other), null)
  // a copy saved before this change counted from midnight: it never shows up as the last 24 hours
  const oldCopy = S.montarSinais({ caminho: { semanas: caminho.semanas.map(({ quis: _q, ...s }) => s), hoje: caminho.ultimas24h }, gerais })
  assert.deepEqual([oldCopy[4].valor, oldCopy[4].frase, oldCopy[1].ultimas24h, S.oQueVem(oldCopy)], [null, null, null, null])
  assert.deepEqual([S.quantosAssinam(f(19, 5)), S.quantosAssinam(f(20, 0)), S.quantosAssinam(f(300, 1)), S.quantosAssinam(f(100, 1)), S.quantosAssinam(undefined)], [null, 'ninguém assina', 'menos de 1% assina', '1% assina', null])
  // the verdict listens only to the two strongest signals; up to 10% is the same thing
  const say = (q0, q1, p0, p1) => { const v = S.oQueVem([{ id: 'quis', valor: q1, antes: q0, dif: q1 - q0 }, { id: 'pagamento', valor: p1, antes: p0, dif: p1 - p0 }]); return v.rumo + ' ' + v.frase }
  assert.deepEqual([say(10, 20, 5, 9), say(20, 10, 9, 5), say(10, 20, 9, 5), say(20, 21, 9, 9), say(20, 21, 5, 9), say(20, 10, 10, 10), say(20, 30, 10, 10)], [
    'sobe Bom sinal: mais gente quis continuar e mais gente abriu o pagamento.', 'desce Atenção: menos gente quis continuar e menos gente abriu o pagamento.', 'misto Sinal misto: mais gente quis continuar, mas menos gente abriu o pagamento.',
    'igual Estável em relação a 7 dias atrás.', 'sobe Bom sinal: mais gente abriu o pagamento.', 'desce Atenção: menos gente quis continuar.', 'sobe Bom sinal: mais gente quis continuar.'])
}
run()
const lf = f => fs.readFileSync(f, 'utf8').replaceAll('\r\n', '\n')
const mutants = [[CONTAS, "|| e.name === 'pricing_view' ||", '||'], [CONTAS, "  'next_episode_button_clicked', 'next_episode_generate_clicked', 'library_ep2_hero_clicked'] as const", '  ] as const'], [CONTAS, ' ms(e.created_at) > desde(e.user_id)) quis.set', ' true) quis.set'], [CONTAS, 'comeco < pronto ? comeco + DEPOIS_DE_COMECAR_MS', 'false ? 0'], [CONTAS, 'DEPOIS_DE_COMECAR_MS = 25_000', 'DEPOIS_DE_COMECAR_MS = 0'],
  [CONTAS, 'caminhoEm([{ de: agora - DIA_MS, ate: agora + 1 }]', 'caminhoEm([{ de: inicioDoDia(agora), ate: agora + 1 }]'], [CONTAS, 'total, semToque, ultimas24h, origens:', 'total, semToque, ultimas24h: total, origens:'], [CONTAS, 'ms(n.quando) >= agora - DIA_MS && ms(n.quando) <= agora', 'ms(n.quando) >= inicioDoDia(agora)'],
  [SINAIS, "(mudou(nota24h, agora ? nota(agora) : null, 'nota') ?? 0) > 0", '(nota24h ?? 0) > (nota(agora!) ?? 0)'], [SINAIS, "media % 1 !== 0 ? 1 : 0)} por dia`", "media % 1 !== 0 ? 1 : 0)}`"], [CONTAS, 'sinal(id) <= (pagou.m.get(id) ?? Infinity))', 'true)'], [CONTAS, 'filter(id => !quisAntes(id))', 'filter(() => true)'],
  [SINAIS, 's.valor > s.antes * 1.1', 's.valor > s.antes'], [SINAIS, 's.valor < s.antes * 0.9', 's.valor < 0'], [SINAIS, 'f.pessoas < minimo', 'false'], [SINAIS, "s && s.notas > 0 ? s.soma / s.notas : null", '7.5'], [SINAIS, "if (q === null || p === null) return null", ''],
  [SINAIS, 'visitas(de) ?? 0) : null', 'contas(de) ?? 0) : null']]
for (const [f, a, b] of mutants) { const src = lf(f); assert.equal(src.split(a).length, 2, a); assert.throws(() => run({ [f]: src.replace(a, () => b) }), a) }
// first thing on the page, on the computer and on the phone, and nothing else left its place
const tela = lf('components/admin/painel/Painel.tsx'), css = lf('components/admin/painel/painel.css'), bloco = lf('components/admin/painel/Sinais.tsx')
const lugar = ['<Topo ', 'id="frente"', '<Devolucoes2712 />', 'className="pn-hero"', '<HojeNoCelular bloco={dias} />', 'id="agora"', 'id="ultimas"', 'id="primeiros"', 'id="semanas"'].map(x => tela.indexOf(x))
assert.ok(lugar.every((x, i) => x > 0 && (i === 0 || x > lugar[i - 1])), 'order ' + lugar)
const corte = css.indexOf('@media(max-width:900px)'), pc = css.slice(0, corte), cel = css.slice(corte)
assert.ok(/\.pn-seis \{ grid-template-columns:repeat\(6,/.test(pc) && /@media\(max-width:1320px\) \{ \.pn-seis \{ grid-template-columns:repeat\(3,/.test(pc) && /\.pn-sinais \{ grid-template-columns:1fr 1fr/.test(cel) && cel.includes('.pn-w>:is(.pn-topo,.pn-frente,.pn-hero) { order:0 }'))
assert.ok(!/\.pn-seis \{ grid-template-columns:repeat\(6/.test(cel) && /s\.valor === null \? \(lendo \?/.test(bloco) && !/US\$|\bquis\b.*=>/.test(bloco))
assert.ok(bloco.includes('Atualiza sozinho a cada minuto; a nota chega cerca de 1 hora depois do filme.') && bloco.includes("className={s.melhor ? 'pn-melhor' : undefined}") && pc.includes('.pn-seis .pn-melhor { color:var(--luz)') && tela.includes('visitas24h: visitas.dados?.ultimas24h, notas24h: dias.dados?.notas24h'))
console.log(`ok · six signals, person by person · verdict from the two strongest · ${mutants.length} mutants caught`)
