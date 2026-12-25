// SAIDA-MARCADA-2512 — a saída que o assinante marca na Stripe chega ao banco com a data e as palavras dele, e some quando ele desiste de sair. Sem rede e sem dado de cliente.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const lf = (f) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n'), REGRA = 'lib/billing/saidaMarcada2512.ts', WEBHOOK = 'app/api/stripe/webhook/route.ts', ROTA = 'app/api/events/route.ts', LEITURA = 'lib/admin/painel/leitura.ts', TELA = 'components/admin/painel/Painel.tsx'
const FIM = Date.parse('2027-01-01T16:15:00Z') / 1000, puro = (x) => JSON.parse(JSON.stringify(x))
const assinatura = (x = {}) => ({ id: 'sub_1', cancel_at_period_end: false, cancel_at: null, current_period_end: FIM, metadata: { tier: 'basic' }, cancellation_details: { comment: null, feedback: null }, ...x })
const MARCADA = assinatura({ cancel_at_period_end: true, cancel_at: FIM, cancellation_details: { comment: '  Saiu pela\n metade.  ', feedback: 'other' } })

async function suite(f = {}) {
  const R = createOfflineLoader({ source: (r, t) => f[r] ?? t.replace(/\r\n/g, '\n') })(REGRA), S = R.saidaDaAssinatura2512
  // 1. marcou, explicou depois, marcou por data, desistiu
  const certo = { nome: 'subscription_cancel_scheduled', metadata: { version: 'saida_marcada_2512_v1', source: 'stripe_webhook', subscription_ref: 'sub_1', tier: 'basic', ends_at: '2027-01-01T16:15:00.000Z', feedback: 'other', comment: 'Saiu pela metade.' } }
  assert.deepEqual(puro(S({ cancel_at_period_end: false, cancel_at: null }, MARCADA)), certo); assert.deepEqual(puro(S({ cancellation_details: { comment: null } }, MARCADA)), certo, 'o motivo chega num segundo aviso')
  assert.equal(S({ cancel_at: null }, assinatura({ cancel_at: FIM })).metadata.ends_at, '2027-01-01T16:15:00.000Z'); assert.equal(S({ cancel_at_period_end: false }, assinatura({ cancel_at_period_end: true })).metadata.ends_at, '2027-01-01T16:15:00.000Z', 'sem data própria, vale o fim do período')
  assert.deepEqual(puro(S({ cancel_at_period_end: true, cancel_at: FIM }, assinatura())), { nome: 'subscription_cancel_undone', metadata: { version: 'saida_marcada_2512_v1', source: 'stripe_webhook', subscription_ref: 'sub_1', tier: 'basic' } })
  // 2. aviso que não fala de saída não vira evento; sem texto fica vazio; texto comprido é aparado
  for (const antes of [undefined, null, 'x', {}, { status: 'past_due' }, { items: {} }, { current_period_end: 1 }]) assert.equal(S(antes, MARCADA), null)
  assert.equal(S({ cancellation_details: {} }, assinatura()), null, 'mexeu só no texto de uma assinatura que segue'); assert.equal(S({ cancel_at_period_end: false }, assinatura({ cancel_at_period_end: true, cancellation_details: null, metadata: null })).metadata.comment, null)
  assert.equal(S({ cancel_at_period_end: false }, assinatura({ cancel_at_period_end: true, cancellation_details: { comment: 'a'.repeat(900) } })).metadata.comment.length, 600)
  // 3. o painel: vale o último aviso de cada conta, em qualquer ordem de leitura
  const AGORA = Date.parse('2026-12-25T21:00:00Z'), av = (user_id, name, dia, x = {}) => ({ user_id, name, created_at: `2026-12-${dia}T10:00:00Z`, fim: '2027-01-01T16:15:00.000Z', motivo: 'too_expensive', texto: null, ...x }), SAI = 'subscription_cancel_scheduled', FICA = 'subscription_cancel_undone'
  const mapa = R.deSaida2512([av('b', FICA, 21), av('a', SAI, 23, { texto: 'curto' }), av('a', SAI, 20), av('b', SAI, 20), av('c', SAI, '01', { fim: '2026-12-24T00:00:00Z' }), av('d', SAI, '02', { fim: null, motivo: 'coisa_nova' }), av(null, SAI, '02'), av('e', FICA, '02'), av('e', SAI, '03')], AGORA)
  assert.deepEqual([...mapa.keys()].sort(), ['a', 'd', 'e']); assert.deepEqual(puro(mapa.get('a')), { fim: '2027-01-01T16:15:00.000Z', motivo: 'está caro', texto: 'curto' }); assert.deepEqual(puro(mapa.get('d')), { fim: null, motivo: null, texto: null })
  // 4. o trecho do webhook roda de verdade: grava uma vez, só de quem segue com acesso, e uma falha não derruba o aviso
  const w = f[WEBHOOK] ?? lf(WEBHOOK), caso = w.slice(w.indexOf("case 'customer.subscription.updated': {"), w.indexOf("case 'customer.subscription.deleted': {")), i = caso.indexOf('const saida2512 = '), fim = caso.indexOf('\n\n        break\n', i)
  assert.ok(i > caso.lastIndexOf('throw new RetryableEntitlementError') && caso.lastIndexOf('entitlementConfirmed = true', i) > caso.lastIndexOf('throw new RetryableEntitlementError') && fim > i, 'só depois de o acesso estar confirmado')
  const trecho = async (isActive, escreve) => { const gravou = [], queixas = []; await runInNewContext(ts.transpileModule(`(async () => {${caso.slice(i, fim)}})()`, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText, { isActive, saidaDaAssinatura2512: S, event: { data: { previous_attributes: { cancel_at_period_end: false } } }, subscription: MARCADA, subscriptionProfile: { id: 'u' }, writeServerEvent: async (e) => { gravou.push(e); return escreve() }, console: { error: (...a) => queixas.push(a) } }); return [gravou, queixas.length] }
  { const [g, q] = await trecho(true, () => true); assert.equal(q, 0); assert.deepEqual(puro(g), [{ name: certo.nome, userId: 'u', path: '/api/stripe/webhook', metadata: certo.metadata }]) }
  assert.deepEqual(puro(await trecho(false, () => true)), [[], 0]); for (const ruim of [() => false, () => { throw new Error('banco') }]) assert.equal((await trecho(true, ruim))[1], 1, 'a falha fica no registro')
  // 5. só o servidor grava, e o painel mostra
  const rota = f[ROTA] ?? lf(ROTA), lista = rota.slice(rota.indexOf('const SERVER_ONLY_EVENTS = new Set(['), rota.indexOf('\n])', rota.indexOf('const SERVER_ONLY_EVENTS = new Set(['))); for (const n of [SAI, FICA]) assert.ok(lista.includes(`'${n}'`), 'o navegador não inventa saída')
  const tela = f[TELA] ?? lf(TELA); assert.match(tela, /data-saindo=\{/); assert.match(tela, /\{p\.texto && <q>\{p\.texto\}<\/q>\}/); assert.match(f[LEITURA] ?? lf(LEITURA), /\.in\('name', \[SAIDA_MARCADA_2512, SAIDA_DESFEITA_2512\]\)/)
}
await suite()
const muda = (x, de, para) => { const t = lf(x); assert.equal(t.split(de).length, 2, 'contraprova sem alvo único: ' + de.slice(0, 80)); return { [x]: t.replace(de, () => para) } }
const MUTANTES = [
  muda(REGRA, "|| 'cancel_at' in mudou", ''), muda(REGRA, "&& !('cancellation_details' in mudou)", ''), muda(REGRA, 's.cancel_at_period_end === true || quando(s.cancel_at) !== null', 's.cancel_at_period_end === true'), muda(REGRA, "return mexeu ? { nome: SAIDA_DESFEITA_2512, metadata: base } : null", 'return { nome: SAIDA_DESFEITA_2512, metadata: base }'),
  muda(REGRA, '.slice(0, 600)', ''), muda(REGRA, ".replace(/\\s+/g, ' ')", ''), muda(REGRA, '?? quando(agora.current_period_end)', ''), muda(REGRA, '|| Date.parse(a.created_at) >= Date.parse(antes.created_at)', ''), muda(REGRA, '&& !(a.fim && Date.parse(a.fim) <= agora)', ''), muda(REGRA, 'a.name === SAIDA_MARCADA_2512 &&', 'true &&'),
  muda(WEBHOOK, 'const saida2512 = isActive ? saidaDaAssinatura2512(event.data.previous_attributes, subscription) : null', 'const saida2512 = saidaDaAssinatura2512(event.data.previous_attributes, subscription)'), muda(WEBHOOK, 'metadata: saida2512.metadata }).catch(() => false)', 'metadata: saida2512.metadata })'), muda(ROTA, "'subscription_cancel_scheduled', ", ''), muda(TELA, '{p.texto && <q>{p.texto}</q>}', ''),
]
const vivos = []; for (const [i, m] of MUTANTES.entries()) { let caiu = false; try { await suite(m) } catch { caiu = true } if (!caiu) vivos.push(i + 1) }
assert.deepEqual(vivos, [], 'contraprovas que sobreviveram')
console.log(`ok: saída marcada (${MUTANTES.length}/${MUTANTES.length} contraprovas reprovadas)`)
