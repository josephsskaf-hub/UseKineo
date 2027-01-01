import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const load = createOfflineLoader({ mocks: { stripe: { __esModule: true, default: class {} }, '@/lib/stripe': { stripe: {} }, '../serverEvents': {} }, globals: { performance } })
const { visitasDeGente } = load('lib/admin/painel/visitaDeGente0101.ts')
const { lerVisitas } = load('lib/admin/painel/leitura.ts')
const { liveSessionStarts } = load('lib/admin/livePresence.ts')
const { montarAgora } = load('lib/admin/painel/agora.ts')
const { montarUltimas } = load('lib/admin/painel/ultimas.ts')
const { montarSinais } = load('lib/admin/painel/sinais2712.ts')
const fim = Date.parse('2027-01-01T12:00:00Z')
const evento = (session_id, name, s, metadata = {}, user_id = null) => ({
  session_id, name, created_at: new Date(fim - 60000 + s * 1000).toISOString(), metadata, user_id, path: '/',
})
const abre = (id, ip = id, source = 'bing.com', s = 0, outra = {}) =>
  evento(id, 'landing_session_started', s, { is_bot: 'false', ip_hash: ip, source, country: 'US', ...outra })
const fica = (id, seconds, extra = {}) => evento(id, 'visit_stay', 1, { seconds, ...extra })
const frias = Array.from({ length: 30 }, (_, i) => [abre('r' + i, 'mesma-rede', 'claude.ai'), fica('r' + i, 1)]).flat()
const casos = [
  ...frias, abre('curta'), evento('curta', 'fim', 4), fica('curta', 4, { clicked: 'false', scrolled: false }),
  abre('clique', 'clique', 'chatgpt.com', 0, { country: 'SG' }), evento('clique', 'visit_stay', 3, { clicked: true }),
  abre('longa'), evento('longa', 'qualquer', 40), abre('seis'), evento('seis', 'qualquer', 10),
  abre('limite'), evento('limite', 'qualquer', 9.999), abre('relogio'), fica('relogio', 10),
  abre('rolou', null), fica('rolou', 1, { scrolled: true }), abre('outra', null), fica('outra', 12),
  abre('volta', 'unica'), fica('volta', 13), abre('ontem', 'unica', 'claude.ai', -86400), evento('ontem', 'qualquer', -86390),
  abre('google', 'conta', 'google'), evento('google', 'auth_callback_completed', 1, {}, 'u'),
  abre('depois', 'conta', 'bing.com', 4), evento('depois', 'biblioteca', 14, {}, 'u'),
  abre('email'), evento('email', 'email_signup_completed', 0, {}, 'v'),
  abre('cedo'), evento('cedo', 'email_signup_completed', -1), evento('cedo', 'fim', 61),
  abre('bot', 'bot', 'bing.com', 0, { is_bot: 'true' }), fica('bot', 30), fica('sem-abertura', 15),
  abre('mista', 'clique', 'claude.ai', -100),
].reverse()
const { pessoas, sessoes, semToque } = visitasDeGente(casos, fim)
assert.deepEqual([...sessoes.keys()].sort(), ['clique','longa','seis','relogio','rolou','outra','volta','ontem','google','depois','email'].sort())
assert.equal(pessoas.size, 9)
assert.equal(semToque, 4)
assert.equal(pessoas.get('ip:unica').session_id, 'ontem')
assert.equal(pessoas.get('ip:conta').session_id, 'google')
assert.equal(liveSessionStarts(casos, fim).size, 9)
const sinais = casos.filter(s => !['ontem','google','depois','email'].includes(s.session_id))
const quadro = montarAgora(fim, { sinais, avisos: [], perfis: [], filmes: null })
assert.equal(quadro.visitantes, 7)
const comConta = casos.filter(s => ['google','depois','curta'].includes(s.session_id)).map(s => ({ ...s, user_id: s.session_id === 'curta' ? 'x' : 'u' }))
const ultimas = montarUltimas(fim, { sinais: comConta, perfis: [{ id: 'u' }, { id: 'x' }], filmes: null, avisos: [] })
assert.deepEqual([...ultimas.contas.map(c => c.id)], ['u'])
const gerais = [{ de: '2026-12-18', ate: '2026-12-24', visitas: 10, contas: 2 }, { de: '2026-12-25', ate: '2026-12-31', visitas: 8, contas: 2, semToque: 4 }]
const caminho = { semanas: gerais.map(s => ({ de: s.de, ate: s.ate, contas: 2 })) }
const [cartao] = montarSinais({ gerais: gerais.map(s => ({ ...s, contas: 5 })), caminho })
assert.equal(cartao.nome, 'Pessoas de país que compra')
assert.equal(montarSinais({ gerais })[0].frase, null)
assert.deepEqual([cartao.valor, cartao.antes, cartao.semToque, cartao.frase], [8, 10, 4, '25% criam conta, há 7 dias 20%'])

// Leitura paginada, com um lote adicional de sessões e cortes iguais para todas as provas.
const fora = [
  abre('india', 'india', 'reddit', 0, { country: 'IN' }), fica('india', 12),
  abre('sem-pais', 'sem-pais', 'reddit', 0, { country: null }), fica('sem-pais', 12),
  abre('sem-toque', 'outra-rede', 'reddit', 0, { country: 'BR' }),
  abre('mesmo-ip', 'clique', 'reddit', -15, { country: 'BR' }), evento('mesmo-ip', 'fim', -5),
  abre('so-fora', 'curta', 'reddit', 0, { country: 'IN' }), fica('so-fora', 13),
]
assert.equal(montarAgora(fim, { sinais: fora, avisos: [], perfis: [], filmes: null }).visitantes, 4)
const rows = [...casos, ...fora, ...Array.from({ length: 100 }, (_, i) => abre('z' + i, 'mesma-rede'))].map((r, i) => ({ ...r, id: String(i) }))
let lotes = 0
const db = { from(t) {
  let lista = t === 'events' ? rows : [], de, ate, campos
  const valor = (l, k) => k.split(/->>?/).reduce((p, campo) => p?.[campo], l)
  const q = {
    select(c) { campos = c.split(','); return q }, or() { return q }, order() { return q }, range() { return q },
    gte(k, v) { de = v; lista = lista.filter(l => l[k] >= v); return q },
    lte(k, v) { ate = v; lista = lista.filter(l => l[k] <= v); return q },
    lt(k, v) { ate = v; lista = lista.filter(l => l[k] < v); return q },
    eq(k, v) { lista = lista.filter(l => valor(l, k) === v); return q },
    in(k, ids) { assert.equal(k, 'session_id'); assert.ok(ids.length <= 100); lotes++; lista = lista.filter(l => ids.includes(l[k])); return q },
    then(ok, fail) {
      if (t === 'events') assert.ok(de && ate && de <= ate && Date.parse(ate) <= fim)
      return Promise.resolve({ data: lista.map(l => Object.fromEntries(campos.map(c => {
        const [a, k = a] = c.split(':')
        return [a, valor(l, k)]
      }))), error: null }).then(ok, fail)
    },
  }
  return q
} }
const resumo = await lerVisitas(db, fim)
assert.equal(lotes, 2)
assert.deepEqual([resumo.total, resumo.ultimas24h, resumo.semToque], [9, 9, 4])
assert.equal(resumo.origens.some(o => o.nome === 'Reddit'), false)
assert.deepEqual([...resumo.paises.map(p => p.nome)], ['Estados Unidos', 'Singapura'])
assert.equal(resumo.origens.find(o => o.nome === 'Claude').n, 1)
assert.equal(resumo.origens.find(o => o.nome === 'ChatGPT').n, 1)
assert.equal(resumo.origens.reduce((n, o) => n + o.n, 0), 9)
assert.doesNotMatch(JSON.stringify(resumo), /ip_hash|mesma-rede|session_id/)
console.log('OK · aberturas, tempo, toque, conta, retorno, origem, semanas, lotes e privacidade')
