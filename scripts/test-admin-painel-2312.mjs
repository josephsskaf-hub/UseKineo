// KINEO-ADMIN-NOVO-2312 — a tela /admin: contas do caminho da compra, avisos, leitura que falha e porta de acesso.
// Roda o código real contra um banco de mentira em memória. Sem rede, sem chave, sem dado de cliente.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import React from 'react'
import * as jsx from 'react/jsx-runtime'
import { renderToStaticMarkup } from 'react-dom/server'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const ler = p => fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n')
const puro = v => JSON.parse(JSON.stringify(v))
let provas = 0
const certo = (cond, nome) => { assert.ok(cond, nome); provas++ }
const igual = (a, b, nome) => { assert.deepEqual(puro(a), puro(b), nome); provas++ }

const AGORA = Date.parse('2026-12-30T22:00:00-03:00'), DIA = 86_400_000
const em = (diasAtras, hora = '12:00') => new Date(Date.parse(new Date(AGORA - 3 * 3_600_000 - diasAtras * DIA).toISOString().slice(0, 10) + `T${hora}:00-03:00`)).toISOString()

// ── banco de mentira: aplica os filtros de verdade e corta em mil linhas, como o PostgREST ──
function banco(tabelas) {
  const estado = { leituras: [], falhar: null }
  const valor = (linha, coluna) => (coluna.includes('->>') ? linha.metadata?.[coluna.split('->>')[1]] : linha[coluna])
  const parecido = (texto, padrao) => new RegExp('^' + padrao.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/[%*]/g, '.*') + '$', 'i').test(texto ?? '')
  const db = {
    rpc: async (nome, args) => {
      estado.leituras.push(nome)
      const linhas = tabelas.events.filter(e => args.p_contas.includes(e.user_id) && e.session_id)
      return nome === 'admin_sessoes_de_contas' ? { data: [...new Set(linhas.map(e => e.session_id))], error: null } : { data: null, error: { code: 'x' } }
    },
    from(tabela) {
      estado.leituras.push(tabela)
      const filtros = [], ordem = []
      let colunas = [], faixa = null
      const q = {
        select: c => { colunas = c.split(',').map(x => x.trim()); return q },
        eq: (c, v) => { filtros.push(l => String(valor(l, c)) === String(v)); return q },
        neq: (c, v) => { filtros.push(l => valor(l, c) != null && valor(l, c) !== v); return q },
        in: (c, vs) => { filtros.push(l => vs.includes(valor(l, c))); return q },
        not: (c, _is, _null) => { filtros.push(l => valor(l, c) != null); return q },
        gte: (c, v) => { filtros.push(l => Date.parse(valor(l, c)) >= Date.parse(v)); return q },
        lte: (c, v) => { filtros.push(l => Date.parse(valor(l, c)) <= Date.parse(v)); return q },
        lt: (c, v) => { filtros.push(l => Date.parse(valor(l, c)) < Date.parse(v)); return q },
        or: texto => {
          const partes = texto.split(',').map(t => { const [c, op, ...r] = t.split('.'); const v = r.join('.'); return l => (op === 'eq' ? valor(l, c) === v : parecido(valor(l, c), v)) })
          filtros.push(l => partes.some(p => p(l))); return q
        },
        order: c => { ordem.push(c); return q },
        range: (a, b) => { faixa = [a, Math.min(b, a + 999)]; return q },
        then: (ok, erro) => Promise.resolve().then(() => {
          if (estado.falhar?.(tabela)) return { data: null, error: { message: 'canceling statement due to statement timeout' } }
          const linhas = tabelas[tabela].filter(l => filtros.every(f => f(l))).sort((a, b) => ordem.map(c => String(a[c]).localeCompare(String(b[c]))).find(Boolean) ?? 0)
          const data = linhas.slice(faixa?.[0] ?? 0, (faixa?.[1] ?? 999) + 1).map(l => Object.fromEntries(colunas.map(c => { const [alias, resto] = c.includes(':') ? c.split(':') : [c, c]; return [alias, valor(l, resto) ?? null] })))
          return { data, error: null }
        }).then(ok, erro),
      }
      return q
    },
  }
  return { db, estado }
}

const CASA = 'pessoa+teste@shortsforgeai.com'
function mundo() {
  let n = 0
  const id = p => `${p}-${String(++n).padStart(5, '0')}`
  const t = { profiles: [], videos: [], events: [], film_review_notes: [], courtesy_grants: [] }
  const conta = (dias, pais, extra = {}) => { const c = { id: id('c'), email: `${n}@exemplo.test`, created_at: em(dias, '08:00'), signup_country: pais, plan: 'free', plan_expires_at: null, ...extra }; t.profiles.push(c); return c }
  const filme = (c, dias, nota, extra = {}) => { const v = { id: id('v'), user_id: c.id, created_at: em(dias, '10:00'), status: 'completed', video_url: `https://exemplo.test/${n}.mp4`, ...extra }; t.videos.push(v); if (nota != null) t.film_review_notes.push({ link: v.video_url, quando: v.created_at, nota, produto: 'filme', fonte: 'gemini' }); return v }
  const evento = (c, name, dias, hora = '11:00', metadata = {}, extra = {}) => t.events.push({ id: id('e'), user_id: c?.id ?? null, session_id: null, path: '/', name, created_at: em(dias, hora), metadata, ...extra })
  const pagar = (c, dias, valor = 1500, plano = 'basic') => { c.plan = plano; evento(c, 'payment_success', dias, '12:00', { source: 'stripe_webhook', stripe_livemode: true, checkout_mode: 'subscription', stripe_payment_status: 'paid', stripe_session_id: 'cs_' + c.id, stripe_subscription_id: 'sub_' + c.id, amount_total: valor, currency: 'usd', billing: 'monthly' }) }
  return { t, conta, filme, evento, pagar, id }
}

const carregar = (mocks = {}, globals = {}, source = null) => createOfflineLoader({
  source,
  mocks: { stripe: { __esModule: true, default: class {} }, '@/lib/stripe': { stripe: {} }, '../serverEvents': { writeServerEvent: async () => {} }, ...mocks },
  globals: { performance, ...globals },
})

// ── 1. contas do caminho da compra ────────────────────────────────────────────
{
  const C = carregar()('lib/admin/painel/contas.ts')
  const m = mundo()
  const [a, b, c, d, e, f] = ['US', 'DE', 'GB', 'US', 'FR', 'US'].map(p => m.conta(5, p))
  const india = m.conta(5, 'IN'), antiga = m.conta(35, 'US')
  m.filme(a, 4); m.filme(b, 4); m.filme(c, 4); m.filme(d, 4); m.filme(india, 4); m.filme(antiga, 34)
  m.evento(a, 'delivery_offer_viewed', 4, '10:30'); m.evento(a, 'checkout_started', 4, '10:40'); m.pagar(a, 4)
  m.evento(b, 'pricing_view', 5, '09:00')                       // plano visto ANTES do filme: não conta como oferta
  m.evento(b, 'checkout_started', 3, '10:00')                   // abriu sem ter visto oferta
  m.evento(c, 'month2_annual_offer_shown', 4, '10:30')          // viu e não abriu
  m.evento(d, 'pricing_view', 3, '10:00'); m.evento(d, 'checkout_started', 4, '09:00') // abriu antes da oferta
  m.evento(e, 'checkout_started', 5, '09:30')                   // abriu sem filme
  m.evento(f, 'checkout_started', 5, '09:30', { ua_class: 'bot' }) // robô não abre pagamento
  m.evento(india, 'pricing_view', 3); m.evento(antiga, 'offer290_rescue_shown', 33)
  const eventos = m.t.events.map(x => ({ ...x, ua_class: x.metadata.ua_class, prefetch: x.metadata.prefetch }))
  const caminho = C.caminhoDaCompra(AGORA, m.t.profiles, m.t.videos, eventos, [{ user_id: a.id, created_at: em(4) }])
  igual(caminho.agora, { contas: 6, filme: 4, oferta: 3, pagamento: 4, depoisDaOferta: 1, pagou: 1 }, 'caminho dos últimos 30 dias')
  igual(caminho.antes, { contas: 1, filme: 1, oferta: 1, pagamento: 0, depoisDaOferta: 0, pagou: 0 }, 'os 30 anteriores não se misturam e a Índia fica fora')
  igual([C.maiorPerda({ contas: 100, filme: 80, oferta: 70, pagamento: 12, depoisDaOferta: 10, pagou: 4 }), C.maiorPerda({ contas: 9, filme: 8, oferta: 8, pagamento: 8, depoisDaOferta: 8, pagou: 8 }), C.maiorPerda({ contas: 0, filme: 0, oferta: 0, pagamento: 0, depoisDaOferta: 0, pagou: 0 })],
    ['60 pessoas viram uma oferta e não abriram o pagamento.', '1 pessoa criou a conta e não teve filme pronto.', null], 'a maior perda vem da conta e some quando não há')
  // ULTIMA-VENDA-2812 — o tempo é do relógio: a meia-noite não transforma uma venda de agora há pouco em "1 dia"
  const venda = (minutos, x = {}) => C.fraseDaUltimaVenda(AGORA, { ultimaVenda: new Date(AGORA - minutos * 60_000).toISOString(), ...x })
  igual([0.5, 1, 59, 60, 95, 1439, 1440, 2879, 2880].map(min => venda(min)), ['menos de 1 min', '1 min', '59 min', '1 h', '1 h 35 min', '23 h 59 min', '1 dia', '1 dia', '2 dias'].map(t => `Última venda há ${t}.`), 'há quanto tempo foi a última venda')
  igual(C.fraseDaUltimaVenda(Date.parse('2026-12-31T00:10:00-03:00'), { ultimaVenda: '2026-12-30T23:20:00-03:00' }), 'Última venda há 50 min.', 'passar da meia-noite não muda a conta')
  igual([9, 1, 0].map(vendas30 => venda(95, { vendas30 }).split('min. ')[1]),
    ['Em 30 dias foram 9.', 'Em 30 dias foi 1.', 'Em 30 dias não houve nenhuma.'], 'trinta dias, sem a comparação antiga')
  igual(C.fraseDaUltimaVenda(AGORA, { ultimaVenda: null, vendas30: 0, vendas30Ha7: 0 }), 'Nenhuma venda ainda.', 'sem venda nenhuma')
  const vendidas = C.vendasRecentes(AGORA, [em(6, '00:01'), em(7, '23:59'), em(29, '00:01'), em(30, '23:59'), em(59, '00:01'), em(60, '23:59')].map((created_at, i) => ({ user_id: 'u' + i, created_at })))
  igual([vendidas.vendas7, vendidas.vendas30, vendidas.vendas7Antes, vendidas.vendas30Ha7], [1, 3, 0, 2], 'sete e trinta dias incluem hoje. Há sete dias às 22 h, a compra das 23 h 59 ainda não tinha ocorrido')
  // avisos: valem com o número ruim e somem com o número bom
  const ruim = { agora: { contas: 40, filme: 28, oferta: 25, pagamento: 6, depoisDaOferta: 3, pagou: 1 }, antes: {} }, bom = { agora: { contas: 40, filme: 39, oferta: 30, pagamento: 15, depoisDaOferta: 14, pagou: 9 }, antes: {} }
  const semana = nota => Array.from({ length: 7 }, () => ({ filmes: 3, soma: nota * 3, notas: 3 }))
  igual(C.precisaDeAtencao({ caminho: ruim, dias: semana(7.4), visitas: { robos: { nome: 'Singapura', n: 300 } } }).map(x => x.titulo),
    ['A oferta convence pouca gente', '12 contas ficaram sem nenhum filme', 'Nota dos filmes em 7,4'], 'avisos com número ruim')
  igual(C.precisaDeAtencao({ caminho: bom, dias: semana(8.2), visitas: { robos: null } }), [], 'avisos somem com número bom')
  igual(C.precisaDeAtencao({}), [], 'bloco sem leitura não inventa aviso')
  const parado = semana(9); parado[5].filmes = 0
  igual(C.precisaDeAtencao({ dias: parado })[0].titulo, 'Nenhum filme entregue ontem', 'dia sem entrega avisa')
  // mudanças: depois contra o mesmo tempo antes
  const mud = [{ em: em(2), titulo: 'M', olhar: 'pagamento' }, { em: em(2), titulo: 'N', olhar: 'nota' }, { em: em(0, '21:59'), titulo: 'V', olhar: 'venda', ate: '2027-01-02' }]
  const abriu = (u, d) => ({ name: 'checkout_started', user_id: u, created_at: em(d, '13:00') })
  igual(C.lerMudancas(AGORA, mud, [{ link: '1', quando: em(1), nota: '8.5' }, { link: '2', quando: em(4), nota: 6 }], [abriu('a', 1), abriu('a', 1), abriu('b', 1), abriu('c', 3)], []).map(x => x.frase),
    ['Vale até 02/01. Ainda sem cliente para medir', '2 pessoas abriram o pagamento depois. No mesmo tempo antes: 1', '1 filme depois dele, nota 8,5. Na semana antes: 6,0'], 'efeito de cada mudança')
  igual([C.ateOndeFoi({ pagamento: true }), C.ateOndeFoi({ filme: true, oferta: true }), C.ateOndeFoi({})], ['Abriu o pagamento, sem filme', 'Viu uma oferta', 'Só criou a conta'], 'até onde foi')
  igual(['bing.com', 'www.bing.com', 'chatgpt.com', 'direct', 'ca.search.yahoo.com', 'ai_assistant_likely'].map(C.nomeDaOrigem), ['Bing', 'Bing', 'ChatGPT', 'Direto', 'Yahoo', 'Outra IA, provável'], 'nome da origem')
  igual(['claude.ai', 'claude', 'claude_connector', 'generate_in_claude', 'chatgpt_gpt', 'perplexity.ai', 'copilot.microsoft.com', 'claudette.test'].map(C.nomeDaOrigem), ['Claude', 'Claude', 'Claude', 'Claude', 'ChatGPT', 'Outra IA', 'Outra IA', 'claudette.test'], 'Claude tem nome próprio, e os nossos links dentro dele contam para ele')
  const { PAISES_QUE_COMPRAM } = carregar()('lib/admin/painel/paisQueCompra.ts'), { PAISES_FILME_GRATIS } = carregar()('lib/freeFilmPolicy.ts')
  certo([...PAISES_QUE_COMPRAM].every(p => PAISES_FILME_GRATIS.includes(p)) && !PAISES_QUE_COMPRAM.has('BR') && !PAISES_QUE_COMPRAM.has('IN'), 'país que compra cabe na lista do filme grátis')
}

// ── 2. última leitura boa ─────────────────────────────────────────────────────
{
  let agora = 1_000_000
  class Relogio extends Date { static now() { return agora } }
  const { comUltimoBom } = carregar({}, { Date: Relogio })('lib/admin/painel/ultimoBom.ts')
  const guardado = comUltimoBom(60_000), cai = async () => { throw new Error('banco ocupado') }
  await assert.rejects(guardado(cai), /banco ocupado/, 'sem leitura boa antes, a falha aparece e nenhum zero é inventado'); provas++
  igual(await guardado(async () => ({ n: 7 })), { dados: { n: 7 }, lidoEm: 1_000_000, atrasado: false }, 'leitura boa')
  agora += 61_000
  igual(await guardado(cai), { dados: { n: 7 }, lidoEm: 1_000_000, atrasado: true }, 'leitura que falha mostra o último número bom com a hora dele')
  igual(await guardado(async () => ({ n: 9 })), { dados: { n: 9 }, lidoEm: 1_061_000, atrasado: false }, 'a tentativa seguinte volta ao normal na hora')
}

// ── 3. rota: porta, blocos independentes, números contra a conta feita à mão ──
{
  const m = mundo()
  const paga = m.conta(20, 'US', { signup_utm_source: 'chatgpt' }), gratis = m.conta(1, 'DE', { signup_referrer: 'https://www.bing.com/' }), vencido = m.conta(40, 'US', { plan_expires_at: em(1) })
  m.filme(paga, 19, 9); m.filme(gratis, 0, 6); m.evento(paga, 'pricing_view', 18); m.evento(paga, 'checkout_started', 18, '11:30'); m.pagar(paga, 3, 1500)
  m.pagar(vencido, 39, 2900, 'pro')
  // CARTAO-RECUSADO-2512 — renovação recusada depois do último pagamento sai da conta; recusa que foi paga depois não.
  const recusado = m.conta(70, 'BR', { plan: 'basic' }), acertou = m.conta(75, 'BR', { plan: 'starter' })
  m.pagar(recusado, 66, 1900, 'basic'); m.evento(recusado, 'subscription_access_held_during_dunning', 5); m.pagar(acertou, 70, 900); m.evento(acertou, 'subscription_access_held_during_dunning', 40); m.pagar(acertou, 38, 900)
  // SAIDA-MARCADA-2512 — quem marcou a saída ainda está em dia e aparece à parte, com a data e as palavras dele; quem desistiu de sair não.
  const deSaida = m.conta(80, 'BR', { plan: 'starter' }), ficou = m.conta(81, 'BR', { plan: 'starter' }); for (const [c, d] of [[deSaida, 61], [ficou, 62]]) { m.pagar(c, d, 900, 'starter'); c.stripe_subscription_id = 'sub_' + c.id; m.evento(c, 'subscription_cancel_scheduled', 8, '09:00', { subscription_ref: 'sub_' + c.id, ends_at: em(-3), feedback: 'low_quality', comment: 'Ficou curto.' }) }
  // As primeiras compras têm mais de um mês. As faturas seguintes cobrem o corte.
  for (const c of [recusado, acertou, deSaida, ficou]) m.evento(c, 'subscription_invoice_paid', 20, '09:00', { amount_paid: c === recusado ? 1900 : 900, tier: c.plan })
  m.evento(ficou, 'subscription_cancel_undone', 7, '09:00', { subscription_ref: 'sub_' + ficou.id })
  const casa = m.conta(2, 'US', { email: CASA }); m.pagar(casa, 2, 9900, 'pro'); m.filme(casa, 1, 2)
  m.t.film_review_notes.push({ link: 'auto', quando: em(1), nota: 1, produto: 'filme', fonte: 'auto' }, { link: 'antigo', quando: em(1), nota: 1, produto: 'filme', fonte: 'revisor' }, { link: 'sem-fonte', quando: em(1), nota: 1, produto: 'filme', fonte: null })
  for (let i = 0; i < 2300; i++) m.conta(i % 25, i % 2 ? 'IN' : 'BR') // passa de duas páginas de mil
  const pouso = (sessao, pais, extra = {}) => m.evento(null, 'landing_session_started', 1, '09:00', { is_bot: 'false', country: pais, source: 'chatgpt.com', ...extra }, { session_id: sessao })
  pouso('s1', 'US'); pouso('s1', 'US'); pouso('s2', 'US', { source: 'direct' }); pouso('s3', 'US', { is_bot: 'true' }); pouso('s4', 'IN'); pouso('s5', 'BR'); pouso('casa', 'US')
  for (const session_id of ['s1', 's2', 's3', 's4', 'casa']) m.evento(null, 'visit_stay', 1, '09:00', { clicked: true }, { session_id })
  m.evento(casa, 'pricing_view', 1, '09:05', {}, { session_id: 'casa' })
  for (let i = 0; i < 60; i++) pouso('sg' + i, 'SG', { source: null })

  const { db, estado } = banco(m.t)
  const sessao = { user: { email: 'josephskaf@hotmail.com' } }
  let servico = true, agora = AGORA
  class Relogio extends Date { constructor(...a) { super(...(a.length ? a : [agora])) } static now() { return agora } }
  const { GET } = carregar({
    'next/server': { NextResponse: { json: (body, o = {}) => ({ body, status: o.status ?? 200, headers: o.headers }) } },
    '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: sessao.user } }) } }) },
    '../../_shared/db': { isAdminEmail: e => e === 'josephskaf@hotmail.com', serviceClient: () => (servico ? db : null) },
  }, { Date: Relogio })('app/api/admin/painel/[bloco]/route.ts')
  const pedir = bloco => GET(new Request('https://exemplo.test/'), { params: { bloco } })
  const BLOCOS = ['dinheiro', 'caminho', 'dias', 'motores', 'visitas', 'pessoas', 'mudancas', 'semanas']

  for (const user of [null, { email: 'outra@exemplo.test' }]) {
    sessao.user = user
    for (const b of [...BLOCOS, 'nada']) igual((await pedir(b)).status, 403, 'porta fechada em ' + b)
  }
  igual(estado.leituras, [], 'quem não é do admin não provoca leitura nenhuma')
  sessao.user = { email: 'josephskaf@hotmail.com' }
  igual([(await pedir('nada')).status, (await pedir('__proto__')).status], [404, 404], 'bloco desconhecido')

  // um bloco cai, os outros seguem
  estado.falhar = t => t === 'film_review_notes'
  igual([(await pedir('dias')).status, (await pedir('dinheiro')).status], [503, 200], 'a falha de um bloco não derruba o outro')
  estado.falhar = null

  const lido = {}
  for (const b of BLOCOS) { const r = await pedir(b); igual([r.status, r.body.atrasado, r.headers['Cache-Control']], [200, false, 'private, no-store'], b); lido[b] = puro(r.body.dados) }
  igual(lido.dinheiro, { mensal: 42, assinantes: 4, antes: { mensal: 46, assinantes: 4 }, recusados: 1, mensalRecusado: 19, saindo: [{ quem: deSaida.id, nome: null, plano: 'starter', mensal: 9, fim: em(-3), motivo: 'qualidade', texto: 'Ficou curto.' }], mensalSaindo: 9, duas: [], ultimaVenda: em(3), vendas7: 1, vendas7Antes: 0, vendas30: 1, vendas30Ha7: 0 }, 'dinheiro: só cliente que paga agora. Há sete dias, sai a venda nova e volta o cartão recusado. Saída marcada continua ativa')
  const { semanas, ultimas24h, forcas, origens, ha7Dias, ...caminhoLido } = lido.caminho
  igual(ha7Dias, { contas: 1, filme: 1, oferta: 1, pagamento: 1, depoisDaOferta: 1, pagou: 0 }, 'a conta já tinha aberto o pagamento há sete dias, mas a venda só veio depois')
  // KINEO-SINAIS-2712: as últimas 24 horas e a força de cada sinal saem da mesma leitura
  igual([ultimas24h.contas, ultimas24h.filme, ultimas24h.quis, ultimas24h.pagamento], [0, 0, 0, 0], 'as últimas 24 horas saem da mesma leitura do caminho')
  igual(lido.dias.notas24h, { soma: 6, notas: 1 }, 'a nota das últimas 24 horas sai da mesma leitura dos dias')
  igual(forcas, { contas: { pessoas: 3, assinaram: 2 }, pagamento: { pessoas: 1, assinaram: 1 }, quis: { pessoas: 1, assinaram: 1 }, naoQuis: { pessoas: 1, assinaram: 0 } }, 'força de cada sinal sai da mesma leitura')
  igual([semanas.length, semanas.reduce((t, s) => t + s.vendas, 0) > 0], [8, true], 'oito semanas completas saem da mesma leitura do caminho')
  igual(caminhoLido, { agora: { contas: 2, filme: 2, oferta: 1, pagamento: 1, depoisDaOferta: 1, pagou: 1 }, antes: { contas: 1, filme: 0, oferta: 0, pagamento: 0, depoisDaOferta: 0, pagou: 1 } }, 'caminho lido do banco')
  const soma = k => lido.dias.dias.reduce((t, d) => t + d[k], 0)
  igual([lido.dias.dias.length, soma('contas'), soma('compra'), soma('filmes'), soma('notas'), soma('boas'), soma('pagamento'), soma('vendas')], [30, 2302, 2, 2, 3, 1, 1, 1], 'dias: nenhuma conta cortada em mil, casa fora, nota automática fora')
  igual(lido.visitas, { total: 2, ultimas24h: 0, origens: [{ nome: 'ChatGPT', n: 1 }, { nome: 'Direto', n: 1 }], paises: [{ nome: 'Estados Unidos', n: 2 }], semToque: 60 }, 'pessoas e aberturas sem toque apenas de país que compra')
  const geral = lido.semanas.gerais.at(-1), somaS = k => lido.semanas.gerais.reduce((t, s) => t + s[k], 0)
  igual([lido.semanas.gerais.length, geral.visitas, geral.filmes, geral.notas, geral.entrou, somaS('filmes'), somaS('notas')], [8, 2, 0, 1, 15, 1, 2], 'semanas: visita sem robô e sem casa, dinheiro sem a casa, hoje e nota automática fora')
  igual(geral.semToque, 60, 'mesmo recorte de países na semana completa')
  certo(somaS('contas') > 2000, 'semanas: nenhuma conta cortada em mil')
  // ORIGENS-2812 — as origens somam a mesma semana dos outros blocos: todas as contas, e nelas as de país que compra
  const somaO = k => origens.reduce((t, o) => t + o[k], 0)
  igual([somaO('semana'), somaO('antes'), somaO('compra')], [geral.contas, lido.semanas.gerais.at(-2).contas, semanas.at(-1).contas], 'as origens fecham com a semana do primeiro bloco')
  igual(origens.map(o => [o.nome, o.compra, o.assinaram]), [['Direto', 0, 5], ['Bing', 1, 0], ['ChatGPT', 0, 1], ['Google', 0, 0], ['Claude', 0, 0]], 'origens lidas do banco, sem a casa e com as quatro de sempre')
  igual(lido.pessoas.pessoas.map(p => [p.pais, p.origem, p.nota, p.pagou]), [['Alemanha', 'Bing', 6, false], ['Estados Unidos', 'ChatGPT', 9, true], ['Estados Unidos', 'Direto', null, true]], 'quem chegou por último')
  certo(!/@|email/.test(JSON.stringify(lido)), 'nenhuma resposta leva e-mail')

  // banco inteiro fora: cada bloco repete o último número bom, com a hora dele
  agora += 10 * 60_000
  estado.falhar = () => true
  for (const b of BLOCOS) { const r = await pedir(b); igual([r.status, r.body.atrasado, r.body.lidoEm, r.body.dados], [200, true, AGORA, lido[b]], 'último número bom em ' + b) }
  servico = false
  igual((await pedir('dinheiro')).status, 503, 'sem serviço não há leitura')
  sessao.user = null; servico = true
  igual((await pedir('dinheiro')).status, 403, 'número guardado não passa pela porta')
}

// ADMIN-7-DIAS-2912. Uma falha só no passado não retira os números de hoje nem repete consultas.
{
  const m = mundo(), cliente = m.conta(20, 'US')
  m.filme(cliente, 18, 9)
  m.pagar(cliente, 15, 1900)
  const ler = async falha => {
    const { db, estado } = banco(m.t)
    const L = carregar({}, {}, (arquivo, texto) => falha && ['lib/admin/painel/contas.ts', 'lib/admin/painel/dinheiro.ts'].includes(arquivo)
      ? texto + '\nfor (const f of ["diasHa7Dias","dinheiroHa7Dias","funilHa7Dias"]) exports[f] = () => { throw new Error("histórico indisponível") }'
      : texto)('lib/admin/painel/leitura.ts')
    const d = await L.lerDinheiro(db, AGORA), c = await L.lerCaminho(db, AGORA), dias = await L.lerDias(db, AGORA)
    return { agora: [d.mensal, d.assinantes, c.agora, dias.dias], antes: [d.antes, c.ha7Dias, dias.antes], leituras: estado.leituras }
  }
  const normal = await ler(false), ausente = await ler(true)
  certo(normal.antes.every(Boolean), 'os três históricos vieram')
  certo(ausente.antes.every(v => v === undefined), 'os três históricos falharam sem virar zero')
  igual(ausente.agora, puro(normal.agora), 'os números atuais sobrevivem à falha do histórico')
  igual(ausente.leituras, normal.leituras, 'sem nova tentativa de ler as tabelas')
}

// ── 3b. MOTORES-2812 — por tamanho do filme e pelo motor que ENTREGOU ─────────────
const CONTAS = 'lib/admin/painel/contas.ts', LEITURA = 'lib/admin/painel/leitura.ts', TELA = 'components/admin/painel/Motores.tsx'
async function provarMotores(source = (_rel, texto) => texto) {
  const abrir = carregar({}, {}, source), C = abrir(CONTAS), e = (a, b, nome) => assert.deepEqual(puro(a), b, nome)
  const f = (motor, segundos, dias, nota = null, minutos = null) => ({ em: new Date(AGORA - dias * DIA).toISOString(), segundos, motor, nota, minutos })
  const quadro = filmes => C.resumoDosMotores(AGORA, filmes).map(t => [t.nome, t.motores.map(m => `${m.motor} ${m.filmes}`).join()]), linha = filmes => C.resumoDosMotores(AGORA, filmes)[0].motores[0]
  e(quadro([15, 20, 21, 38, 39, 52, 53, 75].map(s => f('A', s, 1))), [['15 s', 'A 2'], ['30 a 35 s', 'A 2'], ['45 s', 'A 2'], ['60 s', 'A 2']], 'o tamanho sai da duração, e 90 s só aparece quando há filme')
  e(quadro([f('A', 76, 1)]), [['15 s', ''], ['30 a 35 s', ''], ['45 s', ''], ['60 s', ''], ['90 s', 'A 1']], 'tamanho sem filme continua na lista')
  e(quadro([f('A', 15, 1), f('B', 15, 1), f('B', 15, 13.9), f('B', 15, 14.1), f('B', 15, -.1), f('B', NaN, 1), f('B', 0, 1)])[0], ['15 s', 'B 2,A 1'], 'catorze dias, quem entregou mais primeiro, sem duração fica fora')
  const semana = (dias, notas) => notas.map(nota => f('A', 15, dias, nota)), novas = [8.5, 8.1, 7.9, 8.3, 8.2], velhas = [7.5, 7.7, 8, 7.6, 7.2]
  const a = linha([...semana(2, novas), ...semana(9, velhas), f('A', 15, 1, null, 30), f('A', 15, 1, null, 4), f('A', 15, 1, null, 2)])
  e([a.filmes, a.comNota, a.nota.toFixed(2), a.boas, a.minutos, a.semana], [13, 10, '7.90', 50, 4, .6], 'nota, parte com 8 ou mais, tempo do meio e mudança da semana')
  e([linha([...semana(2, novas), ...semana(9, velhas.slice(1))]).semana, linha([...semana(2, novas.slice(1)), ...semana(9, velhas)]).semana], [null, null], 'menos de cinco notas de um lado não vira mudança')
  e([linha([2, 9, 4, 6].map(min => f('A', 15, 1, null, min))).minutos, linha([f('A', 15, 1)]).minutos, linha([f('A', 15, 1)]).nota], [5, null, null], 'tempo que não se liga e nota que não veio ficam de fora, nunca zero')
  e([[7.96, 5], [7.94, 5], [6.96, 5], [6.94, 5], [9, 4], [null, 0]].map(([nota, comNota]) => C.tomDaNota({ nota, comNota })), ['bom', 'meio', 'meio', 'ruim', 'pouco', 'pouco'], 'a cor segue o número da tela')
  e([C.detalhesDoMotor(a), C.detalhesDoMotor({ filmes: 1, boas: null, minutos: null }), C.detalhesDoMotor({ filmes: 2, boas: 0, minutos: .2 })], [['13 filmes', '50% com 8 ou mais', 'pronto em 4 min'], ['1 filme', 'sem nota ainda'], ['2 filmes', '0% com 8 ou mais', 'pronto em 1 min']], 'o que vai escrito')

  // a leitura: o nome é o de quem entregou, a nota é a do endereço final e o tempo liga montagem, geração e pedido
  const m = mundo(), ana = m.conta(4, 'US'), casa = m.conta(4, 'US', { email: CASA }), nota = (link, valor) => m.t.film_review_notes.push({ link, quando: em(2), nota: valor, produto: 'filme', fonte: 'gemini' })
  const entregue = (c, extra) => m.filme(c, 2, null, { duration: 15, engine_used: 'omni', quality_mode: 'cinematic_kling', render_id: null, ...extra })
  const passo = (nome, hora, sessao, metadata = {}) => m.evento(ana, nome, 2, hora, metadata, { session_id: sessao })
  entregue(ana, { render_id: 'r1', final_video_url: 'https://exemplo.test/final.mp4' }); nota('https://exemplo.test/final.mp4', 9); nota(m.t.videos.at(-1).video_url, 2)
  passo('cinematic_submission_claim', '09:48', 'g1'); passo('compose_submission_claim', '09:58', 'g1', { render_id: 'r1' })
  nota(entregue(ana).video_url, 7)                                                     // sem montagem ligada: a nota vale, o tempo não
  passo('cinematic_submission_claim', '03:00', 'g2'); passo('compose_submission_claim', '03:10', 'g2') // montagem que não terminou não serve de ligação
  entregue(ana, { engine_used: null, duration: 60 }); entregue(ana, { status: 'failed' }); entregue(casa, { duration: 45 })
  const { tamanhos } = await abrir(LEITURA).lerMotores(banco(m.t).db, AGORA), OMNI = abrir('lib/engineLabel.ts').engineLabelFor(null, 'omni')
  const base = { boas: null, minutos: null, semana: null }
  e(tamanhos, [{ nome: '15 s', motores: [{ ...base, motor: OMNI, filmes: 2, comNota: 2, nota: 8, boas: 50, minutos: 12 }] }, { nome: '30 a 35 s', motores: [] }, { nome: '45 s', motores: [] }, { nome: '60 s', motores: [{ ...base, motor: 'Motor não registrado', filmes: 1, comNota: 0, nota: null }] }], 'motores lidos do banco')

  // a tela
  const tela = carregar({ 'react/jsx-runtime': jsx }, {}, source)(TELA)
  const html = renderToStaticMarkup(React.createElement(tela.default, { tamanhos: [{ nome: '15 s', motores: [a, { ...base, motor: 'B', filmes: 3, comNota: 3, nota: 5.2, boas: 0 }] }, { nome: '45 s', motores: [] }, { nome: '60 s', motores: [{ ...base, motor: 'C', filmes: 1, comNota: 0, nota: null }] }] }))
  const linhas = html.split('class="pn-motor"').slice(1)
  e([linhas.length, html.includes('data-vazio="true"><h3>45 s</h3><div><p>nenhum filme</p>'), linhas[0].includes('pn-sobe') && linhas[0].includes('▲ 8%') && linhas[0].includes('há 7 dias: 7,6') && linhas[0].includes('<strong>7,9</strong>') && /width:47\.\d+%/.test(linhas[0]) && !linhas[0].includes('poucos filmes')],
    [3, true, true], 'motor com nota, mudança da semana e barra de 6 a 10')
  e([linhas[1].includes('data-tom="pouco"') && linhas[1].includes('<small>poucos filmes</small><strong>5,2</strong>') && linhas[1].includes('width:4%') && !linhas[1].includes('pn-dif'), linhas[2].includes('<strong>N/D</strong>') && linhas[2].includes('sem nota ainda') && !linhas[2].includes('poucos filmes') && !linhas[2].includes('<i')], [true, true], 'poucos filmes na cor apagada, sem nota é N/D')
}
await provarMotores(); provas += 11
const DEFEITOS = [
  [CONTAS, "[20, '15 s']", "[30, '15 s']"], [CONTAS, "[75, '60 s']", "[80, '60 s']"], [CONTAS, "nome === '90 s'", 'false'], [CONTAS, 'agora - DIAS_DOS_MOTORES * DIA_MS && ms(f.em) <= agora', 'agora - DIAS_DOS_MOTORES * DIA_MS'], [CONTAS, 'DIAS_DOS_MOTORES = 14', 'DIAS_DOS_MOTORES = 30'],
  [CONTAS, 'POUCOS_FILMES = 5', 'POUCOS_FILMES = 4'], [CONTAS, 'b.filmes - a.filmes || ', ''], [CONTAS, 'o.length % 2 ? o[m] :', 'false ? o[m] :'], [CONTAS, '[...v].sort((a, b) => a - b), m', 'v, m'], [CONTAS, '(f.nota === null ? [] : [f.nota])', '[f.nota ?? 0]'], [CONTAS, 'mudou(media(novas), media(velhas)', 'mudou(media(velhas), media(novas)'],
  [CONTAS, 'const naTela = Math.round(nota * 10) / 10', 'const naTela = nota'], [CONTAS, "l.boas === null ? 'sem nota ainda' : ", ''],
  [LEITURA, "engineLabelFor(null, f.engine_used) ?? 'Motor não registrado'", "engineLabelFor('cinematic_kling', f.engine_used) ?? 'x'"], [LEITURA, "f.final_video_url || f.video_url || ''", "f.video_url || ''"], [LEITURA, '(m.render_id && m.session_id ? [[m.render_id, m.session_id] as const] : [])', "[[m.render_id ?? '', m.session_id ?? ''] as const]"],
  [LEITURA, 'f.user_id && !casa.has(f.user_id)).map(f => {\n    const espera', 'f.user_id).map(f => {\n    const espera'], [LEITURA, "duration,engine_used,render_id,video_url,final_video_url').eq('status', 'completed')", "duration,engine_used,render_id,video_url,final_video_url')"], [LEITURA, 'espera > 0 ? espera : null', 'espera > 0 ? espera : 0'],
  [TELA, "{tom === 'pouco' && m.nota !== null && ", "{tom === 'pouco' && "], [TELA, 'nenhum filme', ''], [TELA, 'Math.max(4, 100 * (m.nota - 6) / 4)', '10 * m.nota'],
]
for (const [arquivo, de, para] of DEFEITOS) {
  assert.equal(ler(arquivo).split(de).length, 2, 'âncora: ' + de)
  await assert.rejects(provarMotores((rel, texto) => (rel === arquivo ? texto.replace(de, () => para) : texto)), assert.AssertionError, 'contraprova: ' + de); provas++
}
{
  // MOTORES-2812 no lugar do título por dia; a última venda embaixo da barra; um h1 só, escondido
  const tela = ler('components/admin/painel/Painel.tsx'), bloco = tela.slice(tela.indexOf('className="pn-hero"'), tela.indexOf('<HojeNoCelular bloco'))
  const lugar = ['<h2>Motores</h2>', 'pelo motor que entregou. Meta: nota {META_NOTA}.', '<Motores tamanhos={motores.dados.tamanhos} />', '<Atraso bloco={motores} />', 'className="pn-nums"', 'Vendas nos últimos 7 dias', '<p>{fraseDaUltimaVenda(Date.now(), d)}</p>', '<Atraso bloco={dinheiro} />', '<h2>De onde vêm as contas novas</h2>', 'Todas as contas, de qualquer país. A mesma semana do bloco de cima.', '<Origens linhas={caminho.dados.origens} />', '<Atraso bloco={caminho} />'].map(x => bloco.indexOf(x))
  certo(lugar.every((x, i) => x > (lugar[i - 1] ?? 0)), 'motores à esquerda, vendas à direita: ' + lugar)
  igual([tela.match(/<h1[^>]*>[^<]+/g), /sem venda nova|tituloDasVendas|fraseDasVendas/.test(tela + ler(CONTAS))], [['<h1>Sua entrada venceu', '<h1 className="pn-oculto">Painel da Kineo'], false], 'o título por dia saiu e a página tem o h1 dela')
}

// ── 3c. ORIGENS-2812 — de onde vêm as contas novas ───────────────────────────────
const ORIGENS = 'components/admin/painel/Origens.tsx'
async function provarOrigens(source = (_rel, texto) => texto) {
  const abrir = carregar({}, {}, source), C = abrir(CONTAS), e = (a, b, nome) => assert.deepEqual(puro(a), b, nome)
  // AGORA é 30/12 às 22:00: a semana completa vai de 23/12 a 29/12, e a anterior de 16/12 a 22/12
  let n = 0; const conta = (fonte, dias, hora = '12:00', pais = 'IN', x = {}) => ({ id: 'o' + n++, created_at: em(dias, hora), signup_country: pais, signup_utm_source: fonte, ...x })
  const vezes = (q, ...a) => Array.from({ length: q }, () => conta(...a)), quadro = (contas, pagos = []) => C.origensDasContas(AGORA, contas, pagos), so = (nome, contas, pagos) => { const o = quadro(contas, pagos).find(l => l.nome === nome); return o && [o.semana, o.antes, o.compra, o.ultimas24h, o.assinaram] }
  e(quadro([]).map(o => [o.nome, o.semana]), [['ChatGPT', 0], ['Google', 0], ['Bing', 0], ['Claude', 0]], 'as quatro aparecem mesmo zeradas, na ordem de sempre')
  const chat = [[1, '23:59', 'US'], [1, '23:59'], [7, '00:01'], [8, '23:59', 'US'], [14, '00:01'], [15, '23:59'], [0, '01:00'], [0, '02:00'], [40]].map(a => conta('chatgpt.com', ...a))
  e(so('ChatGPT', chat, [{ user_id: chat[8].id, created_at: em(39) }, { user_id: 'de-antes', created_at: em(2) }]), [3, 2, 1, 4, 1], 'semana, anterior, país que compra, últimas 24 horas pelo relógio e quem assinou')
  e([so('Bing', [conta(null, 2, '12:00', 'US', { signup_referrer: 'https://www.bing.com/' })]), so('Google', [conta(null, 2, '12:00', 'US', { utm_source: 'google' })]), so('Direto', [conta(null, 2)])], [[1, 0, 1, 0, 0], [1, 0, 1, 0, 0], [1, 0, 0, 0, 0]], 'a origem é a mesma regra de quem chegou por último')
  const fontes = [['tiktok', 9], ['reddit', 8], ['yahoo.com', 7], ['taaft', 6], ['facebook', 3], ['perplexity.ai', 2]].flatMap(([f, q]) => vezes(q, f, 3, '12:00', 'US'))
  const cheio = quadro([...fontes, ...vezes(4, 'facebook', 10), ...vezes(5, 'claude_connector', 3)])
  e(cheio.map(o => [o.nome, o.semana]), [['TikTok', 9], ['Reddit', 8], ['Yahoo', 7], ['TAAFT', 6], ['Claude', 5], ['ChatGPT', 0], ['Google', 0], ['Bing', 0], ['Outras', 5]], 'maior primeiro, oito linhas, e o que sobra vira Outras no fim')
  e([cheio.at(-1).antes, cheio.at(-1).compra], [4, 5], 'Outras soma tudo o que sobrou')
  e(quadro([conta('instagram', 60), conta('tiktok', 0)]).map(o => o.nome), ['TikTok', 'ChatGPT', 'Google', 'Bing', 'Claude'], 'origem sem conta nas duas semanas nem hoje não ocupa linha')
  e(quadro([...vezes(2, 'yahoo.com', 3), ...vezes(2, 'reddit', 3), conta('yahoo.com', 9)]).slice(0, 2).map(o => o.nome), ['Yahoo', 'Reddit'], 'empate se decide pela semana anterior')

  // a leitura: todas as contas de clientes, não só as de país que compra
  const m = mundo(), paga = m.conta(3, 'IN', { signup_utm_source: 'chatgpt' }); m.conta(3, 'US', { signup_utm_source: 'chatgpt' }); m.conta(3, 'US', { signup_utm_source: 'chatgpt', email: CASA }); m.pagar(paga, 2)
  const lida = (await abrir(LEITURA).lerCaminho(banco(m.t).db, AGORA)).origens[0]
  e([lida.nome, lida.semana, lida.compra, lida.assinaram], ['ChatGPT', 2, 1, 1], 'origens lidas de todas as contas, sem a casa')

  // a tela
  const tela = carregar({ 'react/jsx-runtime': jsx }, {}, source)(ORIGENS)
  const linhas = renderToStaticMarkup(React.createElement(tela.default, { linhas: [{ nome: 'ChatGPT', semana: 1200, antes: 900, compra: 80, ultimas24h: 33, assinaram: 5 }, { nome: 'Bing', semana: 300, antes: 310, compra: 9, ultimas24h: 0, assinaram: 0 }, { nome: 'Claude', semana: 0, antes: 0, compra: 0, ultimas24h: 0, assinaram: 0 }] })).split('<li').slice(1)
  e([linhas.length, linhas[0].includes('<b>ChatGPT</b>') && linhas[0].includes('<span>80 de país que compra</span><span>últimas 24 h: 33</span><span class="pn-assinou">assinaram: 5</span></p>') && linhas[0].includes('pn-sobe') && linhas[0].includes('▲ 33%') && linhas[0].includes('há 7 dias: 900') && linhas[0].includes('<strong>1.200</strong>') && linhas[0].includes('width:100%')], [3, true], 'a linha inteira, com assinaram no fim')
  e([linhas[1].includes('pn-desce') && linhas[1].includes('▼ 3%') && linhas[1].includes('há 7 dias: 310') && linhas[1].includes('width:25%') && !linhas[1].includes('assinaram'), linhas[2].includes('>igual</em>') && linhas[2].includes('<strong>0</strong>') && linhas[2].includes('width:0%')], [true, true], 'queda, barra pelo tamanho, assinaram some no zero')
}
await provarOrigens(); provas += 10
for (const [arquivo, de, para] of [
  [CONTAS, "[/(^|_)claude([._]|$)/, 'Claude'],", "[/^claude(\\.|$)/, 'Claude'],"], [CONTAS, 'limitesDasSemanas(agora, 2), pagou', 'limitesDasSemanas(agora + DIA_MS, 2), pagou'], [CONTAS, '{ l.semana++; if (paisQueCompra(c.signup_country)) l.compra++ }', '{ l.semana++; l.compra++ }'],
  [CONTAS, 'if (em >= agora - DIA_MS && em <= agora) l.ultimas24h++', 'if (em >= inicioDoDia(agora)) l.ultimas24h++'], [CONTAS, 'if (pagou.has(c.id)) l.assinaram++', 'l.assinaram = pagou.size'], [CONTAS, "['ChatGPT', 'Google', 'Bing', 'Claude']", "['ChatGPT', 'Google', 'Bing']"], [CONTAS, 'LINHAS_DE_ORIGEM = 8', 'LINHAS_DE_ORIGEM = 9'],
  [CONTAS, ' && l.semana + l.antes + l.ultimas24h > 0)', ')'], [CONTAS, "antes: soma('antes')", "antes: soma('semana')"], [CONTAS, 'b.semana - a.semana || b.antes - a.antes', 'b.semana - a.semana'], [CONTAS, 'legacyUtmSource: c.utm_source, referrer: c.signup_referrer }))), em', 'legacyUtmSource: null, referrer: c.signup_referrer }))), em'],
  [LEITURA, 'origensDasContas(agora, todas, pagos)', 'origensDasContas(agora, contas, pagos)'], [ORIGENS, '{l.assinaram > 0 && ', '{'], [ORIGENS, '100 * l.semana / maior', 'l.semana'], [ORIGENS, 'agora={l.semana} antes={l.antes}', 'agora={l.antes} antes={l.semana}'],
]) {
  assert.equal(ler(arquivo).split(de).length, 2, 'âncora: ' + de)
  await assert.rejects(provarOrigens((rel, texto) => (rel === arquivo ? texto.replace(de, () => para) : texto)), assert.AssertionError, 'contraprova: ' + de); provas++
}

// ── 4. montagem: nada do admin antigo se perde ────────────────────────────────
{
  const pagina = ler('app/admin/page.tsx'), completo = ler('app/admin/completo/page.tsx'), menu = ler('components/admin/AdminShell.tsx')
  const porta = pagina.indexOf('if (!user || !isAdminEmail(user.email)) return')
  certo(porta > 0 && porta < pagina.search(/<Painel(?: \/)?>/) && !/serviceClient|computeCeoData/.test(pagina), 'a página confere a porta antes da tela e não lê número')
  certo(completo.includes('await computeCeoData()') && completo.includes('<FluxoPaisComprador />') && completo.includes('<LiveNowPanel') && completo.includes('if (!user || !isAdminEmail(email))'), 'o painel anterior segue inteiro em /admin/completo')
  const rotas = raiz => fs.readdirSync(raiz, { withFileTypes: true }).filter(d => d.isDirectory() && fs.existsSync(`${raiz}/${d.name}/page.tsx`)).map(d => '/admin/' + d.name)
  const faltam = [...rotas('app/admin'), ...rotas('app/(dashboard)/admin')].filter(r => r !== '/admin/ceo' && !menu.includes(`'${r}'`))
  igual(faltam, [], 'toda página do admin está no menu Mais')
  certo(ler('components/admin/painel/Painel.tsx').includes('ADMIN_GROUPS.map'), 'o menu Mais usa a lista única de páginas')
  certo(!/\$\s?\d|US\$ \d/.test(ler('components/admin/painel/Painel.tsx')), 'nenhum valor escrito à mão na tela')
  const sql = ler('migrations_pending/2026-12-24_admin_live_counters_uma_passada.sql')
  certo(sql.includes('NÃO APLICADO') && /revoke all on function public\.admin_live_counters\(text\[\], text\[\]\) from public, anon, authenticated;/.test(sql) && (sql.split('as $$')[1].split('$$;')[0].match(/from events/g) || []).length === 2, 'SQL à parte: uma leitura de sessões, porta fechada')
}

// ── 5. contraprovas: cada regra quebrada tem de ser notada ────────────────────
{
  const quebrar = (arquivo, de, para) => createOfflineLoader({
    mocks: { stripe: { __esModule: true, default: class {} } },
    source: (rel, texto) => { if (rel !== arquivo) return texto; assert.equal(texto.split(de).length, 2, 'âncora: ' + de); return texto.replace(de, para) },
  })(arquivo)
  const conta = { id: 'a', created_at: em(5), signup_country: 'US' }, filmes = [{ user_id: 'a', created_at: em(4) }]
  const antes = [{ name: 'pricing_view', user_id: 'a', created_at: em(5) }]
  const mede = C => C.caminhoDaCompra(AGORA, [conta], filmes, antes, []).agora.oferta
  igual(mede(carregar()('lib/admin/painel/contas.ts')), 0, 'oferta vista antes do filme não conta')
  igual(mede(quebrar('lib/admin/painel/contas.ts', ' && filme !== undefined && quando >= filme', '')), 1, 'contraprova da oferta')
  const { comUltimoBom } = quebrar('lib/admin/painel/ultimoBom.ts', 'return { ...ultima, atrasado: true }', 'return { ...ultima, atrasado: false }')
  const g = comUltimoBom(-1); await g(async () => 1)
  igual((await g(async () => { throw new Error('x') })).atrasado, false, 'contraprova do atraso')
}
// ── No navegador: duas leituras cruzadas do mesmo bloco falham juntas (a nova tentativa sai em 5 s, não em 60) ──
{
  let ler, pedidos = 0
  const guarda = new Map(), estados = []
  const usa = createOfflineLoader({
    mocks: {
      react: { useCallback: f => f, useRef: v => ({ current: v }), useEffect: f => { f() }, useState: v => { const i = estados.push(v) - 1; return [v, n => { estados[i] = typeof n === 'function' ? n(estados[i]) : n }] } },
      '@/lib/admin/visiblePolling': { startVisiblePolling: (carrega, ms, opcoes) => { ler = carrega; igual(opcoes.firstFailureRetryMs, 5_000, 'primeira falha tenta de novo em 5 s'); return () => {} } },
    },
    globals: {
      window: { setTimeout: () => 0, clearTimeout() {}, dispatchEvent() {} }, AbortController, Event,
      localStorage: { getItem: k => guarda.get(k) ?? null, setItem: (k, v) => guarda.set(k, v) },
      fetch: async () => { pedidos++; await new Promise(r => setImmediate(r)); return pedidos === 1 ? { ok: false, status: 503 } : { ok: true, status: 200, json: async () => ({ dados: { n: 1 }, lidoEm: Date.now(), atrasado: false }) } },
    },
  })('components/admin/painel/useBloco.ts')
  usa.useBloco('dinheiro')
  const fins = await Promise.allSettled([ler(), ler()])
  igual(pedidos, 1, 'leituras cruzadas fazem um pedido só')
  igual(fins.map(f => f.status).join(), 'rejected,rejected', 'a falha chega às duas')
  igual(estados[1], true, 'a tela sabe que falhou')
  await ler()
  igual([estados[1], estados[0].dados.n, guarda.size].join(), 'false,1,1', 'voltou: número novo, sem aviso, guardado')
}
console.log(`certo: ${provas} provas · caminho da compra, avisos, último número bom, porta e menu`)
