// KINEO-ADMIN-NOVO-2312 — a tela /admin: contas do caminho da compra, avisos, leitura que falha e porta de acesso.
// Roda o código real contra um banco de mentira em memória. Sem rede, sem chave, sem dado de cliente.
import assert from 'node:assert/strict'
import fs from 'node:fs'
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

const carregar = (mocks = {}, globals = {}) => createOfflineLoader({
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
  igual([C.tituloDasVendas(AGORA, em(6, '23:50')), C.tituloDasVendas(AGORA, em(1, '23:59')), C.tituloDasVendas(AGORA, em(0, '00:05')), C.tituloDasVendas(AGORA, null)],
    ['6 dias sem venda nova', '1 dia sem venda nova', 'Teve venda nova hoje', 'Nenhuma venda ainda'], 'dias sem venda contam pelo calendário de Brasília')
  igual(C.vendasRecentes(AGORA, [{ user_id: 'a', created_at: em(6, '00:01') }, { user_id: 'b', created_at: em(7, '23:59') }]).vendas7, 1, 'sete dias são hoje e os seis anteriores')
  certo(C.fraseDasVendas(em(6), caminho).includes('foi 1 venda de contas novas de país que compra, mais que nos 30 anteriores, que tiveram 0.'), 'frase comparada com o período anterior')
  // avisos: valem com o número ruim e somem com o número bom
  const ruim = { agora: { contas: 40, filme: 28, oferta: 25, pagamento: 6, depoisDaOferta: 3, pagou: 1 }, antes: {} }, bom = { agora: { contas: 40, filme: 39, oferta: 30, pagamento: 15, depoisDaOferta: 14, pagou: 9 }, antes: {} }
  const semana = nota => Array.from({ length: 7 }, () => ({ filmes: 3, soma: nota * 3, notas: 3 }))
  igual(C.precisaDeAtencao({ caminho: ruim, dias: semana(7.4), visitas: { robos: { nome: 'Singapura', n: 300 } } }).map(x => x.titulo),
    ['A oferta convence pouca gente', '12 contas ficaram sem nenhum filme', 'Nota dos filmes em 7,4', '300 visitas de Singapura em 7 dias'], 'avisos com número ruim')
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
  m.evento(ficou, 'subscription_cancel_undone', 7, '09:00', { subscription_ref: 'sub_' + ficou.id })
  const casa = m.conta(2, 'US', { email: CASA }); m.pagar(casa, 2, 9900, 'pro'); m.filme(casa, 1, 2)
  m.t.film_review_notes.push({ link: 'auto', quando: em(1), nota: 1, produto: 'filme', fonte: 'auto' }, { link: 'antigo', quando: em(1), nota: 1, produto: 'filme', fonte: 'revisor' }, { link: 'sem-fonte', quando: em(1), nota: 1, produto: 'filme', fonte: null })
  for (let i = 0; i < 2300; i++) m.conta(i % 25, i % 2 ? 'IN' : 'BR') // passa de duas páginas de mil
  const pouso = (sessao, pais, extra = {}) => m.evento(null, 'landing_session_started', 1, '09:00', { is_bot: 'false', country: pais, source: 'chatgpt.com', ...extra }, { session_id: sessao })
  pouso('s1', 'US'); pouso('s1', 'US'); pouso('s2', 'US', { source: 'direct' }); pouso('s3', 'US', { is_bot: 'true' }); pouso('s4', 'IN'); pouso('casa', 'US')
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
  const BLOCOS = ['dinheiro', 'caminho', 'dias', 'visitas', 'pessoas', 'mudancas', 'semanas']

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
  igual(lido.dinheiro, { mensal: 42, assinantes: 4, recusados: 1, mensalRecusado: 19, saindo: [{ quem: deSaida.id, plano: 'starter', mensal: 9, fim: em(-3), motivo: 'qualidade', texto: 'Ficou curto.' }], mensalSaindo: 9, duas: [], ultimaVenda: em(3), vendas7: 1 }, 'dinheiro: só cliente que paga agora; casa, plano vencido e cartão recusado fora; quem marcou a saída aparece à parte')
  const { semanas, hoje, forcas, ...caminhoLido } = lido.caminho
  // KINEO-SINAIS-2712: o dia de hoje e a força de cada sinal saem da mesma leitura
  igual([hoje.contas, hoje.filme, hoje.quis, hoje.pagamento], [0, 0, 0, 0], 'hoje sai da mesma leitura do caminho')
  igual(forcas, { contas: { pessoas: 3, assinaram: 2 }, pagamento: { pessoas: 1, assinaram: 1 }, quis: { pessoas: 1, assinaram: 1 }, naoQuis: { pessoas: 1, assinaram: 0 } }, 'força de cada sinal sai da mesma leitura')
  igual([semanas.length, semanas.reduce((t, s) => t + s.vendas, 0) > 0], [8, true], 'oito semanas completas saem da mesma leitura do caminho')
  igual(caminhoLido, { agora: { contas: 2, filme: 2, oferta: 1, pagamento: 1, depoisDaOferta: 1, pagou: 1 }, antes: { contas: 1, filme: 0, oferta: 0, pagamento: 0, depoisDaOferta: 0, pagou: 1 } }, 'caminho lido do banco')
  const soma = k => lido.dias.dias.reduce((t, d) => t + d[k], 0)
  igual([lido.dias.dias.length, soma('contas'), soma('compra'), soma('filmes'), soma('notas'), soma('boas'), soma('pagamento'), soma('vendas')], [30, 2302, 2, 2, 3, 1, 1, 1], 'dias: nenhuma conta cortada em mil, casa fora, nota automática fora')
  igual(lido.visitas, { total: 2, origens: [{ nome: 'ChatGPT', n: 1 }, { nome: 'Direto', n: 1 }], paises: [{ nome: 'Estados Unidos', n: 2 }], robos: { nome: 'Singapura', n: 60 } }, 'visitas: uma por sessão, sem robô, sem casa')
  const geral = lido.semanas.gerais.at(-1), somaS = k => lido.semanas.gerais.reduce((t, s) => t + s[k], 0)
  igual([lido.semanas.gerais.length, geral.visitas, geral.filmes, geral.notas, geral.entrou, somaS('filmes'), somaS('notas')], [8, 2, 0, 1, 15, 1, 2], 'semanas: visita sem robô e sem casa, dinheiro sem a casa, hoje e nota automática fora')
  certo(somaS('contas') > 2000, 'semanas: nenhuma conta cortada em mil')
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

// ── 4. montagem: nada do admin antigo se perde ────────────────────────────────
{
  const pagina = ler('app/admin/page.tsx'), completo = ler('app/admin/completo/page.tsx'), menu = ler('components/admin/AdminShell.tsx')
  const porta = pagina.indexOf('if (!user || !isAdminEmail(user.email)) return')
  certo(porta > 0 && porta < pagina.indexOf('<Painel />') && !/serviceClient|computeCeoData/.test(pagina), 'a página confere a porta antes da tela e não lê número')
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
