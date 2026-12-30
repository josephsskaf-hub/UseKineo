// VENDA-DA-APPLE-2812 — compras fictícias, sem banco nem rede.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as jsx from 'react/jsx-runtime'
import { renderToStaticMarkup } from 'react-dom/server'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const REGRA = 'lib/admin/fluxoPaisComprador.ts', CONTAS = 'lib/admin/painel/contas.ts'
const LEITURA = 'lib/admin/painel/leitura.ts', FICHA = 'lib/admin/pessoaTelaRegras.ts', TELA = 'components/admin/painel/Painel.tsx'
const ler = arquivo => fs.readFileSync(arquivo, 'utf8').replace(/\r\n/g, '\n')
const puro = valor => JSON.parse(JSON.stringify(valor))
function carregar(fontes = {}) {
  return createOfflineLoader({
    source: (arquivo, original) => fontes[arquivo] ?? original,
    mocks: { 'react/jsx-runtime': jsx, stripe: { __esModule: true, default: class {} }, '@/lib/stripe': { stripe: {} }, '../serverEvents': { writeServerEvent: async () => {} } },
    globals: { performance },
  })
}

function troca(de, para, arquivo = REGRA) {
  const fonte = ler(arquivo)
  assert.equal(fonte.split(de).length, 2, 'a troca precisa achar um trecho único em ' + arquivo + ': ' + de)
  return { [arquivo]: fonte.replace(de, () => para) }
}

const apple = (user_id, dia, extra = {}) => ({ name: 'payment_success', user_id, created_at: dia + 'T12:00:00Z', metadata: { source: 'apple_webhook', rail: 'apple', environment: 'Production',
  apple_transaction_id: 't-' + user_id + dia, checkout_mode: 'subscription', renewal: false, amount_total: 1999, currency: 'usd', ...extra } })
const stripe = (user_id, dia) => ({ name: 'payment_success', user_id, created_at: dia + 'T12:00:00Z', metadata: { source: 'stripe_webhook', stripe_subscription_id: 's-' + user_id, stripe_session_id: 'c-' + user_id,
  stripe_livemode: true, checkout_mode: 'subscription', stripe_payment_status: 'paid', amount_total: 1900 } })

function prova(troca) {
  const { firstPaidSubscriptions } = carregar(troca)(REGRA), dias = lista => [...firstPaidSubscriptions(lista)].map(e => e.created_at.slice(0, 10))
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
const mutantes = { 'sem a Apple': troca('vendaDaApple(e) || ', ''), 'renovação vira venda': troca('m.renewal !== true && ', ''), 'teste vira venda': troca("m.environment === 'Production' && ", ''),
  'valor zero vira venda': troca("!!m.apple_transaction_id && Number(m.amount_total) > 0", '!!m.apple_transaction_id'), 'sem número da Apple': troca('!!m.apple_transaction_id && ', '') }
for (const [nome, t] of Object.entries(mutantes)) assert.throws(() => prova(t), assert.AssertionError, 'o teste não pega: ' + nome)

// VENDA-DA-APPLE-2812 — o crescimento por dia lê as duas origens e usa a mesma regra.
const dias = ler('lib/admin/readGrowthDays0612.ts')
assert.match(dias, /source==='stripe_webhook' \|\| vendaDaApple\(e\)/)

const agora = Date.parse('2027-01-10T20:00Z')
const conta = (id, dia = '2027-01-04') => ({ id, created_at: dia + 'T08:00Z', signup_country: 'US', email: id + '@exemplo.test', plan: 'basic' })

// VENDA-DA-APPLE-2812 — uma conta por país, mesmo com recibo repetido ou compra nos dois canais.
function provaPais(fontes) {
  const { countryFunnel } = carregar(fontes)(REGRA)
  const venda = apple('Lia', '2027-01-05')
  const acoes = [venda, venda, stripe('Beto', '2027-01-06'), apple('Beto', '2027-01-07'),
    apple('Cida', '2027-01-07', { renewal: true }), apple('Dora', '2027-01-07', { environment: 'Sandbox' })]
  const contas = ['Lia', 'Beto', 'Cida', 'Dora'].map(id => conta(id))
  const linhas = countryFunnel(agora, contas, [], new Set(), [], acoes)
  assert.equal(linhas.find(l => l.day === '2027-01-04').subscriptions, 2, 'país conta uma assinatura por pessoa')
}

// VENDA-DA-APPLE-2812 — o banco fictício entrega apenas as linhas pedidas pelo painel.
function banco(profiles, events, videos = [], rpc) {
  return { rpc, from(tabela) {
    let linhas = { profiles, events, videos, courtesy_grants: [] }[tabela]
    assert.ok(linhas, 'tabela inesperada: ' + tabela)
    const aplica = teste => { linhas = linhas.filter(teste); return q }
    const q = {
      select: () => q, order: () => q, range: (a, b) => ({ data: linhas.slice(a, b + 1), error: null }),
      eq: (k, v) => aplica(l => l[k] === v), neq: (k, v) => aplica(l => l[k] !== v),
      not: k => aplica(l => l[k] != null), in: (k, vs) => aplica(l => vs.includes(l[k])),
      gte: (k, v) => aplica(l => Date.parse(l[k]) >= Date.parse(v)),
      or: () => aplica(l => tabela === 'events' && ['pricing_view', 'checkout_started'].includes(l.name)),
    }
    return q
  } }
}

// VENDA-DA-APPLE-2812 — confere a porcentagem que a tela escreve.
function funil(caminho, fontes) {
  const tela = fontes?.[TELA] ?? ler(TELA)
  const trecho = tela.slice(tela.indexOf('function Funil('), tela.indexOf('const escreve'))
  const { Funil } = carregar({ ...fontes, [TELA]: `
    import { Comparacao } from './Comparacao'
    import { maiorPerda } from '@/lib/admin/painel/contas'
    const Rio = () => null, n = String
    export ${trecho}` })(TELA)
  return renderToStaticMarkup(Funil({ caminho }))
}

async function provaFunil(fontes) {
  const { maiorPerda } = carregar(fontes)(CONTAS)
  const contas = [conta('Lia'), conta('Beto'), conta('Cida', '2026-12-05')]
  const filmes = contas.slice(0, 2).map(c => ({ user_id: c.id, created_at: '2027-01-04T09:00Z', status: 'completed' }))
  const passos = filmes.flatMap(f => ['pricing_view', 'checkout_started', 'checkout_started'].map((name, i) =>
    ({ user_id: f.user_id, name, created_at: '2027-01-04T' + (10 + i) + ':00Z' })))
  const site = [stripe('Lia', '2027-01-05'), stripe('Cida', '2026-12-05')]
  const caminho = async (pessoas, eventos, videos) => {
    const { lerCaminho } = carregar(fontes)(LEITURA)
    const lido = await lerCaminho(banco(pessoas, eventos, videos), agora)
    return puro({ agora: lido.agora, antes: lido.antes, ha7Dias: lido.ha7Dias })
  }
  const tela = c => funil(c, fontes)
  const perda = '1 pessoa abriu o pagamento e não pagou.'
  // VENDA-DA-APPLE-2812 — mesmos dados e resultado do site antes da alteração, inclusive a venda antiga sem abertura.
  const soSite = await caminho(contas, [...passos, ...site], filmes)
  assert.deepEqual(soSite, {
    agora: { contas: 2, filme: 2, oferta: 2, pagamento: 2, depoisDaOferta: 2, pagou: 1 },
    antes: { contas: 1, filme: 0, oferta: 0, pagamento: 0, depoisDaOferta: 0, pagou: 1 },
    ha7Dias: { contas: 1, filme: 0, oferta: 0, pagamento: 0, depoisDaOferta: 0, pagou: 1 },
  })
  assert.ok(tela(soSite).includes('Pagaram</span><small>50% da etapa anterior') && tela(soSite).includes(perda))
  const venda = apple('Lia', '2027-01-05')
  const abriu = passos.filter(e => e.user_id !== 'Lia' || e.name !== 'checkout_started')
  const misto = await caminho(contas, [...abriu, venda, venda, apple('Cida', '2026-12-05')], filmes)
  assert.deepEqual([misto.agora.pagamento, misto.agora.pagou, misto.agora.depoisDaOferta], [2, 1, 2], 'a venda no iPhone prova a abertura')
  assert.deepEqual([misto.antes.pagamento, misto.antes.pagou], [1, 1])
  assert.deepEqual([misto.ha7Dias.pagamento, misto.ha7Dias.pagou], [1, 1], 'a venda da Apple também comprova a abertura no recorte de sete dias atrás')
  assert.equal(maiorPerda(misto.agora), perda)
  assert.match(tela(misto), /Pagaram<\/span><small>50% da etapa anterior/)
  const ambas = await caminho(contas, [...abriu, venda, apple('Beto', '2027-01-05')], filmes)
  assert.equal(ambas.agora.pagamento, 2)
  assert.match(tela(ambas), /Pagaram<\/span><small>100% da etapa anterior/)
  // VENDA-DA-APPLE-2812 — Dora pagou pelo site sem abertura registrada. Beto e Eva desistiram.
  const eva = abriu.filter(e => e.user_id === 'Beto').map(e => ({ ...e, user_id: 'Eva' }))
  const semAbertura = await caminho([...contas, conta('Dora'), conta('Eva')], [...abriu, venda, stripe('Dora', '2027-01-05'), ...eva],
    [...filmes, { ...filmes[1], user_id: 'Eva' }])
  assert.match(tela(semAbertura), /Pagaram<\/span><small>33% da etapa anterior/, 'só quem abriu entra na taxa')
  assert.equal(maiorPerda(semAbertura.agora), '2 pessoas abriram o pagamento e não pagaram.', 'as duas desistências aparecem')
}

// VENDA-DA-APPLE-2812 — o rótulo muda apenas para a Apple.
function provaFicha(fontes) {
  const { montarCompras, concessoesDosEventos, rotuloDoEvento } = carregar(fontes)(FICHA)
  const nova = apple('Lia', '2027-01-05', { tier: 'basic' })
  const renovou = apple('Lia', '2027-02-05', { tier: 'basic', renewal: true })
  const compras = montarCompras([nova, renovou], [], [])
  assert.equal(compras.pagamentos, 2)
  assert.deepEqual(puro(compras.itens.map(i => [i.tipo, i.rotulo, i.valor])), [
    ['renovacao', 'Renovou Creator mensal pelo app do iPhone', 'US$ 19,99'],
    ['assinatura', 'Assinou Creator mensal pelo app do iPhone', 'US$ 19,99'],
  ], 'renovação no iPhone')
  const credito = concessoesDosEventos([renovou])[0]
  assert.deepEqual([credito.tipo, credito.quem, credito.rotulo, rotuloDoEvento(renovou).rotulo],
    ['renovacao', 'Apple', compras.itens[0].rotulo, compras.itens[0].rotulo])
  const antes = stripe('Beto', '2027-01-05')
  const item = montarCompras([{ ...antes, metadata: { ...antes.metadata, tier: 'basic', renewal: true } }], [], []).itens[0]
  assert.deepEqual([item.tipo, item.rotulo], ['assinatura', 'Assinou Creator mensal'])
}

// VENDA-DA-APPLE-2812 — a função autorizada consulta a lista, sem reservar vaga.
async function provaDinheiro(fontes) {
  const abrir = carregar(fontes)
  const { lerDinheiro } = abrir(LEITURA)
  const { subscriberMrr } = abrir('app/api/admin/_shared/mrr.ts')
  const perfis = ['Lia', 'Beto', 'Cida', 'Dora'].map(id => conta(id))
  const eventos = [apple('Lia', '2027-01-05'), stripe('Beto', '2027-01-06')]
  const lista = new Set(['Lia', 'Beto', 'Cida'])
  const leituras = []
  const ler = falha => lerDinheiro(banco(perfis, eventos, [], async (nome, args) => {
    leituras.push([nome, args])
    if (args.p_user === 'Dora' && falha === 'erro') return { error: { code: 'indisponivel' } }
    if (args.p_user === 'Dora' && falha === 'excecao') throw Error('sem conexão')
    const listed = lista.has(args.p_user)
    return { data: { allowed: false, listed, reason: listed ? 'expired' : 'not_listed' } }
  }), agora)
  const tabela = subscriberMrr('basic', undefined).usd
  const resultado = await ler()
  assert.deepEqual([resultado.assinantes, resultado.mensal], [3, Number((19.99 + 19 + tabela).toFixed(2))], 'só o plano de teste sai da receita')
  assert.deepEqual(puro(resultado.antes), { mensal: tabela, assinantes: 1 }, 'Dora vale o preço do plano e Cida, de teste, fica fora')
  assert.deepEqual(puro(leituras), ['Cida', 'Dora'].map(p_user => ['apple_sandbox_account_2712', { p_user, p_apple_network: false, p_take: false }]))
  for (const falha of ['erro', 'excecao']) {
    const preservado = await ler(falha)
    assert.deepEqual([preservado.assinantes, preservado.mensal], [4, Number((19.99 + 19 + 2 * tabela).toFixed(2))], 'leitura incompleta preserva os números')
  }
}

const casos = [
  [provaPais, troca(' || vendaDaApple(e)', '', REGRA), 'país conta uma assinatura por pessoa'],
  [provaFunil, troca('if (p.peloApp) ultimoPagamento.set', 'if (false) ultimoPagamento.set', CONTAS), 'a venda no iPhone prova a abertura'],
  [provaFunil, troca('p.conversoes ?? p.pagou', 'p.pagou', TELA), 'só quem abriu entra na taxa'],
  [provaFunil, troca('p.conversoes ?? p.pagou', 'p.pagou', CONTAS), 'as duas desistências aparecem'],
  [provaFicha, troca('const renovou = m.renewal === true', 'const renovou = false', FICHA), 'renovação no iPhone'],
  [provaDinheiro, troca('ativos.filter(p => !deTeste.has(p.id))', 'ativos', LEITURA), 'só o plano de teste sai da receita'],
  [provaDinheiro, troca('testes.includes(null)', 'false', LEITURA), 'leitura incompleta preserva os números'],
]
for (const prova of new Set(casos.map(([prova]) => prova))) await prova()
for (const [prova, fontes, mensagem] of casos) {
  await assert.rejects(async () => prova(fontes), e => e instanceof assert.AssertionError && e.message.startsWith(mensagem), mensagem)
}
console.log('Venda da Apple no painel · vendas, país, funil, ficha e receita · ' + (Object.keys(mutantes).length + casos.length) + ' estragos pegos')
