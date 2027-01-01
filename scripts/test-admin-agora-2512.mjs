// KINEO-ADMIN-AGORA-2512 — o quadro "Agora no site": quem conta como presente, em que tela, fazendo o quê, e quem abriu o pagamento.
// Roda o código real contra linhas inventadas. Sem rede, sem chave, sem dado de cliente.
import { comAbertura } from './test-support/visitas-0101.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const puro = v => JSON.parse(JSON.stringify(v))
const AGORA = Date.parse('2026-12-25T01:00:00-03:00'), MIN = 60_000
const ha = min => new Date(AGORA - min * MIN).toISOString()

function provar(fonte) {
  let provas = 0
  const certo = (cond, nome) => { assert.ok(cond, nome); provas++ }
  const igual = (a, b, nome) => { assert.deepEqual(puro(a), puro(b), nome); provas++ }
  const { montarAgora, nomeDaTela, haQuanto } = createOfflineLoader({ source: fonte })('lib/admin/painel/agora.ts')
  let n = 0
  const s = (user, sessao, name, path, min, extra = {}) => ({ id: 's' + ++n, user_id: user, session_id: sessao, name, path, created_at: ha(min), ...extra })
  const a = (user, sessao, name, min, extra = {}) => ({ id: 'a' + ++n, user_id: user, session_id: sessao, name, created_at: ha(min), tier: 'basic', ua_class: 'browser', prefetch: 'false', ...extra })
  const perfil = (id, extra = {}) => ({ id, email: id + '@exemplo.test', created_at: ha(60 * 48), pais: 'US', assinante: false, ...extra })
  const quadro = (sinais, extra = {}) => montarAgora(AGORA, { sinais: comAbertura(sinais), avisos: [], perfis: [perfil('ana'), perfil('bia')], filmes: new Map(), ...extra })
  const pessoa = (q, id = 'ana') => q.pessoas.find(p => p.id === id)

  // ── presença ──
  let q = quadro([s('ana', 'sa', 'visit_page_seen', '/create/film', 2, { doc: 'd1' }), s('bia', 'sb', 'visit_page_seen', '/pricing', 12, { doc: 'd2' })])
  igual([q.contas, pessoa(q).online, pessoa(q, 'bia').online], [1, true, false], 'presente é quem deu sinal nos últimos 5 minutos')
  igual(q.telas, [{ nome: 'Criar filme', n: 1 }], 'quem já saiu não conta em tela nenhuma')
  igual(quadro([s('ana', 'sa', 'visit_page_seen', '/', 31, { doc: 'd1' })]).pessoas, [], 'passou de meia hora, sai do quadro')
  igual(quadro([s('ana', 'sa', 'visit_page_seen', '/', -3, { doc: 'd1' })]).pessoas, [], 'sinal com hora do futuro não conta')
  igual(pessoa(quadro([s('ana', 'sa', 'visit_page_seen', '/', 3), s('ana', 'sa', 'visit_page_seen', '/library', -3)])).tela, 'Início', 'sinal futuro não muda a tela')

  q = quadro([s('ana', 'sa', 'visit_page_seen', '/library', 4, { doc: 'd1' }), s('ana', 'sa', 'visit_tab_hidden', '/library', 1, { doc: 'd1' })])
  igual([q.contas, pessoa(q).oculta, pessoa(q).tela], [0, true, 'Biblioteca'], 'aba fechada ou escondida não é gente no site')
  q = quadro([s('ana', 'sa', 'visit_page_seen', '/library', 4, { doc: 'd1' }), s('ana', 'sa', 'visit_tab_hidden', '/library', 3, { doc: 'd1' }), s('ana', 'sa', 'visit_page_seen', '/library', 1, { doc: 'd1' })])
  certo(pessoa(q).online, 'voltou para a aba, voltou a contar')
  q = quadro([s('ana', 'sa', 'visit_page_seen', '/library', 3, { doc: 'd1' }), s('ana', 'sa', 'visit_page_seen', '/pricing', 2, { doc: 'd2' }), s('ana', 'sa', 'visit_tab_hidden', '/library', 1, { doc: 'd1' })])
  igual([pessoa(q).online, pessoa(q).tela], [true, 'Planos'], 'duas abas: basta uma à vista, e vale a tela dela')
  igual(q.contas, 1, 'duas abas são uma pessoa')

  // ── tela ──
  q = quadro([s('ana', 'sa', 'visit_page_seen', '/…', 1, { doc: 'd1' }), s('ana', 'sa', 'generate_page_view', '/studio/create', 1.2), s('ana', 'sa', 'visit_page_seen', '/create/film', 2, { doc: 'd1' })])
  igual(pessoa(q).tela, 'Roteiro e gravação', 'endereço escondido no sinal: vale o da própria tela')
  igual(pessoa(quadro([s('ana', 'sa', 'visit_page_seen', '/…', 1, { doc: 'd1' })])).tela, 'Outra página', 'sem outro registro, não adivinha a tela')
  igual([nomeDaTela('/pricing?x=1'), nomeDaTela('/library/'), nomeDaTela('/v/abc'), nomeDaTela('/how-much-do-youtube-shorts-pay'), nomeDaTela('/constructor'), nomeDaTela(null)],
    ['Planos', 'Biblioteca', 'Filme compartilhado', 'Páginas de busca', 'Páginas de busca', 'Outra página'], 'nomes das telas em português, sem endereço')
  igual(quadro([s('ana', 'sa', 'x', '/admin/people', 1), s('ana', 'sa', 'y', '/api/stripe/checkout', 1)]).pessoas, [], 'painel e chamadas do servidor não são tela')

  // ── o que faz ──
  q = quadro([s('ana', 'sa', 'visit_active_heartbeat', '/create/film', 1, { doc: 'd1' }), s('ana', 'sa', 'mrr_idea_entered', '/create/film', 3), s('ana', 'sa', 'pricing_view', '/pricing', 9)])
  igual(pessoa(q).fez, { frase: 'Escreveu a ideia', em: AGORA - 3 * MIN }, 'a frase é da última coisa que a pessoa fez, com a hora dela')
  igual(pessoa(quadro([s('ana', 'sa', 'film15_full_offer_viewed', '/library', 1)])).fez.frase, 'Viu uma oferta', 'qualquer oferta que apareceu')
  igual(pessoa(quadro([s('ana', 'sa', 'next_episode_requested', '/studio/create', 1)])).fez, null, 'o que o site dispara sozinho não vira frase')

  // ── casa e perfil ──
  q = quadro([s('casa', 'sc', 'visit_page_seen', '/create/film', 1, { doc: 'd9' }), s(null, 'sc', 'homepage_view', '/', 2), s(null, 'v1', 'landing_session_started', '/', 3), s(null, 'v1', 'homepage_view', '/', 2, { country: 'US' })])
  igual([q.contas, q.visitantes, q.pessoas.length], [0, 1, 0], 'conta da casa sai, com a navegação dela sem login')
  q = quadro([s(null, 'volta', 'landing_session_started', '/', 3, { ip: 'r' }), s(null, 'volta', 'pricing_view', '/pricing', 2), s(null, 'sa', 'landing_session_started', '/', 5, { ip: 'r' }), s(null, 'sa', 'homepage_view', '/', 4), s('ana', 'sa', 'visit_page_seen', '/create/film', 1, { doc: 'd1' })])
  igual([q.contas, q.visitantes], [1, 0], 'quem entrou na conta não conta duas vezes')
  igual([pessoa(quadro([s('ana', 'sa', 'x', '/', 1)], { perfis: [perfil('ana', { created_at: ha(60) })] })).nova, pessoa(quadro([s('ana', 'sa', 'x', '/', 1)])).nova], [true, false], 'conta nova é a das últimas 24 horas')

  // ── visitante sem conta ──
  q = quadro([s(null, 'v1', 'landing_session_started', '/signup', 1), s(null, 'v2', 'landing_session_started', '/signup', 1, { source: 'chatgpt.com' }), s(null, 'v2', 'visit_stay', '/signup', 1, { clicked: true }), s(null, 'v3', 'homepage_view', '/', 9), s(null, null, 'homepage_view', '/', 1)])
  igual([q.visitantes, q.telas], [1, [{ nome: 'Cadastro', n: 1 }]], 'robô que cai direto no cadastro, sessão antiga e linha sem sessão não contam')

  // ── pagamento ──
  const noCaixa = (avisos, sinais = [s('ana', 'sa', 'visit_tab_hidden', '/pricing', 4, { doc: 'd1' })]) => quadro(sinais, { avisos })
  q = noCaixa([a('ana', 'sa', 'checkout_started', 4)])
  igual([q.pagando, pessoa(q).pagamento, q.contas], [1, { estado: 'aberto', em: AGORA - 4 * MIN, plano: 'Creator' }, 0], 'abriu o pagamento e saiu para a página do cartão')
  q = noCaixa([a('ana', 'sa', 'checkout_started', 9), a('ana', 'sa', 'checkout_started', 4, { tier: 'pro' })])
  igual([q.pagando, pessoa(q).pagamento.plano], [1, 'Studio'], 'abriu duas vezes: uma pessoa, a abertura mais nova')
  q = noCaixa([a('ana', 'sa', 'checkout_started', 4), a('ana', 'sa', 'checkout_cancelled', 2)])
  igual([q.pagando, pessoa(q).pagamento.estado], [0, 'voltou'], 'voltou sem pagar: não está mais no pagamento')
  q = noCaixa([a('ana', 'sa', 'checkout_cancelled', 8), a('ana', 'sa', 'checkout_started', 4)])
  igual([q.pagando, pessoa(q).pagamento.estado], [1, 'aberto'], 'voltou e abriu de novo: está no pagamento')
  q = noCaixa([a('ana', 'sa', 'checkout_started', 4), a('ana', 'sa', 'payment_success', 1)])
  igual([q.pagando, pessoa(q).pagamento.estado, pessoa(q).pagamento.em], [0, 'pagou', AGORA - MIN], 'pagou')
  igual(noCaixa([a('ana', 'sa', 'checkout_started', 4, { ua_class: 'bot' }), a('ana', 'sa', 'checkout_started', 4, { prefetch: 'true' })]).pagando, 0, 'robô e página carregada antes do clique não são pagamento')
  igual(noCaixa([a('casa', 'sc', 'checkout_started', 4), a(null, 'sc', 'checkout_started', 3)], [s('casa', 'sc', 'x', '/', 5)]).pagando, 0, 'teste da casa não é cliente no pagamento')
  igual(noCaixa([a('casa', 'sc', 'checkout_started', 4)], [s(null, 'sc', 'landing_session_started', '/', 4), s(null, 'sc', 'pricing_view', '/pricing', 3)]).visitantes, 0, 'casa que só deixou o pagamento registrado também não vira visitante')
  q = noCaixa([a(null, 'v1', 'checkout_started', 3, { film_complete_id: 'f' })], [s(null, 'v1', 'pricing_view', '/pricing', 3, { country: 'DE' })])
  igual([q.pagando, q.semConta], [1, [{ estado: 'aberto', em: AGORA - 3 * MIN, plano: 'Filme completo', pais: 'Alemanha', origem: null, aparelho: null, tela: 'Planos' }]], 'quem paga sem conta aparece com o país')
  igual(noCaixa([a('ana', 'sa', 'checkout_started', 31)]).pagando, 0, 'pagamento aberto há mais de meia hora sai')

  // ── filme e ordem ──
  const filme = { titulo: 'O farol', segundos: 15, etapa: 'cenas', desde: AGORA - 2 * MIN }
  q = quadro([s('bia', 'sb', 'visit_page_seen', '/', 1, { doc: 'd2' })], { filmes: new Map([['ana', filme], ['casa', filme]]) })
  igual([q.filmes, q.pessoas.map(p => p.id), pessoa(q).sinal], [1, ['ana', 'bia'], null], 'filme de quem não está no site aparece, sem contar a casa')
  igual(quadro([], { filmes: null }).filmes, null, 'sem leitura dos filmes: traço, nunca zero')
  q = quadro([s('ana', 'sa', 'x', '/', 1), s('bia', 'sb', 'x', '/', 4)], { avisos: [a('bia', 'sb', 'checkout_started', 4)] })
  igual(q.pessoas.map(p => p.id), ['bia', 'ana'], 'quem está no pagamento vem primeiro')
  igual([haQuanto(AGORA - 20_000, AGORA), haQuanto(AGORA - 3 * MIN, AGORA), haQuanto(AGORA + MIN, AGORA)], ['agora', 'há 3 min', 'agora'], 'tempo em palavras')
  return provas
}

const provas = provar()

// ── leitura real: colunas pedidas, cortes de tempo e contas da casa ──
{
  const linhas = {
    events: [
      { id: '0', user_id: 'u1', session_id: 'x1', name: 'landing_session_started', path: '/', created_at: ha(3), metadata: { is_bot: 'false' } },
      { id: '1', user_id: 'u1', session_id: 'x1', name: 'visit_page_seen', path: '/create/film', created_at: ha(1), metadata: { is_bot: 'false', visit_document: 'd1', country: 'US' } },
      { id: '2', user_id: 'u1', session_id: 'x1', name: 'visit_page_seen', path: '/create/film', created_at: ha(1), metadata: { is_bot: 'true' } },
      { id: '3', user_id: 'u2', session_id: 'x2', name: 'visit_page_seen', path: '/', created_at: ha(1), metadata: { is_bot: 'false', visit_document: 'd2' } },
      { id: '4', user_id: 'u1', session_id: 'gera-0001', name: 'cinematic_submission_claim', path: '/api/generate-video-cinematic', created_at: ha(3), metadata: { status: 'settled', topic: 'O farol', duration: '15' } },
      { id: '5', user_id: 'u1', session_id: 'x1', name: 'checkout_started', path: '/api/stripe/checkout', created_at: ha(2), metadata: { tier: 'starter', ua_class: 'browser', prefetch: 'false' } },
    ],
    profiles: [
      { id: 'u1', email: 'cliente@exemplo.test', plan: 'basic', created_at: ha(9000), signup_country: 'US', last_country: 'CA' },
      { id: 'u2', email: 'pessoa+teste@shortsforgeai.com', plan: 'pro', created_at: ha(9000), signup_country: 'US', last_country: null },
    ], videos: [],
  }
  let falha = false
  const valor = (l, c) => (c.includes('->') ? l.metadata?.[c.split(/->>?/)[1]] : l[c])
  const db = { from(tabela) {
    const f = []; let colunas = []
    const q = {
      select: c => { colunas = c.split(','); return q }, eq: (c, v) => { f.push(l => String(valor(l, c)) === v); return q }, in: (c, v) => { f.push(l => v.includes(valor(l, c))); return q },
      not: c => { f.push(l => valor(l, c) != null); return q }, gte: (c, v) => { f.push(l => l[c] >= v); return q }, lte: (c, v) => { f.push(l => l[c] <= v); return q }, order: () => q, range: () => q,
      then: (ok, erro) => Promise.resolve(falha && colunas.some(c => c.startsWith('render:')) ? { data: null, error: { message: 'timeout' } } : { data: linhas[tabela].filter(l => f.every(x => x(l))).map(l => Object.fromEntries(colunas.map(c => { const [nome, de] = c.includes(':') ? c.split(':') : [c, c]; return [nome, valor(l, de) ?? null] }))), error: null }).then(ok, erro),
    }
    return q
  } }
  const { lerAgora } = createOfflineLoader({ mocks: { stripe: { __esModule: true, default: class {} }, '@/lib/stripe': { stripe: {} }, '../serverEvents': { writeServerEvent: async () => {} } }, globals: { performance } })('lib/admin/painel/leitura.ts')
  const q = puro(await lerAgora(db, AGORA))
  assert.deepEqual([q.contas, q.visitantes, q.pagando, q.filmes, q.pessoas.length], [1, 0, 1, 1, 1], 'leitura: uma cliente, a casa fora')
  const p = q.pessoas[0]
  assert.deepEqual([p.email, p.pais, p.assinante, p.tela, p.pagamento.plano, p.filme.titulo, p.filme.etapa, p.filme.segundos], ['cliente@exemplo.test', 'Canadá', true, 'Criar filme', 'Starter', 'O farol', 'cenas', 15], 'leitura: tudo da pessoa')
  falha = true
  assert.equal((await lerAgora(db, AGORA)).filmes, null, 'leitura: filme sem resposta não derruba o quadro')
}

// ── a lista de pessoas nunca fica guardada no navegador, e só este bloco lê a cada 10 segundos ──
{
  const guarda = new Map(), pediu = []
  let ler
  const usa = createOfflineLoader({
    mocks: {
      react: { useCallback: f => f, useRef: v => ({ current: v }), useEffect: f => { f() }, useState: v => [v, () => {}] },
      '@/lib/admin/visiblePolling': { startVisiblePolling: (carrega, ms, o) => { ler = carrega; pediu.push([ms, o.everyMs]); return () => {} } },
    },
    globals: { window: { setTimeout: () => 0, clearTimeout() {}, dispatchEvent() {} }, AbortController, Event, localStorage: { getItem: k => guarda.get(k) ?? null, setItem: (k, v) => guarda.set(k, v) },
      fetch: async () => ({ ok: true, status: 200, json: async () => ({ dados: { pessoas: [{ email: 'x' }] }, lidoEm: Date.now(), atrasado: false }) }) },
  })('components/admin/painel/useBloco.ts')
  usa.useBloco('agora', 10_000); await ler()
  assert.equal(guarda.size, 0, 'e-mail de cliente não fica no navegador')
  usa.useBloco('dias'); await ler()
  assert.equal(guarda.size, 1, 'contraprova: bloco de somas continua guardado')
  assert.deepEqual(pediu, [[60_000, 10_000], [60_000, undefined]], 'só quem pede tem o passo curto')
}
{
  const carregar = opcoes => {
    const esperas = []
    const { startVisiblePolling } = createOfflineLoader({ globals: { document: { visibilityState: 'visible', addEventListener() {}, removeEventListener() {} }, window: { setTimeout: (_f, t) => { esperas.push(t); return 1 }, clearTimeout() {} } } })('lib/admin/visiblePolling.ts')
    startVisiblePolling(async () => {}, 60_000, opcoes)
    return new Promise(r => setImmediate(() => r(esperas[0])))
  }
  assert.deepEqual([await carregar({}), await carregar({ everyMs: 10_000 }), await carregar({ everyMs: 1 })], [60_000, 10_000, 5_000], 'piso de um minuto é o padrão; o passo curto nunca passa de 5 segundos')
}

// ── defeitos plantados: cada um tem de ser pego ──
const alvo = 'lib/admin/painel/agora.ts'
const DEFEITOS = [
  ['presente por meia hora', 'export const ONLINE_MS = 5 * MIN', 'export const ONLINE_MS = 30 * MIN'],
  ['aba escondida conta', 'online: sinal !== null && !oculta && ', 'online: sinal !== null && '],
  ['qualquer aba escondida derruba', '.every(nome => nome === ESCONDEU)', '.some(nome => nome === ESCONDEU)'],
  ['endereço escondido não é resolvido', "if (atual.path !== '/…') return nomeDaTela(atual.path)", 'return nomeDaTela(atual.path)'],
  ['tela da aba escondida', 'sinais.find(s => s.name !== ESCONDEU) ?? sinais[0]', 'sinais[0]'],
  ['casa sem login vira visitante', 'if (comConta.has(sessao) || deFora.has(sessao)', 'if (comConta.has(sessao)'],
  ['mesma pessoa contada duas vezes', 'contadas.add(rede(pouso))\n    soma(pessoa.tela)', 'soma(pessoa.tela)'],
  ['abertura sem prova conta', 'const pouso = sessoes.get(sessao)', 'const pouso = sessoes.get(sessao) ?? seus[0]'],
  ['robô no pagamento', 'lista.find(ehPagamentoAberto)', "lista.find(a => a.name === 'checkout_started')"],
  ['voltou continua no pagamento', "p.estado === 'aberto').length", "p.estado !== 'pagou').length"],
  ['volta antiga apaga abertura nova', " && ms(a.created_at) >= ms(base.created_at))", ')'],
  ['teste da casa no pagamento', '!(a.user_id ? !perfis.has(a.user_id) : deFora.has(a.session_id ?? \'\'))', 'true'],
  ['filmes sem leitura viram zero', ': null,\n    telas', ': 0,\n    telas'],
  ['pagamento perde a vez', "(p.pagamento && p.pagamento.estado !== 'voltou' ? 4 : 0)", '0'],
  ['sinal do futuro', 'return t <= agora && ', 'return '],
  ['painel conta como tela', '!FORA.test(s.path) && ', ''],
]
const original = fs.readFileSync(alvo, 'utf8').replace(/\r\n/g, '\n')
for (const [nome, de, para] of DEFEITOS) {
  assert.equal(original.split(de).length, 2, 'defeito precisa de um lugar só: ' + nome)
  assert.throws(() => provar((arquivo, texto) => (arquivo === alvo ? texto.replace(de, () => para) : texto)), { name: 'AssertionError' }, 'passou batido: ' + nome)
}
console.log(`certo: ${provas} provas · ${DEFEITOS.length}/${DEFEITOS.length} defeitos pegos · leitura, passo de atualização e nada de e-mail guardado`)
