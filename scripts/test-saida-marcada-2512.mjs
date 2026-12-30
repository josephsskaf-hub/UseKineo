// SAIDA-MARCADA-2512 — a saída que o assinante marca na Stripe chega ao banco com a data e as palavras dele, e some quando ele desiste de sair. Sem rede e sem dado de cliente.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const lf = (f) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n'), REGRA = 'lib/billing/saidaMarcada2512.ts', WEBHOOK = 'app/api/stripe/webhook/route.ts', ROTA = 'app/api/events/route.ts', LEITURA = 'lib/admin/painel/leitura.ts', TELA = 'components/admin/painel/Painel.tsx'
const FIM = Date.parse('2027-01-01T16:15:00Z') / 1000, AVISO = Date.parse('2026-12-23T17:06:00Z') / 1000, puro = (x) => JSON.parse(JSON.stringify(x))
const assinatura = (x = {}) => ({ id: 'sub_1', cancel_at_period_end: false, cancel_at: null, current_period_end: FIM, metadata: { tier: 'basic' }, cancellation_details: { comment: null, feedback: null }, ...x })
const MARCADA = assinatura({ cancel_at_period_end: true, cancel_at: FIM, cancellation_details: { comment: '  Saiu pela\n metade.  ', feedback: 'other' } })

async function suite(f = {}) {
  const R = createOfflineLoader({ source: (r, t) => f[r] ?? t.replace(/\r\n/g, '\n'), globals: { setTimeout, clearTimeout } })(REGRA), S = R.saidaDaAssinatura2512
  // 1. marcou, explicou depois, marcou por data, desistiu
  const certo = { nome: 'subscription_cancel_scheduled', metadata: { version: 'saida_marcada_2512_v1', source: 'stripe_webhook', subscription_ref: 'sub_1', tier: 'basic', stripe_at: '2026-12-23T17:06:00.000Z', ends_at: '2027-01-01T16:15:00.000Z', feedback: 'other', comment: 'Saiu pela metade.' } }
  assert.deepEqual(puro(S({ cancel_at_period_end: false, cancel_at: null }, MARCADA, AVISO)), certo); assert.deepEqual(puro(S({ cancellation_details: { comment: null } }, MARCADA, AVISO)), certo, 'o motivo chega num segundo aviso')
  assert.equal(S({ cancel_at: null }, assinatura({ cancel_at: FIM })).metadata.ends_at, '2027-01-01T16:15:00.000Z'); assert.equal(S({ cancel_at_period_end: false }, assinatura({ cancel_at_period_end: true })).metadata.ends_at, '2027-01-01T16:15:00.000Z', 'sem data própria, vale o fim do período')
  assert.deepEqual(puro(S({ cancel_at_period_end: true, cancel_at: FIM }, assinatura(), AVISO)), { nome: 'subscription_cancel_undone', metadata: { version: 'saida_marcada_2512_v1', source: 'stripe_webhook', subscription_ref: 'sub_1', tier: 'basic', stripe_at: '2026-12-23T17:06:00.000Z' } })
  // 2. aviso que não fala de saída não vira evento; sem texto fica vazio; texto comprido é aparado
  for (const antes of [undefined, null, 'x', {}, { status: 'past_due' }, { items: {} }, { current_period_end: 1 }]) assert.equal(S(antes, MARCADA), null)
  assert.equal(S({ cancellation_details: {} }, assinatura()), null, 'mexeu só no texto de uma assinatura que segue'); assert.equal(S({ cancel_at_period_end: false }, assinatura({ cancel_at_period_end: true, cancellation_details: null, metadata: null })).metadata.comment, null)
  assert.equal(S({ cancel_at_period_end: false }, assinatura({ cancel_at_period_end: true, cancellation_details: { comment: 'a'.repeat(900) } })).metadata.comment.length, 600)
  assert.equal(S({ cancel_at_period_end: false }, assinatura({ cancel_at_period_end: true, cancellation_details: { comment: 'Call me at +1 (555) 010-0199 or ana.lima@exemplo.test, films above 35 seconds fail' } })).metadata.comment, 'Call me at (número) or (e-mail) films above 35 seconds fail', 'contato não vai para o quadro')
  // 3. o painel: vale o último aviso de cada conta, em qualquer ordem de leitura
  const AGORA = Date.parse('2026-12-25T21:00:00Z'), av = (user_id, name, dia, x = {}) => ({ user_id, name, created_at: `2026-12-${dia}T10:00:00Z`, ref: 'sub_' + user_id, fim: '2027-01-01T16:15:00.000Z', motivo: 'too_expensive', texto: null, ...x }), SAI = 'subscription_cancel_scheduled', FICA = 'subscription_cancel_undone'
  const mapa = R.deSaida2512([av('b', FICA, 21), av('a', SAI, 23, { texto: 'curto' }), av('a', SAI, 20), av('b', SAI, 20), av('c', SAI, '01', { fim: '2026-12-24T00:00:00Z' }), av('d', SAI, '02', { fim: null, motivo: 'coisa_nova' }), av(null, SAI, '02'), av('e', FICA, '02'), av('e', SAI, '03'),
    av('f', SAI, 10, { ref: 'sub_antiga' }), av('g', SAI, 22, { stripe_em: '2026-12-20T10:00:00Z' }), av('g', FICA, 21, { stripe_em: '2026-12-21T10:00:00Z' }), av('h', SAI, 20), av('i', SAI, 20, { ref: null }), av('j', SAI, 20, { ref: undefined })], AGORA, new Map([...'abcdefgi'].map((k) => [k, 'sub_' + k])))
  assert.deepEqual([...mapa.keys()].sort(), ['a', 'd', 'e'], 'assinatura anterior (f), marcação gravada com atraso depois da desistência (g), conta sem essa assinatura (h) e aviso sem referência (i, j) ficam fora'); assert.deepEqual(puro(mapa.get('a')), { fim: '2027-01-01T16:15:00.000Z', motivo: 'está caro', texto: 'curto' }); assert.deepEqual(puro(mapa.get('d')), { fim: null, motivo: null, texto: null })
  // 4. o registro: grava uma vez, não lança e não segura a Stripe; o webhook só o chama com o acesso já confirmado
  const reg = (antes, gravar, x = {}) => R.registrarSaida2512({ evento: { created: AVISO, data: { previous_attributes: antes } }, assinatura: MARCADA, userId: 'u', gravar, ...x }), MARCOU = { cancel_at_period_end: false }
  { const g = []; assert.equal(await reg(MARCOU, async (e) => { g.push(e); return true }), 'gravou'); assert.deepEqual(puro(g), [{ name: certo.nome, userId: 'u', path: '/api/stripe/webhook', metadata: certo.metadata }]); assert.equal(await reg({ items: 1 }, async (e) => { g.push(e); return true }), 'nada'); assert.equal(g.length, 1) }
  for (const ruim of [async () => false, async () => { throw new Error('banco') }, () => { throw new Error('na hora') }]) assert.equal(await reg(MARCOU, ruim), 'falhou')
  { let r; const preso = new Promise((k) => { r = setTimeout(() => k('preso'), 400) }); assert.equal(await Promise.race([reg(MARCOU, () => new Promise(() => {}), { prazoMs: 40 }), preso]), 'falhou', 'o banco parado não segura a resposta'); clearTimeout(r) }
  assert.equal(await R.registrarSaida2512({ evento: null, assinatura: null, userId: 'u', gravar: async () => true }), 'falhou', 'nem a montagem derruba o webhook')
  const w = f[WEBHOOK] ?? lf(WEBHOOK), caso = w.slice(w.indexOf("case 'customer.subscription.updated': {"), w.indexOf("case 'customer.subscription.deleted': {")), k = caso.indexOf('if (isActive && await registrarSaida2512({ evento: event, assinatura: subscription, userId: subscriptionProfile.id, gravar: writeServerEvent })')
  assert.ok(k > caso.lastIndexOf('throw new RetryableEntitlementError') && caso.lastIndexOf('entitlementConfirmed = true', k) > caso.lastIndexOf('throw new RetryableEntitlementError'), 'só depois de o acesso estar confirmado')
  // 5. só o servidor grava, e o painel mostra
  const rota = f[ROTA] ?? lf(ROTA), lista = rota.slice(rota.indexOf('const SERVER_ONLY_EVENTS = new Set(['), rota.indexOf('\n])', rota.indexOf('const SERVER_ONLY_EVENTS = new Set(['))); for (const n of [SAI, FICA]) assert.ok(lista.includes(`'${n}'`), 'o navegador não inventa saída')
  const tela = f[TELA] ?? lf(TELA); assert.match(tela, /data-saindo=\{/); assert.match(tela, /\{p\.texto && <q>\{p\.texto\}<\/q>\}/); assert.match(f[LEITURA] ?? lf(LEITURA), /\.in\('name', \[SAIDA_MARCADA_2512, SAIDA_DESFEITA_2512\]\)/)
}
await suite()
// Uma saída agendada continua no plano até o fim. Só o fim efetivo recompõe o saldo anterior.
{
  const { dinheiroHa7Dias } = createOfflineLoader({ mocks: { '@/lib/stripe': { stripe: {} } } })('lib/admin/painel/dinheiro.ts')
  const data = '2026-12-23T17:06:00.000Z'
  const eventos = ['subscription_cancel_scheduled', 'subscription_cancel_undone', 'subscription_ended'].map((name, i) => ({ name, user_id: String(i), created_at: data }))
  const pagos = eventos.map((e, i) => ({ user_id: e.user_id, created_at: '2026-12-10T12:00:00Z', name: 'payment_success',
    metadata: { tier: 'starter', checkout_mode: 'subscription', amount_total: (i + 1) * 100 } }))
  const antes = dinheiroHa7Dias(Date.parse('2026-12-25T21:00:00Z'), { assinantes: [], excluidos: new Set(), saidas: eventos, recusas: [], pagos })
  assert.deepEqual(puro(antes), { mensal: 3, assinantes: 1 })
}
const muda = (x, de, para) => { const t = lf(x); assert.equal(t.split(de).length, 2, 'contraprova sem alvo único: ' + de.slice(0, 80)); return { [x]: t.replace(de, () => para) } }
const MUTANTES = [
  muda(REGRA, "|| 'cancel_at' in mudou", ''), muda(REGRA, "&& !('cancellation_details' in mudou)", ''), muda(REGRA, 's.cancel_at_period_end === true || quando(s.cancel_at) !== null', 's.cancel_at_period_end === true'), muda(REGRA, "return mexeu ? { nome: SAIDA_DESFEITA_2512, metadata: base } : null", 'return { nome: SAIDA_DESFEITA_2512, metadata: base }'),
  muda(REGRA, '.slice(0, 600)', ''), muda(REGRA, ".replace(/\\s+/g, ' ').trim()", ''), muda(REGRA, '?? quando(agora.current_period_end)', ''), muda(REGRA, '|| hora(a) >= hora(antes)', ''), muda(REGRA, 'a.stripe_em ?? a.created_at', 'a.created_at'), muda(REGRA, ' || assinaturaDe.get(a.user_id) !== a.ref', ''), muda(REGRA, "!a.user_id || !a.ref ||", '!a.user_id ||'), muda(REGRA, ".replace(/[^\\s@]+@[^\\s@]+/g, '(e-mail)')", ''), muda(REGRA, ".replace(/\\+?\\d[\\d\\s().-]{6,}\\d/g, '(número)')", ''), muda(REGRA, ', prazo]) ?', ']) ?'), muda(REGRA, "  } catch { return 'falhou' } finally", '  } finally'), muda(REGRA, '&& !(a.fim && Date.parse(a.fim) <= agora)', ''), muda(REGRA, 'a.name === SAIDA_MARCADA_2512 &&', 'true &&'),
  muda(WEBHOOK, 'if (isActive && await registrarSaida2512(', 'if (await registrarSaida2512('), muda(ROTA, "'subscription_cancel_scheduled', ", ''), muda(TELA, '{p.texto && <q>{p.texto}</q>}', ''),
]
const vivos = []; for (const [i, m] of MUTANTES.entries()) { let caiu = false; try { await suite(m) } catch { caiu = true } if (!caiu) vivos.push(i + 1) }
assert.deepEqual(vivos, [], 'contraprovas que sobreviveram')
console.log(`ok: saída marcada (${MUTANTES.length}/${MUTANTES.length} contraprovas reprovadas)`)
